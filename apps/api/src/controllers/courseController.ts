import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { analyzeLearnerSkillGaps } from '../services/gapAnalysisEngine';
import { getPersonalizedRecommendations } from '../services/recommendationEngine';
import { AppError } from '../middleware/error';

const coursePayloadSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  provider: z.string().trim().min(2, 'Provider is required').max(100),
  destinationUrl: z.string().url('Destination URL must be a valid https:// or http:// URL'),
  skillsCovered: z.array(z.string().trim().min(1)).default([]),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced', 'All Levels']).default('Beginner'),
  estimatedHours: z.coerce.number().int().min(1).max(500).default(10),
  language: z.enum(['English', 'Hindi', 'Bilingual']).default('English'),
  isFree: z.boolean().default(true),
  rating: z.number().min(0).max(5).nullable().optional(),
  ratingSource: z.string().nullable().optional(),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').default('')
});

export async function listCourses(req: Request, res: Response): Promise<void> {
  const {
    search,
    difficulty,
    language,
    isFree,
    provider,
    page = '1',
    limit = '20'
  } = req.query;

  const pageNum = parseInt(page as string, 10) || 1;
  const limitNum = parseInt(limit as string, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const whereClause: any = {};

  if (search) {
    const s = String(search);
    whereClause.OR = [
      { title: { contains: s, mode: 'insensitive' } },
      { description: { contains: s, mode: 'insensitive' } },
      { provider: { contains: s, mode: 'insensitive' } },
      {
        courseSkills: {
          some: {
            skill: {
              OR: [
                { name: { contains: s, mode: 'insensitive' } },
                { code: { contains: s, mode: 'insensitive' } }
              ]
            }
          }
        }
      }
    ];
  }

  if (difficulty) {
    whereClause.difficulty = String(difficulty);
  }

  if (language) {
    whereClause.language = String(language);
  }

  if (isFree !== undefined) {
    whereClause.isFree = isFree === 'true';
  }

  if (provider) {
    whereClause.provider = String(provider);
  }

  const [total, courses] = await Promise.all([
    prisma.course.count({ where: whereClause }),
    prisma.course.findMany({
      where: whereClause,
      skip,
      take: limitNum,
      orderBy: { rating: 'desc' }
    })
  ]);

  res.json({
    data: courses,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  });
}

export async function getCourseById(req: Request, res: Response): Promise<void> {
  const { id } = req.params;

  const course = await prisma.course.findUnique({
    where: { id },
    include: {
      courseSkills: {
        include: { skill: true }
      }
    }
  });

  if (!course) {
    res.status(404).json({ error: 'NotFound', message: 'Course not found' });
    return;
  }

  res.json(course);
}

export async function getRecommendedCourses(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const limit = parseInt((req.query.limit as string) || '6', 10);
  const roleId = (req.query.roleId as string) || undefined;

  try {
    const gapResult = await analyzeLearnerSkillGaps(userId, roleId);
    const recommendations = await getPersonalizedRecommendations(userId, gapResult.gaps, limit);
    res.json({
      targetRoleId: gapResult.targetRoleId,
      targetRoleTitle: gapResult.targetRoleTitle,
      readinessScore: gapResult.overallReadinessScore,
      recommendations
    });
  } catch (err: any) {
    res.status(500).json({ error: 'RecommendationError', message: err.message });
  }
}

// ---------------- Admin Course Management ----------------

async function syncCourseSkills(courseId: string, skillsCovered: string[]): Promise<void> {
  if (!skillsCovered || skillsCovered.length === 0) return;
  const matchedSkills = await prisma.skill.findMany({
    where: {
      OR: [{ code: { in: skillsCovered } }, { id: { in: skillsCovered } }]
    }
  });
  await prisma.courseSkill.deleteMany({ where: { courseId } });
  for (const sk of matchedSkills) {
    await prisma.courseSkill.upsert({
      where: { courseId_skillId: { courseId, skillId: sk.id } },
      update: {},
      create: { courseId, skillId: sk.id }
    });
  }
}

export async function createCourse(req: Request, res: Response): Promise<void> {
  const validated = coursePayloadSchema.parse(req.body);
  const baseId = validated.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 42);
  const id = `${baseId || 'course'}-${Date.now().toString(36)}`;

  const course = await prisma.course.create({
    data: {
      id,
      title: validated.title,
      provider: validated.provider,
      destinationUrl: validated.destinationUrl,
      skillsCovered: validated.skillsCovered,
      difficulty: validated.difficulty,
      estimatedHours: validated.estimatedHours,
      language: validated.language,
      isFree: validated.isFree,
      rating: validated.rating ?? null,
      ratingSource: validated.ratingSource ?? null,
      description: validated.description
    }
  });

  await syncCourseSkills(course.id, validated.skillsCovered);

  res.status(201).json(course);
}

export async function updateCourse(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const validated = coursePayloadSchema.partial().parse(req.body);

  const course = await prisma.course.update({
    where: { id },
    data: validated
  });

  if (validated.skillsCovered) {
    await syncCourseSkills(course.id, validated.skillsCovered);
  }

  res.json(course);
}

export async function deleteCourse(req: Request, res: Response): Promise<void> {
  const { id } = req.params;
  const existing = await prisma.course.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('Course not found', 404, 'NotFound');
  }
  await prisma.course.delete({ where: { id } });
  res.json({ message: 'Course deleted successfully' });
}
