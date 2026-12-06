import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { calculateCourseMatchScore } from '../src/services/recommendationEngine';
import { clearSummaryCache } from '../src/services/gapAnalysisEngine';
import { Course, SkillGapItem } from '@skill-setu/shared';
import { curatedCoursesData, domainsData } from '../prisma/seedData';

const app = createApp();

describe('Course Recommendation Scoring Engine', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearSummaryCache();
  });
  const sampleGaps: SkillGapItem[] = [
    {
      skillId: 'ts-js',
      skillName: 'TypeScript & JavaScript',
      domainName: 'Programming & Software Development',
      requiredLevel: 4,
      currentLevel: 2,
      gap: 2,
      priority: 'critical',
      priorityScore: 9,
      weight: 1.5
    },
    {
      skillId: 'sys-design',
      skillName: 'System Design & Scalability',
      domainName: 'Architecture',
      requiredLevel: 3,
      currentLevel: 1.5,
      gap: 1.5,
      priority: 'high',
      priorityScore: 4.5,
      weight: 1.0
    }
  ];

  const sampleCourse: Course = {
    id: 'ts-handbook',
    title: 'TypeScript in 50 Lessons',
    provider: 'freeCodeCamp',
    destinationUrl: 'https://freecodecamp.org/learn',
    skillsCovered: ['ts-js'],
    difficulty: 'Intermediate',
    estimatedHours: 12,
    language: 'English',
    isFree: true,
    rating: 4.8,
    ratingSource: 'freeCodeCamp',
    description: 'Comprehensive guide to TypeScript'
  };

  it('allocates high match score when course bridges critical priority gap', () => {
    const { score, matchedGap, reason } = calculateCourseMatchScore(sampleCourse, sampleGaps, {
      preferredLanguage: 'en',
      weeklyStudyHours: 10
    });

    expect(score).toBeGreaterThanOrEqual(70);
    expect(matchedGap?.skillId).toBe('ts-js');
    expect(reason).toContain('TypeScript & JavaScript');
  });

  it('applies preference boosts for free status and high ratings', () => {
    const freeRated = calculateCourseMatchScore(sampleCourse, sampleGaps);
    const paidCourse: Course = { ...sampleCourse, isFree: false, rating: 4.0 };
    const paidResult = calculateCourseMatchScore(paidCourse, sampleGaps);

    expect(freeRated.score).toBeGreaterThan(paidResult.score);
  });

  it('matches UUID-backed SkillGapItems via canonical skillCode for all 27 seeded skills', () => {
    const allSkills = domainsData.flatMap((d) =>
      d.skills.map((s) => ({ domainName: d.name, ...s }))
    );

    for (let i = 0; i < allSkills.length; i++) {
      const sk = allSkills[i];
      const gapWithUuid: SkillGapItem = {
        skillId: `uuid-db-${i}-${sk.code}`,
        skillCode: sk.code,
        skillName: sk.name,
        domainName: sk.domainName,
        requiredLevel: 4,
        currentLevel: 1,
        gap: 3,
        priority: 'critical',
        priorityScore: 9,
        weight: 1.5
      };

      const matchedCourses = curatedCoursesData.filter((raw) => {
        const course: Course = {
          id: raw.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title: raw.title,
          provider: raw.provider,
          destinationUrl: raw.destinationUrl,
          skillsCovered: raw.skillsCovered,
          difficulty: raw.difficulty as any,
          estimatedHours: raw.estimatedHours,
          language: raw.language as any,
          isFree: raw.isFree,
          rating: raw.rating,
          ratingSource: raw.ratingSource,
          description: raw.description
        };
        const res = calculateCourseMatchScore(course, [gapWithUuid]);
        return res.matchedGap?.skillCode === sk.code;
      });

      expect(
        matchedCourses.length,
        `Expected recommendationEngine to match at least 1 course for skill "${sk.code}" (${sk.name})`
      ).toBeGreaterThan(0);
    }
  });

  it('filters GET /api/v1/courses/recommendations by optional ?roleId query parameter', async () => {
    const roleFindSpy = vi.spyOn(prisma.role, 'findUnique').mockResolvedValueOnce({
      id: 'role-ml-eng',
      code: 'ml-engineer',
      title: 'Machine Learning Engineer',
      description: 'ML systems',
      industryDemand: 'Critical',
      createdAt: new Date(),
      updatedAt: new Date(),
      skillsRequired: [
        {
          id: 'req-1',
          roleId: 'role-ml-eng',
          skillId: 'skill-python-id',
          requiredProficiency: 4,
          priority: 'must_have',
          weight: 1.5,
          skill: {
            id: 'skill-python-id',
            code: 'python',
            name: 'Python Programming',
            description: 'Python',
            category: 'Technical',
            domainId: 'dom-1',
            createdAt: new Date(),
            updatedAt: new Date(),
            domain: { id: 'dom-1', code: 'prog', name: 'Programming', description: 'Prog', icon: null, createdAt: new Date(), updatedAt: new Date() }
          }
        }
      ]
    } as any);

    vi.spyOn(prisma.userSkill, 'findMany').mockResolvedValueOnce([] as any);
    vi.spyOn(prisma.profile, 'findUnique').mockResolvedValueOnce({
      userId: 'test-learner-uuid',
      preferredLanguage: 'en',
      weeklyStudyHours: 10
    } as any);
    vi.spyOn(prisma.course, 'findMany').mockResolvedValueOnce([
      {
        id: 'course-py',
        title: 'CS50 Python',
        provider: 'CS50',
        destinationUrl: 'https://cs50.harvard.edu/python',
        skillsCovered: ['python'],
        difficulty: 'Beginner',
        estimatedHours: 25,
        language: 'English',
        isFree: true,
        rating: 4.9,
        ratingSource: 'CS50',
        description: 'Learn Python',
        thumbnailUrl: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        courseSkills: [{ skill: { code: 'python' } }]
      }
    ] as any);

    const res = await request(app)
      .get('/api/v1/courses/recommendations?roleId=role-ml-eng&limit=4')
      .set('Authorization', 'Bearer test-learner-token');

    expect(res.status).toBe(200);
    expect(roleFindSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'role-ml-eng' }
      })
    );
    expect(res.body.targetRoleId).toBe('role-ml-eng');
    expect(res.body.targetRoleTitle).toBe('Machine Learning Engineer');
    expect(res.body.recommendations.length).toBeGreaterThan(0);
    expect(res.body.recommendations[0].course.id).toBe('course-py');
  });
});
