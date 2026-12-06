import { describe, it, expect, vi } from 'vitest';
import type { PrismaClient } from '@prisma/client';
import { seedDatabase } from '../prisma/seed';
import { seedPracticeQuizzes } from '../prisma/seed-quizzes';
import { curatedCoursesData, domainsData, rolesData, diagnosticQuestionsData } from '../prisma/seedData';

function createInMemoryPrismaMock() {
  const domains = new Map<string, any>();
  const skills = new Map<string, any>();
  const roles = new Map<string, any>();
  const roleReqs = new Map<string, any>();
  const courses = new Map<string, any>();
  const courseSkills = new Map<string, any>();
  const assessmentQuestions: any[] = [];
  const quizzes = new Map<string, any>();
  const quizQuestions: any[] = [];

  // Pre-existing production user, enrollment, learning path, progress, and customized course
  const users = new Map<string, any>([
    [
      'prod-admin-1',
      { id: 'prod-admin-1', email: 'real-admin@company.com', role: 'admin', createdAt: new Date('2026-01-01') }
    ],
    [
      'prod-learner-1',
      { id: 'prod-learner-1', email: 'learner@company.com', role: 'learner', createdAt: new Date('2026-01-02') }
    ]
  ]);

  const enrollments = [{ id: 'enr-1', userId: 'prod-learner-1', courseId: 'typescript-handbook-and-type-challenges', progressPercent: 60 }];
  const learningPaths = [{ id: 'lp-1', userId: 'prod-learner-1', targetRoleId: 'role-1' }];
  const userSkills = [{ id: 'us-1', userId: 'prod-learner-1', skillId: 'skill-1', verifiedScore: 4 }];

  const firstCourse = curatedCoursesData[0];
  const firstCourseId = firstCourse.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);

  courses.set(firstCourseId, {
    id: firstCourseId,
    title: 'CUSTOMIZED ADMIN TITLE',
    provider: firstCourse.provider,
    destinationUrl: firstCourse.destinationUrl,
    skillsCovered: firstCourse.skillsCovered,
    difficulty: 'Advanced',
    estimatedHours: 99,
    language: 'English',
    isFree: false,
    rating: 4.9,
    ratingSource: 'Internal',
    description: 'Admin-edited production course description that must never be overwritten.'
  });
  courseSkills.set(`${firstCourseId}::existing-skill`, {
    id: 'cs-existing',
    courseId: firstCourseId,
    skillId: 'existing-skill'
  });

  const spies = {
    deleteCalls: 0,
    courseUpdateCalls: 0,
    userUpdateCalls: 0
  };

  const trackDelete = () =>
    vi.fn(async () => {
      spies.deleteCalls += 1;
      return {};
    });

  let idSeq = 1;
  const nextId = (prefix: string) => `${prefix}-${idSeq++}`;

  const mock: any = {
    domain: {
      upsert: vi.fn(async ({ where, update, create }: any) => {
        const existing = domains.get(where.code);
        const record = existing ? { ...existing, ...update } : { id: nextId('dom'), ...create };
        domains.set(where.code, record);
        return record;
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    skill: {
      upsert: vi.fn(async ({ where, update, create }: any) => {
        const existing = skills.get(where.code);
        const record = existing ? { ...existing, ...update } : { id: nextId('skill'), ...create };
        skills.set(where.code, record);
        return record;
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    role: {
      upsert: vi.fn(async ({ where, update, create }: any) => {
        const existing = roles.get(where.code);
        const record = existing ? { ...existing, ...update } : { id: nextId('role'), ...create };
        roles.set(where.code, record);
        return record;
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    roleSkillRequirement: {
      upsert: vi.fn(async ({ where, update, create }: any) => {
        const key = `${where.roleId_skillId.roleId}::${where.roleId_skillId.skillId}`;
        const existing = roleReqs.get(key);
        const record = existing ? { ...existing, ...update } : { id: nextId('rsr'), ...create };
        roleReqs.set(key, record);
        return record;
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    course: {
      findFirst: vi.fn(async ({ where }: any) => {
        for (const c of courses.values()) {
          const matchesOr = where?.OR?.some(
            (cond: any) =>
              (cond.id && c.id === cond.id) ||
              (cond.destinationUrl && c.destinationUrl === cond.destinationUrl)
          );
          if (matchesOr) {
            const count = Array.from(courseSkills.values()).filter((cs) => cs.courseId === c.id).length;
            return { ...c, _count: { courseSkills: count } };
          }
        }
        return null;
      }),
      create: vi.fn(async ({ data }: any) => {
        courses.set(data.id, { ...data });
        return courses.get(data.id);
      }),
      update: vi.fn(async () => {
        spies.courseUpdateCalls += 1;
        return {};
      }),
      upsert: vi.fn(async () => {
        spies.courseUpdateCalls += 1;
        return {};
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    courseSkill: {
      upsert: vi.fn(async ({ where, create }: any) => {
        const key = `${where.courseId_skillId.courseId}::${where.courseId_skillId.skillId}`;
        if (!courseSkills.has(key)) {
          courseSkills.set(key, { id: nextId('cs'), ...create });
        }
        return courseSkills.get(key);
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    assessmentQuestion: {
      findFirst: vi.fn(async ({ where }: any) => {
        return (
          assessmentQuestions.find(
            (q) => q.skillId === where.skillId && q.questionText === where.questionText
          ) ?? null
        );
      }),
      create: vi.fn(async ({ data }: any) => {
        const row = { id: nextId('aq'), ...data };
        assessmentQuestions.push(row);
        return row;
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    user: {
      findFirst: vi.fn(async ({ where }: any) => {
        for (const u of users.values()) {
          if (!where?.role || u.role === where.role) return u;
        }
        return null;
      }),
      findUnique: vi.fn(async ({ where }: any) => {
        for (const u of users.values()) {
          if (where.email && u.email === where.email) return u;
          if (where.id && u.id === where.id) return u;
        }
        return null;
      }),
      count: vi.fn(async ({ where }: any) => {
        let total = 0;
        for (const u of users.values()) {
          if (!where?.role || u.role === where.role) total += 1;
        }
        return total;
      }),
      upsert: vi.fn(async ({ where, create }: any) => {
        for (const u of users.values()) {
          if (u.email === where.email) return u;
        }
        const created = { ...create, createdAt: new Date() };
        users.set(created.id, created);
        return created;
      }),
      update: vi.fn(async () => {
        spies.userUpdateCalls += 1;
        return {};
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    quiz: {
      findUnique: vi.fn(async ({ where }: any) => quizzes.get(where.id) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const { questions, ...quizData } = data;
        quizzes.set(quizData.id, quizData);
        for (const q of questions?.create ?? []) {
          quizQuestions.push({ id: nextId('qq'), quizId: quizData.id, ...q });
        }
        return quizData;
      }),
      delete: trackDelete(),
      deleteMany: trackDelete()
    },
    enrollment: { delete: trackDelete(), deleteMany: trackDelete() },
    learningPath: { delete: trackDelete(), deleteMany: trackDelete() },
    learningPathItem: { delete: trackDelete(), deleteMany: trackDelete() },
    userSkill: { delete: trackDelete(), deleteMany: trackDelete() }
  };

  return {
    mock: mock as unknown as PrismaClient,
    spies,
    state: {
      domains,
      skills,
      roles,
      roleReqs,
      courses,
      courseSkills,
      assessmentQuestions,
      quizzes,
      quizQuestions,
      users,
      enrollments,
      learningPaths,
      userSkills,
      firstCourseId
    }
  };
}

describe('Seed Scripts Production Safety & Idempotency', () => {
  it('inserts missing rows cleanly, never deletes/overwrites existing courses or users, and creates zero duplicates across repeated runs', async () => {
    const previousAdminEnv = process.env.INITIAL_ADMIN_EMAIL;
    process.env.INITIAL_ADMIN_EMAIL = 'learner@company.com';

    const { mock, spies, state } = createInMemoryPrismaMock();

    try {
      await seedDatabase(mock);

      const totalSkills = domainsData.reduce((acc, d) => acc + d.skills.length, 0);
      expect(state.domains.size).toBe(domainsData.length);
      expect(state.skills.size).toBe(totalSkills);
      expect(state.roles.size).toBe(rolesData.length);
      expect(state.courses.size).toBe(curatedCoursesData.length);
      expect(state.assessmentQuestions.length).toBe(diagnosticQuestionsData.length);
      expect(state.quizzes.size).toBe(totalSkills);
      expect(state.quizQuestions.length).toBe(totalSkills * 3);

      // Existing customized course & existing user roles were NOT overwritten
      const preservedCourse = state.courses.get(state.firstCourseId);
      expect(preservedCourse.title).toBe('CUSTOMIZED ADMIN TITLE');
      expect(preservedCourse.estimatedHours).toBe(99);
      expect(state.users.get('prod-learner-1')?.role).toBe('learner');
      expect(state.enrollments).toHaveLength(1);
      expect(state.learningPaths).toHaveLength(1);
      expect(state.userSkills).toHaveLength(1);

      expect(spies.deleteCalls).toBe(0);
      expect(spies.courseUpdateCalls).toBe(0);
      expect(spies.userUpdateCalls).toBe(0);

      // Run a second time + standalone seedPracticeQuizzes: zero duplicates
      const snapshot = {
        domains: state.domains.size,
        skills: state.skills.size,
        roles: state.roles.size,
        roleReqs: state.roleReqs.size,
        courses: state.courses.size,
        courseSkills: state.courseSkills.size,
        assessmentQuestions: state.assessmentQuestions.length,
        quizzes: state.quizzes.size,
        quizQuestions: state.quizQuestions.length,
        users: state.users.size
      };

      await seedDatabase(mock);
      await seedPracticeQuizzes(mock);

      expect(state.domains.size).toBe(snapshot.domains);
      expect(state.skills.size).toBe(snapshot.skills);
      expect(state.roles.size).toBe(snapshot.roles);
      expect(state.roleReqs.size).toBe(snapshot.roleReqs);
      expect(state.courses.size).toBe(snapshot.courses);
      expect(state.courseSkills.size).toBe(snapshot.courseSkills);
      expect(state.assessmentQuestions.length).toBe(snapshot.assessmentQuestions);
      expect(state.quizzes.size).toBe(snapshot.quizzes);
      expect(state.quizQuestions.length).toBe(snapshot.quizQuestions);
      expect(state.users.size).toBe(snapshot.users);
      expect(spies.deleteCalls).toBe(0);
      expect(spies.courseUpdateCalls).toBe(0);
      expect(spies.userUpdateCalls).toBe(0);
    } finally {
      if (previousAdminEnv === undefined) {
        delete process.env.INITIAL_ADMIN_EMAIL;
      } else {
        process.env.INITIAL_ADMIN_EMAIL = previousAdminEnv;
      }
    }
  });
});
