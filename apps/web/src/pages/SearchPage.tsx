import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../lib/usePageMeta';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Search, Target, BookOpen, Clock, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';
import { filterMatchingSkills } from '../components/layout/NavbarSearch';

interface SkillResult {
  id: string;
  code: string;
  name: string;
  description: string;
  category: string;
  domain?: { name: string };
}

interface CourseResult {
  id: string;
  title: string;
  provider: string;
  difficulty: string;
  estimatedHours: number;
  isFree: boolean;
  description: string;
}

export function SearchPage() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  usePageMeta(
    t('search.pageTitle', 'Search Courses & Skills — Skill Setu'),
    t('search.metaDescription', 'Search verified diagnostic skills and free curated learning tracks across Skill Setu.')
  );

  const [inputQuery, setInputQuery] = useState(initialQuery);
  const [skills, setSkills] = useState<SkillResult[]>([]);
  const [courses, setCourses] = useState<CourseResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setSkills([]);
      setCourses([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [allSkills, coursesRes] = await Promise.all([
        apiClient<SkillResult[]>('/competency/skills'),
        apiClient<{ data: CourseResult[] }>(`/courses?search=${encodeURIComponent(trimmed)}&limit=50`)
      ]);

      const matchedSkills = filterMatchingSkills(allSkills || [], trimmed);

      setSkills(matchedSkills);
      setCourses(coursesRes?.data || []);
    } catch (err: any) {
      setError(err.message || 'Search failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    Promise.resolve().then(() => {
      setInputQuery(q);
      void runSearch(q);
    });
  }, [searchParams, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputQuery.trim();
    setSearchParams(trimmed ? { q: trimmed } : {});
  };

  const activeQuery = (searchParams.get('q') || '').trim();

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
          {t('search.eyebrow', 'Platform Search')}
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          {t('search.heading', 'Search Courses & Skills')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('search.subtitle', 'Find verified diagnostic skills and curated free courses across all 7 competency domains.')}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-card p-4 rounded-xl border border-border shadow-sm flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
          <input
            type="search"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder={t('search.placeholder', 'Search by skill, topic, provider, or technology (e.g., React, SQL, Docker)...')}
            aria-label={t('search.heading', 'Search courses and skills')}
            className="w-full bg-secondary rounded-lg pl-9 pr-4 py-2 text-sm border border-border focus:outline-none focus:ring-2 focus:ring-[#C2410C]/60"
          />
        </div>
        <Button type="submit" size="sm" className="px-5 font-semibold">
          {t('search.button', 'Search')}
        </Button>
      </form>

      {!activeQuery ? (
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <Search className="w-10 h-10 text-muted-foreground mx-auto" />
            <h2 className="font-serif text-xl font-bold text-foreground">
              {t('search.emptyPromptTitle', 'Enter a skill or course keyword')}
            </h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {t('search.emptyPromptDesc')}
            </p>
            <div className="pt-2">
              <Link to="/courses">
                <Button variant="outline" size="sm">
                  {t('search.browseAll', 'Browse All Courses')}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : isLoading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-32 bg-card rounded-xl border border-border" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-40 bg-card rounded-xl border border-border" />
            <div className="h-40 bg-card rounded-xl border border-border" />
          </div>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="font-serif text-xl font-bold text-foreground">Search Unavailable</h2>
            <p className="text-xs text-muted-foreground">{error}</p>
            <Button size="sm" variant="outline" onClick={() => runSearch(activeQuery)}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              {t('common.retry', 'Try Again')}
            </Button>
          </CardContent>
        </Card>
      ) : skills.length === 0 && courses.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <BookOpen className="w-10 h-10 text-muted-foreground mx-auto" />
            <h2 className="font-serif text-xl font-bold text-foreground">
              {t('search.noResultsPrefix', 'No results for')} &ldquo;{activeQuery}&rdquo;
            </h2>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {t('search.noResultsDesc')}
            </p>
            <div className="pt-2">
              <Link to="/courses">
                <Button variant="outline" size="sm">
                  {t('search.browseAll', 'Browse All Courses')}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {/* Matching Skills */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif font-bold text-xl text-foreground flex items-center gap-2">
                <Target className="w-5 h-5 text-[#C2410C] dark:text-orange-400" />
                {t('search.matchingSkills', 'Matching Skills')} ({skills.length})
              </h2>
            </div>

            {skills.length === 0 ? (
              <p className="text-xs text-muted-foreground">No skill taxonomy entries matched &ldquo;{activeQuery}&rdquo;.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {skills.map((skill) => (
                  <Card key={skill.id} className="flex flex-col justify-between">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <Badge variant="outline" className="text-[10px]">
                          {skill.domain?.name || skill.category}
                        </Badge>
                        <span className="text-[10px] font-mono text-muted-foreground">{skill.code}</span>
                      </div>
                      <CardTitle className="text-base font-serif">{skill.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-muted-foreground line-clamp-2">{skill.description}</p>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                        <Link
                          to={`/courses?search=${encodeURIComponent(skill.name)}`}
                          className="text-xs font-medium text-foreground/80 hover:text-[#C2410C] dark:hover:text-orange-400 hover:underline"
                        >
                          {t('search.relatedCourses', 'Related Courses')}
                        </Link>
                        <Link
                          to={user ? `/assessments?skillId=${skill.id}` : `/login`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#C2410C] dark:text-orange-400 hover:underline"
                        >
                          <span>{user ? t('search.takeAssessment', 'Take Assessment') : t('search.signInToAssess', 'Sign in to Assess')}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>

          {/* Matching Courses */}
          <section className="space-y-4">
            <h2 className="font-serif font-bold text-xl text-foreground flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#C2410C] dark:text-orange-400" />
              {t('search.matchingCourses', 'Matching Courses')} ({courses.length})
            </h2>

            {courses.length === 0 ? (
              <p className="text-xs text-muted-foreground">No courses matched &ldquo;{activeQuery}&rdquo;.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {courses.map((course) => (
                  <Card key={course.id} className="flex flex-col justify-between hover:border-[#C2410C]/50 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <Badge variant="outline" className="text-[10px]">{course.provider}</Badge>
                        {course.isFree && <Badge variant="success">{t('common.free', 'Free')}</Badge>}
                      </div>
                      <CardTitle className="text-base font-serif line-clamp-2">
                        <Link to={`/courses/${course.id}`} className="hover:text-[#C2410C] dark:hover:text-orange-400 transition-colors">
                          {course.title}
                        </Link>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-xs text-muted-foreground line-clamp-2">{course.description}</p>
                      <div className="flex items-center justify-between pt-2 border-t border-border text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {course.estimatedHours} hrs • {course.difficulty}
                        </span>
                        <Link
                          to={`/courses/${course.id}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#C2410C] dark:text-orange-400 hover:underline"
                        >
                          <span>View</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
