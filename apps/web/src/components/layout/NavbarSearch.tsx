import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, BookOpen, Target, ArrowRight, Loader2, X } from 'lucide-react';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

export interface SkillSearchItem {
  id: string;
  code: string;
  name: string;
  description: string;
  domain?: { name: string };
}

export function filterMatchingSkills<T extends SkillSearchItem>(
  skills: T[],
  query: string,
  limit?: number
): T[] {
  const qLower = query.trim().toLowerCase();
  if (!qLower) return [];
  const matches = (skills || []).filter(
    (s) =>
      s.name.toLowerCase().includes(qLower) ||
      s.code.toLowerCase().includes(qLower) ||
      (s.description || '').toLowerCase().includes(qLower) ||
      (s.domain?.name || '').toLowerCase().includes(qLower)
  );
  return typeof limit === 'number' ? matches.slice(0, limit) : matches;
}

interface CourseSearchItem {
  id: string;
  title: string;
  provider: string;
  difficulty: string;
}

// Module-level cache for public skills catalog to avoid redundant requests
let cachedSkills: SkillSearchItem[] | null = null;
let skillsPromise: Promise<SkillSearchItem[]> | null = null;

async function fetchPublicSkills(): Promise<SkillSearchItem[]> {
  if (cachedSkills) return cachedSkills;
  if (!skillsPromise) {
    skillsPromise = apiClient<SkillSearchItem[]>('/competency/skills')
      .then((res) => {
        cachedSkills = res || [];
        return cachedSkills;
      })
      .catch((err) => {
        skillsPromise = null;
        throw err;
      });
  }
  return skillsPromise;
}

interface NavbarSearchProps {
  className?: string;
  onNavigate?: () => void;
}

export function NavbarSearch({ className, onNavigate }: NavbarSearchProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [matchedSkills, setMatchedSkills] = useState<SkillSearchItem[]>([]);
  const [matchedCourses, setMatchedCourses] = useState<CourseSearchItem[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const [skillsRes, coursesRes] = await Promise.all([
          fetchPublicSkills(),
          apiClient<{ data: CourseSearchItem[] }>(`/courses?search=${encodeURIComponent(trimmed)}&limit=4`)
        ]);

        if (cancelled) return;
        const filteredSkills = filterMatchingSkills(skillsRes || [], trimmed, 4);

        setMatchedSkills(filteredSkills);
        setMatchedCourses(coursesRes?.data || []);
      } catch {
        if (!cancelled) {
          setSearchError('Could not load instant suggestions.');
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsOpen(false);
    onNavigate?.();
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSelectCourse = (courseId: string) => {
    setIsOpen(false);
    setQuery('');
    onNavigate?.();
    navigate(`/courses/${courseId}`);
  };

  const handleSelectSkill = (skill: SkillSearchItem) => {
    setIsOpen(false);
    setQuery('');
    onNavigate?.();
    if (user) {
      navigate(`/assessments?skillId=${skill.id}`);
    } else {
      navigate(`/search?q=${encodeURIComponent(skill.name)}`);
    }
  };

  const hasResults = matchedSkills.length > 0 || matchedCourses.length > 0;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <form onSubmit={handleSubmit} role="search" className="relative flex items-center">
        <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (val.trim().length < 2) {
              setMatchedSkills([]);
              setMatchedCourses([]);
              setSearchError(null);
              setIsSearching(false);
            } else {
              setIsSearching(true);
            }
            setIsOpen(true);
          }}
          onFocus={() => {
            if (query.trim().length >= 2) setIsOpen(true);
          }}
          placeholder={t('nav.searchPlaceholder', 'Search courses & skills...')}
          aria-label="Search courses and skills"
          className="w-full bg-secondary/80 border border-border rounded-lg pl-8 pr-7 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#C2410C]/60 focus:border-[#C2410C]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setMatchedSkills([]);
              setMatchedCourses([]);
              setSearchError(null);
              setIsSearching(false);
              setIsOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-2 text-muted-foreground hover:text-foreground"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </form>

      {isOpen && query.trim().length >= 2 && (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 mt-1.5 rounded-xl border border-border bg-card shadow-xl z-50 overflow-hidden min-w-[260px]"
        >
          {isSearching ? (
            <div className="p-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C2410C]" />
              <span>Searching courses &amp; skills...</span>
            </div>
          ) : searchError ? (
            <div className="p-3 text-xs text-muted-foreground text-center">{searchError}</div>
          ) : !hasResults ? (
            <div className="p-4 text-center space-y-2">
              <p className="text-xs text-muted-foreground">No instant matches for &ldquo;{query.trim()}&rdquo;.</p>
              <button
                type="button"
                onClick={() => {
                  const trimmed = query.trim();
                  setIsOpen(false);
                  onNavigate?.();
                  navigate(`/search?q=${encodeURIComponent(trimmed)}`);
                }}
                className="text-xs font-semibold text-[#C2410C] hover:underline"
              >
                Open full search page
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border max-h-80 overflow-y-auto">
              {matchedSkills.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Skills
                  </div>
                  {matchedSkills.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      onClick={() => handleSelectSkill(skill)}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-muted flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Target className="w-3.5 h-3.5 text-[#C2410C] flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">{skill.name}</div>
                          {skill.domain?.name && (
                            <div className="text-[10px] text-muted-foreground truncate">{skill.domain.name}</div>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] font-medium text-[#C2410C] flex-shrink-0">
                        {user ? 'Assess' : 'Explore'}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {matchedCourses.length > 0 && (
                <div className="p-2">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Courses
                  </div>
                  {matchedCourses.map((course) => (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => handleSelectCourse(course.id)}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-muted flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <BookOpen className="w-3.5 h-3.5 text-[#1B2A4A] dark:text-blue-400 flex-shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">{course.title}</div>
                          <div className="text-[10px] text-muted-foreground truncate">
                            {course.provider} • {course.difficulty}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const trimmed = query.trim();
                  setIsOpen(false);
                  onNavigate?.();
                  navigate(`/search?q=${encodeURIComponent(trimmed)}`);
                }}
                className="w-full px-3 py-2.5 bg-secondary/40 hover:bg-secondary text-xs font-semibold text-[#C2410C] flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>See all results for &ldquo;{query.trim()}&rdquo;</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
