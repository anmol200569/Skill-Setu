import { QuestionDifficulty, QuestionType } from '@skill-setu/shared';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import {
  extractJsonFromText,
  generateCompletionWithResult,
  sanitizePromptInput
} from './aiService';

const generatedDiagnosticQuestionSchema = z.object({
  questionText: z.string().min(5),
  type: z.enum(['single_mcq', 'multi_mcq', 'true_false']).default('single_mcq'),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  options: z
    .array(
      z.object({
        id: z.string(),
        text: z.string().min(1)
      })
    )
    .min(2),
  correctAnswers: z.array(z.string()).min(1),
  explanation: z.string().min(5)
});

const generatedDiagnosticPayloadSchema = z.object({
  questions: z.array(generatedDiagnosticQuestionSchema).min(1)
});

/**
 * Computes the next adaptive difficulty tier given previous answer correctness.
 * Correct -> step up (beginner -> intermediate -> advanced)
 * Incorrect -> step down (advanced -> intermediate -> beginner)
 */
export function stepAdaptiveDifficulty(
  currentDifficulty: QuestionDifficulty,
  wasCorrect: boolean
): QuestionDifficulty {
  const order: QuestionDifficulty[] = ['beginner', 'intermediate', 'advanced'];
  const currentIdx = Math.max(0, order.indexOf(currentDifficulty));
  const nextIdx = wasCorrect
    ? Math.min(order.length - 1, currentIdx + 1)
    : Math.max(0, currentIdx - 1);
  return order[nextIdx];
}

/**
 * Generates fresh adaptive diagnostic questions for a skill via LLM and persists them
 * when valid; returns null so callers can seamlessly fall back to the seeded bank.
 */
export async function tryGenerateAdaptiveQuestionsWithLLM(params: {
  skillId: string;
  skillName: string;
  skillDescription: string;
  targetDifficulty?: QuestionDifficulty;
  count?: number;
  bypassTestStub?: boolean;
}): Promise<
  Array<{
    id: string;
    skillId: string;
    questionText: string;
    type: QuestionType;
    difficulty: QuestionDifficulty;
    options: { id: string; text: string }[];
  }> | null
> {
  const {
    skillId,
    skillName,
    skillDescription,
    targetDifficulty = 'intermediate',
    count = 3,
    bypassTestStub = false
  } = params;

  const isTest = process.env.NODE_ENV === 'test' || process.env.VITEST === 'true';
  if (isTest && !bypassTestStub) {
    return null;
  }

  const safeName = sanitizePromptInput(skillName);
  const safeDesc = sanitizePromptInput(skillDescription);

  const systemInstruction = `You are a technical assessment author for Skill Setu.
Output strictly valid JSON matching the schema. Include balanced questions across beginner, intermediate, and advanced tiers centered around "${targetDifficulty}".`;

  const prompt = `Create ${count} adaptive diagnostic MCQ questions for skill "${safeName}".
Context: ${safeDesc}

Return strictly JSON:
{
  "questions": [
    {
      "questionText": "Clear practical question",
      "type": "single_mcq",
      "difficulty": "beginner" | "intermediate" | "advanced",
      "options": [
        { "id": "opt_1", "text": "Choice A" },
        { "id": "opt_2", "text": "Choice B" },
        { "id": "opt_3", "text": "Choice C" },
        { "id": "opt_4", "text": "Choice D" }
      ],
      "correctAnswers": ["opt_1"],
      "explanation": "Concise explanation"
    }
  ]
}`;

  try {
    const completion = await generateCompletionWithResult(prompt, systemInstruction, 0.25, {
      responseMimeType: 'application/json',
      maxOutputTokens: 2048,
      thinkingLevel: 'MINIMAL',
      timeoutMs: 8000,
      bypassTestStub
    });

    const parsed = extractJsonFromText<unknown>(completion.text);
    const validated = generatedDiagnosticPayloadSchema.parse(parsed);

    const created: Array<{
      id: string;
      skillId: string;
      questionText: string;
      type: QuestionType;
      difficulty: QuestionDifficulty;
      options: { id: string; text: string }[];
    }> = [];

    for (const q of validated.questions) {
      const saved = await prisma.assessmentQuestion.create({
        data: {
          skillId,
          questionText: q.questionText,
          type: q.type as any,
          difficulty: q.difficulty as any,
          options: q.options as any,
          correctAnswers: q.correctAnswers as any,
          explanation: q.explanation
        }
      });
      created.push({
        id: saved.id,
        skillId: saved.skillId,
        questionText: saved.questionText,
        type: saved.type as QuestionType,
        difficulty: saved.difficulty as QuestionDifficulty,
        options: saved.options as { id: string; text: string }[]
      });
    }

    return created;
  } catch (err: any) {
    console.warn(
      `[AdaptiveAssessment] LLM question generation unavailable for ${skillId}, falling back to seeded bank:`,
      err?.message || err
    );
    return null;
  }
}

/**
 * Selects the best unseen question matching targetDifficulty, falling back to adjacent tiers.
 */
export function pickAdaptiveQuestion<
  T extends { id: string; difficulty: string }
>(
  pool: T[],
  seenQuestionIds: string[],
  targetDifficulty: QuestionDifficulty
): T | null {
  const seenSet = new Set(seenQuestionIds);
  const unseen = pool.filter((q) => !seenSet.has(q.id));
  if (unseen.length === 0) return null;

  const exact = unseen.find((q) => q.difficulty === targetDifficulty);
  if (exact) return exact;

  // Nearest difficulty fallback
  const fallbackOrder: Record<QuestionDifficulty, QuestionDifficulty[]> = {
    beginner: ['beginner', 'intermediate', 'advanced'],
    intermediate: ['intermediate', 'beginner', 'advanced'],
    advanced: ['advanced', 'intermediate', 'beginner']
  };

  for (const tier of fallbackOrder[targetDifficulty]) {
    const match = unseen.find((q) => q.difficulty === tier);
    if (match) return match;
  }

  return unseen[0];
}
