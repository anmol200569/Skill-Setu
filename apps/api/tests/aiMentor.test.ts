import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import {
  GeminiLLMProvider,
  OpenAICompatibleLLMProvider,
  generateLLMCompletionWithFallback,
  resolveThinkingLevelForModel,
  validateAndGetGeminiModel,
  DEFAULT_FREE_TIER_GEMINI_MODEL
} from '../src/services/llmProvider';
import { buildMentorSystemInstruction } from '../src/controllers/assistantController';

const app = createApp();

describe('Task 1: AI Mentor Truncation Fix, Streaming & Provider Fallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults to an active free-tier model and maps MINIMAL thinking safely per model', () => {
    expect(DEFAULT_FREE_TIER_GEMINI_MODEL).toBe('gemini-3.8-flash');
    expect(validateAndGetGeminiModel(DEFAULT_FREE_TIER_GEMINI_MODEL)).toBe('gemini-3.8-flash');
    expect(resolveThinkingLevelForModel('gemini-3.8-flash', 'MINIMAL')).toBe('LOW');
    expect(resolveThinkingLevelForModel('gemini-4-hydrogen', 'MINIMAL')).toBe('LOW');
    expect(resolveThinkingLevelForModel('gemini-3.5-flash-lite', 'MINIMAL')).toBe('MINIMAL');
  });

  it('logs finishReason and usageMetadata and retries once with a larger budget on MAX_TOKENS truncation', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const generateContent = vi
      .fn()
      // 1st attempt simulates original bug: thinking tokens consume maxOutputTokens -> truncated reply
      .mockResolvedValueOnce({
        text: 'In TypeScript, any completely opts out of',
        candidates: [{ finishReason: 'MAX_TOKENS' }],
        usageMetadata: {
          promptTokenCount: 180,
          candidatesTokenCount: 12,
          thoughtsTokenCount: 495,
          totalTokenCount: 687
        }
      })
      // Retry with larger budget succeeds cleanly
      .mockResolvedValueOnce({
        text: 'In TypeScript, `any` disables type checking, whereas `unknown` requires type narrowing before use.\n\n- **`any`**: Unsafe bypass.\n- **`unknown`**: Type-safe top type.\n\nWould you like a code example?',
        candidates: [{ finishReason: 'STOP' }],
        usageMetadata: {
          promptTokenCount: 180,
          candidatesTokenCount: 54,
          thoughtsTokenCount: 120,
          totalTokenCount: 354
        }
      });

    const gemini = new GeminiLLMProvider({
      client: { models: { generateContent } as any },
      model: 'gemini-3.8-flash'
    });

    const result = await generateLLMCompletionWithFallback(
      {
        prompt: 'Explain the difference between TypeScript unknown and any',
        maxOutputTokens: 512,
        thinkingLevel: 'MINIMAL'
      },
      [gemini]
    );

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[0][0].config.thinkingConfig.thinkingLevel).toBe('LOW');
    expect(generateContent.mock.calls[1][0].config.maxOutputTokens).toBeGreaterThanOrEqual(4096);
    expect(result.finishReason).toBe('STOP');
    expect(result.text).toContain('`unknown`');
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/finishReason=MAX_TOKENS.*outputTokens=12.*thinkingTokens=495/)
    );
    expect(warnSpy).toHaveBeenCalled();
  });

  it('falls back to OpenAI-compatible provider automatically on Gemini 429/503 errors', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const gemini = new GeminiLLMProvider({
      client: {
        models: {
          generateContent: vi.fn().mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED quota exceeded'))
        } as any
      },
      model: 'gemini-3.8-flash'
    });

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            finish_reason: 'stop',
            message: {
              content: 'Here is a complete comparison of `unknown` vs `any` from the Groq fallback.'
            }
          }
        ],
        usage: { prompt_tokens: 90, completion_tokens: 20, total_tokens: 110 }
      })
    });

    const groq = new OpenAICompatibleLLMProvider({
      name: 'groq',
      apiKey: 'test-groq-key',
      endpointUrl: 'https://api.groq.com/openai/v1/chat/completions',
      model: 'llama-3.3-70b-versatile',
      fetchImpl: mockFetch as any
    });

    const result = await generateLLMCompletionWithFallback(
      {
        prompt: 'Explain unknown vs any',
        maxOutputTokens: 2048
      },
      [gemini, groq]
    );

    expect(result.provider).toBe('groq');
    expect(result.text).toContain('Groq fallback');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('returns friendly 429 message when primary and all fallbacks fail with rate limit', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const gemini = new GeminiLLMProvider({
      client: {
        models: {
          generateContent: vi.fn().mockRejectedValue(new Error('429 quota exceeded'))
        } as any
      },
      model: 'gemini-3.8-flash'
    });

    await expect(
      generateLLMCompletionWithFallback({ prompt: 'Hello', maxOutputTokens: 2048 }, [gemini])
    ).rejects.toThrow(/high demand|rate limit/i);
  });

  it('builds a context-aware mentor prompt containing target role, top gaps, and active learning path', () => {
    const sysPrompt = buildMentorSystemInstruction({
      targetRoleTitle: 'Machine Learning Engineer',
      readinessScore: 62,
      topGapsSummary: 'RAG Pipelines (Current: 2/5, Required: 4/5)',
      learningPathSummary: '1. CS50 AI with Python (in_progress)',
      preferredLanguage: 'en'
    });

    expect(sysPrompt).toContain('Machine Learning Engineer');
    expect(sysPrompt).toContain('62%');
    expect(sysPrompt).toContain('RAG Pipelines');
    expect(sysPrompt).toContain('CS50 AI with Python');
    expect(sysPrompt).toContain('150-250 words');
  });

  it('streams SSE events from POST /api/v1/assistant/chat?stream=true and persists completed reply', async () => {
    vi.spyOn(prisma.profile, 'findUnique').mockResolvedValue({
      userId: 'test-learner-uuid',
      preferredLanguage: 'en',
      targetRole: { title: 'Full-Stack Developer', skillsRequired: [] }
    } as any);
    vi.spyOn(prisma.role, 'findFirst').mockResolvedValue({
      id: 'role-1',
      title: 'Full-Stack Developer',
      skillsRequired: []
    } as any);
    vi.spyOn(prisma.userSkill, 'findMany').mockResolvedValue([]);
    vi.spyOn(prisma.learningPath, 'findFirst').mockResolvedValue({
      items: [{ status: 'in_progress', course: { title: 'TypeScript Handbook Track' } }]
    } as any);
    vi.spyOn(prisma.chatMessage, 'findMany').mockResolvedValue([]);
    const createSpy = vi.spyOn(prisma.chatMessage, 'create').mockResolvedValue({
      id: 'msg-stream-1',
      createdAt: new Date()
    } as any);

    const res = await request(app)
      .post('/api/v1/assistant/chat?stream=true')
      .set('Authorization', 'Bearer test-learner-token')
      .send({ message: 'Explain the difference between TypeScript unknown and any', stream: true });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.text).toContain('"type":"delta"');
    expect(res.text).toContain('"type":"done"');
    expect(createSpy).toHaveBeenCalledTimes(2);
  });
});
