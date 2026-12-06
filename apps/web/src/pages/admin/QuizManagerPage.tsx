import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { Trash2, Eye, EyeOff, AlertCircle, RefreshCw, Sparkles } from 'lucide-react';

export function QuizManagerPage() {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadQuizzes = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const data = await apiClient<any[]>('/quizzes?publishedOnly=false');
      setQuizzes(data || []);
    } catch (err: any) {
      setLoadError(err.message || 'Failed to load quizzes.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadQuizzes(false));
  }, [loadQuizzes]);

  const togglePublish = async (quiz: any) => {
    setActionError(null);
    try {
      await apiClient(`/quizzes/${quiz.id}`, {
        method: 'PUT',
        body: JSON.stringify({ isPublished: !quiz.isPublished })
      });
      await loadQuizzes();
    } catch (err: any) {
      setActionError(err.message || 'Could not update quiz publish status.');
    }
  };

  const handleDelete = async (id: string) => {
    setActionError(null);
    try {
      await apiClient(`/quizzes/${id}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      await loadQuizzes();
    } catch (err: any) {
      setActionError(err.message || 'Delete failed.');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C]">
          Assessment Studio
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          Quiz Governance &amp; Publishing
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review, publish, and moderate practice and AI-generated quizzes across the organization.
        </p>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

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
            <h3 className="font-serif text-lg font-bold text-foreground">Unable to Load Quizzes</h3>
            <p className="text-xs text-muted-foreground">{loadError}</p>
            <Button size="sm" variant="outline" onClick={() => loadQuizzes(true)}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : quizzes.length === 0 ? (
        <Card>
          <CardContent className="py-14 text-center space-y-2">
            <Sparkles className="w-10 h-10 text-muted-foreground mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">No quizzes created yet</h3>
            <p className="text-xs text-muted-foreground">
              Seeded or AI-generated quizzes will appear here for moderation.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="bg-card rounded-xl border border-border overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[640px]">
            <thead className="bg-secondary/60 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5">Title</th>
                <th className="p-3.5">Creator</th>
                <th className="p-3.5">Questions</th>
                <th className="p-3.5">Attempts</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {quizzes.map((q) => (
                <tr key={q.id} className="hover:bg-muted/40 transition-colors">
                  <td className="p-3.5 font-medium text-foreground max-w-xs truncate">
                    {q.title}
                  </td>
                  <td className="p-3.5 text-muted-foreground">{q.creatorEmail}</td>
                  <td className="p-3.5">{q.questionCount}</td>
                  <td className="p-3.5">{q.attemptCount || 0}</td>
                  <td className="p-3.5">
                    <Badge variant={q.isPublished ? 'success' : 'neutral'}>
                      {q.isPublished ? 'Published' : 'Draft / Hidden'}
                    </Badge>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => togglePublish(q)}
                      aria-label={q.isPublished ? `Hide ${q.title}` : `Publish ${q.title}`}
                      className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      title={q.isPublished ? 'Hide from learners' : 'Publish for learners'}
                    >
                      {q.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                    {confirmDeleteId === q.id ? (
                      <span className="inline-flex items-center gap-1">
                        <Button size="sm" variant="danger" onClick={() => handleDelete(q.id)}>
                          Confirm
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                          Cancel
                        </Button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${q.title}`}
                        onClick={() => setConfirmDeleteId(q.id)}
                        className="p-1.5 rounded hover:bg-red-500/10 text-red-600"
                        title="Delete quiz"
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
    </div>
  );
}
