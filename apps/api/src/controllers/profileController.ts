import { Request, Response } from 'express';
import { getPrismaClient, prisma } from '../lib/prisma';
import { onboardingSchema, profileUpdateSchema } from '@skill-setu/shared';
import { clearSummaryCache } from '../services/gapAnalysisEngine';

const memoryPreviousTraining = new Map<string, string>();

async function readPreviousTraining(userId: string): Promise<string> {
  if (memoryPreviousTraining.has(userId)) {
    return memoryPreviousTraining.get(userId) || '';
  }
  try {
    const rows = await getPrismaClient().$queryRaw<Array<{ previous_training: string }>>`
      SELECT previous_training FROM profile_extras WHERE user_id = ${userId} LIMIT 1
    `;
    const val = rows?.[0]?.previous_training || '';
    memoryPreviousTraining.set(userId, val);
    return val;
  } catch {
    return memoryPreviousTraining.get(userId) || '';
  }
}

async function savePreviousTraining(userId: string, previousTraining: string): Promise<void> {
  memoryPreviousTraining.set(userId, previousTraining);
  try {
    await getPrismaClient().$executeRaw`
      INSERT INTO profile_extras (user_id, previous_training, updated_at)
      VALUES (${userId}, ${previousTraining}, NOW())
      ON CONFLICT (user_id)
      DO UPDATE SET previous_training = ${previousTraining}, updated_at = NOW()
    `;
  } catch {
    // Fail open when optional profile_extras table has not been applied yet
  }
}

async function syncUserSkillSelfRatings(
  userId: string,
  skillsInput?: Array<{ skillId: string; selfAssessedLevel: number }>
): Promise<void> {
  if (!skillsInput || skillsInput.length === 0) return;

  for (const item of skillsInput) {
    const existing = await prisma.userSkill.findUnique({
      where: {
        userId_skillId: {
          userId,
          skillId: item.skillId
        }
      }
    });

    const effectiveScore =
      existing?.verifiedScore != null
        ? Number((0.4 * item.selfAssessedLevel + 0.6 * existing.verifiedScore).toFixed(2))
        : item.selfAssessedLevel;

    await prisma.userSkill.upsert({
      where: {
        userId_skillId: {
          userId,
          skillId: item.skillId
        }
      },
      update: {
        selfAssessedLevel: item.selfAssessedLevel,
        effectiveScore
      },
      create: {
        userId,
        skillId: item.skillId,
        selfAssessedLevel: item.selfAssessedLevel,
        effectiveScore
      }
    });
  }
}

export async function getProfile(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;

  const profile = await prisma.profile.findUnique({
    where: { userId },
    include: {
      targetRole: {
        include: {
          skillsRequired: {
            include: { skill: true }
          }
        }
      }
    }
  });

  const [userSkills, previousTraining] = await Promise.all([
    prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true }
    }),
    readPreviousTraining(userId)
  ]);

  res.json({
    profile: profile ? { ...profile, previousTraining } : profile,
    userSkills: userSkills.map((s) => ({
      id: s.id,
      userId: s.userId,
      skillId: s.skillId,
      skillName: s.skill.name,
      selfAssessedLevel: s.selfAssessedLevel,
      verifiedScore: s.verifiedScore,
      effectiveScore: s.effectiveScore,
      confidenceLevel: s.confidenceLevel,
      lastAssessedAt: s.lastAssessedAt
    }))
  });
}

export async function submitOnboarding(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const validated = onboardingSchema.parse(req.body);

  const profile = await prisma.profile.upsert({
    where: { userId },
    update: {
      fullName: validated.fullName,
      education: validated.education,
      experienceYears: validated.experienceYears,
      currentStatus: validated.currentStatus as any,
      currentRole: validated.currentRole,
      targetRoleId: validated.targetRoleId,
      careerGoals: validated.careerGoals,
      preferredLanguage: validated.preferredLanguage,
      weeklyStudyHours: validated.weeklyStudyHours,
      learningPreferences: validated.learningPreferences,
      isOnboarded: true
    },
    create: {
      userId,
      fullName: validated.fullName,
      education: validated.education,
      experienceYears: validated.experienceYears,
      currentStatus: validated.currentStatus as any,
      currentRole: validated.currentRole,
      targetRoleId: validated.targetRoleId,
      careerGoals: validated.careerGoals,
      preferredLanguage: validated.preferredLanguage,
      weeklyStudyHours: validated.weeklyStudyHours,
      learningPreferences: validated.learningPreferences,
      isOnboarded: true
    }
  });

  // Save initial self-assessed skills while preserving any verified diagnostic scores
  await syncUserSkillSelfRatings(userId, validated.initialSkills);

  let previousTraining: string;
  if (validated.previousTraining !== undefined) {
    previousTraining = validated.previousTraining.trim();
    await savePreviousTraining(userId, previousTraining);
  } else {
    previousTraining = await readPreviousTraining(userId);
  }

  clearSummaryCache();

  res.status(200).json({
    message: 'Onboarding completed successfully',
    profile: { ...profile, previousTraining }
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
  const userId = req.user!.id;
  const validated = profileUpdateSchema.parse(req.body);

  const profile = await prisma.profile.upsert({
    where: { userId },
    update: {
      ...(validated.fullName ? { fullName: validated.fullName } : {}),
      ...(validated.education ? { education: validated.education } : {}),
      ...(validated.experienceYears !== undefined ? { experienceYears: validated.experienceYears } : {}),
      ...(validated.currentStatus ? { currentStatus: validated.currentStatus as any } : {}),
      ...(validated.currentRole !== undefined ? { currentRole: validated.currentRole } : {}),
      ...(validated.targetRoleId ? { targetRoleId: validated.targetRoleId } : {}),
      ...(validated.careerGoals !== undefined ? { careerGoals: validated.careerGoals } : {}),
      ...(validated.preferredLanguage ? { preferredLanguage: validated.preferredLanguage } : {}),
      ...(validated.weeklyStudyHours !== undefined ? { weeklyStudyHours: validated.weeklyStudyHours } : {}),
      ...(validated.learningPreferences ? { learningPreferences: validated.learningPreferences } : {})
    },
    create: {
      userId,
      fullName: validated.fullName || req.user?.email.split('@')[0] || 'Learner',
      education: validated.education || 'Not specified',
      experienceYears: validated.experienceYears ?? 0,
      currentStatus: (validated.currentStatus as any) || 'student',
      currentRole: validated.currentRole,
      targetRoleId: validated.targetRoleId,
      careerGoals: validated.careerGoals,
      preferredLanguage: validated.preferredLanguage || 'en',
      weeklyStudyHours: validated.weeklyStudyHours ?? 10,
      learningPreferences: validated.learningPreferences || [],
      isOnboarded: false
    }
  });

  await syncUserSkillSelfRatings(userId, validated.initialSkills);

  let previousTraining: string;
  if (validated.previousTraining !== undefined) {
    previousTraining = validated.previousTraining.trim();
    await savePreviousTraining(userId, previousTraining);
  } else {
    previousTraining = await readPreviousTraining(userId);
  }

  clearSummaryCache();

  res.json({
    message: 'Profile updated successfully',
    profile: { ...profile, previousTraining }
  });
}
