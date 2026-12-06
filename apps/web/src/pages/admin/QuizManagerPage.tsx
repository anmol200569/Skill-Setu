import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import { Trash2, Eye, EyeOff, Pencil, Search, AlertCircle, RefreshCw, Sparkles } from 'lucide-react';

interface EditableQuestion {
  id?: string;
  questionText: string;
  type: 'single_mcq' | 'multi_mcq' | 'true_false';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  options: { id: string; text: string }[];
  correctAnswers: string[];
  explanation: string;
  topicTag: string;
}

export function QuizManagerPage() {
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Edit Quiz & Questions Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingQuizId, setEditingQuizId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editDifficulty, setEditDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [editPublished, setEditPublished] = useState(true);
  const [editQuestions, setEditQuestions] = useState<EditableQuestion[]>([]);
  const [isLoadingEdit, setIsLoadingEdit] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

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

  const openEditModal = async (quizId: string) => {
    setEditError(null);
    setEditingQuizId(quizId);
    setIsEditModalOpen(true);
    setIsLoadingEdit(true);

    try {
      const full = await apiClient<any>(`/quizzes/${quizId}`);
      setEditTitle(full.title || '');
      setEditDescription(full.description || '');
      setEditDifficulty(full.difficulty || 'intermediate');
      setEditPublished(Boolean(full.isPublished));
      setEditQuestions(
        (full.questions || []).map((q: any) => ({
          id: q.id,
          questionText: q.questionText,
          type: q.type || 'single_mcq',
          difficulty: q.difficulty || 'intermediate',
          options: q.options || [],
          correctAnswers: q.correctAnswers || [],
          explanation: q.explanation || '',
          topicTag: q.topicTag || 'General'
        }))
      );
    } catch (err: any) {
      setEditError(err.message || 'Failed to load quiz details.');
    } finally {
      setIsLoadingEdit(false);
    }
  };

  const updateQuestionField = (qIdx: number, patch: Partial<EditableQuestion>) => {
    setEditQuestions((prev) => prev.map((q, idx) => (idx === qIdx ? { ...q, ...patch } : q)));
  };

  const updateQuestionOptionText = (qIdx: number, optId: string, text: string) => {
    setEditQuestions((prev) =>
      prev.map((q, idx) =>
        idx === qIdx
          ? {
              ...q,
              options: q.options.map((o) => (o.id === optId ? { ...o, text } : o))
            }
          : q
      )
    );
  };

  const toggleCorrectOption = (qIdx: number, optId: string) => {
    setEditQuestions((prev) =>
      prev.map((q, idx) => {
        if (idx !== qIdx) return q;
        if (q.type === 'multi_mcq') {
          const exists = q.correctAnswers.includes(optId);
          const next = exists
            ? q.correctAnswers.filter((id) => id !== optId)
            : [...q.correctAnswers, optId];
          return { ...q, correctAnswers: next.length > 0 ? next : [optId] };
        }
        return { ...q, correctAnswers: [optId] };
      })
    );
  };

  const handleSaveQuizEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuizId) return;
    setEditError(null);

    if (editTitle.trim().length < 3) {
      setEditError('Quiz title must be at least 3 characters.');
      return;
    }

    setIsSavingEdit(true);
    try {
      await apiClient(`/quizzes/${editingQuizId}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle.trim(),
          description: editDescription.trim(),
          difficulty: editDifficulty,
          isPublished: editPublished,
          questions: editQuestions
        })
      });
      setIsEditModalOpen(false);
      await loadQuizzes();
    } catch (err: any) {
      setEditError(err.message || 'Failed to save quiz updates.');
    } finally {
      setIsSavingEdit(false);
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
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
          Assessment Studio
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          Quiz Governance &amp; Publishing
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review, edit questions, publish, and moderate practice and AI-generated quizzes.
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
        <div className="space-y-4">
          <div className="bg-card p-3.5 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quizzes by title, creator, or difficulty..."
                aria-label="Filter quizzes"
                className="w-full bg-secondary rounded-lg pl-9 pr-3 py-1.5 text-xs border border-border focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
            </div>
            <span className="text-xs text-muted-foreground tabular-nums">
              {quizzes.filter((q) =>
                !searchQuery.trim()
                  ? true
                  : q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    (q.creatorEmail || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                    (q.difficulty || '').toLowerCase().includes(searchQuery.toLowerCase())
              ).length}{' '}
              of {quizzes.length} quizzes
            </span>
          </div>

          <div className="bg-card rounded-xl border border-border overflow-x-auto shadow-card">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-secondary/70 text-muted-foreground font-semibold border-b border-border">
                <tr>
                  <th className="p-3.5">Title</th>
                  <th className="p-3.5">Creator</th>
                  <th className="p-3.5">Questions</th>
                  <th className="p-3.5">Attempts</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border tabular-nums">
                {quizzes
                  .filter((q) =>
                    !searchQuery.trim()
                      ? true
                      : q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (q.creatorEmail || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
                        (q.difficulty || '').toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((q) => (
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
                  <td className="p-3.5 text-right space-x-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(q.id)}
                      aria-label={`Edit ${q.title}`}
                      className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground"
                      title="Edit quiz and questions"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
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
                        onClick={() => setConfirmDeleteId(q.id)}
                        aria-label={`Delete ${q.title}`}
                        className="p-1.5 rounded hover:bg-red-500/10 text-red-600"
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
        </div>
      )}

      {/* Edit Quiz & Questions Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Edit Quiz &amp; Questions"
        className="max-w-3xl"
      >
        {isLoadingEdit ? (
          <div className="py-10 text-center text-xs text-muted-foreground">Loading quiz questions...</div>
        ) : (
          <form onSubmit={handleSaveQuizEdits} className="space-y-4 py-2">
            {editError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                id="edit-quiz-title"
                label="Quiz Title"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="edit-quiz-diff" className="block text-xs font-medium text-foreground/80 mb-1">
                    Difficulty
                  </label>
                  <select
                    id="edit-quiz-diff"
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value as any)}
                    className="w-full bg-secondary rounded-lg p-2 text-xs border border-border"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div className="flex items-end pb-1.5">
                  <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editPublished}
                      onChange={(e) => setEditPublished(e.target.checked)}
                      className="accent-[#C2410C]"
                    />
                    <span>Published</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-quiz-desc" className="text-xs font-medium text-foreground/80">
                Description
              </label>
              <textarea
                id="edit-quiz-desc"
                rows={2}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="w-full bg-secondary rounded-lg p-2 text-xs border border-border"
              />
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Questions ({editQuestions.length})
              </h4>
              {editQuestions.map((q, qIdx) => (
                <div key={q.id || qIdx} className="p-3.5 rounded-xl border border-border bg-secondary/20 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">Question {qIdx + 1}</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`Topic tag for question ${qIdx + 1}`}
                        value={q.topicTag}
                        onChange={(e) => updateQuestionField(qIdx, { topicTag: e.target.value })}
                        placeholder="Topic"
                        className="bg-card border border-border rounded px-2 py-0.5 text-[11px] w-28"
                      />
                      <select
                        aria-label={`Difficulty for question ${qIdx + 1}`}
                        value={q.difficulty}
                        onChange={(e) => updateQuestionField(qIdx, { difficulty: e.target.value as any })}
                        className="bg-card border border-border rounded px-1.5 py-0.5 text-[11px]"
                      >
                        <option value="beginner">Beginner</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="advanced">Advanced</option>
                      </select>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    aria-label={`Question ${qIdx + 1} text`}
                    value={q.questionText}
                    onChange={(e) => updateQuestionField(qIdx, { questionText: e.target.value })}
                    className="w-full bg-card rounded-lg p-2 text-xs border border-border"
                  />
                  <div className="space-y-1.5">
                    {q.options.map((opt) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <input
                          type={q.type === 'multi_mcq' ? 'checkbox' : 'radio'}
                          name={`correct-${qIdx}`}
                          checked={q.correctAnswers.includes(opt.id)}
                          onChange={() => toggleCorrectOption(qIdx, opt.id)}
                          className="accent-[#C2410C]"
                          title="Mark as correct answer"
                        />
                        <input
                          type="text"
                          value={opt.text}
                          onChange={(e) => updateQuestionOptionText(qIdx, opt.id, e.target.value)}
                          className="flex-1 bg-card border border-border rounded px-2 py-1 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                  <input
                    type="text"
                    aria-label={`Question ${qIdx + 1} explanation`}
                    value={q.explanation}
                    onChange={(e) => updateQuestionField(qIdx, { explanation: e.target.value })}
                    placeholder="Explanation..."
                    className="w-full bg-card border border-border rounded px-2 py-1 text-[11px]"
                  />
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-border flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsEditModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" isLoading={isSavingEdit} className="font-semibold">
                Save Quiz &amp; Questions
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
