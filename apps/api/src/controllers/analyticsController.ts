import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { analyzeLearnerSkillGaps, computeSkillGapMetrics } from '../services/gapAnalysisEngine';
import { getPersonalizedRecommendations } from '../services/recommendationEngine';

export async function getLearnerDashboardStats(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;

  const [profile, gapAnalysis, enrollments, quizAttempts, recentAssessments, totalCoursesAvailable] =
    await Promise.all([
      prisma.profile.findUnique({
        where: { userId },
        include: { targetRole: true }
      }),
      analyzeLearnerSkillGaps(userId),
      prisma.enrollment.findMany({
        where: { userId },
        include: { course: true }
      }),
      prisma.quizAttempt.findMany({
        where: { userId },
        include: { quiz: true },
        orderBy: { submittedAt: 'desc' },
        take: 10
      }),
      prisma.assessmentAttempt.findMany({
        where: { userId },
        include: { skill: true },
        orderBy: { startedAt: 'desc' },
        take: 5
      }),
      prisma.course.count()
    ]);

  // Radar Chart Data: top skills with current vs required
  const radarData = gapAnalysis.gaps.slice(0, 6).map((g) => ({
    skill: g.skillName,
    current: g.currentLevel,
    required: g.requiredLevel
  }));

  if (radarData.length < 5) {
    for (const st of gapAnalysis.strengths.slice(0, 5 - radarData.length)) {
      radarData.push({
        skill: st.skillName,
        current: st.level,
        required: st.level
      });
    }
  }

  const completedCourses = enrollments.filter((e) => e.status === 'completed');
  const inProgressCourses = enrollments.filter((e) => e.status === 'in_progress');

  const totalLearningHours = enrollments.reduce((acc, curr) => {
    if (curr.status === 'completed') return acc + curr.course.estimatedHours;
    if (curr.status === 'in_progress') {
      return acc + Math.round(curr.course.estimatedHours * (curr.progressPercent / 100));
    }
    return acc;
  }, 0);

  const totalQuizzes = quizAttempts.length;
  const avgQuizScore =
    totalQuizzes > 0
      ? Math.round(quizAttempts.reduce((acc, q) => acc + q.scorePercentage, 0) / totalQuizzes)
      : 0;

  const recommendations = await getPersonalizedRecommendations(userId, gapAnalysis.gaps, 4);

  const suggestedNextActions = [];
  if (gapAnalysis.gaps.length > 0) {
    suggestedNextActions.push({
      action: 'Take Diagnostic Assessment',
      title: `Assess your proficiency in ${gapAnalysis.gaps[0].skillName}`,
      description: `Bridge your top ${gapAnalysis.gaps[0].priority} gap to improve readiness for ${gapAnalysis.targetRoleTitle}.`,
      link: `/assessments?skillId=${gapAnalysis.gaps[0].skillId}`
    });
  }
  if (recommendations.length > 0) {
    suggestedNextActions.push({
      action: 'Start Recommended Course',
      title: recommendations[0].course.title,
      description: recommendations[0].recommendationReason,
      link: `/courses/${recommendations[0].course.id}`
    });
  }
  suggestedNextActions.push({
    action: 'Generate AI Study Quiz',
    title: 'Test yourself on recent notes or slides',
    description: 'Upload your lecture PDF or notes to generate a diagnostic quiz.',
    link: '/quizzes/generator'
  });

  res.json({
    profile,
    overallReadiness: gapAnalysis.overallReadinessScore,
    targetRoleId: gapAnalysis.targetRoleId,
    targetRoleTitle: gapAnalysis.targetRoleTitle,
    totalCoursesAvailable,
    completedCoursesCount: completedCourses.length,
    inProgressCoursesCount: inProgressCourses.length,
    totalLearningHours,
    totalQuizzesAttempted: totalQuizzes,
    averageQuizScore: avgQuizScore,
    topGaps: gapAnalysis.gaps.slice(0, 5),
    strengths: gapAnalysis.strengths.slice(0, 5),
    aiExplanation: gapAnalysis.aiSummaryExplanation,
    radarData,
    quizScoreHistory: quizAttempts.map((q) => ({
      id: q.id,
      title: q.quiz.title,
      score: q.scorePercentage,
      date: q.submittedAt
    })),
    recentAssessments: recentAssessments.map((a) => ({
      id: a.id,
      skillName: a.skill.name,
      score: a.score,
      assessedLevel: a.assessedLevel,
      completedAt: a.completedAt
    })),
    recommendedCourses: recommendations,
    suggestedNextActions
  });
}

export async function getAdminAnalytics(req: Request, res: Response): Promise<void> {
  const [
    totalLearners,
    totalQuizzes,
    totalAttempts,
    totalAssessments,
    users,
    roles,
    domains,
    enrollments,
    quizAttemptsForMetrics
  ] = await Promise.all([
    prisma.user.count({ where: { role: 'learner' } }),
    prisma.quiz.count(),
    prisma.quizAttempt.count(),
    prisma.assessmentAttempt.count(),
    prisma.user.findMany({
      where: { role: 'learner' },
      include: {
        profile: {
          include: {
            targetRole: {
              include: {
                skillsRequired: {
                  include: { skill: { include: { domain: true } } }
                }
              }
            }
          }
        },
        userSkills: { include: { skill: { include: { domain: true } } } }
      },
      take: 200
    }),
    prisma.role.findMany({
      include: {
        _count: { select: { profiles: true } },
        skillsRequired: {
          include: { skill: { include: { domain: true } } }
        }
      }
    }),
    prisma.domain.findMany({
      include: { _count: { select: { skills: true } } }
    }),
    Promise.resolve(
      typeof (prisma as any).enrollment?.findMany === 'function'
        ? prisma.enrollment.findMany({ select: { status: true } })
        : []
    ).catch(() => []),
    Promise.resolve(
      typeof (prisma as any).quizAttempt?.findMany === 'function'
        ? prisma.quizAttempt.findMany({
            select: { scorePercentage: true },
            take: 500
          })
        : []
    ).catch(() => [])
  ]);

  const popularRoles = roles
    .map((r) => ({
      roleTitle: r.title,
      learnerCount: r._count.profiles
    }))
    .sort((a, b) => b.learnerCount - a.learnerCount);

  // Track role-level demand per skill for emerging skill needs
  const roleDemandBySkill = new Map<string, { domainName: string; roleDemandCount: number }>();
  for (const role of roles) {
    const roleReqs = (role as any).skillsRequired || [];
    for (const reqItem of roleReqs) {
      const skillName = reqItem.skill?.name;
      const domainName = reqItem.skill?.domain?.name || 'General';
      if (!skillName) continue;
      const prev = roleDemandBySkill.get(skillName) || { domainName, roleDemandCount: 0 };
      roleDemandBySkill.set(skillName, {
        domainName,
        roleDemandCount: prev.roleDemandCount + 1 + Math.min(3, role._count.profiles || 0)
      });
    }
  }

  // Compute real readiness & gaps across learners who have a target role or userSkills
  const skillGapFrequency = new Map<
    string,
    { domainName: string; count: number; totalGap: number }
  >();
  const domainLearnerSets = new Map<string, Set<string>>();
  const readinessScores: number[] = [];

  for (const user of users) {
    if (user.userSkills) {
      for (const us of user.userSkills) {
        const domainName = us.skill.domain?.name;
        if (domainName) {
          if (!domainLearnerSets.has(domainName)) domainLearnerSets.set(domainName, new Set());
          domainLearnerSets.get(domainName)!.add(user.id);
        }
      }
    }

    const targetRole = user.profile?.targetRole;
    if (targetRole && targetRole.skillsRequired.length > 0) {
      const formattedReqs = targetRole.skillsRequired.map((r) => ({
        skillId: r.skillId,
        skillCode: r.skill.code,
        skillName: r.skill.name,
        domainName: r.skill.domain.name,
        requiredProficiency: r.requiredProficiency,
        priority: r.priority as any,
        weight: r.weight
      }));
      const formattedSkills = user.userSkills.map((us) => ({
        skillId: us.skillId,
        selfAssessedLevel: us.selfAssessedLevel,
        verifiedScore: us.verifiedScore
      }));

      const metrics = computeSkillGapMetrics(formattedReqs, formattedSkills);
      readinessScores.push(metrics.overallReadinessScore);

      for (const g of metrics.gaps) {
        const prev = skillGapFrequency.get(g.skillName) || {
          domainName: g.domainName,
          count: 0,
          totalGap: 0
        };
        skillGapFrequency.set(g.skillName, {
          domainName: g.domainName,
          count: prev.count + 1,
          totalGap: prev.totalGap + g.gap
        });
      }
    }
  }

  const commonSkillGaps = Array.from(skillGapFrequency.entries())
    .map(([skillName, data]) => ({
      skillName,
      gapFrequency: data.count,
      avgGap: Number((data.totalGap / (data.count || 1)).toFixed(1))
    }))
    .sort((a, b) => b.gapFrequency - a.gapFrequency)
    .slice(0, 8);

  const emergingSkillNeeds = Array.from(skillGapFrequency.entries())
    .map(([skillName, data]) => {
      const avgGap = Number((data.totalGap / (data.count || 1)).toFixed(1));
      const demandMeta = roleDemandBySkill.get(skillName);
      const roleDemandCount = demandMeta?.roleDemandCount ?? 1;
      const priorityIndex = Number((data.count * avgGap + roleDemandCount * 0.5).toFixed(1));
      return {
        skillName,
        domainName: demandMeta?.domainName || data.domainName,
        gapFrequency: data.count,
        avgGap,
        roleDemandCount,
        priorityIndex
      };
    })
    .sort((a, b) => b.priorityIndex - a.priorityIndex)
    .slice(0, 6);

  const domainDistribution = domains.map((d) => ({
    domainName: d.name,
    skillCount: d._count.skills,
    learnerCount: domainLearnerSets.get(d.name)?.size ?? 0
  }));

  const avgPlatformReadiness =
    readinessScores.length > 0
      ? Math.round(readinessScores.reduce((sum, s) => sum + s, 0) / readinessScores.length)
      : null;

  const totalEnrollments = enrollments.length;
  const completedEnrollments = enrollments.filter((e: any) => e.status === 'completed').length;
  const courseCompletionRate =
    totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : null;

  const avgQuizPerformance =
    quizAttemptsForMetrics.length > 0
      ? Math.round(
          quizAttemptsForMetrics.reduce((sum: number, q: any) => sum + q.scorePercentage, 0) /
            quizAttemptsForMetrics.length
        )
      : null;
  const quizPassRate =
    quizAttemptsForMetrics.length > 0
      ? Math.round(
          (quizAttemptsForMetrics.filter((q: any) => q.scorePercentage >= 70).length /
            quizAttemptsForMetrics.length) *
            100
        )
      : null;

  const recentQuizLogs = await prisma.quizAttempt.findMany({
    include: { user: { include: { profile: true } }, quiz: true },
    orderBy: { submittedAt: 'desc' },
    take: 5
  });

  const recentLearnerActivity = recentQuizLogs.map((q) => ({
    id: q.id,
    learnerName: q.user.profile?.fullName || q.user.email,
    action: 'Completed Quiz',
    detail: `Scored ${q.scorePercentage}% on "${q.quiz.title}"`,
    timestamp: q.submittedAt.toISOString()
  }));

  res.json({
    totalLearners,
    totalQuizzesGenerated: totalQuizzes,
    totalQuizAttempts: totalAttempts,
    totalAssessmentsCompleted: totalAssessments,
    avgPlatformReadiness,
    courseCompletionRate,
    totalEnrollments,
    completedEnrollments,
    avgQuizPerformance,
    quizPassRate,
    popularRoles,
    commonSkillGaps,
    emergingSkillNeeds,
    domainDistribution,
    recentLearnerActivity
  });
}

export async function getAdminLearners(_req: Request, res: Response): Promise<void> {
  const learners = await prisma.user.findMany({
    where: { role: 'learner' },
    include: {
      profile: {
        include: {
          targetRole: {
            include: {
              skillsRequired: {
                include: { skill: { include: { domain: true } } }
              }
            }
          }
        }
      },
      userSkills: true,
      _count: {
        select: {
          assessmentAttempts: true,
          quizAttempts: true,
          enrollments: true
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  const formatted = learners.map((u) => {
    let readinessScore: number | null = null;
    const role = u.profile?.targetRole;
    if (role && role.skillsRequired.length > 0) {
      const metrics = computeSkillGapMetrics(
        role.skillsRequired.map((r) => ({
          skillId: r.skillId,
          skillCode: r.skill.code,
          skillName: r.skill.name,
          domainName: r.skill.domain.name,
          requiredProficiency: r.requiredProficiency,
          priority: r.priority as any,
          weight: r.weight
        })),
        u.userSkills.map((us) => ({
          skillId: us.skillId,
          selfAssessedLevel: us.selfAssessedLevel,
          verifiedScore: us.verifiedScore
        }))
      );
      readinessScore = metrics.overallReadinessScore;
    }

    return {
      id: u.id,
      email: u.email,
      fullName: u.profile?.fullName || null,
      isOnboarded: u.profile?.isOnboarded ?? false,
      currentStatus: u.profile?.currentStatus ?? null,
      targetRoleTitle: u.profile?.targetRole?.title ?? null,
      readinessScore,
      assessmentsCount: u._count.assessmentAttempts,
      quizzesCount: u._count.quizAttempts,
      enrollmentsCount: u._count.enrollments,
      joinedAt: u.createdAt.toISOString()
    };
  });

  res.json(formatted);
}
