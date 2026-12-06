import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('Learning Path Course Insertion & Progress', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('inserts a new LearningPathItem when adding a course not yet in the learning path', async () => {
    const courseSpy = vi.spyOn(prisma.course, 'findUnique').mockResolvedValueOnce({
      id: 'course-extra',
      title: 'Extra Course',
      provider: 'CS50',
      destinationUrl: 'https://cs50.harvard.edu',
      skillsCovered: ['python'],
      difficulty: 'Beginner',
      estimatedHours: 12,
      language: 'English',
      isFree: true,
      rating: 4.9,
      ratingSource: 'CS50',
      description: 'Extra course',
      thumbnailUrl: null,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    const enrollUpsertSpy = vi.spyOn(prisma.enrollment, 'upsert').mockResolvedValueOnce({
      id: 'enr-1',
      userId: 'test-learner-uuid',
      courseId: 'course-extra',
      status: 'in_progress',
      progressPercent: 10,
      enrolledAt: new Date(),
      completedAt: null
    });

    const initialPath = {
      id: 'lp-1',
      userId: 'test-learner-uuid',
      targetRoleId: 'role-1',
      totalEstimatedHours: 20,
      createdAt: new Date(),
      updatedAt: new Date(),
      targetRole: { id: 'role-1', title: 'Full-Stack Developer' },
      items: [
        {
          id: 'item-1',
          learningPathId: 'lp-1',
          courseId: 'course-1',
          stepOrder: 1,
          reason: 'Recommended',
          status: 'not_started',
          course: { id: 'course-1', title: 'Base Course', estimatedHours: 20 }
        }
      ]
    };

    const updatedPathFromDb = {
      ...initialPath,
      totalEstimatedHours: 32,
      items: [
        ...initialPath.items,
        {
          id: 'item-2',
          learningPathId: 'lp-1',
          courseId: 'course-extra',
          stepOrder: 2,
          reason: 'Added from Curated Course Catalogue',
          status: 'in_progress',
          course: { id: 'course-extra', title: 'Extra Course', estimatedHours: 12 }
        }
      ]
    };

    vi.spyOn(prisma.learningPath, 'findFirst')
      .mockResolvedValueOnce(initialPath as any)
      .mockResolvedValueOnce(updatedPathFromDb as any);

    const itemCreateSpy = vi.spyOn(prisma.learningPathItem, 'create').mockResolvedValueOnce({
      id: 'item-2',
      learningPathId: 'lp-1',
      courseId: 'course-extra',
      stepOrder: 2,
      reason: 'Added from Curated Course Catalogue',
      status: 'in_progress'
    } as any);

    vi.spyOn(prisma.learningPathItem, 'findMany').mockResolvedValueOnce([
      { course: { estimatedHours: 20 } },
      { course: { estimatedHours: 12 } }
    ] as any);

    const pathUpdateSpy = vi.spyOn(prisma.learningPath, 'update').mockResolvedValueOnce({} as any);
    vi.spyOn(prisma.enrollment, 'findMany').mockResolvedValueOnce([
      { courseId: 'course-extra', status: 'in_progress', progressPercent: 10 }
    ] as any);

    const res = await request(app)
      .post('/api/v1/learning-paths/progress')
      .set('Authorization', 'Bearer test-learner-token')
      .send({
        courseId: 'course-extra',
        status: 'in_progress',
        progressPercent: 10
      });

    expect(res.status).toBe(200);
    expect(courseSpy).toHaveBeenCalledWith({ where: { id: 'course-extra' } });
    expect(enrollUpsertSpy).toHaveBeenCalledTimes(1);
    expect(itemCreateSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          learningPathId: 'lp-1',
          courseId: 'course-extra',
          stepOrder: 2,
          status: 'in_progress'
        })
      })
    );
    expect(pathUpdateSpy).toHaveBeenCalledWith({
      where: { id: 'lp-1' },
      data: { totalEstimatedHours: 32 }
    });
    expect(res.body.learningPath.courses).toHaveLength(2);
    expect(res.body.learningPath.courses[1].courseId).toBe('course-extra');
  });

  it('returns 404 NotFound when attempting to add a nonexistent course', async () => {
    vi.spyOn(prisma.course, 'findUnique').mockResolvedValueOnce(null);

    const res = await request(app)
      .post('/api/v1/learning-paths/progress')
      .set('Authorization', 'Bearer test-learner-token')
      .send({ courseId: 'missing-course', status: 'in_progress' });

    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NotFound');
  });
});
