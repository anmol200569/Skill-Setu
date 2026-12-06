import { GoogleGenAI } from '@google/genai';
import { config } from '../config';

export const DEFAULT_FREE_TIER_GEMINI_MODEL = 'gemini-3.8-flash';

export type ThinkingLevel = 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH';
export type LLMProviderName = 'gemini' | 'groq' | 'openrouter';

export interface LLMUsageMetadata {
  promptTokenCount?: number;
  candidatesTokenCount?: number;
  thoughtsTokenCount?: number;
  totalTokenCount?: number;
}

export interface LLMCompletionRequest {
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  thinkingLevel?: ThinkingLevel;
  responseMimeType?: string;
  timeoutMs?: number;
  onDelta?: (chunkText: string) => void;
  onReset?: () => void;
}

export interface LLMCompletionResult {
  text: string;
  provider: LLMProviderName;
  model: string;
  finishReason: string;
  usageMetadata?: LLMUsageMetadata;
}

export interface LLMProvider {
  readonly name: LLMProviderName;
  isConfigured(): boolean;
  generate(request: LLMCompletionRequest): Promise<LLMCompletionResult>;
}

export class LLMGenerationError extends Error {
  statusCode?: number;
  finishReason?: string;
  isTruncated: boolean;
  isRetryable: boolean;

  constructor(
    message: string,
    options: {
      statusCode?: number;
      finishReason?: string;
      isTruncated?: boolean;
      isRetryable?: boolean;
      cause?: unknown;
    } = {}
  ) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'LLMGenerationError';
    this.statusCode = options.statusCode;
    this.finishReason = options.finishReason;
    this.isTruncated = Boolean(options.isTruncated);
    this.isRetryable = Boolean(options.isRetryable);
  }
}

/**
 * Validates the configured Gemini model name. Rejects missing empty strings and retired models.
 */
export function validateAndGetGeminiModel(customModel?: string): string {
  const modelName = (
    customModel !== undefined
      ? customModel
      : config.gemini.model || DEFAULT_FREE_TIER_GEMINI_MODEL
  ).trim();

  if (!modelName) {
    throw new Error(
      'GEMINI_MODEL environment variable is required but missing. Please configure GEMINI_MODEL (e.g. gemini-3.8-flash) in your environment.'
    );
  }

  // Never fall back to gemini-1.5-*, 2.0-*, or 2.5-* (retired or retiring)
  if (/^gemini-(?:1\.5|2\.0|2\.5)/i.test(modelName)) {
    throw new Error(
      `Configured GEMINI_MODEL "${modelName}" is retired or deprecated. Please configure an active free-tier model such as ${DEFAULT_FREE_TIER_GEMINI_MODEL}.`
    );
  }

  return modelName;
}

/**
 * Resolves the lowest safe thinking level supported by the target Gemini model.
 * Note: gemini-3.8-flash and gemini-4-* reject MINIMAL and use LOW as their floor;
 * gemini-3.5-flash-lite, gemini-3.6-flash, and gemini-3.1-flash-lite support MINIMAL.
 */
export function resolveThinkingLevelForModel(
  modelName: string,
  requested: ThinkingLevel = 'LOW'
): ThinkingLevel {
  if (requested !== 'MINIMAL') return requested;
  const supportsMinimal = /^gemini-(?:3\.5-flash-lite|3\.6-flash|3\.1-flash-lite|3-flash-preview)/i.test(
    modelName
  );
  return supportsMinimal ? 'MINIMAL' : 'LOW';
}

function normalizeGeminiUsage(raw: any): LLMUsageMetadata | undefined {
  if (!raw) return undefined;
  return {
    promptTokenCount: raw.promptTokenCount,
    candidatesTokenCount: raw.candidatesTokenCount,
    thoughtsTokenCount: raw.thoughtsTokenCount,
    totalTokenCount: raw.totalTokenCount
  };
}

function classifyHttpStatusFromError(err: any): number | undefined {
  const msg = String(err?.message || '');
  if (typeof err?.status === 'number') return err.status;
  if (typeof err?.statusCode === 'number') return err.statusCode;
  if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
  if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
  if (/\b50[024]\b/.test(msg)) return 502;
  return undefined;
}

export function formatFriendlyLLMError(err: any): LLMGenerationError {
  const msg = String(err?.message || '');
  const status = classifyHttpStatusFromError(err);

  if (msg.includes('timed out')) {
    return new LLMGenerationError(
      'AI response took too long to generate. Please try again in a moment.',
      { statusCode: 504, isRetryable: true, cause: err }
    );
  }
  if (status === 429) {
    return new LLMGenerationError(
      'AI Mentor is experiencing high demand (rate limit reached). Please wait a few seconds and retry.',
      { statusCode: 429, isRetryable: true, cause: err }
    );
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('API key not valid') || msg.includes('not configured')) {
    return new LLMGenerationError(
      'AI service configuration is invalid or missing. Please verify server API keys.',
      { statusCode: 503, isRetryable: false, cause: err }
    );
  }
  if (status && status >= 500) {
    return new LLMGenerationError(
      'AI service is temporarily unavailable. Please retry in a few seconds.',
      { statusCode: 503, isRetryable: true, cause: err }
    );
  }
  if (err instanceof LLMGenerationError) {
    return err;
  }
  return new LLMGenerationError(`AI service failure: ${msg || 'Unknown error'}`, {
    statusCode: 503,
    isRetryable: false,
    cause: err
  });
}

let cachedGenAIClient: GoogleGenAI | null = null;

function defaultGetGenAIClient(): GoogleGenAI {
  if (!cachedGenAIClient) {
    if (!config.gemini.apiKey || config.gemini.apiKey === 'your-gemini-api-key') {
      throw new LLMGenerationError(
        'GEMINI_API_KEY is not configured on the server. Please configure GEMINI_API_KEY in Vercel Project Settings or .env.',
        { statusCode: 503, isRetryable: false }
      );
    }
    cachedGenAIClient = new GoogleGenAI({ apiKey: config.gemini.apiKey });
  }
  return cachedGenAIClient;
}

export class GeminiLLMProvider implements LLMProvider {
  readonly name = 'gemini' as const;
  private readonly getClient: () => Pick<GoogleGenAI, 'models'>;
  private readonly modelOverride?: string;

  constructor(options?: {
    client?: Pick<GoogleGenAI, 'models'>;
    model?: string;
  }) {
    this.getClient = options?.client ? () => options.client! : () => defaultGetGenAIClient();
    this.modelOverride = options?.model;
  }

  isConfigured(): boolean {
    if (this.modelOverride !== undefined) return true;
    return Boolean(config.gemini.apiKey && config.gemini.apiKey !== 'your-gemini-api-key');
  }

  async generate(request: LLMCompletionRequest): Promise<LLMCompletionResult> {
    const modelName = validateAndGetGeminiModel(this.modelOverride);
    const ai = this.getClient();
    const timeoutMs = request.timeoutMs ?? config.gemini.timeoutMs ?? 15000;
    const effectiveThinkingLevel = resolveThinkingLevelForModel(
      modelName,
      request.thinkingLevel || 'LOW'
    );

    const genConfig: Record<string, unknown> = {
      systemInstruction:
        request.systemInstruction ||
        'You are Skill Setu AI, an expert technical mentor and skill intelligence assistant.',
      temperature: request.temperature ?? 0.2,
      maxOutputTokens: request.maxOutputTokens ?? 2048,
      thinkingConfig: {
        thinkingLevel: effectiveThinkingLevel
      }
    };

    if (request.responseMimeType) {
      genConfig.responseMimeType = request.responseMimeType;
    }

    const startTime = Date.now();
    try {
      const execute = async (): Promise<{
        text: string;
        finishReason: string;
        usageMetadata?: LLMUsageMetadata;
      }> => {
        if (request.onDelta && typeof ai.models.generateContentStream === 'function') {
          const stream = await ai.models.generateContentStream({
            model: modelName,
            contents: request.prompt,
            config: genConfig as any
          });
          let fullText = '';
          let finishReason = 'STOP';
          let usageMetadata: LLMUsageMetadata | undefined;

          for await (const chunk of stream) {
            const delta = chunk.text || '';
            if (delta) {
              fullText += delta;
              request.onDelta(delta);
            }
            const chunkFinish = chunk.candidates?.[0]?.finishReason;
            if (chunkFinish) {
              finishReason = String(chunkFinish);
            }
            if (chunk.usageMetadata) {
              usageMetadata = normalizeGeminiUsage(chunk.usageMetadata);
            }
          }

          return { text: fullText, finishReason, usageMetadata };
        }

        const response = await ai.models.generateContent({
          model: modelName,
          contents: request.prompt,
          config: genConfig as any
        });

        return {
          text: response.text || '',
          finishReason: String(response.candidates?.[0]?.finishReason || 'STOP'),
          usageMetadata: normalizeGeminiUsage(response.usageMetadata)
        };
      };

      const outcome = await Promise.race([
        execute(),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Gemini API inference timed out after ${timeoutMs}ms`)),
            timeoutMs
          )
        )
      ]);

      const durationMs = Date.now() - startTime;
      console.log(
        `[AI] Gemini (${modelName}) completed in ${durationMs}ms | finishReason=${outcome.finishReason} | promptTokens=${outcome.usageMetadata?.promptTokenCount ?? '?'} | outputTokens=${outcome.usageMetadata?.candidatesTokenCount ?? '?'} | thinkingTokens=${outcome.usageMetadata?.thoughtsTokenCount ?? '?'}`
      );

      if (outcome.finishReason === 'MAX_TOKENS') {
        throw new LLMGenerationError(
          `Gemini output truncated at MAX_TOKENS (maxOutputTokens=${genConfig.maxOutputTokens}, thinkingTokens=${outcome.usageMetadata?.thoughtsTokenCount ?? 'unknown'}).`,
          {
            finishReason: 'MAX_TOKENS',
            isTruncated: true,
            isRetryable: true
          }
        );
      }

      if (!outcome.text || outcome.text.trim().length === 0) {
        throw new LLMGenerationError('Gemini API returned an empty response.', {
          statusCode: 503,
          finishReason: outcome.finishReason,
          isRetryable: true
        });
      }

      return {
        text: outcome.text,
        provider: this.name,
        model: modelName,
        finishReason: outcome.finishReason,
        usageMetadata: outcome.usageMetadata
      };
    } catch (error: any) {
      const durationMs = Date.now() - startTime;
      if (error instanceof LLMGenerationError) {
        console.warn(`[AI] Gemini (${modelName}) generation halted after ${durationMs}ms: ${error.message}`);
        throw error;
      }
      console.error(`[AI] Gemini (${modelName}) failed after ${durationMs}ms: ${error?.message || error}`);
      throw formatFriendlyLLMError(error);
    }
  }
}

export class OpenAICompatibleLLMProvider implements LLMProvider {
  readonly name: 'groq' | 'openrouter';
  private readonly apiKey: string;
  private readonly endpointUrl: string;
  private readonly model: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: {
    name: 'groq' | 'openrouter';
    apiKey: string;
    endpointUrl: string;
    model: string;
    fetchImpl?: typeof fetch;
  }) {
    this.name = options.name;
    this.apiKey = options.apiKey;
    this.endpointUrl = options.endpointUrl;
    this.model = options.model;
    this.fetchImpl = options.fetchImpl || fetch;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async generate(request: LLMCompletionRequest): Promise<LLMCompletionResult> {
    if (!this.isConfigured()) {
      throw new LLMGenerationError(`${this.name} API key is not configured.`, {
        statusCode: 503,
        isRetryable: false
      });
    }

    const timeoutMs = request.timeoutMs ?? config.gemini.timeoutMs ?? 15000;
    const useStreaming = Boolean(request.onDelta);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.apiKey}`
    };

    if (this.name === 'openrouter') {
      headers['HTTP-Referer'] = 'https://turbo-amber-ue8igyf.vercel.app';
      headers['X-Title'] = 'Skill Setu';
    }

    const startTime = Date.now();
    const res = await this.fetchImpl(this.endpointUrl, {
      method: 'POST',
      headers,
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        model: this.model,
        temperature: request.temperature ?? 0.3,
        max_tokens: request.maxOutputTokens ?? 2048,
        stream: useStreaming,
        messages: [
          {
            role: 'system',
            content:
              request.systemInstruction ||
              'You are Skill Setu AI, an expert technical mentor and skill intelligence assistant.'
          },
          { role: 'user', content: request.prompt }
        ]
      })
    });

    if (!res.ok) {
      throw new LLMGenerationError(`${this.name} HTTP ${res.status}`, {
        statusCode: res.status,
        isRetryable: res.status === 429 || res.status >= 500
      });
    }

    let fullText = '';
    let finishReason = 'stop';
    let usageMetadata: LLMUsageMetadata | undefined;

    if (useStreaming && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload);
            const delta = parsed.choices?.[0]?.delta?.content || '';
            if (delta) {
              fullText += delta;
              request.onDelta?.(delta);
            }
            if (parsed.choices?.[0]?.finish_reason) {
              finishReason = String(parsed.choices[0].finish_reason);
            }
            if (parsed.usage) {
              usageMetadata = {
                promptTokenCount: parsed.usage.prompt_tokens,
                candidatesTokenCount: parsed.usage.completion_tokens,
                totalTokenCount: parsed.usage.total_tokens
              };
            }
          } catch {
            // Ignore malformed SSE keep-alive lines
          }
        }
      }
    } else {
      const json: any = await res.json();
      fullText = json.choices?.[0]?.message?.content || '';
      finishReason = String(json.choices?.[0]?.finish_reason || 'stop');
      if (json.usage) {
        usageMetadata = {
          promptTokenCount: json.usage.prompt_tokens,
          candidatesTokenCount: json.usage.completion_tokens,
          totalTokenCount: json.usage.total_tokens
        };
      }
      if (fullText && request.onDelta) {
        request.onDelta(fullText);
      }
    }

    const durationMs = Date.now() - startTime;
    console.log(
      `[AI] ${this.name} (${this.model}) completed in ${durationMs}ms | finishReason=${finishReason}`
    );

    if (finishReason === 'length') {
      throw new LLMGenerationError(`${this.name} response truncated at max_tokens.`, {
        finishReason: 'MAX_TOKENS',
        isTruncated: true,
        isRetryable: true
      });
    }

    if (!fullText.trim()) {
      throw new LLMGenerationError(`${this.name} returned an empty response.`, {
        statusCode: 503,
        isRetryable: true
      });
    }

    return {
      text: fullText,
      provider: this.name,
      model: this.model,
      finishReason,
      usageMetadata
    };
  }
}

export function getConfiguredProviders(): LLMProvider[] {
  const providers: LLMProvider[] = [new GeminiLLMProvider()];

  const groq = new OpenAICompatibleLLMProvider({
    name: 'groq',
    apiKey: config.llm.groqApiKey,
    endpointUrl: 'https://api.groq.com/openai/v1/chat/completions',
    model: config.llm.groqModel
  });
  if (groq.isConfigured()) {
    providers.push(groq);
  }

  const openRouter = new OpenAICompatibleLLMProvider({
    name: 'openrouter',
    apiKey: config.llm.openRouterApiKey,
    endpointUrl: 'https://openrouter.ai/api/v1/chat/completions',
    model: config.llm.openRouterModel
  });
  if (openRouter.isConfigured()) {
    providers.push(openRouter);
  }

  return providers;
}

/**
 * Executes an LLM completion against the primary provider, retrying once with a larger
 * output token budget on MAX_TOKENS truncation, and automatically falling back across
 * OpenAI-compatible providers (Groq / OpenRouter) on 429, 5xx, timeout, or persistent truncation.
 */
export async function generateLLMCompletionWithFallback(
  request: LLMCompletionRequest,
  providers: LLMProvider[] = getConfiguredProviders()
): Promise<LLMCompletionResult> {
  if (providers.length === 0) {
    throw new LLMGenerationError('No LLM providers are configured on the server.', {
      statusCode: 503,
      isRetryable: false
    });
  }

  let lastError: unknown;
  let emittedChunks = false;

  const trackedRequest: LLMCompletionRequest = {
    ...request,
    onDelta: request.onDelta
      ? (chunk: string) => {
          emittedChunks = true;
          request.onDelta!(chunk);
        }
      : undefined
  };

  for (let i = 0; i < providers.length; i++) {
    const provider = providers[i];
    if (!provider.isConfigured()) continue;

    if (emittedChunks) {
      request.onReset?.();
      emittedChunks = false;
    }

    try {
      return await provider.generate(trackedRequest);
    } catch (err: any) {
      lastError = err;

      // Retry once on the same provider with a doubled maxOutputTokens budget if truncated
      if (err instanceof LLMGenerationError && err.isTruncated) {
        const initialBudget = request.maxOutputTokens ?? 2048;
        const expandedBudget = Math.min(Math.max(initialBudget * 2, 4096), 16384);
        if (expandedBudget > initialBudget) {
          console.warn(
            `[AI] ${provider.name} truncated at maxOutputTokens=${initialBudget}; retrying once with budget=${expandedBudget}`
          );
          if (emittedChunks) {
            request.onReset?.();
            emittedChunks = false;
          }
          try {
            return await provider.generate({
              ...trackedRequest,
              maxOutputTokens: expandedBudget
            });
          } catch (retryErr: any) {
            lastError = retryErr;
          }
        }
      }

      const llmErr =
        lastError instanceof LLMGenerationError
          ? lastError
          : formatFriendlyLLMError(lastError);
      const shouldFallback =
        llmErr.isTruncated ||
        llmErr.isRetryable ||
        llmErr.statusCode === 429 ||
        (llmErr.statusCode !== undefined && llmErr.statusCode >= 500);

      if (!shouldFallback || i === providers.length - 1) {
        throw llmErr;
      }

      console.warn(
        `[AI] Falling back from ${provider.name} after ${llmErr.statusCode || llmErr.finishReason || 'error'}: ${llmErr.message}`
      );
    }
  }

  throw formatFriendlyLLMError(lastError);
}
