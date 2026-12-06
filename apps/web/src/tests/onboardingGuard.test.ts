import { describe, it, expect } from 'vitest';
import { shouldRedirectFromOnboarding } from '../pages/OnboardingPage';
import { needsOnboarding } from '../components/layout/ProtectedRoute';
import type { UserProfile } from '@skill-setu/shared';

const baseProfile: UserProfile = {
  id: 'prof-1',
  userId: 'user-1',
  fullName: 'Anmol Singh',
  education: 'B.Tech',
  experienceYears: 1,
  currentStatus: 'student',
  preferredLanguage: 'en',
  weeklyStudyHours: 10,
  learningPreferences: [],
  isOnboarded: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z'
};

describe('Onboarding Redirect Guard', () => {
  it('redirects already-onboarded users away from OnboardingPage', () => {
    expect(shouldRedirectFromOnboarding(false, { ...baseProfile, isOnboarded: true })).toBe(true);
  });

  it('keeps un-onboarded users or loading auth states on OnboardingPage', () => {
    expect(shouldRedirectFromOnboarding(false, { ...baseProfile, isOnboarded: false })).toBe(false);
    expect(shouldRedirectFromOnboarding(false, null)).toBe(false);
    expect(shouldRedirectFromOnboarding(true, { ...baseProfile, isOnboarded: true })).toBe(false);
  });

  it('requires onboarding when profile is loaded and missing or not onboarded', () => {
    expect(needsOnboarding(true, null)).toBe(true);
    expect(needsOnboarding(true, { ...baseProfile, isOnboarded: false })).toBe(true);
    expect(needsOnboarding(true, { ...baseProfile, isOnboarded: true })).toBe(false);
    expect(needsOnboarding(false, null)).toBe(false);
  });
});
