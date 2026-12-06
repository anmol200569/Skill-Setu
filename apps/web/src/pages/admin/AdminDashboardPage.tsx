import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { buttonVariants, Button } from '../../components/ui/Button';
import {
  Users,
  Sparkles,
  Award,
  Layers,
  GraduationCap,
  TrendingUp,
  Clock,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

export function AdminDashboardPage() {
  const { role } = useAuth();
  const [analytics, setAnalytics] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const data = await apiClient('/analytics/admin');
      setAnalytics(data);
    } catch (err: any) {
      setError(err.message || 'Unable to load organization analytics.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadAnalytics(false));
  }, [loadAnalytics]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 bg-card rounded-xl border border-border" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 bg-card rounded-xl border border-border" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <Card>
        <CardContent className="py-14 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-serif text-xl font-bold text-foreground">Analytics Unavailable</h2>
          <p className="text-xs text-muted-foreground">{error || 'Could not retrieve organization analytics.'}</p>
          <Button size="sm" variant="outline" onClick={() => loadAnalytics(true)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const popularRoles = analytics.popularRoles || [];
  const commonGaps = analytics.commonSkillGaps || [];
  const emergingSkills = analytics.emergingSkillNeeds || [];
  const domainDistribution = analytics.domainDistribution || [];
  const recentActivity = analytics.recentLearnerActivity || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
            {role === 'admin' ? 'Administrator Studio' : 'Trainer Studio'}
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
            Organization Skill Intelligence
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time analytics across learner cohorts, competency demand, and assessment metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {role === 'admin' && (
            <Link
              to="/admin/competency"
              className={buttonVariants({ variant: 'outline', size: 'sm', className: 'flex items-center gap-1.5' })}
            >
              <Layers className="w-4 h-4 text-[#C2410C]" />
              Manage Competencies
            </Link>
          )}
          <Link
            to="/admin/courses"
            className={buttonVariants({ size: 'sm', className: 'flex items-center gap-1.5' })}
          >
            <GraduationCap className="w-4 h-4" />
            Manage Courses
          </Link>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">Total Learners</div>
              <div className="text-2xl font-serif font-bold text-foreground mt-1">
                {analytics.totalLearners ?? 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#1B2A4A]/10 text-[#1B2A4A] dark:text-blue-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">AI Quizzes Active</div>
              <div className="text-2xl font-serif font-bold text-foreground mt-1">
                {analytics.totalQuizzesGenerated ?? 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">Diagnostics Completed</div>
              <div className="text-2xl font-serif font-bold text-foreground mt-1">
                {analytics.totalAssessmentsCompleted ?? 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground">Avg Platform Readiness</div>
              <div className="text-2xl font-serif font-bold text-[#C2410C] mt-1">
                {analytics.avgPlatformReadiness !== null && analytics.avgPlatformReadiness !== undefined
                  ? `${analytics.avgPlatformReadiness}%`
                  : 'No data yet'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#C2410C]/10 text-[#C2410C] flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Secondary KPI Strip: Course Completion, Quiz Performance & Domain Coverage */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-muted-foreground">Course Completion Rate</div>
            <div className="text-2xl font-serif font-bold text-foreground mt-1">
              {analytics.courseCompletionRate !== null && analytics.courseCompletionRate !== undefined
                ? `${analytics.courseCompletionRate}%`
                : 'No data yet'}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {analytics.completedEnrollments ?? 0} of {analytics.totalEnrollments ?? 0} enrollments completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-muted-foreground">Average Quiz Score</div>
            <div className="text-2xl font-serif font-bold text-foreground mt-1">
              {analytics.avgQuizPerformance !== null && analytics.avgQuizPerformance !== undefined
                ? `${analytics.avgQuizPerformance}%`
                : 'No data yet'}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Pass rate (≥70%):{' '}
              {analytics.quizPassRate !== null && analytics.quizPassRate !== undefined
                ? `${analytics.quizPassRate}%`
                : 'No attempts yet'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-muted-foreground">Quiz Submissions Logged</div>
            <div className="text-2xl font-serif font-bold text-foreground mt-1">
              {analytics.totalQuizAttempts ?? 0}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Across {analytics.totalQuizzesGenerated ?? 0} published &amp; draft quizzes
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Workforce Competency Distribution & Emerging Skill Needs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Workforce Domain Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {domainDistribution.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">
                No competency domains configured yet.
              </div>
            ) : (
              domainDistribution.map((dom: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-border bg-secondary/30 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-foreground">{dom.domainName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {dom.skillCount} tracked skills
                    </div>
                  </div>
                  <Badge variant="neutral">{dom.learnerCount} Active Learners</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Emerging Skill Needs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {emergingSkills.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">
                No emerging skill demand signals yet. Learner assessments and role selections will surface rising gaps here.
              </div>
            ) : (
              emergingSkills.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-border bg-secondary/30 flex items-center justify-between text-xs gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{item.skillName}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {item.domainName} • {item.gapFrequency} learner gap{item.gapFrequency === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="outline">Demand Index {item.priorityIndex}</Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Grid: Common Gaps & Popular Target Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center justify-between">
              <span>Top Organization-Wide Skill Gaps</span>
              <span className="text-xs font-sans text-muted-foreground font-normal">Ranked by frequency</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {commonGaps.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                No cohort gaps recorded yet. Learners who complete onboarding will populate this table.
              </div>
            ) : (
              <div className="divide-y divide-border text-xs">
                {commonGaps.map((gap: any, idx: number) => (
                  <div key={idx} className="py-3 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-foreground">{gap.skillName}</div>
                      <div className="text-muted-foreground text-[11px]">
                        Affects {gap.gapFrequency} learner{gap.gapFrequency > 1 ? 's' : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-muted-foreground">Avg Deficit:</span>
                      <Badge variant="critical">-{gap.avgGap}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base font-serif">
              Target Career Role Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {popularRoles.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground">
                No career roles configured yet.
              </div>
            ) : (
              popularRoles.map((r: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-lg border border-border bg-secondary/30 flex items-center justify-between text-xs"
                >
                  <div className="font-semibold text-foreground">{r.roleTitle}</div>
                  <Badge variant="outline">{r.learnerCount} Aspirants</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Feed */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-serif flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#C2410C]" />
            Recent Organization Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              No recent learner quiz activities logged yet.
            </div>
          ) : (
            <div className="divide-y divide-border text-xs">
              {recentActivity.map((act: any) => (
                <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-foreground">{act.learnerName}</span>
                    <span className="text-muted-foreground ml-2">{act.detail}</span>
                  </div>
                  <span className="text-muted-foreground text-[11px] flex-shrink-0">
                    {new Date(act.timestamp).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
