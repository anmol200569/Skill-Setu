import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Plus, Trash2, ExternalLink, Search, AlertCircle, RefreshCw } from 'lucide-react';

export function CourseManagerPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // New Course form
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('freeCodeCamp');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [skillsCovered, setSkillsCovered] = useState('react, ts-js');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [estimatedHours, setEstimatedHours] = useState(15);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const loadCourses = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const res = await apiClient<{ data: any[] }>('/courses?limit=100');
      setCourses(res.data || []);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load courses.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadCourses(false));
  }, [loadCourses]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (title.trim().length < 3) {
      setFormError('Course title must be at least 3 characters.');
      return;
    }
    if (!destinationUrl.trim().startsWith('http')) {
      setFormError('Please enter a valid URL starting with https:// or http://.');
      return;
    }
    if (description.trim().length < 5) {
      setFormError('Please provide a short course description (at least 5 characters).');
      return;
    }

    setIsSaving(true);
    try {
      await apiClient('/courses', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          provider: provider.trim(),
          destinationUrl: destinationUrl.trim(),
          skillsCovered: skillsCovered
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          difficulty,
          estimatedHours: Number(estimatedHours),
          language: 'English',
          isFree: true,
          description: description.trim()
        })
      });

      setIsModalOpen(false);
      setTitle('');
      setDestinationUrl('');
      setDescription('');
      await loadCourses();
    } catch (err: any) {
      setFormError(err.message || 'Failed to add course.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    setActionError(null);
    try {
      await apiClient(`/courses/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      await loadCourses();
    } catch (err: any) {
      setActionError(err.message || 'Delete failed.');
    }
  };

  const filtered = courses.filter(
    (c) =>
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.provider.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
            Content Management
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
            Course Catalogue Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage verified learning materials from freeCodeCamp, Microsoft Learn, NPTEL, CS50, and Google Cloud.
          </p>
        </div>

        <Button
          onClick={() => {
            setFormError(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Learning Track
        </Button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="bg-card p-4 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter courses..."
            aria-label="Filter courses"
            className="w-full bg-secondary rounded-lg pl-9 pr-3 py-2 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
          />
        </div>
        <span className="text-xs text-muted-foreground font-medium">
          Total Tracks: {courses.length}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : loadError ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">Unable to Load Courses</h3>
            <p className="text-xs text-muted-foreground">{loadError}</p>
            <Button size="sm" variant="outline" onClick={() => loadCourses(true)}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <h3 className="font-serif text-lg font-bold text-foreground">
              {courses.length === 0 ? 'No courses in library yet' : 'No courses match your search'}
            </h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {courses.length === 0
                ? 'Add curated technical courses to connect skills with verified learning tracks.'
                : 'Try adjusting your filter or clearing the search box.'}
            </p>
            <div className="pt-1 flex justify-center gap-2">
              {search && (
                <Button size="sm" variant="outline" onClick={() => setSearch('')}>
                  Clear Search
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setIsModalOpen(true);
                }}
              >
                <Plus className="w-3.5 h-3.5 mr-1.5" />
                Add Learning Track
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[600px]">
            <thead className="bg-secondary/60 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5">Course Title</th>
                <th className="p-3.5">Provider</th>
                <th className="p-3.5">Difficulty</th>
                <th className="p-3.5">Hours</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((course) => (
                <tr key={course.id} className="hover:bg-muted/40 transition-colors">
                  <td className="p-3.5 font-medium text-foreground max-w-xs truncate">
                    {course.title}
                  </td>
                  <td className="p-3.5">
                    <Badge variant="outline">{course.provider}</Badge>
                  </td>
                  <td className="p-3.5">{course.difficulty}</td>
                  <td className="p-3.5">{course.estimatedHours} hrs</td>
                  <td className="p-3.5 text-right space-x-2">
                    <a
                      href={course.destinationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${course.title}`}
                      className="inline-flex p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    {confirmDeleteId === course.id ? (
                      <span className="inline-flex items-center gap-1">
                        <Button size="sm" variant="danger" onClick={() => handleDeleteCourse(course.id)}>
                          Confirm
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </Button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${course.title}`}
                        onClick={() => setConfirmDeleteId(course.id)}
                        className="inline-flex p-1.5 rounded hover:bg-red-500/10 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Course Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add New Learning Track"
        className="max-w-md"
      >
        <form onSubmit={handleCreateCourse} className="space-y-4 py-2">
          {formError && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <Input
            id="course-title"
            label="Course Title"
            placeholder="e.g. System Design Primer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Input
            id="course-provider"
            label="Provider Name"
            placeholder="e.g. Microsoft Learn, freeCodeCamp"
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          />
          <Input
            id="course-url"
            label="Destination URL"
            placeholder="https://..."
            value={destinationUrl}
            onChange={(e) => setDestinationUrl(e.target.value)}
          />
          <Input
            id="course-skills"
            label="Skills Covered (comma-separated codes)"
            placeholder="react, ts-js, nodejs"
            value={skillsCovered}
            onChange={(e) => setSkillsCovered(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="course-diff" className="text-xs font-medium text-foreground/80">
                Difficulty
              </label>
              <select
                id="course-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full bg-secondary rounded-lg p-2 text-xs border border-border"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <Input
                id="course-hours"
                label="Estimated Hours"
                type="number"
                min="1"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(parseInt(e.target.value, 10) || 10)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="course-desc" className="text-xs font-medium text-foreground/80">
              Short Description
            </label>
            <textarea
              id="course-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-secondary rounded-lg p-2 text-xs border border-border"
            />
          </div>
          <div className="pt-4 border-t border-border flex justify-end gap-2">
            <Button variant="outline" size="sm" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" type="submit" isLoading={isSaving}>
              Save Course
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
