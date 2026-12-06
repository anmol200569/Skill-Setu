import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import {
  extractTextFromBuffer,
  validateFileMetadata
} from '../services/fileExtractionService';
import {
  generateAndSaveQuiz,
  evaluateQuizAttempt
} from '../services/quizGenerator';
import { generateQuizPdf } from '../services/quizExportService';
import {
  quizGenerateInputSchema,
  submitQuizAttemptSchema,
  updateQuizSchema
} from '@skill-setu/shared';

import { AppError } from '../middleware/error';

export async function uploadStudyMaterial(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const file = req.file;

  if (!file) {
    throw new AppError('No file uploaded', 400, 'BadRequest');
  }

  try {
    validateFileMetadata(file.originalname, file.mimetype, file.size);
  } catch (err: any) {
    throw new AppError(err.message || 'Invalid file', 400, 'UploadError');
  }

  let extractedText: string;
  try {
    extractedText = await extractTextFromBuffer(
      file.buffer,
      file.originalname,
      file.mimetype
    );
  } catch (err: any) {
    throw new AppError(err.message || 'Failed to read document text', 400, 'ExtractionError');
  }

  if (!extractedText || extractedText.length < 10) {
    throw new AppError(
      'Could not extract readable text content from the uploaded document.',
      400,
      'ExtractionError'
    );
  }

  const upload = await prisma.upload.create({
    data: {
      userId,
      originalFilename: file.originalname,
      storedFilename: `${Date.now()}-${file.originalname}`,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      extractedText
    }
  });

  res.json({
    uploadId: upload.id,
    filename: file.originalname,
    sizeBytes: file.size,
    textLength: extractedText.length,
    preview: extractedText.slice(0, 500) + '...',
    extractedText
  });
}

export async function generateQuiz(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const userRole = req.user!.role;
  const validated = quizGenerateInputSchema.parse(req.body);

  const quiz = await generateAndSaveQuiz({
    creatorId: userId,
    creatorRole: userRole,
    title: validated.title,
    topicOrText: validated.topicOrText,
    questionCount: validated.questionCount,
    difficulty: validated.difficulty,
    language: validated.language,
    allowedTypes: validated.allowedTypes,
    sourceType: validated.sourceType,
    sourceFilename: validated.sourceFilename
  });

  res.status(201).json(quiz);
}

export async function listQuizzes(req: Request, res: Response): Promise<void> {
  const { publishedOnly = 'true' } = req.query;

  const whereClause: any = {};
  if (publishedOnly === 'true' && req.user?.role === 'learner') {
    whereClause.isPublished = true;
  }

  const quizzes = await prisma.quiz.findMany({
    where: whereClause,
    include: {
      creator: {
        select: { id: true, email: true, role: true }
      },
      _count: {
        select: { questions: true, attempts: true }
      }
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json(
    quizzes.map((q) => ({
      id: q.id,
      title: q.title,
      description: q.description,
      creatorEmail: q.creator.email,
      sourceType: q.sourceType,
      isPublished: q.isPublished,
      questionCount: q._count.questions,
      attemptCount: q._count.attempts,
      difficulty: q.difficulty,
      language: q.language,
      createdAt: q.createdAt
    }))
  );
}

export async function getQuizById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const userRole = req.user?.role;

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: {
        orderBy: { orderIndex: 'asc' }
      }
    }
  });

  if (!quiz) {
    res.status(404).json({ error: 'NotFound', message: 'Quiz not found' });
    return;
  }

  const isTrainerOrAdmin = userRole === 'admin' || userRole === 'trainer';
  if (!quiz.isPublished && !isTrainerOrAdmin && quiz.creatorId !== req.user!.id) {
    throw new AppError('Quiz not found', 404, 'NotFound');
  }

  res.json({
    ...quiz,
    questions: quiz.questions.map((q) => ({
      id: q.id,
      questionText: q.questionText,
      type: q.type,
      difficulty: q.difficulty,
      options: q.options,
      explanation: isTrainerOrAdmin ? q.explanation : undefined,
      correctAnswers: isTrainerOrAdmin ? q.correctAnswers : undefined,
      topicTag: q.topicTag,
      orderIndex: q.orderIndex
    }))
  });
}

export async function submitQuiz(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const validated = submitQuizAttemptSchema.parse(req.body);

  try {
    const evaluation = await evaluateQuizAttempt({
      quizId: validated.quizId,
      userId,
      timeSpentSeconds: validated.timeSpentSeconds,
      submittedAnswers: validated.answers
    });

    res.json(evaluation);
  } catch (err: any) {
    if (err.message === 'Quiz not found') {
      throw new AppError('Quiz not found', 404, 'NotFound');
    }
    throw new AppError(err.message || 'Failed to submit quiz', 400, 'QuizSubmissionError');
  }
}

export async function exportQuizPdfEndpoint(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { orderIndex: 'asc' } }
    }
  });

  if (!quiz) {
    res.status(404).json({ error: 'NotFound', message: 'Quiz not found' });
    return;
  }

  const pdfBuffer = generateQuizPdf({
    title: quiz.title,
    description: quiz.description,
    difficulty: quiz.difficulty,
    language: quiz.language,
    questions: quiz.questions.map((q) => ({
      questionText: q.questionText,
      type: q.type,
      options: q.options as any,
      correctAnswers: q.correctAnswers as any,
      explanation: q.explanation,
      topicTag: q.topicTag
    }))
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${quiz.title.replace(/[^a-zA-Z0-9]/g, '_')}_quiz.pdf"`
  );
  res.send(pdfBuffer);
}

// ---------------- Admin/Trainer Management ----------------

export async function updateQuiz(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const validated = updateQuizSchema.parse(req.body);

  const quiz = await prisma.quiz.update({
    where: { id },
    data: {
      ...(validated.title ? { title: validated.title } : {}),
      ...(validated.description !== undefined ? { description: validated.description } : {}),
      ...(validated.isPublished !== undefined ? { isPublished: validated.isPublished } : {}),
      ...(validated.difficulty ? { difficulty: validated.difficulty as any } : {}),
      ...(validated.questions ? { questionCount: validated.questions.length } : {})
    }
  });

  if (validated.questions) {
    await prisma.quizQuestion.deleteMany({ where: { quizId: id } });
    for (let idx = 0; idx < validated.questions.length; idx++) {
      const q = validated.questions[idx];
      await prisma.quizQuestion.create({
        data: {
          quizId: id,
          questionText: q.questionText,
          type: q.type as any,
          difficulty: q.difficulty as any,
          options: q.options as any,
          correctAnswers: q.correctAnswers as any,
          explanation: q.explanation,
          topicTag: q.topicTag,
          orderIndex: idx
        }
      });
    }
  }

  const updated = await prisma.quiz.findUnique({
    where: { id },
    include: { questions: { orderBy: { orderIndex: 'asc' } } }
  });

  res.json({ message: 'Quiz updated successfully', quiz: updated || quiz });
}

export async function deleteQuiz(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  await prisma.quiz.delete({ where: { id } });
  res.json({ message: 'Quiz deleted successfully' });
}
