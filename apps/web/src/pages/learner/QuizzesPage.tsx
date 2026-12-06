import React, { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '../../lib/api';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import {
  Sparkles,
  Upload,
  FileCheck,
  Download,
  Play,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Clock
} from 'lucide-react';
import confetti from 'canvas-confetti';

const MAX_UPLOAD_SIZE_MB = 4;
const MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024;

interface QuizItem {
  id: string;
  title: string;
  description: string;
  creatorEmail: string;
  sourceType: string;
  questionCount: number;
  attemptCount: number;
  difficulty: string;
  language: string;
  createdAt: string;
}

interface Question {
  id: string;
  questionText: string;
  type: string;
  difficulty: string;
  options: { id: string; text: string }[];
  explanation?: string;
  correctAnswers?: string[];
  topicTag: string;
}

export function QuizzesPage({ openGenerator = false }: { openGenerator?: boolean }) {
  const { t } = useTranslation();
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);

  usePageMeta(
    t('quiz.pageTitle', 'AI Quizzes — Skill Setu'),
    t('quiz.subtitle', 'Practice with curated skill quizzes or generate custom quizzes from study materials.')
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pageFeedbackError, setPageFeedbackError] = useState<string | null>(null);

  // Creation State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(openGenerator);
  const [creationMode, setCreationMode] = useState<'upload' | 'paste' | 'topic'>('upload');
  const [title, setTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [topicPrompt, setTopicPrompt] = useState('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [extractedPreview, setExtractedPreview] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [language, setLanguage] = useState<'en' | 'hi'>('en');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Attempt State
  const [activeQuiz, setActiveQuiz] = useState<QuizItem | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [isLoadingQuiz, setIsLoadingQuiz] = useState(false);
  const [quizLoadError, setQuizLoadError] = useState<string | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userSelections, setUserSelections] = useState<Record<string, string[]>>({});
  const [timeSpent, setTimeSpent] = useState(0);
  const [isSubmittingAttempt, setIsSubmittingAttempt] = useState(false);
  const [submitAttemptError, setSubmitAttemptError] = useState<string | null>(null);
  const [attemptResult, setAttemptResult] = useState<any | null>(null);
  const [isAttemptModalOpen, setIsAttemptModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadQuizzes = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setLoadError(null);
    }
    try {
      const data = await apiClient<QuizItem[]>('/quizzes');
      setQuizzes(data || []);
    } catch (err: any) {
      setLoadError(err.message || 'Could not load quizzes. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadQuizzes(false));
  }, [loadQuizzes]);

  // Active attempt timer
  useEffect(() => {
    if (!isAttemptModalOpen || isLoadingQuiz || attemptResult || quizQuestions.length === 0) return;
    const interval = window.setInterval(() => {
      setTimeSpent((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isAttemptModalOpen, isLoadingQuiz, attemptResult, quizQuestions.length]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (ext === '.ppt') {
      setErrorMsg('Legacy binary .ppt files are not supported. Please convert to .pptx or .pdf and try again.');
      return;
    }

    if (!['.pdf', '.docx', '.pptx', '.txt'].includes(ext)) {
      setErrorMsg('Unsupported file format. Please upload a PDF, DOCX, PPTX, or TXT file.');
      return;
    }

    if (file.size === 0) {
      setErrorMsg('The selected file is empty (0 bytes). Please select a valid study document.');
      return;
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setUploadedFile(null);
      e.target.value = '';
      setErrorMsg(
        `File is too large (${(file.size / (1024 * 1024)).toFixed(1)} MB). Maximum upload size is ${MAX_UPLOAD_SIZE_MB} MB — please upload a smaller/compressed file or paste your notes directly.`
      );
      return;
    }

    const allowedClientMimes = new Set([
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'application/octet-stream'
    ]);
    if (file.type && !allowedClientMimes.has(file.type.toLowerCase())) {
      setErrorMsg(`Unsupported file type (${file.type}). Please upload a valid PDF, DOCX, PPTX, or TXT document.`);
      return;
    }

    setUploadedFile(file);
    setErrorMsg(null);
    setIsExtracting(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await apiClient<{ extractedText: string; preview: string }>('/quizzes/upload', {
        method: 'POST',
        body: formData
      });
      setPastedText(res.extractedText);
      setExtractedPreview(res.preview);
      if (!title) {
        setTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ') + ' Quiz');
      }
    } catch (err: any) {
      setUploadedFile(null);
      setErrorMsg(err.message || 'Failed to extract text from document.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleGenerate = async () => {
    if (title.trim().length < 3) {
      setErrorMsg('Please enter a quiz title (at least 3 characters).');
      return;
    }

    const material =
      creationMode === 'topic' ? topicPrompt.trim() : pastedText.trim();

    if (material.length < 20) {
      setErrorMsg(
        creationMode === 'topic'
          ? 'Please describe the topic and key concepts (at least 20 characters).'
          : 'Please provide study material text or upload a readable document (at least 20 characters).'
      );
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);

    try {
      await apiClient('/quizzes/generate', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          topicOrText: material,
          questionCount: Number(questionCount),
          difficulty,
          language,
          allowedTypes: ['single_mcq', 'true_false'],
          sourceType:
            creationMode === 'upload'
              ? 'uploaded_document'
              : creationMode === 'topic'
                ? 'topic_prompt'
                : 'pasted_text',
          sourceFilename: uploadedFile?.name
        })
      });

      confetti({ particleCount: 70, spread: 60 });
      setIsCreateModalOpen(false);
      resetForm();
      await loadQuizzes();
    } catch (err: any) {
      setErrorMsg(err.message || 'Quiz generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setPastedText('');
    setTopicPrompt('');
    setUploadedFile(null);
    setExtractedPreview('');
    setErrorMsg(null);
  };

  const startQuiz = async (quiz: QuizItem) => {
    setActiveQuiz(quiz);
    setQuizQuestions([]);
    setQuizLoadError(null);
    setSubmitAttemptError(null);
    setCurrentIdx(0);
    setUserSelections({});
    setTimeSpent(0);
    setAttemptResult(null);
    setIsLoadingQuiz(true);
    setIsAttemptModalOpen(true);

    try {
      const full = await apiClient<any>(`/quizzes/${quiz.id}`);
      setQuizQuestions(full.questions || []);
    } catch (err: any) {
      setQuizLoadError(err.message || 'Could not load quiz questions.');
    } finally {
      setIsLoadingQuiz(false);
    }
  };

  const toggleAnswer = (questionId: string, optionId: string, type: string) => {
    setSubmitAttemptError(null);
    if (type === 'multi_mcq') {
      const current = userSelections[questionId] || [];
      const updated = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      setUserSelections({ ...userSelections, [questionId]: updated });
    } else {
      setUserSelections({ ...userSelections, [questionId]: [optionId] });
    }
  };

  const submitQuizAnswers = async () => {
    if (!activeQuiz) return;
    const answersPayload = quizQuestions.map((q) => ({
      questionId: q.id,
      selectedOptions: userSelections[q.id] || []
    }));

    const hasAnyAnswer = answersPayload.some((a) => a.selectedOptions.length > 0);
    if (!hasAnyAnswer) {
      setSubmitAttemptError('Please select at least one answer before submitting.');
      return;
    }

    setIsSubmittingAttempt(true);
    setSubmitAttemptError(null);

    try {
      const result = await apiClient('/quizzes/submit', {
        method: 'POST',
        body: JSON.stringify({
          quizId: activeQuiz.id,
          timeSpentSeconds: timeSpent,
          answers: answersPayload
        })
      });

      setAttemptResult(result);
      confetti({ particleCount: 100, spread: 70 });
      loadQuizzes();
    } catch (err: any) {
      setSubmitAttemptError(err.message || 'Failed to submit quiz. Please try again.');
    } finally {
      setIsSubmittingAttempt(false);
    }
  };

  const exportPdf = async (quizId: string) => {
    setPageFeedbackError(null);
    try {
      const blob = await apiClient<Blob>(`/quizzes/${quizId}/export-pdf`);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Skill_Setu_Quiz_${quizId.slice(0, 6)}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setPageFeedbackError('Could not download PDF: ' + (err.message || 'Export failed'));
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
            {t('quiz.eyebrow', 'AI Assessment Generator')}
          </span>
          <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
            {t('quiz.heading', 'Study Quizzes & Exam Simulator')}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {t('quiz.subtitle')}
          </p>
        </div>

        <Button onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-1.5 font-semibold">
          <Sparkles className="w-4 h-4" />
          {t('quiz.createBtn', 'Create New AI Quiz')}
        </Button>
      </div>

      {pageFeedbackError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{pageFeedbackError}</span>
        </div>
      )}

      {/* Quizzes List */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-56 bg-card rounded-xl border border-border" />
          ))}
        </div>
      ) : loadError ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-border space-y-3">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <h3 className="font-serif text-lg font-bold text-foreground">Unable to Load Quizzes</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">{loadError}</p>
          <Button onClick={() => loadQuizzes(true)} size="sm" variant="outline">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
        </div>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-border text-muted-foreground space-y-3">
          <FileCheck className="w-12 h-12 text-[#C2410C] mx-auto" />
          <h3 className="font-serif text-lg font-bold text-foreground">No quizzes available yet</h3>
          <p className="text-xs max-w-sm mx-auto">
            Upload your first lecture PDF, paste notes, or enter a topic to generate an interactive practice quiz.
          </p>
          <Button onClick={() => setIsCreateModalOpen(true)} size="sm">
            Generate Your First Quiz
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {quizzes.map((quiz) => (
            <Card key={quiz.id} className="flex flex-col justify-between hover:border-[#C2410C]/50 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="outline" className="text-[10px] capitalize">
                    {quiz.difficulty}
                  </Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {quiz.questionCount} Questions
                  </span>
                </div>
                <CardTitle className="text-base font-serif line-clamp-2">{quiz.title}</CardTitle>
                <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{quiz.description}</p>
              </CardHeader>

              <CardContent className="border-t border-border mt-3 pt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => exportPdf(quiz.id)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                  title="Download printable PDF quiz with answer key"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF Export</span>
                </button>

                <Button size="sm" onClick={() => startQuiz(quiz)} className="flex items-center gap-1 text-xs">
                  <Play className="w-3.5 h-3.5" />
                  <span>Attempt Quiz</span>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Create Quiz Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Generate AI Quiz from Study Material"
        className="max-w-2xl"
      >
        <div className="space-y-4 py-2">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex flex-wrap border-b border-border pb-2 gap-4 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setCreationMode('upload')}
              className={`pb-1 ${creationMode === 'upload' ? 'text-[#C2410C] border-b-2 border-[#C2410C]' : 'text-muted-foreground'}`}
            >
              Upload File (PDF / PPTX / DOCX / TXT)
            </button>
            <button
              type="button"
              onClick={() => setCreationMode('paste')}
              className={`pb-1 ${creationMode === 'paste' ? 'text-[#C2410C] border-b-2 border-[#C2410C]' : 'text-muted-foreground'}`}
            >
              Paste Notes / Text
            </button>
            <button
              type="button"
              onClick={() => setCreationMode('topic')}
              className={`pb-1 ${creationMode === 'topic' ? 'text-[#C2410C] border-b-2 border-[#C2410C]' : 'text-muted-foreground'}`}
            >
              Topic Prompt
            </button>
          </div>

          <Input
            id="quiz-title"
            label="Quiz Title"
            placeholder="e.g. Distributed Database & Consensus Quiz"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          {creationMode === 'upload' ? (
            <div className="space-y-2">
              <label className="block text-xs font-medium text-foreground/80">Study Material File</label>
              <div
                role="button"
                tabIndex={0}
                aria-label={t('quiz.uploadPrompt', 'Click to upload study material')}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className="border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:bg-secondary/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.pptx,.txt"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                {isExtracting ? (
                  <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="w-6 h-6 animate-spin text-[#C2410C]" />
                    <span>Extracting text content from file...</span>
                  </div>
                ) : uploadedFile ? (
                  <div className="flex flex-col items-center gap-1.5 text-xs text-green-600">
                    <FileCheck className="w-8 h-8" />
                    <span className="font-semibold text-foreground">{uploadedFile.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB • Text extracted
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
                    <Upload className="w-8 h-8 text-[#C2410C]/80" />
                    <span className="font-semibold text-foreground">Click to upload study material</span>
                    <span>
                      {t(
                        'quiz.uploadFormats',
                        'Supports PDF, DOCX, PPTX, TXT (up to 4 MB; legacy .ppt not supported)'
                      )}
                    </span>
                  </div>
                )}
              </div>
              {extractedPreview && (
                <p className="text-[11px] text-muted-foreground italic truncate">
                  Preview: {extractedPreview}
                </p>
              )}
            </div>
          ) : creationMode === 'topic' ? (
            <div className="space-y-1.5">
              <label htmlFor="topic-prompt" className="block text-xs font-medium text-foreground/80">
                Topic & Focus Areas
              </label>
              <textarea
                id="topic-prompt"
                rows={4}
                value={topicPrompt}
                onChange={(e) => setTopicPrompt(e.target.value)}
                placeholder="Describe the topic, concepts, or sub-skills you want tested (at least 20 characters)..."
                className="w-full bg-secondary rounded-lg p-3 text-xs border border-border focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
              />
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="paste-material" className="block text-xs font-medium text-foreground/80">
                Paste Learning Material
              </label>
              <textarea
                id="paste-material"
                rows={5}
                value={pastedText}
                onChange={(e) => setPastedText(e.target.value)}
                placeholder="Paste lecture excerpts, technical summaries, documentation, or study notes..."
                className="w-full bg-secondary rounded-lg p-3 text-xs border border-border focus:outline-none focus:ring-1 focus:ring-[#C2410C]"
              />
            </div>
          )}

          {/* Configuration Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div>
              <label htmlFor="quiz-q-count" className="block text-[11px] font-medium text-foreground/80 mb-1">Questions</label>
              <select
                id="quiz-q-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(parseInt(e.target.value, 10))}
                className="w-full bg-secondary rounded-md p-2 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
              >
                <option value="3">3 Questions</option>
                <option value="5">5 Questions</option>
                <option value="10">10 Questions</option>
                <option value="15">15 Questions</option>
              </select>
            </div>

            <div>
              <label htmlFor="quiz-difficulty" className="block text-[11px] font-medium text-foreground/80 mb-1">Difficulty</label>
              <select
                id="quiz-difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full bg-secondary rounded-md p-2 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label htmlFor="quiz-language" className="block text-[11px] font-medium text-foreground/80 mb-1">Language</label>
              <select
                id="quiz-language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="w-full bg-secondary rounded-md p-2 text-xs border border-border focus:ring-1 focus:ring-[#C2410C]"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
            <Button variant="outline" size="sm" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleGenerate}
              isLoading={isGenerating}
              className="font-semibold shadow-md"
            >
              <Sparkles className="w-4 h-4 mr-1.5" />
              Generate Quiz with Gemini
            </Button>
          </div>
        </div>
      </Modal>

      {/* Attempt Quiz Modal */}
      <Modal
        isOpen={isAttemptModalOpen}
        onClose={() => setIsAttemptModalOpen(false)}
        title={activeQuiz?.title || 'Quiz Attempt'}
        className="max-w-2xl"
      >
        {isLoadingQuiz ? (
          <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#C2410C] mx-auto" />
            <p>Loading quiz questions...</p>
          </div>
        ) : quizLoadError ? (
          <div className="py-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
            <p className="text-sm font-semibold text-foreground">Unable to Load Quiz</p>
            <p className="text-xs text-muted-foreground">{quizLoadError}</p>
            <div className="flex justify-center gap-2">
              <Button size="sm" variant="outline" onClick={() => setIsAttemptModalOpen(false)}>
                Close
              </Button>
              {activeQuiz && (
                <Button size="sm" onClick={() => startQuiz(activeQuiz)}>
                  Retry
                </Button>
              )}
            </div>
          </div>
        ) : quizQuestions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto" />
            <p className="text-sm font-semibold text-foreground">This quiz has no questions</p>
            <Button size="sm" variant="outline" onClick={() => setIsAttemptModalOpen(false)}>
              Close
            </Button>
          </div>
        ) : attemptResult ? (
          <div className="space-y-6 py-2">
            <div className="p-6 rounded-2xl bg-secondary/50 border border-border text-center space-y-2">
              <h3 className="text-2xl font-serif font-bold text-foreground">
                Quiz Evaluation Result
              </h3>
              <div className="text-4xl font-serif font-bold text-[#C2410C] py-1">
                {attemptResult.scorePercentage}%
              </div>
              <p className="text-xs text-muted-foreground">
                Answered <strong className="text-foreground">{attemptResult.correctAnswersCount}</strong> out of <strong className="text-foreground">{attemptResult.totalQuestions}</strong> questions correctly in {timeSpent}s.
              </p>
            </div>

            {attemptResult.weakTopics?.length > 0 && (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-2 text-xs">
                <div className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  Identified Weak Topics to Review
                </div>
                {attemptResult.weakTopics.map((wt: any, idx: number) => (
                  <div key={idx} className="pl-5 border-l-2 border-amber-500/50 py-1">
                    <div className="font-semibold text-foreground">{wt.topic} ({wt.incorrectCount} incorrect)</div>
                    <p className="text-muted-foreground mt-0.5">{wt.reviewRecommendation}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {attemptResult.answers?.map((ans: any, idx: number) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-lg border text-xs space-y-1 ${
                    ans.isCorrect ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/30 bg-red-500/5'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {ans.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    )}
                    <span>Q{idx + 1}: {ans.isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </div>
                  <p className="text-muted-foreground pl-6">{ans.explanation}</p>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => activeQuiz && exportPdf(activeQuiz.id)}
                className="flex-1 flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                Export Quiz PDF
              </Button>
              <Button onClick={() => setIsAttemptModalOpen(false)} className="flex-1">
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 py-2">
            <div className="space-y-2 border-b border-border pb-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground tabular-nums">
                  Question {currentIdx + 1} of {quizQuestions.length}
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {timeSpent}s
                  </span>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {quizQuestions[currentIdx].topicTag}
                  </Badge>
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full bg-[#C2410C] transition-all duration-300"
                  style={{
                    width: `${Math.round(((currentIdx + 1) / Math.max(1, quizQuestions.length)) * 100)}%`
                  }}
                />
              </div>
            </div>

            {submitAttemptError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{submitAttemptError}</span>
              </div>
            )}

            <div className="text-sm font-semibold text-foreground leading-relaxed">
              {quizQuestions[currentIdx].questionText}
            </div>

            <div className="space-y-2.5">
              {quizQuestions[currentIdx].options.map((opt, optIdx) => {
                const isSelected = (userSelections[quizQuestions[currentIdx].id] || []).includes(opt.id);
                const optionLabel = String.fromCharCode(65 + optIdx);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      toggleAnswer(
                        quizQuestions[currentIdx].id,
                        opt.id,
                        quizQuestions[currentIdx].type
                      )
                    }
                    className={`w-full text-left p-3.5 rounded-xl border text-xs transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-[#C2410C] bg-[#C2410C]/10 text-foreground ring-1 ring-[#C2410C]'
                        : 'border-border bg-card text-foreground/85 hover:bg-secondary/60'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-md mt-0.5 border flex items-center justify-center flex-shrink-0 font-bold text-[10px] ${
                        isSelected
                          ? 'bg-[#C2410C] border-[#C2410C] text-white'
                          : 'border-border bg-secondary text-muted-foreground'
                      }`}
                    >
                      {isSelected ? <CheckCircle2 className="w-3 h-3" /> : optionLabel}
                    </div>
                    <span className="leading-relaxed">{opt.text}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((prev) => Math.max(0, prev - 1))}
              >
                Previous
              </Button>

              {currentIdx < quizQuestions.length - 1 ? (
                <Button
                  size="sm"
                  onClick={() => setCurrentIdx((prev) => Math.min(quizQuestions.length - 1, prev + 1))}
                >
                  Next
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={submitQuizAnswers}
                  isLoading={isSubmittingAttempt}
                  className="font-semibold shadow-md"
                >
                  Submit Quiz
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
