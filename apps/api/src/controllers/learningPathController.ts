import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { analyzeLearnerSkillGaps } from '../services/gapAnalysisEngine';
import { generateLearningPath } from '../services/recommendationEngine';
import { AppError } from '../middleware/error';

const courseProgressSchema = z.object({
  courseId: z.string().min(1, 'Course ID is required'),
  status: z.enum(['not_started', 'in_progress', 'completed']).default('in_progress'),
  progressPercent: z.number().min(0).max(100).optional()
});

async function formatLearningPathResponse(userId: string) {
  const path = await prisma.learningPath.findFirst({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: {
      targetRole: true,
      items: {
        include: { course: true },
        orderBy: { stepOrder: 'asc' }
      }
    }
  });

  if (!path) return null;

  const enrollments = await prisma.enrollment.findMany({
    where: { userId }
  });
  const enrollMap = new Map(enrollments.map((e) => [e.courseId, e]));
  const totalEstimatedHours = path.items.reduce((acc, item) => acc + item.course.estimatedHours, 0);

  return {
    id: path.id,
    userId: path.userId,
    targetRoleTitle: path.targetRole.title,
    totalEstimatedHours,
    courses: path.items.map((item) => {
      const enr = enrollMap.get(item.courseId);
      const status = (enr?.status || item.status) as 'not_started' | 'in_progress' | 'completed';
      return {
        step: item.stepOrder,
        courseId: item.courseId,
        course: item.course,
        status,
        progressPercent: enr?.progressPercent ?? (status === 'completed' ? 100 : status === 'in_progress' ? 50 : 0),
        reason: item.reason
      };
    }),
    createdAt: path.createdAt,
    updatedAt: path.updatedAt
  };
}

export async function getLearnerLearningPath(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;

  const existing = await formatLearningPathResponse(userId);
  if (!existing) {
    const gapResult = await analyzeLearnerSkillGaps(userId);
    const generated = await generateLearningPath(userId, gapResult.targetRoleId, gapResult.gaps);
    res.json(generated);
    return;
  }

  res.json(existing);
}

export async function regenerateLearningPath(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const targetRoleId = (req.body?.targetRoleId as string) || undefined;

  const gapResult = await analyzeLearnerSkillGaps(userId, targetRoleId);
  const newPath = await generateLearningPath(userId, gapResult.targetRoleId, gapResult.gaps);
  res.json(newPath);
}

export async function updateCourseProgress(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const validated = courseProgressSchema.parse(req.body);
  const { courseId, status, progressPercent } = validated;

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) {
    throw new AppError('Course not found', 404, 'NotFound');
  }

  const computedProgress =
    progressPercent !== undefined
      ? progressPercent
      : status === 'completed'
        ? 100
        : status === 'in_progress'
          ? 25
          : 0;

  const enrollment = await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId,
        courseId
      }
    },
    update: {
      status: status as any,
      progressPercent: computedProgress,
      completedAt: status === 'completed' ? new Date() : null
    },
    create: {
      userId,
      courseId,
      status: status as any,
      progressPercent: computedProgress,
      completedAt: status === 'completed' ? new Date() : null
    }
  });

  // Ensure the learner has an active LearningPath, then upsert the LearningPathItem
  let path = await prisma.learningPath.findFirst({
    where: { userId },
    orderBy: { updatedAt: 'desc' },
    include: { items: true }
  });

  if (!path) {
    const gapResult = await analyzeLearnerSkillGaps(userId);
    await generateLearningPath(userId, gapResult.targetRoleId, gapResult.gaps);
    path = await prisma.learningPath.findFirst({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: { items: true }
    });
  }

  if (path) {
    const existingItem = path.items.find((item) => item.courseId === courseId);
    if (existingItem) {
      await prisma.learningPathItem.update({
        where: { id: existingItem.id },
        data: { status: status as any }
      });
    } else {
      const maxStepOrder = path.items.reduce((max, item) => Math.max(max, item.stepOrder), 0);
      await prisma.learningPathItem.create({
        data: {
          learningPathId: path.id,
          courseId,
          stepOrder: maxStepOrder + 1,
          reason: 'Added from Curated Course Catalogue',
          status: status as any
        }
      });

      const updatedItems = await prisma.learningPathItem.findMany({
        where: { learningPathId: path.id },
        include: { course: true }
      });
      const totalEstimatedHours = updatedItems.reduce((sum, i) => sum + i.course.estimatedHours, 0);
      await prisma.learningPath.update({
        where: { id: path.id },
        data: { totalEstimatedHours }
      });
    }
  }

  const updatedPath = await formatLearningPathResponse(userId);

  res.json({
    message: 'Learning path updated',
    enrollment,
    learningPath: updatedPath
  });
}
