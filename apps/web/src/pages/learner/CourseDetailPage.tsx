import React, { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Star,
  CheckCircle2,
  AlertCircle,
  Route,
  RefreshCw,
  BookOpen
} from 'lucide-react';

interface CourseDetail {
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
  courseSkills?: { skill: { id: string; code: string; name: string } }[];
}

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useTranslation();

  const [course, setCourse] = useState<CourseDetail | null>(null);

  usePageMeta(
    course ? `${course.title} — Skill Setu` : t('courses.pageTitle', 'Course Details — Skill Setu'),
    course?.description || t('courses.metaDescription')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [inPath, setInPath] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadCourse = useCallback(async (showSpinner = true) => {
    if (!id) return;
    if (showSpinner) {
      setIsLoading(true);
      setError(null);
    }
    try {
      const data = await apiClient<CourseDetail>(`/courses/${id}`);
      setCourse(data);
    } catch (err: any) {
      setError(err.message || 'Course not found.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    Promise.resolve().then(() => loadCourse(false));
  }, [loadCourse]);

  useEffect(() => {
    if (!user || !id) return;
    apiClient<{ courses?: { courseId: string }[] }>('/learning-paths')
      .then((path) => {
        const exists = (path?.courses || []).some((c) => c.courseId === id);
        setInPath(exists);
      })
      .catch(() => {});
  }, [user, id]);

  const handleAddToPath = async () => {
    if (!course) return;
    setIsAdding(true);
    setActionMessage(null);
    try {
      await apiClient('/learning-paths/progress', {
        method: 'POST',
        body: JSON.stringify({
          courseId: course.id,
          status: 'in_progress',
          progressPercent: 10
        })
      });
      setInPath(true);
      setActionMessage({
        type: 'success',
        text: 'Course added to your Learning Path!'
      });
    } catch (err: any) {
      setActionMessage({
        type: 'error',
        text: err.message || 'Failed to add course to Learning Path.'
      });
    } finally {
      setIsAdding(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 w-40 bg-card rounded border border-border" />
        <div className="h-72 bg-card rounded-2xl border border-border" />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="py-14 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h2 className="font-serif text-xl font-bold text-foreground">Course Unavailable</h2>
            <p className="text-xs text-muted-foreground">{error || 'This course could not be found.'}</p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/courses">
                <Button size="sm" variant="outline">
                  <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                  Back to Catalogue
                </Button>
              </Link>
              <Button size="sm" onClick={() => loadCourse(true)}>
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const skillBadges =
    course.courseSkills && course.courseSkills.length > 0
      ? course.courseSkills.map((cs) => cs.skill.name)
      : course.skillsCovered;

  return (
    <div className="max-w-4xl mx-auto space-y-6 editorial-enter">
      <Link
        to="/courses"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Course Catalogue
      </Link>

      <Card className="shadow-card">
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{course.provider}</Badge>
            <Badge variant="neutral">{course.difficulty}</Badge>
            <Badge variant="neutral">{course.language}</Badge>
            {course.isFree && <Badge variant="success">100% Free</Badge>}
            {course.rating && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 ml-auto">
                <Star className="w-4 h-4 fill-current" />
                {course.rating} ({course.ratingSource || 'Verified'})
              </span>
            )}
          </div>

          <CardTitle className="text-2xl sm:text-3xl font-serif">{course.title}</CardTitle>

          <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#C2410C]" />
              Estimated {course.estimatedHours} hours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#C2410C]" />
              Provider: {course.provider}
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {actionMessage && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                actionMessage.type === 'success'
                  ? 'bg-green-500/10 border-green-500/20 text-green-700 dark:text-green-400'
                  : 'bg-red-500/10 border-red-500/20 text-red-600'
              }`}
            >
              <span className="font-medium">{actionMessage.text}</span>
              {actionMessage.type === 'success' && (
                <Link to="/learning-path" className="font-semibold underline inline-flex items-center gap-1">
                  <Route className="w-3.5 h-3.5" />
                  Open Learning Path
                </Link>
              )}
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Overview</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{course.description}</p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-2">Skills Covered</h3>
            <div className="flex flex-wrap gap-2">
              {skillBadges.map((label, idx) => (
                <Badge key={idx} variant="default">
                  {label}
                </Badge>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {user ? (
              inPath ? (
                <Link to="/learning-path">
                  <Button variant="outline" className="w-full sm:w-auto">
                    <CheckCircle2 className="w-4 h-4 mr-2 text-green-600" />
                    View on My Learning Path
                  </Button>
                </Link>
              ) : (
                <Button onClick={handleAddToPath} isLoading={isAdding} className="w-full sm:w-auto">
                  Add to My Learning Path
                </Button>
              )
            ) : (
              <Link to="/login">
                <Button variant="outline" className="w-full sm:w-auto">
                  Sign In to Add to Learning Path
                </Button>
              </Link>
            )}

            <a
              href={course.destinationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#1B2A4A] text-white text-sm font-semibold hover:opacity-95 transition-opacity"
            >
              <span>Open Course on {course.provider}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
