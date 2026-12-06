import { describe, it, expect } from 'vitest';
import { curatedCoursesData, domainsData, rolesData, diagnosticQuestionsData } from '../prisma/seedData';
import { buildPracticeQuizSeeds } from '../prisma/seed-quizzes';

describe('Curated Course Catalog Validation', () => {
  const allowedProviders = new Set([
    'Microsoft Learn',
    'Google Cloud Skills Boost',
    'freeCodeCamp',
    'NPTEL',
    'CS50'
  ]);

  it('contains at least 50 curated courses', () => {
    expect(curatedCoursesData.length).toBeGreaterThanOrEqual(50);
  });

  it('uses ONLY the 5 allowed providers', () => {
    for (const course of curatedCoursesData) {
      expect(
        allowedProviders.has(course.provider),
        `Course "${course.title}" has unauthorized provider: "${course.provider}"`
      ).toBe(true);
    }
  });

  it('has valid structure and metadata for every course', () => {
    for (const course of curatedCoursesData) {
      expect(course.title.trim().length).toBeGreaterThan(0);
      expect(course.destinationUrl).toMatch(/^https:\/\/.+/);
      expect(course.estimatedHours).toBeGreaterThan(0);
      expect(course.skillsCovered.length).toBeGreaterThan(0);
      expect(['Beginner', 'Intermediate', 'Advanced', 'All Levels']).toContain(course.difficulty);
      expect(typeof course.isFree).toBe('boolean');
      expect(course.description.trim().length).toBeGreaterThan(10);
    }
  });

  it('all course skills exist in domainsData', () => {
    const validSkillCodes = new Set<string>();
    for (const domain of domainsData) {
      for (const skill of domain.skills) {
        validSkillCodes.add(skill.code);
      }
    }

    for (const course of curatedCoursesData) {
      for (const skillCode of course.skillsCovered) {
        expect(
          validSkillCodes.has(skillCode),
          `Course "${course.title}" references unknown skillCode: "${skillCode}"`
        ).toBe(true);
      }
    }
  });

  it('covers all 7 skill domains', () => {
    for (const domain of domainsData) {
      const domainSkillCodes = new Set(domain.skills.map((s) => s.code));
      const matchingCourses = curatedCoursesData.filter((c) =>
        c.skillsCovered.some((code) => domainSkillCodes.has(code))
      );
      expect(
        matchingCourses.length,
        `Domain "${domain.name}" (${domain.code}) must have at least one course`
      ).toBeGreaterThan(0);
    }
  });

  it('covers all 6 career roles', () => {
    for (const role of rolesData) {
      const requiredSkillCodes = new Set(role.requirements.map((r) => r.skillCode));
      const matchingCourses = curatedCoursesData.filter((c) =>
        c.skillsCovered.some((code) => requiredSkillCodes.has(code))
      );
      expect(
        matchingCourses.length,
        `Career role "${role.title}" (${role.code}) must have at least one course`
      ).toBeGreaterThan(0);
    }
  });

  it('generates strictly unique deterministic course IDs with zero collisions', () => {
    const ids = new Set<string>();
    for (const course of curatedCoursesData) {
      const courseId = course.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 50);

      expect(ids.has(courseId), `Duplicate course ID detected: "${courseId}" for course "${course.title}"`).toBe(false);
      ids.add(courseId);
    }
    expect(ids.size).toBe(curatedCoursesData.length);
  });

  it('covers every single one of the 27 skills with at least 1 curated course', () => {
    const allSkills = domainsData.flatMap((d) => d.skills);
    expect(allSkills.length).toBe(27);
    for (const skill of allSkills) {
      const matching = curatedCoursesData.filter((c) => c.skillsCovered.includes(skill.code));
      expect(
        matching.length,
        `Skill "${skill.code}" (${skill.name}) has no curated courses`
      ).toBeGreaterThan(0);
    }
  });

  it('provides at least 5 diagnostic questions for every skill', () => {
    const allSkills = domainsData.flatMap((d) => d.skills);
    for (const skill of allSkills) {
      const count = diagnosticQuestionsData.filter((q) => q.skillCode === skill.code).length;
      expect(
        count,
        `Skill "${skill.code}" (${skill.name}) has only ${count} diagnostic questions (minimum 5)`
      ).toBeGreaterThanOrEqual(5);
    }
  });

  it('generates practice quizzes covering all 27 skills', () => {
    const quizzes = buildPracticeQuizSeeds();
    const allSkillCodes = new Set(domainsData.flatMap((d) => d.skills.map((s) => s.code)));
    expect(quizzes.length).toBe(allSkillCodes.size);
    for (const code of allSkillCodes) {
      expect(quizzes.some((q) => q.skillCode === code)).toBe(true);
    }
  });
});
