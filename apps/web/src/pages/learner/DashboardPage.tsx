import React, { Suspense, lazy, useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../lib/api';
import { buttonVariants, Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import {
  TrendingUp,
  BrainCircuit,
  BookOpen,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle,
  Award,
  AlertCircle,
  RefreshCw,
  FileCheck,
  GitCompare
} from 'lucide-react';
import { CompareRoleModal } from '../../components/analytics/CompareRoleModal';

const CompetencyRadarChart = lazy(() =>
  import('../../components/charts/CompetencyRadarChart').then((m) => ({
    default: m.CompetencyRadarChart
  }))
);

export function DashboardPage() {
  const { profile } = useAuth();
  const { t } = useTranslation();
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  usePageMeta(
    t('dashboard.pageTitle', 'Dashboard — Skill Setu'),
    t('dashboard.readinessSubtitle', 'Track career readiness, ranked skill gaps, and recommended learning tracks.')
  );

  const loadDashboard = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const data = await apiClient('/analytics/learner');
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Unable to load your progress dashboard.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadDashboard(false));
  }, [loadDashboard]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-card rounded-xl border border-border" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 bg-card rounded-xl border border-border" />
          ))}
        </div>
        <div className="h-80 bg-card rounded-xl border border-border" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <Card>
        <CardContent className="py-14 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-serif text-xl font-bold text-foreground">
            {t('dashboard.unavailable', 'Dashboard Unavailable')}
          </h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {error || 'Could not retrieve your skill analytics.'}
          </p>
          <Button size="sm" variant="outline" onClick={() => loadDashboard(true)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            {t('dashboard.retry', 'Retry')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const readiness = stats.overallReadiness ?? 0;
  const radarData = stats.radarData ?? [];
  const topGaps = stats.topGaps ?? [];
  const recommendations = stats.recommendedCourses ?? [];
  const suggestedActions = stats.suggestedNextActions ?? [];
  const recentAssessments = stats.recentAssessments ?? [];
  const quizScoreHistory = stats.quizScoreHistory ?? [];

  const primaryDiagnosticHref =
    topGaps.length > 0 ? `/assessments?skillId=${topGaps[0].skillId}` : '/assessments';

  return (
    <div className="space-y-8 editorial-enter">
      {/* Top Hero Banner — Single Primary CTA */}
      <div className="rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
            {t('dashboard.eyebrow', 'AI Skill Intelligence Dashboard')}
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground">
            {t('dashboard.welcome')}, {profile?.fullName || 'Learner'}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>
              {t('dashboard.targeting', 'Targeting')}:{' '}
              <strong className="text-foreground">
                {stats.targetRoleTitle || profile?.targetRoleName || 'Target Role'}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] dark:text-orange-300 bg-[#C2410C]/10 hover:bg-[#C2410C]/15 px-2.5 py-1 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>{t('dashboard.compareRole', 'Compare Role')}</span>
            </button>
          </div>
        </div>

        <Link
          to={primaryDiagnosticHref}
          className={buttonVariants({ size: 'lg', className: 'flex items-center gap-2 font-semibold shadow-sm w-full md:w-auto' })}
        >
          <Award className="w-4 h-4" />
          <span>{t('dashboard.takeDiagnostic', 'Take Diagnostic')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Metric Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">{t('dashboard.readinessTitle')}</div>
              <div className="text-2xl font-serif font-bold text-[#C2410C] dark:text-orange-400 mt-1">{readiness}%</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#C2410C]/10 text-[#C2410C] dark:text-orange-400 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">{t('dashboard.hoursStudied')}</div>
              <div className="text-2xl font-serif font-bold text-foreground mt-1">{stats.totalLearningHours || 0} hrs</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#1B2A4A]/10 text-[#1B2A4A] dark:text-blue-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">{t('dashboard.coursesDone')}</div>
              <div className="text-2xl font-serif font-bold text-foreground mt-1">{stats.completedCoursesCount || 0}</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 flex items-center justify-center">
              <CheckCircle className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">{t('dashboard.avgScore')}</div>
              <div className="text-2xl font-serif font-bold text-foreground mt-1">
                {stats.totalQuizzesAttempted > 0 ? `${stats.averageQuizScore}%` : '—'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Lazy Radar Chart + Ranked Skill Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center justify-between">
              <span>{t('dashboard.radarTitle', 'Competency Radar Analysis')}</span>
              <span className="text-xs font-sans text-muted-foreground font-normal">1 – 5 Scale</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {radarData.length === 0 ? (
              <div className="h-72 flex items-center justify-center text-xs text-muted-foreground text-center px-4">
                {t('dashboard.radarEmpty', 'No competency data recorded yet. Take a diagnostic assessment to populate this chart.')}
              </div>
            ) : (
              <>
                <Suspense
                  fallback={
                    <div
                      aria-label="Loading radar chart"
                      className="w-full h-72 rounded-xl bg-muted/50 animate-pulse"
                    />
                  }
                >
                  <CompetencyRadarChart
                    data={radarData}
                    currentName={t('dashboard.yourCurrent', 'Your Current Level')}
                    requiredName={t('dashboard.targetReq', 'Target Role Requirement')}
                    heightClass="h-72"
                  />
                </Suspense>
                <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground pt-2 border-t border-border mt-2">
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#C2410C]" /> {t('dashboard.yourCurrent', 'Your Current Level')}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-[#1B2A4A] dark:bg-blue-400" /> {t('dashboard.targetReq', 'Target Role Requirement')}
                  </span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6 flex flex-col justify-between">
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center justify-between gap-2">
              <span>{t('dashboard.topGapsTitle', 'Ranked Priority Skill Gaps')}</span>
              <Link to="/skill-gaps" className="text-xs font-sans text-[#C2410C] dark:text-orange-400 hover:underline">
                {t('dashboard.viewAllGaps', 'View All Skill Gaps')}
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topGaps.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground space-y-2">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400 mx-auto" />
                <p>{t('dashboard.allMet', 'You currently meet all benchmark requirements for this role!')}</p>
                <Link to="/courses" className="inline-block text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline">
                  {t('dashboard.browseCatalogue', 'Browse Catalogue')}
                </Link>
              </div>
            ) : (
              topGaps.slice(0, 4).map((gap: any) => {
                const fillPct = Math.min(
                  100,
                  Math.max(8, Math.round(((gap.currentLevel || 0) / Math.max(1, gap.requiredLevel || 5)) * 100))
                );
                return (
                  <Link
                    key={gap.skillId}
                    to={`/assessments?skillId=${gap.skillId}`}
                    className="block p-3.5 rounded-xl border border-border bg-secondary/35 hover:border-[#C2410C]/50 hover:bg-secondary/60 space-y-2 transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold text-sm text-foreground">{gap.skillName}</div>
                        <div className="text-xs text-muted-foreground tabular-nums">
                          Current: {gap.currentLevel}/5 • Required: {gap.requiredLevel}/5 • {gap.domainName}
                        </div>
                      </div>
                      <Badge variant={gap.priority === 'critical' ? 'critical' : gap.priority === 'high' ? 'high' : 'medium'}>
                        Gap -{gap.gap}
                      </Badge>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                      <div
                        className="h-full bg-[#C2410C] rounded-full transition-all"
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })
            )}

            {stats.aiExplanation && (
              <div className="p-4 rounded-xl border border-[#C2410C]/20 bg-[#C2410C]/5 text-xs text-foreground/90 space-y-1 mt-4">
                <div className="font-bold flex items-center gap-1.5 text-[#C2410C] dark:text-orange-400">
                  <BrainCircuit className="w-4 h-4" />
                  {t('dashboard.aiSynthesis', 'AI Synthesis & Strategy')}
                </div>
                <p className="leading-relaxed text-muted-foreground">{stats.aiExplanation}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Suggested Actions & Curated Recommended Courses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-4">
          <h2 className="font-serif font-bold text-lg text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
            {t('dashboard.suggestedActions', 'Suggested Next Actions')}
          </h2>
          <div className="space-y-3">
            {suggestedActions.map((action: any, idx: number) => (
              <Link key={idx} to={action.link} className="block group">
                <div className="p-4 rounded-xl border border-border bg-card hover:border-[#C2410C]/60 hover:shadow-sm transition-all">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
                    {action.action}
                  </div>
                  <div className="font-semibold text-sm text-foreground mt-0.5 group-hover:text-[#C2410C] dark:group-hover:text-orange-400 transition-colors">
                    {action.title}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{action.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif font-bold text-lg text-foreground flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
              {t('dashboard.recommendedCoursesTitle', 'Recommended for Your Top Gaps')}
            </h2>
            <Link to="/courses" className="text-xs text-[#C2410C] dark:text-orange-400 hover:underline font-semibold">
              {t('dashboard.browseCatalogue', 'Browse Catalogue')} ({stats.totalCoursesAvailable ?? 0})
            </Link>
          </div>

          {recommendations.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center text-xs text-muted-foreground">
                No gap-specific recommendations right now.{' '}
                <Link to="/courses" className="text-[#C2410C] dark:text-orange-400 font-semibold underline">
                  {t('dashboard.browseCatalogue', 'Browse Catalogue')}
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recommendations.slice(0, 4).map((rec: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl border border-border bg-card flex flex-col justify-between hover:border-[#C2410C]/40 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="outline" className="text-[10px]">
                        {rec.course.provider}
                      </Badge>
                      <Badge variant="default" className="text-[10px]">
                        Match {rec.matchScore}%
                      </Badge>
                    </div>
                    <Link
                      to={`/courses/${rec.course.id}`}
                      className="font-semibold text-sm text-foreground hover:text-[#C2410C] dark:hover:text-orange-400 line-clamp-2 block"
                    >
                      {rec.course.title}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">
                      {rec.recommendationReason}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-border mt-4 flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">
                      {rec.course.estimatedHours} hrs • {rec.course.difficulty}
                    </span>
                    <Link
                      to={`/courses/${rec.course.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline"
                    >
                      <span>View Track</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Progress Activity: Diagnostics & Quiz History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
                {t('dashboard.recentDiagnostics', 'Recent Diagnostic Scores')}
              </span>
              <Link to="/assessments" className="text-xs font-sans text-[#C2410C] dark:text-orange-400 hover:underline">
                {t('dashboard.takeDiagnostic', 'Take Diagnostic')}
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentAssessments.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                {t('dashboard.noDiagnostics', 'No diagnostic attempts yet. Start an assessment to verify your skill scores.')}
              </p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {recentAssessments.map((a: any) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-foreground">{a.skillName}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{Math.round(a.score)}%</span>
                      <Badge variant="success">Level {a.assessedLevel}/5</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center justify-between">
              <span className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
                {t('dashboard.recentQuizzes', 'Recent Quiz Scores')}
              </span>
              <Link to="/quizzes" className="text-xs font-sans text-[#C2410C] dark:text-orange-400 hover:underline">
                {t('dashboard.openQuizzes', 'Open Quizzes')}
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {quizScoreHistory.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">
                {t('dashboard.noQuizAttempts', 'No quiz attempts yet. Practice with a quiz to track your mastery.')}
              </p>
            ) : (
              <div className="divide-y divide-border text-xs">
                {quizScoreHistory.slice(0, 5).map((q: any) => (
                  <div key={q.id} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="font-medium text-foreground truncate">{q.title}</span>
                    <Badge variant={q.score >= 70 ? 'success' : 'medium'}>{Math.round(q.score)}%</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <CompareRoleModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        currentRoleId={stats.targetRoleId || profile?.targetRoleId || undefined}
        currentRoleTitle={stats.targetRoleTitle || profile?.targetRoleName || undefined}
        onRoleSwitched={() => void loadDashboard(true)}
      />
    </div>
  );
}
