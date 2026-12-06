import { prisma } from '../lib/prisma';
import { Course, CourseRecommendation, LearningPath, SkillGapItem } from '@skill-setu/shared';
import {
  computeLexicalCosineSimilarity,
  computeSemanticSimilarity
} from './embeddingService';

export interface RecommendationPreferences {
  preferredLanguage?: 'en' | 'hi';
  weeklyStudyHours?: number;
  freeOnly?: boolean;
}

const DIFFICULTY_STEP_ORDER: Record<string, number> = {
  Beginner: 1,
  'All Levels': 2,
  Intermediate: 3,
  Advanced: 4
};

function computeLevelFitScore(courseDifficulty: string, currentLevel: number): {
  points: number;
  fitLabel: string;
} {
  if (courseDifficulty === 'All Levels') {
    return { points: 12, fitLabel: 'accessible at all proficiency levels' };
  }
  if (courseDifficulty === 'Beginner') {
    if (currentLevel <= 2.4) return { points: 15, fitLabel: 'ideal Beginner entry fit' };
    if (currentLevel <= 3.3) return { points: 9, fitLabel: 'good refresher foundation' };
    return { points: 4, fitLabel: 'introductory scope' };
  }
  if (courseDifficulty === 'Intermediate') {
    if (currentLevel >= 1.8 && currentLevel <= 3.7) {
      return { points: 15, fitLabel: 'well-matched Intermediate level fit' };
    }
    if (currentLevel < 1.8) return { points: 8, fitLabel: 'step-up Intermediate challenge' };
    return { points: 9, fitLabel: 'solid Intermediate consolidation' };
  }
  // Advanced
  if (currentLevel >= 3.0) return { points: 15, fitLabel: 'strong Advanced mastery fit' };
  if (currentLevel >= 2.2) return { points: 8, fitLabel: 'stretch Advanced topic' };
  return { points: 2, fitLabel: 'advanced capstone (take after basics)' };
}

export function calculateCourseMatchScore(
  course: Course,
  topGaps: SkillGapItem[],
  preferences?: RecommendationPreferences,
  precomputedSemanticSimilarity?: number
): { score: number; matchedGap: SkillGapItem | null; reason: string; semanticScore: number } {
  let score = 0;
  let primaryMatchedGap: SkillGapItem | null = null;
  const courseSkills = (course.skillsCovered || []).map((s) => s.toLowerCase());

  // 1. Direct skill match & gap size weight (up to 45 pts)
  for (let i = 0; i < topGaps.length; i++) {
    const gap = topGaps[i];
    const skillNameLower = gap.skillName.toLowerCase();
    const skillIdLower = gap.skillId.toLowerCase();
    const skillCodeLower = (gap.skillCode || '').toLowerCase();

    const isMatch = courseSkills.some(
      (cs) =>
        (skillCodeLower && cs === skillCodeLower) ||
        cs === skillIdLower ||
        cs === skillNameLower ||
        skillNameLower.includes(cs) ||
        cs.includes(skillNameLower)
    );

    if (isMatch) {
      if (!primaryMatchedGap) {
        primaryMatchedGap = gap;
        const basePriority =
          gap.priority === 'critical' ? 35 : gap.priority === 'high' ? 28 : 20;
        const gapSizeBoost = Math.min(12, Math.round(Math.max(0.5, gap.gap) * 4));
        score += basePriority + gapSizeBoost;
      } else {
        score += 10; // Additional gap addressed
      }
    }
  }

  // 2. Semantic similarity score (up to 20 pts; uses Gemini embedding similarity when provided, else lexical fallback)
  const targetGapForSemantics = primaryMatchedGap || topGaps[0];
  let semanticSim = precomputedSemanticSimilarity;
  if (semanticSim === undefined) {
    if (targetGapForSemantics) {
      const gapText = `${targetGapForSemantics.skillName} ${targetGapForSemantics.domainName}`;
      const courseText = `${course.title} ${course.description} ${(course.skillsCovered || []).join(' ')}`;
      semanticSim = computeLexicalCosineSimilarity(gapText, courseText);
    } else {
      semanticSim = 0;
    }
  }
  const semanticPoints = Math.round(Math.max(0, Math.min(1, semanticSim)) * 20);
  score += semanticPoints;

  // 3. Level fit score (up to 15 pts)
  const levelBaseline = primaryMatchedGap?.currentLevel ?? 2.0;
  const levelFit = computeLevelFitScore(course.difficulty, levelBaseline);
  score += levelFit.points;

  // 4. Learner preferences: language, cost, weekly study hours & quality (up to 20 pts)
  if (preferences?.preferredLanguage) {
    const courseLang = (course.language || '').toLowerCase();
    const prefLang = preferences.preferredLanguage.toLowerCase();
    if (
      (prefLang === 'hi' && (courseLang.includes('hindi') || courseLang.includes('bilingual'))) ||
      (prefLang === 'en' && (courseLang.includes('english') || courseLang.includes('bilingual')))
    ) {
      score += 6;
    }
  } else {
    score += 4;
  }

  if (course.isFree) {
    score += preferences?.freeOnly ? 8 : 5;
  }

  if (course.rating && course.rating >= 4.7) {
    score += 5;
  }

  const weeklyHours = Math.max(1, preferences?.weeklyStudyHours || 10);
  const weeksToFinish = Math.max(1, Math.ceil(course.estimatedHours / weeklyHours));
  if (course.estimatedHours <= weeklyHours * 4) {
    score += 4;
  } else {
    score += 1;
  }

  const normalizedScore = Math.min(100, Math.max(10, score));

  const paceNote =
    weeksToFinish === 1
      ? `completable within ~1 week at ${weeklyHours} hrs/wk`
      : `~${weeksToFinish} weeks at ${weeklyHours} hrs/wk`;

  const reason = primaryMatchedGap
    ? `Bridges your ${primaryMatchedGap.priority} skill gap in ${primaryMatchedGap.skillName} (${primaryMatchedGap.currentLevel}/5 -> ${primaryMatchedGap.requiredLevel}/5), offers an ${levelFit.fitLabel}, and is ${paceNote}.`
    : `Builds relevant ${course.difficulty} competency from ${course.provider} (${paceNote}).`;

  return {
    score: normalizedScore,
    matchedGap: primaryMatchedGap,
    reason,
    semanticScore: Number(semanticSim.toFixed(2))
  };
}

export async function getPersonalizedRecommendations(
  userId: string,
  gaps: SkillGapItem[],
  limit: number = 6
): Promise<CourseRecommendation[]> {
  const [profile, allCourses] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.course.findMany({
      include: {
        courseSkills: {
          include: { skill: true }
        }
      }
    })
  ]);

  const formattedCourses: Course[] = allCourses.map((c) => {
    const rawCodes = Array.isArray(c.skillsCovered) ? (c.skillsCovered as string[]) : [];
    const joinedCodes = (c.courseSkills || []).map((cs) => cs.skill.code);
    const normalizedSkillCodes = Array.from(
      new Set([...rawCodes, ...joinedCodes].map((code) => String(code).trim()).filter(Boolean))
    );

    return {
      id: c.id,
      title: c.title,
      provider: c.provider,
      destinationUrl: c.destinationUrl,
      skillsCovered: normalizedSkillCodes,
      difficulty: c.difficulty as any,
      estimatedHours: c.estimatedHours,
      language: c.language as any,
      isFree: c.isFree,
      rating: c.rating,
      ratingSource: c.ratingSource,
      description: c.description,
      thumbnailUrl: c.thumbnailUrl ?? undefined
    };
  });

  const gapQueryText = gaps
    .slice(0, 4)
    .map((g) => `${g.skillName} (${g.domainName})`)
    .join(', ');

  const preferences: RecommendationPreferences = {
    preferredLanguage: (profile?.preferredLanguage as any) || 'en',
    weeklyStudyHours: profile?.weeklyStudyHours || 10
  };

  // Evaluate semantic similarity (cached Gemini embeddings with deterministic fallback) for candidate courses
  const scoredCourses = await Promise.all(
    formattedCourses.map(async (course) => {
      let semanticSim: number | undefined;
      if (gapQueryText) {
        const courseText = `${course.title}. ${course.description} Skills: ${course.skillsCovered.join(', ')}`;
        const sem = await computeSemanticSimilarity(gapQueryText, courseText);
        semanticSim = sem.similarity;
      }

      const result = calculateCourseMatchScore(course, gaps, preferences, semanticSim);
      return { course, ...result };
    })
  );

  const recommendations: CourseRecommendation[] = [];
  for (const item of scoredCourses) {
    if (item.score >= 25) {
      recommendations.push({
        course: item.course,
        matchScore: item.score,
        matchedSkills: item.course.skillsCovered,
        gapAddressed: item.matchedGap ? item.matchedGap.skillName : 'General Competency',
        recommendationReason: item.reason,
        order: 0
      });
    }
  }

  // Sort top candidates by overall matchScore descending
  recommendations.sort((a, b) => b.matchScore - a.matchScore);

  const topRecs = recommendations.slice(0, limit);
  topRecs.forEach((r, idx) => {
    r.order = idx + 1;
  });

  return topRecs;
}

/**
 * Orders learning path courses progressively from Beginner -> All Levels -> Intermediate -> Advanced
 * so learners follow a structured progression sequence.
 */
export function sortRecommendationsBeginnerToAdvanced(
  recs: CourseRecommendation[]
): CourseRecommendation[] {
  return [...recs]
    .sort((a, b) => {
      const rankA = DIFFICULTY_STEP_ORDER[a.course.difficulty] ?? 3;
      const rankB = DIFFICULTY_STEP_ORDER[b.course.difficulty] ?? 3;
      if (rankA !== rankB) return rankA - rankB;
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return a.course.estimatedHours - b.course.estimatedHours;
    })
    .map((rec, idx) => ({ ...rec, order: idx + 1 }));
}

export async function generateLearningPath(
  userId: string,
  targetRoleId: string,
  gaps: SkillGapItem[]
): Promise<LearningPath> {
  const role = await prisma.role.findUnique({
    where: { id: targetRoleId }
  });

  const rawRecommendations = await getPersonalizedRecommendations(userId, gaps, 5);
  const recommendations = sortRecommendationsBeginnerToAdvanced(rawRecommendations);

  let totalEstimatedHours = 0;
  for (const r of recommendations) {
    totalEstimatedHours += r.course.estimatedHours;
  }

  // Upsert Learning Path in DB, preserving existing Enrollment progress
  const enrollments = await prisma.enrollment.findMany({
    where: { userId }
  });
  const enrollmentMap = new Map(enrollments.map((e) => [e.courseId, e]));

  let existingPath = await prisma.learningPath.findFirst({
    where: { userId, targetRoleId },
    include: { items: { include: { course: true } } }
  });

  if (existingPath) {
    await prisma.learningPathItem.deleteMany({
      where: { learningPathId: existingPath.id }
    });
    existingPath = await prisma.learningPath.update({
      where: { id: existingPath.id },
      data: { totalEstimatedHours },
      include: { items: { include: { course: true } } }
    });
  } else {
    existingPath = await prisma.learningPath.create({
      data: {
        userId,
        targetRoleId,
        totalEstimatedHours
      },
      include: { items: { include: { course: true } } }
    });
  }

  // Create learning path items
  const createdItems = [];
  for (let i = 0; i < recommendations.length; i++) {
    const rec = recommendations[i];
    const existingEnr = enrollmentMap.get(rec.course.id);
    const item = await prisma.learningPathItem.create({
      data: {
        learningPathId: existingPath.id,
        courseId: rec.course.id,
        stepOrder: i + 1,
        reason: rec.recommendationReason,
        status: (existingEnr?.status || 'not_started') as any
      },
      include: { course: true }
    });
    createdItems.push(item);
  }

  return {
    id: existingPath.id,
    userId,
    targetRoleTitle: role?.title || 'Target Role',
    totalEstimatedHours,
    courses: createdItems.map((item) => {
      const enr = enrollmentMap.get(item.courseId);
      return {
        step: item.stepOrder,
        courseId: item.courseId,
        course: {
          id: item.course.id,
          title: item.course.title,
          provider: item.course.provider,
          destinationUrl: item.course.destinationUrl,
          skillsCovered: item.course.skillsCovered as string[],
          difficulty: item.course.difficulty as any,
          estimatedHours: item.course.estimatedHours,
          language: item.course.language as any,
          isFree: item.course.isFree,
          rating: item.course.rating,
          ratingSource: item.course.ratingSource,
          description: item.course.description
        },
        status: (enr?.status || item.status) as any,
        progressPercent: enr?.progressPercent ?? (item.status === 'completed' ? 100 : 0),
        reason: item.reason
      };
    }),
    createdAt: existingPath.createdAt.toISOString(),
    updatedAt: new Date().toISOString()
  };
}
