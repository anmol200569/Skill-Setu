import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Progress } from '../../components/ui/Progress';
import {
  Route,
  Clock,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  BookOpen
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface PathItem {
  step: number;
  courseId: string;
  course: {
    id: string;
    title: string;
    provider: string;
    destinationUrl: string;
    estimatedHours: number;
    difficulty: string;
    language: string;
  };
  status: 'not_started' | 'in_progress' | 'completed';
  progressPercent: number;
  reason: string;
}

export function LearningPathPage() {
  const { t } = useTranslation();
  const [learningPath, setLearningPath] = useState<any | null>(null);

  usePageMeta(
    t('learningPath.pageTitle', 'Roadmap — Skill Setu'),
    t('learningPath.subtitle', 'Sequential course recommendations prioritized by your diagnostic skill gap scores.')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const loadLearningPath = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const path = await apiClient('/learning-paths');
      setLearningPath(path);
    } catch (err: any) {
      setLoadError(err.message || 'Unable to load your personalized learning path.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadLearningPath(false));
  }, [loadLearningPath]);

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    setActionError(null);
    try {
      const refreshed = await apiClient('/learning-paths/regenerate', { method: 'POST' });
      setLearningPath(refreshed);
    } catch (err: any) {
      setActionError(err.message || 'Could not recalibrate learning path.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const updateStatus = async (courseId: string, nextStatus: 'not_started' | 'in_progress' | 'completed') => {
    setActionError(null);
    try {
      const res = await apiClient<{ learningPath?: any }>('/learning-paths/progress', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          status: nextStatus,
          progressPercent: nextStatus === 'completed' ? 100 : nextStatus === 'in_progress' ? 50 : 0
        })
      });

      if (nextStatus === 'completed') {
        confetti({ particleCount: 70, spread: 60 });
      }

      if (res?.learningPath) {
        setLearningPath(res.learningPath);
      } else {
        await loadLearningPath();
      }
    } catch (err: any) {
      setActionError(err.message || 'Could not update course progress.');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 bg-card rounded-2xl border border-border" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-card rounded-xl border border-border" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <Card>
        <CardContent className="py-14 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h2 className="font-serif text-xl font-bold text-foreground">Unable to Load Learning Path</h2>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">{loadError}</p>
          <Button size="sm" variant="outline" onClick={() => loadLearningPath(true)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  const courses: PathItem[] = learningPath?.courses || [];
  const completedCount = courses.filter((c) => c.status === 'completed').length;
  const overallPercent = courses.length > 0 ? Math.round((completedCount / courses.length) * 100) : 0;

  return (
    <div className="space-y-8 editorial-enter">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-2xl border border-border bg-card shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="default" className="text-xs">
              {t('learningPath.badge', 'Personalized Roadmap')}
            </Badge>
            <span className="text-xs text-muted-foreground">
              {t('learningPath.totalHours', 'Total')} {learningPath?.totalEstimatedHours || 0} {t('learningPath.hours', 'Hours')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-foreground">
            {t('learningPath.headingPrefix', 'Roadmap to')} {learningPath?.targetRoleTitle || 'Target Career'}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 max-w-xl">
            {t('learningPath.subtitle')}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full md:w-auto">
          <div className="sm:text-right w-full sm:w-auto">
            <div className="text-xs text-muted-foreground">{t('learningPath.completion', 'Path Completion')}</div>
            <div className="text-2xl font-serif font-bold text-[#C2410C] dark:text-orange-400">
              {overallPercent}% ({completedCount}/{courses.length})
            </div>
            <div className="w-32 mt-1">
              <Progress value={overallPercent} />
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleRegenerate}
            isLoading={isRegenerating}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#C2410C] dark:text-orange-400" />
            <span>{t('learningPath.recalibrate', 'Recalibrate')}</span>
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {courses.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <Route className="w-10 h-10 text-[#C2410C] mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">Your Learning Path is Empty</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Add tracks from the Course Catalogue or click Recalibrate to generate personalized course steps for your target role.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/courses">
                <Button size="sm" variant="outline">
                  <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                  Browse Courses
                </Button>
              </Link>
              <Button size="sm" onClick={handleRegenerate} isLoading={isRegenerating}>
                Generate Path
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 before:top-4 before:bottom-4 before:w-0.5 before:bg-border">
          {courses.map((item) => {
            const isDone = item.status === 'completed';
            const isInProgress = item.status === 'in_progress';

            return (
              <div key={item.courseId} className="relative group">
                <div
                  className={`absolute -left-[30px] sm:-left-[38px] top-4 w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all ${
                    isDone
                      ? 'bg-green-600 border-green-600 text-white'
                      : isInProgress
                        ? 'bg-[#C2410C] border-[#C2410C] text-white'
                        : 'bg-card border-border text-muted-foreground'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : item.step}
                </div>

                <Card className="hover:border-[#C2410C]/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
                          Step {item.step}
                        </span>
                        <Badge variant="outline">{item.course.difficulty}</Badge>
                        <Badge variant="neutral">{item.course.provider}</Badge>
                        <Badge variant={isDone ? 'success' : isInProgress ? 'high' : 'outline'}>
                          {isDone ? 'Completed' : isInProgress ? 'In Progress' : 'Not Started'}
                        </Badge>
                      </div>

                      <div className="text-xs text-muted-foreground flex items-center gap-2 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{item.course.estimatedHours} hours</span>
                      </div>
                    </div>

                    <CardTitle className="text-lg font-serif mt-1.5">
                      {item.course.title}
                    </CardTitle>

                    <div className="p-3 rounded-lg bg-[#FAF8F4] dark:bg-secondary/50 border border-border/70 text-xs text-muted-foreground mt-2 leading-relaxed">
                      <strong className="text-foreground">Why Recommended:</strong> {item.reason}
                    </div>
                  </CardHeader>

                  <CardContent className="border-t border-border mt-3 pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-muted-foreground">Status:</span>
                      <button
                        type="button"
                        onClick={() => updateStatus(item.courseId, 'not_started')}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                          item.status === 'not_started' ? 'bg-secondary font-bold' : 'hover:bg-muted'
                        }`}
                      >
                        Not Started
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(item.courseId, 'in_progress')}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                          item.status === 'in_progress'
                            ? 'bg-orange-500/10 text-orange-600 font-bold border-orange-500/20'
                            : 'hover:bg-muted'
                        }`}
                      >
                        In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(item.courseId, 'completed')}
                        className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                          item.status === 'completed'
                            ? 'bg-green-500/10 text-green-600 font-bold border-green-500/20'
                            : 'hover:bg-muted'
                        }`}
                      >
                        Completed
                      </button>
                    </div>

                    <a
                      href={item.course.destinationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#C2410C] hover:underline self-end sm:self-auto"
                    >
                      <span>Launch Course on {item.course.provider}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
