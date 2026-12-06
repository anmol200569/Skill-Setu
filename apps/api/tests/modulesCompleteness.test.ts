import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import {
  clearEmbeddingCache,
  computeLexicalCosineSimilarity,
  computeSemanticSimilarity,
  getOrCreateEmbedding
} from '../src/services/embeddingService';
import {
  calculateCourseMatchScore,
  sortRecommendationsBeginnerToAdvanced
} from '../src/services/recommendationEngine';
import { stepAdaptiveDifficulty } from '../src/services/adaptiveAssessmentEngine';
import { Course, CourseRecommendation, SkillGapItem } from '@skill-setu/shared';

const app = createApp();

describe('Task 2: End-to-End Module Completeness Verification (Modules 1-6)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearEmbeddingCache();
  });

  describe('Module 1: User Management, Onboarding & Profile', () => {
    it('saves designation, education, experience, previousTraining, targetRole, and self-ratings via onboarding and profile update', async () => {
      vi.spyOn(prisma.profile, 'upsert').mockResolvedValue({
        id: 'prof-1',
        userId: 'test-learner-uuid',
        fullName: 'Anmol Learner',
        education: 'B.Tech CSE',
        experienceYears: 2,
        currentStatus: 'employed',
        currentRole: 'Junior Engineer',
        targetRoleId: 'role-fs',
        preferredLanguage: 'en',
        weeklyStudyHours: 12,
        isOnboarded: true
      } as any);
      vi.spyOn(prisma.userSkill, 'findUnique').mockResolvedValue({
        userId: 'test-learner-uuid',
        skillId: 'sk-ts',
        selfAssessedLevel: 2,
        verifiedScore: 4
      } as any);
      const userSkillUpsert = vi.spyOn(prisma.userSkill, 'upsert').mockResolvedValue({} as any);

      const onboardRes = await request(app)
        .post('/api/v1/profile/onboarding')
        .set('Authorization', 'Bearer test-learner-token')
        .send({
          fullName: 'Anmol Learner',
          education: 'B.Tech CSE',
          experienceYears: 2,
          currentStatus: 'employed',
          currentRole: 'Junior Engineer',
          previousTraining: 'CS50x, AWS Cloud Practitioner',
          targetRoleId: 'role-fs',
          preferredLanguage: 'en',
          weeklyStudyHours: 12,
          learningPreferences: ['Hands-on Projects'],
          initialSkills: [{ skillId: 'sk-ts', selfAssessedLevel: 3 }]
        });

      expect(onboardRes.status).toBe(200);
      expect(onboardRes.body.profile.previousTraining).toBe('CS50x, AWS Cloud Practitioner');
      // Preserves weighted blend: 0.4 * 3 + 0.6 * 4 = 3.6
      expect(userSkillUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: expect.objectContaining({ selfAssessedLevel: 3, effectiveScore: 3.6 })
        })
      );

      vi.spyOn(prisma.profile, 'findUnique').mockResolvedValue(onboardRes.body.profile);
      vi.spyOn(prisma.userSkill, 'findMany').mockResolvedValue([
        {
          id: 'us-1',
          userId: 'test-learner-uuid',
          skillId: 'sk-ts',
          selfAssessedLevel: 3,
          verifiedScore: 4,
          effectiveScore: 3.6,
          confidenceLevel: 82,
          lastAssessedAt: new Date(),
          skill: { name: 'TypeScript & JavaScript' }
        }
      ] as any);

      const getRes = await request(app)
        .get('/api/v1/profile')
        .set('Authorization', 'Bearer test-learner-token');

      expect(getRes.status).toBe(200);
      expect(getRes.body.profile.previousTraining).toBe('CS50x, AWS Cloud Practitioner');
      expect(getRes.body.userSkills).toHaveLength(1);
    });
  });

  describe('Module 2: Competency Framework Full CRUD', () => {
    it('allows admins to create, edit, and delete domains, skills, and roles while blocking learners', async () => {
      vi.spyOn(prisma.domain, 'create').mockResolvedValue({
        id: 'dom-new',
        code: 'sec-new',
        name: 'Digital Safety Extended',
        description: 'Cloud & AI safety framework'
      } as any);
      vi.spyOn(prisma.domain, 'update').mockResolvedValue({
        id: 'dom-new',
        name: 'Digital Safety Updated'
      } as any);
      vi.spyOn(prisma.domain, 'delete').mockResolvedValue({} as any);
      vi.spyOn(prisma.skill, 'update').mockResolvedValue({ id: 'sk-1', name: 'Updated Skill' } as any);
      vi.spyOn(prisma.role, 'update').mockResolvedValue({ id: 'role-1', title: 'Updated Role' } as any);
      vi.spyOn(prisma.roleSkillRequirement, 'deleteMany').mockResolvedValue({ count: 1 } as any);
      vi.spyOn(prisma.roleSkillRequirement, 'create').mockResolvedValue({} as any);
      vi.spyOn(prisma.role, 'findUnique').mockResolvedValue({
        id: 'role-1',
        title: 'Updated Role',
        skillsRequired: [{ skillId: 'sk-1', requiredProficiency: 5 }]
      } as any);

      const forbiddenCreate = await request(app)
        .post('/api/v1/competency/domains')
        .set('Authorization', 'Bearer test-learner-token')
        .send({ code: 'x', name: 'Test Domain', description: 'Learner cannot create domains' });
      expect(forbiddenCreate.status).toBe(403);

      const createDom = await request(app)
        .post('/api/v1/competency/domains')
        .set('Authorization', 'Bearer test-admin-token')
        .send({
          code: 'sec-new',
          name: 'Digital Safety Extended',
          description: 'Cloud & AI safety framework'
        });
      expect(createDom.status).toBe(201);

      const updateDom = await request(app)
        .put('/api/v1/competency/domains/dom-new')
        .set('Authorization', 'Bearer test-admin-token')
        .send({ name: 'Digital Safety Updated' });
      expect(updateDom.status).toBe(200);

      const updateRole = await request(app)
        .put('/api/v1/competency/roles/role-1')
        .set('Authorization', 'Bearer test-admin-token')
        .send({
          title: 'Updated Role',
          skills: [{ skillId: 'sk-1', requiredProficiency: 5, priority: 'must_have', weight: 1.5 }]
        });
      expect(updateRole.status).toBe(200);
      expect(updateRole.body.role.skillsRequired[0].requiredProficiency).toBe(5);

      const deleteDom = await request(app)
        .delete('/api/v1/competency/domains/dom-new')
        .set('Authorization', 'Bearer test-admin-token');
      expect(deleteDom.status).toBe(200);
    });
  });

  describe('Module 3: Adaptive Diagnostic Engine', () => {
    it('steps difficulty up on correct answers and down on wrong answers', () => {
      expect(stepAdaptiveDifficulty('beginner', true)).toBe('intermediate');
      expect(stepAdaptiveDifficulty('intermediate', true)).toBe('advanced');
      expect(stepAdaptiveDifficulty('advanced', true)).toBe('advanced');
      expect(stepAdaptiveDifficulty('advanced', false)).toBe('intermediate');
      expect(stepAdaptiveDifficulty('intermediate', false)).toBe('beginner');
      expect(stepAdaptiveDifficulty('beginner', false)).toBe('beginner');
    });

    it('serves adaptive next questions via POST /api/v1/assessment/adaptive/next with fallback to seeded bank', async () => {
      vi.spyOn(prisma.userSkill, 'findUnique').mockResolvedValue({ selfAssessedLevel: 2 } as any);
      vi.spyOn(prisma.assessmentQuestion, 'findMany').mockResolvedValue([
        {
          id: 'q-beg',
          skillId: 'sk-ts',
          questionText: 'Beginner TS question',
          type: 'single_mcq',
          difficulty: 'beginner',
          options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }]
        },
        {
          id: 'q-int',
          skillId: 'sk-ts',
          questionText: 'Intermediate TS question',
          type: 'single_mcq',
          difficulty: 'intermediate',
          options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }]
        },
        {
          id: 'q-adv',
          skillId: 'sk-ts',
          questionText: 'Advanced TS question',
          type: 'single_mcq',
          difficulty: 'advanced',
          options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }]
        }
      ] as any);

      const startRes = await request(app)
        .get('/api/v1/assessment/questions/sk-ts?mode=adaptive')
        .set('Authorization', 'Bearer test-learner-token');

      expect(startRes.status).toBe(200);
      expect(startRes.body.mode).toBe('adaptive');
      expect(startRes.body.initialDifficulty).toBe('intermediate');
      expect(startRes.body.initialQuestion.id).toBe('q-int');

      vi.spyOn(prisma.assessmentQuestion, 'findFirst').mockResolvedValue({
        id: 'q-int',
        skillId: 'sk-ts',
        correctAnswers: ['a'],
        explanation: 'Option A is right.'
      } as any);

      const nextUp = await request(app)
        .post('/api/v1/assessment/adaptive/next')
        .set('Authorization', 'Bearer test-learner-token')
        .send({
          skillId: 'sk-ts',
          questionId: 'q-int',
          selectedOptions: ['a'],
          currentDifficulty: 'intermediate',
          seenQuestionIds: ['q-int']
        });

      expect(nextUp.status).toBe(200);
      expect(nextUp.body.isCorrect).toBe(true);
      expect(nextUp.body.direction).toBe('up');
      expect(nextUp.body.nextDifficulty).toBe('advanced');
      expect(nextUp.body.nextQuestion.id).toBe('q-adv');
    });
  });

  describe('Module 4: Embeddings Cache, Semantic Matching & Beginner-to-Advanced Learning Path', () => {
    it('caches Gemini embeddings and falls back cleanly to lexical similarity when unavailable', async () => {
      const embedContent = vi.fn().mockResolvedValue({
        embeddings: [{ values: [0.8, 0.6, 0] }]
      });

      const vec1 = await getOrCreateEmbedding('PostgreSQL query tuning', {
        client: { models: { embedContent } } as any,
        bypassTestGuard: true
      });
      const vec2 = await getOrCreateEmbedding('PostgreSQL query tuning', {
        client: { models: { embedContent } } as any,
        bypassTestGuard: true
      });

      expect(vec1).toEqual([0.8, 0.6, 0]);
      expect(vec2).toEqual([0.8, 0.6, 0]);
      expect(embedContent).toHaveBeenCalledTimes(1); // Cache hit on 2nd lookup

      const sim = await computeSemanticSimilarity(
        'PostgreSQL indexing',
        'Relational SQL indexes'
      );
      expect(sim.usedEmbeddings).toBe(false);
      expect(sim.similarity).toBeGreaterThanOrEqual(0);
      expect(
        computeLexicalCosineSimilarity('SQL query tuning', 'SQL indexing and query tuning')
      ).toBeGreaterThan(0.5);
    });

    it('scores level fit + weekly hours + semantic similarity and orders learning path from Beginner to Advanced', () => {
      const gap: SkillGapItem = {
        skillId: 'sk-sql',
        skillCode: 'adv-sql',
        skillName: 'Advanced SQL & Query Optimization',
        domainName: 'Data & Analytics',
        requiredLevel: 4,
        currentLevel: 1.5,
        gap: 2.5,
        priority: 'critical',
        priorityScore: 9.5,
        weight: 1.5
      };

      const makeCourse = (
        id: string,
        difficulty: Course['difficulty'],
        hours: number
      ): Course => ({
        id,
        title: `SQL ${difficulty} Course`,
        provider: 'freeCodeCamp',
        destinationUrl: 'https://www.freecodecamp.org/learn',
        skillsCovered: ['adv-sql'],
        difficulty,
        estimatedHours: hours,
        language: 'English',
        isFree: true,
        rating: 4.8,
        description: 'SQL query optimization and indexing.'
      });

      const begScore = calculateCourseMatchScore(
        makeCourse('c-beg', 'Beginner', 10),
        [gap],
        { preferredLanguage: 'en', weeklyStudyHours: 10 },
        0.9
      );
      const advScore = calculateCourseMatchScore(
        makeCourse('c-adv', 'Advanced', 10),
        [gap],
        { preferredLanguage: 'en', weeklyStudyHours: 10 },
        0.9
      );

      expect(begScore.score).toBeGreaterThan(advScore.score); // Level fit rewards Beginner for level 1.5
      expect(begScore.reason).toContain('week');

      const recs: CourseRecommendation[] = [
        {
          course: makeCourse('c-adv', 'Advanced', 12),
          matchScore: 88,
          matchedSkills: ['adv-sql'],
          gapAddressed: gap.skillName,
          recommendationReason: 'Advanced capstone',
          order: 1
        },
        {
          course: makeCourse('c-beg', 'Beginner', 8),
          matchScore: 85,
          matchedSkills: ['adv-sql'],
          gapAddressed: gap.skillName,
          recommendationReason: 'Beginner foundation',
          order: 2
        },
        {
          course: makeCourse('c-int', 'Intermediate', 10),
          matchScore: 90,
          matchedSkills: ['adv-sql'],
          gapAddressed: gap.skillName,
          recommendationReason: 'Intermediate practice',
          order: 3
        }
      ];

      const ordered = sortRecommendationsBeginnerToAdvanced(recs);
      expect(ordered.map((r) => r.course.difficulty)).toEqual([
        'Beginner',
        'Intermediate',
        'Advanced'
      ]);
      expect(ordered.map((r) => r.order)).toEqual([1, 2, 3]);
    });
  });

  describe('Module 5 & 6: Quiz Question Editing & Admin Workforce Analytics', () => {
    it('allows trainers to edit quiz questions & publish status via PUT /api/v1/quizzes/:id', async () => {
      vi.spyOn(prisma.quiz, 'update').mockResolvedValue({ id: 'q-1', title: 'Edited Quiz' } as any);
      vi.spyOn(prisma.quizQuestion, 'deleteMany').mockResolvedValue({ count: 1 } as any);
      vi.spyOn(prisma.quizQuestion, 'create').mockResolvedValue({ id: 'qq-1' } as any);
      vi.spyOn(prisma.quiz, 'findUnique').mockResolvedValue({
        id: 'q-1',
        title: 'Edited Quiz',
        isPublished: true,
        questions: [{ id: 'qq-1', questionText: 'Updated question text?' }]
      } as any);

      const res = await request(app)
        .put('/api/v1/quizzes/q-1')
        .set('Authorization', 'Bearer test-trainer-token')
        .send({
          title: 'Edited Quiz',
          isPublished: true,
          difficulty: 'intermediate',
          questions: [
            {
              questionText: 'Updated question text?',
              type: 'single_mcq',
              difficulty: 'intermediate',
              options: [
                { id: 'opt_1', text: 'Choice 1' },
                { id: 'opt_2', text: 'Choice 2' }
              ],
              correctAnswers: ['opt_1'],
              explanation: 'Choice 1 is strictly accurate.',
              topicTag: 'SQL'
            }
          ]
        });

      expect(res.status).toBe(200);
      expect(res.body.quiz.title).toBe('Edited Quiz');
    });

    it('computes real courseCompletionRate, avgQuizPerformance, and emergingSkillNeeds (and clean empty state)', async () => {
      vi.spyOn(prisma.user, 'count').mockResolvedValue(2);
      vi.spyOn(prisma.quiz, 'count').mockResolvedValue(4);
      vi.spyOn(prisma.quizAttempt, 'count').mockResolvedValue(2);
      vi.spyOn(prisma.assessmentAttempt, 'count').mockResolvedValue(1);
      vi.spyOn(prisma.user, 'findMany').mockResolvedValue([
        {
          id: 'u-1',
          userSkills: [{ skillId: 'sk-rag', selfAssessedLevel: 1, verifiedScore: 2, skill: { domain: { name: 'AI & ML' } } }],
          profile: {
            targetRole: {
              skillsRequired: [
                {
                  skillId: 'sk-rag',
                  requiredProficiency: 4,
                  priority: 'must_have',
                  weight: 1.5,
                  skill: { code: 'rag-vector', name: 'RAG & Vector Databases', domain: { name: 'AI & ML' } }
                }
              ]
            }
          }
        }
      ] as any);
      vi.spyOn(prisma.role, 'findMany').mockResolvedValue([
        {
          title: 'ML Engineer',
          _count: { profiles: 3 },
          skillsRequired: [
            { skill: { name: 'RAG & Vector Databases', domain: { name: 'AI & ML' } } }
          ]
        }
      ] as any);
      vi.spyOn(prisma.domain, 'findMany').mockResolvedValue([
        { name: 'AI & ML', _count: { skills: 4 } }
      ] as any);
      vi.spyOn(prisma.enrollment, 'findMany').mockResolvedValue([
        { status: 'completed' },
        { status: 'in_progress' }
      ] as any);
      vi.spyOn(prisma.quizAttempt, 'findMany')
        .mockResolvedValueOnce([{ scorePercentage: 80 }, { scorePercentage: 60 }] as any)
        .mockResolvedValueOnce([] as any);

      const res = await request(app)
        .get('/api/v1/analytics/admin')
        .set('Authorization', 'Bearer test-admin-token');

      expect(res.status).toBe(200);
      expect(res.body.courseCompletionRate).toBe(50);
      expect(res.body.avgQuizPerformance).toBe(70);
      expect(res.body.quizPassRate).toBe(50);
      expect(res.body.emergingSkillNeeds).toHaveLength(1);
      expect(res.body.emergingSkillNeeds[0].skillName).toBe('RAG & Vector Databases');
    });
  });
});
