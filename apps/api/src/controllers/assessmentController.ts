import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import {
  adaptiveNextQuestionSchema,
  QuestionDifficulty,
  submitAssessmentSchema
} from '@skill-setu/shared';
import { AppError } from '../middleware/error';
import { clearSummaryCache } from '../services/gapAnalysisEngine';
import {
  pickAdaptiveQuestion,
  stepAdaptiveDifficulty,
  tryGenerateAdaptiveQuestionsWithLLM
} from '../services/adaptiveAssessmentEngine';

export async function getSkillAssessmentQuestions(req: Request, res: Response): Promise<void> {
  const { skillId } = req.params;
  const isAdaptiveMode = req.query.mode === 'adaptive';
  const generateFresh = req.query.generate === 'true';

  const selectFields = {
    id: true,
    skillId: true,
    questionText: true,
    type: true,
    difficulty: true,
    options: true
    // correctAnswers and explanation are omitted during test taking
  } as const;

  let questions: any[] = await prisma.assessmentQuestion.findMany({
    where: { skillId },
    select: selectFields
  });

  let source: 'llm' | 'seeded_bank' = 'seeded_bank';

  if (generateFresh || (isAdaptiveMode && questions.length < 3)) {
    const skill = await prisma.skill.findUnique({ where: { id: skillId } });
    if (skill) {
      const llmQuestions = await tryGenerateAdaptiveQuestionsWithLLM({
        skillId,
        skillName: skill.name,
        skillDescription: skill.description,
        count: 3
      });
      if (llmQuestions && llmQuestions.length > 0) {
        questions = [...llmQuestions, ...questions];
        source = 'llm';
      }
    }
  }

  if (!isAdaptiveMode) {
    res.json(questions);
    return;
  }

  const userId = req.user?.id;
  const userSkill = userId
    ? await prisma.userSkill
        .findUnique({
          where: { userId_skillId: { userId, skillId } }
        })
        .catch(() => null)
    : null;

  const selfScore = userSkill?.effectiveScore ?? userSkill?.selfAssessedLevel ?? 2.5;
  const initialDifficulty: QuestionDifficulty =
    selfScore >= 4 ? 'advanced' : selfScore <= 1.8 ? 'beginner' : 'intermediate';

  const initialQuestion = pickAdaptiveQuestion(questions, [], initialDifficulty);

  res.json({
    mode: 'adaptive',
    source,
    initialDifficulty,
    initialQuestion,
    totalAvailable: questions.length,
    questions
  });
}

export async function getAdaptiveNextQuestion(req: Request, res: Response): Promise<void> {
  const validated = adaptiveNextQuestionSchema.parse(req.body);

  const currentQuestion = await prisma.assessmentQuestion.findFirst({
    where: {
      id: validated.questionId,
      skillId: validated.skillId
    }
  });

  if (!currentQuestion) {
    throw new AppError('Assessment question not found for this skill.', 404, 'NotFound');
  }

  const correctAnswers = (currentQuestion.correctAnswers as string[]) || [];
  const selected = validated.selectedOptions || [];
  const isCorrect =
    selected.length > 0 &&
    correctAnswers.length === selected.length &&
    correctAnswers.every((id) => selected.includes(id));

  const nextDifficulty = stepAdaptiveDifficulty(validated.currentDifficulty, isCorrect);
  const seenSet = Array.from(new Set([...validated.seenQuestionIds, currentQuestion.id]));

  let pool: any[] = await prisma.assessmentQuestion.findMany({
    where: { skillId: validated.skillId },
    select: {
      id: true,
      skillId: true,
      questionText: true,
      type: true,
      difficulty: true,
      options: true
    }
  });

  let nextQuestion = pickAdaptiveQuestion(pool, seenSet, nextDifficulty);

  if (!nextQuestion) {
    const skill = await prisma.skill.findUnique({ where: { id: validated.skillId } });
    if (skill) {
      const generated = await tryGenerateAdaptiveQuestionsWithLLM({
        skillId: skill.id,
        skillName: skill.name,
        skillDescription: skill.description,
        targetDifficulty: nextDifficulty,
        count: 2
      });
      if (generated && generated.length > 0) {
        pool = [...pool, ...generated];
        nextQuestion = pickAdaptiveQuestion(pool, seenSet, nextDifficulty);
      }
    }
  }

  res.json({
    isCorrect,
    correctAnswers,
    explanation: currentQuestion.explanation,
    previousDifficulty: validated.currentDifficulty,
    nextDifficulty,
    direction: isCorrect ? 'up' : 'down',
    nextQuestion
  });
}

export async function submitAssessment(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const validated = submitAssessmentSchema.parse(req.body);

  const skill = await prisma.skill.findUnique({
    where: { id: validated.skillId }
  });

  if (!skill) {
    throw new AppError('Skill not found', 404, 'NotFound');
  }

  if (!validated.answers || validated.answers.length === 0) {
    throw new AppError('Please answer at least one diagnostic question before submitting.', 400, 'BadRequest');
  }

  const questions = await prisma.assessmentQuestion.findMany({
    where: {
      skillId: validated.skillId,
      id: { in: validated.answers.map((a) => a.questionId) }
    }
  });

  if (questions.length === 0) {
    throw new AppError('No valid diagnostic questions matched your submission.', 400, 'BadRequest');
  }

  const questionMap = new Map(questions.map((q) => [q.id, q]));
  let correctCount = 0;
  const total = questions.length;

  const evaluatedAnswers = [];

  for (const answerInput of validated.answers) {
    const q = questionMap.get(answerInput.questionId);
    if (!q) continue;

    const correctAnswers = (q.correctAnswers as string[]) || [];
    const selected = answerInput.selectedOptions || [];

    const isCorrect =
      correctAnswers.length === selected.length &&
      correctAnswers.every((id) => selected.includes(id));

    if (isCorrect) correctCount++;

    evaluatedAnswers.push({
      questionId: q.id,
      selectedOptions: selected,
      isCorrect,
      timeSpentSeconds: answerInput.timeSpentSeconds || 0,
      explanation: q.explanation,
      correctAnswers
    });
  }

  const scorePercentage = total > 0 ? (correctCount / total) * 100 : 0;
  // Scaled 1 to 5: 0% -> 1.0, 100% -> 5.0
  const assessedLevel = Number((1.0 + (scorePercentage / 100) * 4.0).toFixed(1));

  // Store Attempt
  const attempt = await prisma.assessmentAttempt.create({
    data: {
      userId,
      skillId: validated.skillId,
      targetRoleId: validated.targetRoleId,
      score: scorePercentage,
      assessedLevel: Math.round(assessedLevel),
      totalQuestions: total,
      correctQuestions: correctCount,
      completedAt: new Date(),
      answers: {
        create: evaluatedAnswers.map((a) => ({
          questionId: a.questionId,
          selectedOptions: a.selectedOptions,
          isCorrect: a.isCorrect,
          timeSpentSeconds: a.timeSpentSeconds
        }))
      }
    }
  });

  // Update or create UserSkill
  const existingUserSkill = await prisma.userSkill.findUnique({
    where: {
      userId_skillId: {
        userId,
        skillId: validated.skillId
      }
    }
  });

  const selfLevel = existingUserSkill?.selfAssessedLevel ?? 1;
  const newEffectiveScore = Number((0.4 * selfLevel + 0.6 * assessedLevel).toFixed(2));
  const newConfidence = Math.min(95, 50 + total * 8);

  await prisma.userSkill.upsert({
    where: {
      userId_skillId: {
        userId,
        skillId: validated.skillId
      }
    },
    update: {
      verifiedScore: assessedLevel,
      effectiveScore: newEffectiveScore,
      confidenceLevel: newConfidence,
      lastAssessedAt: new Date()
    },
    create: {
      userId,
      skillId: validated.skillId,
      selfAssessedLevel: selfLevel,
      verifiedScore: assessedLevel,
      effectiveScore: newEffectiveScore,
      confidenceLevel: newConfidence,
      lastAssessedAt: new Date()
    }
  });

  clearSummaryCache();

  res.json({
    attemptId: attempt.id,
    skillId: skill.id,
    skillName: skill.name,
    scorePercentage: Math.round(scorePercentage),
    assessedLevel,
    effectiveScore: newEffectiveScore,
    totalQuestions: total,
    correctQuestions: correctCount,
    evaluatedAnswers: evaluatedAnswers.map((a) => ({
      questionId: a.questionId,
      selectedOptions: a.selectedOptions,
      correctAnswers: a.correctAnswers,
      isCorrect: a.isCorrect,
      explanation: a.explanation
    }))
  });
}

export async function getAssessmentHistory(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;

  const attempts = await prisma.assessmentAttempt.findMany({
    where: { userId },
    include: { skill: true },
    orderBy: { startedAt: 'desc' },
    take: 20
  });

  res.json(
    attempts.map((a) => ({
      id: a.id,
      skillId: a.skillId,
      skillName: a.skill.name,
      score: a.score,
      assessedLevel: a.assessedLevel,
      totalQuestions: a.totalQuestions,
      correctQuestions: a.correctQuestions,
      completedAt: a.completedAt
    }))
  );
}
