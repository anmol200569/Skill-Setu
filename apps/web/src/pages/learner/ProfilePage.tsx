import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { CheckCircle2, Save, AlertCircle, RefreshCw } from 'lucide-react';

export function ProfilePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { t, i18n } = useTranslation();

  usePageMeta(
    t('profile.pageTitle', 'Profile & Preferences — Skill Setu'),
    t('profile.subtitle', 'Manage your career targets, study pace, and competency portfolio.')
  );

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [education, setEducation] = useState(profile?.education || '');
  const [experienceYears, setExperienceYears] = useState(profile?.experienceYears || 0);
  const [currentStatus, setCurrentStatus] = useState<'student' | 'job_seeker' | 'employed' | 'career_changer'>(
    profile?.currentStatus || 'student'
  );
  const [currentRole, setCurrentRole] = useState(profile?.currentRole || '');
  const [previousTraining, setPreviousTraining] = useState(profile?.previousTraining || '');
  const [targetRoleId, setTargetRoleId] = useState(profile?.targetRoleId || '');
  const [careerGoals, setCareerGoals] = useState(profile?.careerGoals || '');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'hi'>(
    (profile?.preferredLanguage as 'en' | 'hi') || 'en'
  );
  const [weeklyStudyHours, setWeeklyStudyHours] = useState(profile?.weeklyStudyHours || 10);
  const [roles, setRoles] = useState<any[]>([]);
  const [userSkills, setUserSkills] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadProfileData = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const [rolesData, profileData] = await Promise.all([
        apiClient<any[]>('/competency/roles'),
        apiClient<any>('/profile')
      ]);
      setRoles(rolesData || []);
      setUserSkills(profileData?.userSkills || []);
      if (profileData?.profile) {
        const p = profileData.profile;
        setFullName(p.fullName || '');
        setEducation(p.education || '');
        setExperienceYears(p.experienceYears ?? 0);
        setCurrentStatus(p.currentStatus || 'student');
        setCurrentRole(p.currentRole || '');
        setPreviousTraining(p.previousTraining || '');
        setTargetRoleId(p.targetRoleId || rolesData?.[0]?.id || '');
        setCareerGoals(p.careerGoals || '');
        setPreferredLanguage(p.preferredLanguage || 'en');
        setWeeklyStudyHours(p.weeklyStudyHours ?? 10);
      }
    } catch (err: any) {
      setLoadError(err.message || 'Unable to load profile settings.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadProfileData(false));
  }, [loadProfileData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(false);

    if (fullName.trim().length < 2) {
      setSaveError('Full name must be at least 2 characters.');
      return;
    }

    setIsSaving(true);
    try {
      await apiClient('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: fullName.trim(),
          education: education.trim() || 'Not specified',
          experienceYears: Number(experienceYears),
          currentStatus,
          currentRole: currentRole.trim() || undefined,
          previousTraining: previousTraining.trim(),
          targetRoleId: targetRoleId || undefined,
          careerGoals: careerGoals.trim() || undefined,
          preferredLanguage,
          weeklyStudyHours: Number(weeklyStudyHours),
          initialSkills: userSkills.map((us) => ({
            skillId: us.skillId,
            selfAssessedLevel: Number(us.selfAssessedLevel) || 1
          }))
        })
      });

      i18n.changeLanguage(preferredLanguage);
      localStorage.setItem('skill_setu_lang', preferredLanguage);
      await loadProfileData(false);
      await refreshProfile();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto animate-pulse">
        <div className="h-20 bg-card rounded-xl border border-border" />
        <div className="h-64 bg-card rounded-xl border border-border" />
      </div>
    );
  }

  if (loadError) {
    return (
      <Card className="max-w-2xl mx-auto">
        <CardContent className="py-12 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-serif text-xl font-bold text-foreground">Profile Unavailable</h2>
          <p className="text-xs text-muted-foreground">{loadError}</p>
          <Button size="sm" variant="outline" onClick={() => loadProfileData(true)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
          {t('profile.eyebrow', 'Learner Settings')}
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          {t('profile.heading', 'Profile & Preferences')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('profile.subtitle')}
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="profile-fullname"
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <Input
                id="profile-email"
                label="Account Email"
                value={user?.email || ''}
                disabled
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="profile-education"
                label="Education / Degree"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
              />
              <Input
                id="profile-experience"
                label="Years of Experience"
                type="number"
                min="0"
                max="50"
                value={experienceYears}
                onChange={(e) => setExperienceYears(parseInt(e.target.value, 10) || 0)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-status" className="block text-xs font-medium text-foreground/80 mb-1">
                  Current Status
                </label>
                <select
                  id="profile-status"
                  value={currentStatus}
                  onChange={(e) => setCurrentStatus(e.target.value as any)}
                  className="w-full bg-secondary rounded-lg p-2.5 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
                >
                  <option value="student">Student</option>
                  <option value="job_seeker">Job Seeker</option>
                  <option value="employed">Employed</option>
                  <option value="career_changer">Career Switcher</option>
                </select>
              </div>
              <Input
                id="profile-current-role"
                label="Current Designation / Role"
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
              />
            </div>

            <Input
              id="profile-previous-training"
              label="Previous Training & Certifications"
              placeholder="e.g. Google Cloud Skills Boost, NPTEL Python, freeCodeCamp Responsive Web"
              value={previousTraining}
              onChange={(e) => setPreviousTraining(e.target.value)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif">Target Role &amp; Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label htmlFor="profile-target-role" className="block text-xs font-medium text-foreground/80 mb-1">
                Target Career Role
              </label>
              <select
                id="profile-target-role"
                value={targetRoleId}
                onChange={(e) => setTargetRoleId(e.target.value)}
                className="w-full bg-secondary rounded-lg p-2.5 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} ({r.industryDemand} Demand)
                  </option>
                ))}
              </select>
            </div>

            <Input
              id="profile-goals"
              label="Career Goal / Timeline (Optional)"
              placeholder="e.g. Transition into backend engineering within 6 months"
              value={careerGoals}
              onChange={(e) => setCareerGoals(e.target.value)}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-language" className="block text-xs font-medium text-foreground/80 mb-1">
                  Preferred Language
                </label>
                <select
                  id="profile-language"
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value as any)}
                  className="w-full bg-secondary rounded-lg p-2.5 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
                >
                  <option value="en">English</option>
                  <option value="hi">हिंदी (Hindi)</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-hours" className="block text-xs font-medium text-foreground/80 mb-1">
                  Weekly Study Hours
                </label>
                <input
                  id="profile-hours"
                  type="number"
                  min="1"
                  max="60"
                  value={weeklyStudyHours}
                  onChange={(e) => setWeeklyStudyHours(parseInt(e.target.value, 10) || 10)}
                  className="w-full bg-secondary rounded-lg p-2 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
                />
              </div>
            </div>

            {saveError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-600 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Profile updated successfully!</span>
              </div>
            )}

            <Button type="submit" isLoading={isSaving} className="flex items-center gap-1.5 font-semibold">
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </CardContent>
        </Card>

        {/* Competencies Portfolio */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center justify-between">
              <span>Competency Skill Portfolio</span>
              <span className="text-xs font-sans text-muted-foreground font-normal">
                {userSkills.length} Recorded Skills
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {userSkills.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">
                No verified skills recorded yet. Complete onboarding or take diagnostic assessments.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {userSkills.map((us) => (
                  <div key={us.id} className="p-3 rounded-lg border border-border bg-secondary/30 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-xs text-foreground truncate">{us.skillName}</div>
                      <div className="text-[11px] text-muted-foreground">
                        Self: {us.selfAssessedLevel}/5 {us.verifiedScore !== null ? `• Verified: ${us.verifiedScore}/5` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <select
                        aria-label={`Self rating for ${us.skillName}`}
                        value={us.selfAssessedLevel}
                        onChange={(e) => {
                          const nextVal = parseInt(e.target.value, 10) || 1;
                          setUserSkills((prev) =>
                            prev.map((item) =>
                              item.id === us.id ? { ...item, selfAssessedLevel: nextVal } : item
                            )
                          );
                        }}
                        className="bg-card border border-border rounded px-1.5 py-1 text-[11px]"
                      >
                        {[1, 2, 3, 4, 5].map((lvl) => (
                          <option key={lvl} value={lvl}>
                            Self {lvl}/5
                          </option>
                        ))}
                      </select>
                      <Badge variant={us.verifiedScore !== null ? 'success' : 'neutral'}>
                        Eff {us.effectiveScore}/5
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
