import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import {
  BookOpen,
  Search,
  ExternalLink,
  Clock,
  Star,
  Filter,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Route
} from 'lucide-react';

interface Course {
  id: string;
  title: string;
  provider: string;
  destinationUrl: string;
  skillsCovered: string[];
  difficulty: string;
  estimatedHours: number;
  language: string;
  isFree: boolean;
  rating?: number | null;
  ratingSource?: string | null;
  description: string;
}

export function CoursesPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  usePageMeta(
    t('courses.pageTitle', 'Curated Course Catalogue — Skill Setu'),
    t('courses.metaDescription', 'Browse 61+ curated free technical courses.')
  );
  const initialSearch = searchParams.get('search') || '';
  const initialCourseId = searchParams.get('courseId') || '';

  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState(initialSearch);
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [learningPathCourseIds, setLearningPathCourseIds] = useState<Set<string>>(new Set());
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [enrollMessage, setEnrollMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchCourses = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const queryParams = new URLSearchParams();
      if (search.trim()) queryParams.set('search', search.trim());
      if (difficultyFilter !== 'all') queryParams.set('difficulty', difficultyFilter);
      if (languageFilter !== 'all') queryParams.set('language', languageFilter);
      if (freeOnly) queryParams.set('isFree', 'true');
      queryParams.set('limit', '100');

      const res = await apiClient<{ data: Course[] }>(`/courses?${queryParams.toString()}`);
      const loaded = res.data || [];
      setCourses(loaded);

      if (initialCourseId) {
        const target = loaded.find((c) => c.id === initialCourseId);
        if (target) setSelectedCourse(target);
      }
    } catch (err: any) {
      setLoadError(err.message || 'Unable to load courses. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [search, difficultyFilter, languageFilter, freeOnly, initialCourseId]);

  const fetchLearningPathCourseIds = useCallback(async () => {
    if (!user) return;
    try {
      const path = await apiClient<{ courses?: { courseId: string }[] }>('/learning-paths');
      const ids = new Set((path?.courses || []).map((c) => c.courseId));
      setLearningPathCourseIds(ids);
    } catch {
      // Non-fatal if path fails to prefetch
    }
  }, [user]);

  useEffect(() => {
    Promise.resolve().then(() => fetchCourses(false));
  }, [difficultyFilter, languageFilter, freeOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    Promise.resolve().then(() => fetchLearningPathCourseIds());
  }, [fetchLearningPathCourseIds]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCourses();
  };

  const enrollCourse = async (courseId: string) => {
    setIsEnrolling(true);
    setEnrollMessage(null);
    try {
      await apiClient('/learning-paths/progress', {
        method: 'POST',
        body: JSON.stringify({
          courseId,
          status: 'in_progress',
          progressPercent: 10
        })
      });
      setLearningPathCourseIds((prev) => new Set([...prev, courseId]));
      setEnrollMessage({
        type: 'success',
        text: 'Added! This course is now on your Learning Path.'
      });
    } catch (err: any) {
      setEnrollMessage({
        type: 'error',
        text: err.message || 'Could not add course to your Learning Path.'
      });
    } finally {
      setIsEnrolling(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
          {t('courses.eyebrow', 'Verified Learning Tracks')}
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          {t('courses.heading', 'Curated Course Catalogue')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('courses.subtitle')}
        </p>
      </div>

      {/* Feedback Banner */}
      {enrollMessage && (
        <div
          className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            enrollMessage.type === 'success'
              ? 'bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-400'
              : 'bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {enrollMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{enrollMessage.text}</span>
          </div>
          {enrollMessage.type === 'success' && (
            <Link
              to="/learning-path"
              className="inline-flex items-center gap-1.5 font-semibold underline"
            >
              <Route className="w-3.5 h-3.5" />
              <span>View Learning Path</span>
            </Link>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-card p-4 sm:p-5 rounded-2xl border border-border shadow-card space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('courses.searchPlaceholder', 'Search by topic, skill (e.g. React, SQL, RAG), or provider...')}
              aria-label={t('courses.searchBtn', 'Search courses')}
              className="w-full bg-secondary rounded-xl pl-9 pr-4 py-2 text-sm border border-border focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            />
          </div>
          <Button type="submit" size="sm" className="font-semibold px-4">
            {t('courses.searchBtn', 'Search')}
          </Button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-muted-foreground font-medium">
              <Filter className="w-3.5 h-3.5" />
              <span>{t('courses.filters', 'Filters:')}</span>
            </div>

            <select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="bg-secondary rounded-lg px-2.5 py-1.5 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            >
              <option value="all">{t('courses.allDifficulties', 'All Difficulties')}</option>
              <option value="Beginner">{t('common.beginner', 'Beginner')}</option>
              <option value="Intermediate">{t('common.intermediate', 'Intermediate')}</option>
              <option value="Advanced">{t('common.advanced', 'Advanced')}</option>
            </select>

            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="bg-secondary rounded-lg px-2.5 py-1.5 border border-border text-xs focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
            >
              <option value="all">{t('courses.allLanguages', 'All Languages')}</option>
              <option value="English">English</option>
              <option value="Hindi">Hindi / Hinglish</option>
              <option value="Bilingual">Bilingual</option>
            </select>

            <label className="flex items-center gap-1.5 cursor-pointer text-muted-foreground hover:text-foreground">
              <input
                type="checkbox"
                checked={freeOnly}
                onChange={(e) => setFreeOnly(e.target.checked)}
                className="rounded accent-[#C2410C]"
              />
              <span>{t('courses.freeOnly', 'Free Only')}</span>
            </label>
          </div>
          {!isLoading && (
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              {courses.length} course{courses.length === 1 ? '' : 's'} shown
            </span>
          )}
        </div>
      </div>

      {/* Courses Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-64 rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : loadError ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-border space-y-3">
          <AlertCircle className="w-10 h-10 mx-auto text-red-600" />
          <p className="text-base font-semibold text-foreground">Unable to Load Courses</p>
          <p className="text-xs text-muted-foreground">{loadError}</p>
          <Button size="sm" variant="outline" onClick={() => fetchCourses(true)}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-border text-muted-foreground space-y-2">
          <BookOpen className="w-10 h-10 mx-auto text-muted-foreground/60" />
          <p className="text-base font-semibold text-foreground">No courses found matching your criteria</p>
          <p className="text-xs">Try relaxing filters or searching for broader terms.</p>
          {(search || difficultyFilter !== 'all' || languageFilter !== 'all' || freeOnly) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSearch('');
                setDifficultyFilter('all');
                setLanguageFilter('all');
                setFreeOnly(false);
              }}
            >
              Reset Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => {
            const inPath = learningPathCourseIds.has(course.id);
            return (
              <Card
                key={course.id}
                className="flex flex-col justify-between hover:border-[#C2410C]/60 hover:shadow-md transition-all group"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <Badge variant="outline" className="text-[10px] font-semibold">
                      {course.provider}
                    </Badge>
                    <div className="flex items-center gap-1.5">
                      {inPath && <Badge variant="default">In Path</Badge>}
                      {course.isFree && <Badge variant="success">100% Free</Badge>}
                    </div>
                  </div>

                  <CardTitle
                    onClick={() => {
                      setEnrollMessage(null);
                      setSelectedCourse(course);
                    }}
                    className="text-base font-serif line-clamp-2 cursor-pointer group-hover:text-[#C2410C] transition-colors"
                  >
                    {course.title}
                  </CardTitle>

                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-3">
                    {course.skillsCovered.slice(0, 3).map((sk, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono bg-secondary px-2 py-0.5 rounded text-foreground/80 border border-border/60"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </CardHeader>

                <CardContent className="border-t border-border mt-3 pt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {course.estimatedHours} hrs
                    </span>
                    {course.rating && (
                      <span className="flex items-center gap-1 text-amber-600 font-semibold">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {course.rating}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEnrollMessage(null);
                        setSelectedCourse(course);
                      }}
                      className="font-semibold text-foreground hover:text-[#C2410C]"
                    >
                      Details
                    </button>
                    <a
                      href={course.destinationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${course.title} on ${course.provider}`}
                      className="p-1.5 rounded-md bg-[#C2410C]/10 text-[#C2410C] hover:bg-[#C2410C] hover:text-white transition-colors"
                      title="Open on provider website"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Course Detail Modal */}
      <Modal
        isOpen={!!selectedCourse}
        onClose={() => setSelectedCourse(null)}
        title={selectedCourse?.title || 'Course Overview'}
        className="max-w-2xl"
      >
        {selectedCourse && (
          <div className="space-y-5 text-xs text-foreground">
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-border">
              <Badge variant="outline">{selectedCourse.provider}</Badge>
              <Badge variant="neutral">{selectedCourse.difficulty}</Badge>
              <Badge variant="neutral">{selectedCourse.language}</Badge>
              {selectedCourse.isFree && <Badge variant="success">Free Track</Badge>}
              {selectedCourse.rating && (
                <span className="flex items-center gap-1 text-amber-600 font-bold ml-auto">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {selectedCourse.rating} ({selectedCourse.ratingSource || 'Verified Reviews'})
                </span>
              )}
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1 text-foreground">Course Description</h4>
              <p className="text-muted-foreground leading-relaxed">{selectedCourse.description}</p>
            </div>

            <div>
              <h4 className="font-semibold text-sm mb-1.5 text-foreground">Target Skills Mastered</h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedCourse.skillsCovered.map((s, idx) => (
                  <Badge key={idx} variant="default">{s}</Badge>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-secondary/50 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-muted-foreground">Estimated Time Investment:</span>
                <span className="font-bold text-foreground ml-1">{selectedCourse.estimatedHours} hours</span>
              </div>
              {learningPathCourseIds.has(selectedCourse.id) ? (
                <Link to="/learning-path">
                  <Button size="sm" variant="outline" className="font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5 text-green-600" />
                    In Learning Path — View
                  </Button>
                </Link>
              ) : (
                <Button
                  size="sm"
                  onClick={() => enrollCourse(selectedCourse.id)}
                  isLoading={isEnrolling}
                  className="font-semibold"
                >
                  Add to My Learning Path
                </Button>
              )}
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between">
              <span className="text-muted-foreground">Direct Provider Destination</span>
              <a
                href={selectedCourse.destinationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-[#C2410C] hover:underline text-sm"
              >
                <span>Go to course on {selectedCourse.provider}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
