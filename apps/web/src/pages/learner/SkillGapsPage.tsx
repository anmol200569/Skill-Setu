import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { SkillGapAnalysisResult, CourseRecommendation, SkillGapItem } from '@skill-setu/shared';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonVariants } from '../../components/ui/Button';
import { Progress } from '../../components/ui/Progress';
import { CompareRoleModal } from '../../components/analytics/CompareRoleModal';
import {
  Target,
  BookOpen,
  Award,
  BrainCircuit,
  ArrowRight,
  GitCompare,
  CheckCircle2,
  AlertCircle,
  RefreshCw
} from 'lucide-react';

function matchCoursesForGap(
  gap: SkillGapItem,
  recommendations: CourseRecommendation[]
): CourseRecommendation[] {
  const codeLower = (gap.skillCode || '').toLowerCase();
  const idLower = gap.skillId.toLowerCase();
  const nameLower = gap.skillName.toLowerCase();

  return recommendations.filter((rec) => {
    const matched = (rec.matchedSkills || []).map((s) => s.toLowerCase());
    const covered = (rec.course.skillsCovered || []).map((s) => s.toLowerCase());
    const tokens = [...matched, ...covered];
    return tokens.some(
      (t) =>
        (codeLower && t === codeLower) ||
        t === idLower ||
        t === nameLower ||
        t.includes(nameLower) ||
        nameLower.includes(t)
    );
  });
}

export function SkillGapsPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const roleIdParam = searchParams.get('roleId') || undefined;

  usePageMeta(
    t('skillGaps.pageTitle', 'Skill Gaps — Skill Setu'),
    t('skillGaps.subtitle', 'Ranked competency gaps with matching diagnostic assessments and courses.')
  );

  const [analysis, setAnalysis] = useState<SkillGapAnalysisResult | null>(null);
  const [recommendations, setRecommendations] = useState<CourseRecommendation[]>([]);
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  const loadSkillGaps = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const gapUrl = roleIdParam ? `/gap-analysis?roleId=${encodeURIComponent(roleIdParam)}` : '/gap-analysis';
      const recUrl = roleIdParam
        ? `/courses/recommendations?roleId=${encodeURIComponent(roleIdParam)}&limit=12`
        : '/courses/recommendations?limit=12';

      const [gapRes, recRes] = await Promise.all([
        apiClient<SkillGapAnalysisResult>(gapUrl),
        apiClient<{ recommendations: CourseRecommendation[] }>(recUrl)
      ]);
      setAnalysis(gapRes);
      setRecommendations(recRes?.recommendations || []);
    } catch (err: any) {
      setError(err.message || 'Unable to load your skill gap breakdown.');
    } finally {
      setIsLoading(false);
    }
  }, [roleIdParam]);

  useEffect(() => {
    Promise.resolve().then(() => loadSkillGaps(false));
  }, [loadSkillGaps]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-card rounded-2xl border border-border" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-36 bg-card rounded-xl border border-border" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <Card>
        <CardContent className="py-14 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-serif text-xl font-bold text-foreground">{t('skillGaps.unavailable', 'Skill Gaps Unavailable')}</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {error || 'Could not load your competency gap breakdown.'}
          </p>
          <Button size="sm" variant="outline" onClick={() => loadSkillGaps(true)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            {t('common.retry', 'Try Again')}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const filteredGaps = analysis.gaps.filter((g) =>
    priorityFilter === 'all' ? true : g.priority === priorityFilter
  );

  return (
    <div className="space-y-8 editorial-enter">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl border border-border bg-card shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
            {t('skillGaps.eyebrow', 'Competency Gap Matrix')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-foreground mt-1">
            {t('skillGaps.headingPrefix', 'Ranked Skill Gaps for')} {analysis.targetRoleTitle}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('skillGaps.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-xl border border-border bg-secondary/40 text-center">
            <div className="text-[11px] text-muted-foreground">{t('skillGaps.readiness', 'Readiness')}</div>
            <div className="text-xl font-serif font-bold tabular-nums text-[#C2410C] dark:text-orange-400">
              {analysis.overallReadinessScore}%
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsCompareOpen(true)}
            className="flex items-center gap-1.5"
          >
            <GitCompare className="w-4 h-4 text-[#C2410C] dark:text-orange-400" />
            <span>{t('skillGaps.compareRole', 'Compare Role')}</span>
          </Button>
          <Link
            to="/assessments"
            className={buttonVariants({ size: 'sm', className: 'flex items-center gap-1.5 font-semibold' })}
          >
            <Award className="w-4 h-4" />
            <span>{t('skillGaps.takeDiagnostic', 'Take Diagnostic')}</span>
          </Link>
        </div>
      </div>

      {/* AI Strategic Summary */}
      {analysis.aiSummaryExplanation && (
        <div className="p-5 rounded-xl border border-[#C2410C]/25 bg-[#C2410C]/5 space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400 flex items-center gap-1.5">
            <BrainCircuit className="w-4 h-4" />
            {t('skillGaps.synthesisTitle', 'Strategic Gap Synthesis')}
          </div>
          <p className="text-sm text-foreground/90 leading-relaxed">{analysis.aiSummaryExplanation}</p>
        </div>
      )}

      {/* Priority Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'critical', 'high', 'medium', 'low'] as const).map((tier) => {
            const count =
              tier === 'all'
                ? analysis.gaps.length
                : analysis.gaps.filter((g) => g.priority === tier).length;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => setPriorityFilter(tier)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors border ${
                  priorityFilter === tier
                    ? 'bg-[#C2410C] text-white border-[#C2410C]'
                    : 'bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {tier === 'all' ? t('skillGaps.allGaps', 'All Gaps') : tier} ({count})
              </button>
            );
          })}
        </div>

        <span className="text-xs text-muted-foreground">
          {analysis.strengths.length} {t('skillGaps.strengthsMet', 'benchmark skills already met')}
        </span>
      </div>

      {/* Ranked Gaps List */}
      {analysis.gaps.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-green-600 mx-auto" />
            <h2 className="font-serif text-xl font-bold text-foreground">
              You Meet Every Benchmark for {analysis.targetRoleTitle}!
            </h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              All required competencies meet or exceed target proficiency. Compare against another role or explore advanced tracks.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Button size="sm" variant="outline" onClick={() => setIsCompareOpen(true)}>
                <GitCompare className="w-3.5 h-3.5 mr-1.5" />
                Compare Another Role
              </Button>
              <Link to="/courses" className={buttonVariants({ size: 'sm' })}>
                Browse Courses
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : filteredGaps.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <Target className="w-10 h-10 text-muted-foreground mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">
              No {priorityFilter} priority gaps
            </h3>
            <p className="text-xs text-muted-foreground">Select another priority filter to view remaining gaps.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredGaps.map((gap, index) => {
            const matchedCourses = matchCoursesForGap(gap, recommendations).slice(0, 2);
            const currentPct = Math.min(100, Math.round((gap.currentLevel / gap.requiredLevel) * 100));

            return (
              <Card key={gap.skillId} className="hover:border-[#C2410C]/40 transition-colors">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">#{index + 1}</span>
                        <Badge
                          variant={
                            gap.priority === 'critical'
                              ? 'critical'
                              : gap.priority === 'high'
                                ? 'high'
                                : gap.priority === 'medium'
                                  ? 'medium'
                                  : 'low'
                          }
                          className="capitalize"
                        >
                          {gap.priority} priority
                        </Badge>
                        <Badge variant="outline" className="text-[10px]">
                          {gap.domainName}
                        </Badge>
                      </div>
                      <h2 className="font-serif font-bold text-lg text-foreground">{gap.skillName}</h2>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Link
                        to={`/assessments?skillId=${gap.skillId}`}
                        className={buttonVariants({ size: 'sm', className: 'flex items-center gap-1.5 font-semibold' })}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Take Assessment</span>
                      </Link>
                      <Link
                        to={`/courses?search=${encodeURIComponent(gap.skillName)}`}
                        className={buttonVariants({ variant: 'outline', size: 'sm', className: 'flex items-center gap-1' })}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Courses</span>
                      </Link>
                    </div>
                  </div>

                  {/* Proficiency Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">
                        Current: <strong className="text-foreground">{gap.currentLevel}/5</strong> • Target Required:{' '}
                        <strong className="text-foreground">{gap.requiredLevel}/5</strong>
                      </span>
                      <span className="font-semibold text-[#C2410C]">Gap: -{gap.gap}</span>
                    </div>
                    <Progress value={currentPct} />
                  </div>

                  {/* Direct Recommended Courses for this Gap */}
                  {matchedCourses.length > 0 && (
                    <div className="pt-3 border-t border-border">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mb-2">
                        Recommended Courses to Bridge This Gap
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {matchedCourses.map((rec) => (
                          <Link
                            key={rec.course.id}
                            to={`/courses/${rec.course.id}`}
                            className="p-3 rounded-lg border border-border bg-secondary/30 hover:border-[#C2410C]/60 flex items-center justify-between gap-2 transition-colors group"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-foreground group-hover:text-[#C2410C] truncate">
                                {rec.course.title}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {rec.course.provider} • {rec.course.estimatedHours} hrs • Match {rec.matchScore}%
                              </div>
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#C2410C] flex-shrink-0" />
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Strengths Section */}
      {analysis.strengths.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              Mastered Benchmarks ({analysis.strengths.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {analysis.strengths.map((st) => (
                <Link
                  key={st.skillId}
                  to={`/assessments?skillId=${st.skillId}`}
                  className="p-3 rounded-lg border border-border bg-secondary/20 hover:border-green-600/40 flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="text-xs font-semibold text-foreground truncate">{st.skillName}</span>
                  <Badge variant="success">Level {st.level}/5</Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <CompareRoleModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        currentRoleId={analysis.targetRoleId}
        currentRoleTitle={analysis.targetRoleTitle}
        onRoleSwitched={() => void loadSkillGaps(true)}
      />
    </div>
  );
}
