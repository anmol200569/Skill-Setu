import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiClient } from '../../lib/api';
import { useTranslation } from 'react-i18next';
import { usePageMeta } from '../../lib/usePageMeta';
import { Button, buttonVariants } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/Card';
import { Modal } from '../../components/ui/Modal';
import {
  Award,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RefreshCw,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface Skill {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  domain?: { name: string };
  questionCount?: number;
}

interface Question {
  id: string;
  skillId: string;
  questionText: string;
  type: string;
  difficulty: string;
  options: { id: string; text: string }[];
}

export function AssessmentsPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();

  usePageMeta(
    t('assessment.pageTitle', 'Diagnostic Assessments — Skill Setu'),
    t('assessment.subtitle', 'Take targeted diagnostic assessments to verify skill proficiency.')
  );
  const requestedSkillId = searchParams.get('skillId');
  const handledQuerySkillRef = useRef<string | null>(null);

  const [skills, setSkills] = useState<Skill[]>([]);
  const [userSkills, setUserSkills] = useState<any[]>([]);
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [history, setHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);

  // Active Assessment State (Adaptive Flow)
  const [activeSkill, setActiveSkill] = useState<Skill | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isAdaptiveMode, setIsAdaptiveMode] = useState(false);
  const [questionSource, setQuestionSource] = useState<'llm' | 'seeded_bank'>('seeded_bank');
  const [totalAdaptiveTarget, setTotalAdaptiveTarget] = useState(5);
  const [currentDifficulty, setCurrentDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [adaptationNotice, setAdaptationNotice] = useState<{
    direction: 'up' | 'down';
    wasCorrect: boolean;
    nextDifficulty: string;
    explanation: string;
  } | null>(null);
  const [isAdvancingAdaptive, setIsAdvancingAdaptive] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [assessmentResult, setAssessmentResult] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const startAssessment = useCallback(async (skill: Skill) => {
    setActiveSkill(skill);
    setQuestions([]);
    setQuestionsError(null);
    setSubmitError(null);
    setAdaptationNotice(null);
    setCurrentQuestionIdx(0);
    setSelectedAnswers({});
    setAssessmentResult(null);
    setIsLoadingQuestions(true);
    setIsModalOpen(true);

    try {
      const res = await apiClient<any>(`/assessment/questions/${skill.id}?mode=adaptive`);
      if (Array.isArray(res)) {
        setIsAdaptiveMode(false);
        setQuestionSource('seeded_bank');
        setQuestions(res);
        setCurrentDifficulty((res[0]?.difficulty as any) || 'intermediate');
      } else if (res?.initialQuestion) {
        setIsAdaptiveMode(true);
        setQuestionSource(res.source || 'seeded_bank');
        setCurrentDifficulty(res.initialDifficulty || 'intermediate');
        setTotalAdaptiveTarget(Math.min(5, Math.max(1, res.totalAvailable || 5)));
        setQuestions([res.initialQuestion]);
      } else {
        setIsAdaptiveMode(false);
        setQuestions(res?.questions || []);
      }
    } catch (err: any) {
      setQuestionsError(err.message || 'Failed to load diagnostic questions for this skill.');
    } finally {
      setIsLoadingQuestions(false);
    }
  }, []);

  const loadAssessmentData = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setIsLoading(true);
      setPageError(null);
    }
    try {
      const [skillsData, profileData, historyData] = await Promise.all([
        apiClient<Skill[]>('/competency/skills'),
        apiClient<any>('/profile'),
        apiClient<any[]>('/assessment/history')
      ]);
      const loadedSkills = skillsData || [];
      setSkills(loadedSkills);
      setUserSkills(profileData?.userSkills || []);
      setHistory(historyData || []);

      if (requestedSkillId && handledQuerySkillRef.current !== requestedSkillId) {
        const match = loadedSkills.find((s) => s.id === requestedSkillId || s.code === requestedSkillId);
        if (match) {
          handledQuerySkillRef.current = requestedSkillId;
          if (match.domain?.name) {
            setSelectedDomain(match.domain.name);
          }
          if (match.questionCount === undefined || match.questionCount > 0) {
            void startAssessment(match);
          }
          setSearchParams({}, { replace: true });
        }
      }
    } catch (err: any) {
      setPageError(err.message || 'Unable to load diagnostic assessments.');
    } finally {
      setIsLoading(false);
    }
  }, [requestedSkillId, setSearchParams, startAssessment]);

  useEffect(() => {
    Promise.resolve().then(() => loadAssessmentData(false));
  }, [loadAssessmentData]);

  const toggleOption = (questionId: string, optionId: string, type: string) => {
    setSubmitError(null);
    if (type === 'multi_mcq') {
      const current = selectedAnswers[questionId] || [];
      const updated = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      setSelectedAnswers({ ...selectedAnswers, [questionId]: updated });
    } else {
      setSelectedAnswers({ ...selectedAnswers, [questionId]: [optionId] });
    }
  };

  const submitTest = async (explicitAnswers?: Record<string, string[]>) => {
    if (!activeSkill) return;
    const answersMap = explicitAnswers || selectedAnswers;
    const answersPayload = questions.map((q) => ({
      questionId: q.id,
      selectedOptions: answersMap[q.id] || []
    }));

    const hasAnySelection = answersPayload.some((a) => a.selectedOptions.length > 0);
    if (!hasAnySelection) {
      setSubmitError('Please select an answer for at least one question before submitting.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const result = await apiClient('/assessment/submit', {
        method: 'POST',
        body: JSON.stringify({
          skillId: activeSkill.id,
          answers: answersPayload
        })
      });

      setAssessmentResult(result);
      confetti({ particleCount: 80, spread: 60 });

      const [historyData, profileData] = await Promise.all([
        apiClient<any[]>('/assessment/history'),
        apiClient<any>('/profile')
      ]);
      setHistory(historyData || []);
      setUserSkills(profileData?.userSkills || []);
    } catch (err: any) {
      setSubmitError(err.message || 'Failed to submit assessment. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAdaptiveAdvance = async () => {
    if (!activeSkill) return;
    const currentQ = questions[currentQuestionIdx];
    if (!currentQ) return;

    const currentSelections = selectedAnswers[currentQ.id] || [];
    if (currentSelections.length === 0) {
      setSubmitError('Please select an answer before proceeding.');
      return;
    }

    if (questions.length >= totalAdaptiveTarget) {
      await submitTest();
      return;
    }

    setIsAdvancingAdaptive(true);
    setSubmitError(null);
    try {
      const nextStep = await apiClient<any>('/assessment/adaptive/next', {
        method: 'POST',
        body: JSON.stringify({
          skillId: activeSkill.id,
          questionId: currentQ.id,
          selectedOptions: currentSelections,
          currentDifficulty,
          seenQuestionIds: questions.map((q) => q.id)
        })
      });

      setCurrentDifficulty(nextStep.nextDifficulty || currentDifficulty);
      setAdaptationNotice({
        direction: nextStep.direction === 'up' ? 'up' : 'down',
        wasCorrect: Boolean(nextStep.isCorrect),
        nextDifficulty: nextStep.nextDifficulty || currentDifficulty,
        explanation: nextStep.explanation || ''
      });

      if (nextStep.nextQuestion) {
        setQuestions((prev) => [...prev, nextStep.nextQuestion]);
        setCurrentQuestionIdx((prev) => prev + 1);
      } else {
        await submitTest();
      }
    } catch (err: any) {
      setSubmitError(err.message || 'Could not load next adaptive question.');
    } finally {
      setIsAdvancingAdaptive(false);
    }
  };

  const domains = Array.from(new Set(skills.map((s) => s.domain?.name).filter(Boolean)));

  const filteredSkills = skills.filter((s) =>
    selectedDomain === 'all' ? true : s.domain?.name === selectedDomain
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#C2410C] dark:text-orange-400">
          {t('assessment.eyebrow', 'Practical Competency Verification')}
        </span>
        <h1 className="text-3xl font-serif font-bold text-foreground mt-1">
          {t('assessment.title', 'Diagnostic Assessments')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          {t('assessment.subtitle')}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-44 rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : pageError ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">Failed to Load Assessments</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">{pageError}</p>
            <Button size="sm" variant="outline" onClick={() => loadAssessmentData(true)}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              {t('common.retry', 'Try Again')}
            </Button>
          </CardContent>
        </Card>
      ) : skills.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <HelpCircle className="w-10 h-10 text-muted-foreground mx-auto" />
            <h3 className="font-serif text-lg font-bold text-foreground">
              {t('assessment.emptyTitle', 'No Skills Available')}
            </h3>
            <p className="text-xs text-muted-foreground">
              {t('assessment.emptyDesc', 'Skills will appear here once the competency framework is populated.')}
            </p>
            <div className="pt-2">
              <Link to="/courses" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
                {t('courses.backToCatalogue', 'Browse Courses')}
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Domain Filter Pills */}
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedDomain('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                selectedDomain === 'all'
                  ? 'bg-[#C2410C] text-white'
                  : 'bg-secondary text-secondary-foreground hover:bg-muted'
              }`}
            >
              All Domains ({skills.length})
            </button>
            {domains.map((dom) => (
              <button
                type="button"
                key={dom}
                onClick={() => setSelectedDomain(dom as string)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  selectedDomain === dom
                    ? 'bg-[#C2410C] text-white'
                    : 'bg-secondary text-secondary-foreground hover:bg-muted'
                }`}
              >
                {dom}
              </button>
            ))}
          </div>

          {/* Skills Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSkills.map((skill) => {
              const userSkill = userSkills.find((us) => us.skillId === skill.id);
              const hasVerified = userSkill?.verifiedScore !== null && userSkill?.verifiedScore !== undefined;
              const hasQuestions = skill.questionCount === undefined || skill.questionCount > 0;

              return (
                <Card key={skill.id} className="flex flex-col justify-between hover:border-[#C2410C]/50 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="outline" className="text-[10px]">
                        {skill.domain?.name || skill.category}
                      </Badge>
                      {hasVerified ? (
                        <Badge variant="success">Verified {userSkill.verifiedScore}/5</Badge>
                      ) : (
                        <Badge variant="neutral">Self: {userSkill?.selfAssessedLevel || 1}/5</Badge>
                      )}
                    </div>
                    <CardTitle className="text-base font-serif">{skill.name}</CardTitle>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{skill.description}</p>
                  </CardHeader>

                  <CardContent className="border-t border-border mt-3 flex items-center justify-between pt-3">
                    <div className="text-xs text-muted-foreground">
                      Effective: <strong className="text-foreground">{userSkill?.effectiveScore || userSkill?.selfAssessedLevel || 1}/5</strong>
                    </div>

                    {hasQuestions ? (
                      <Button
                        size="sm"
                        variant={hasVerified ? 'outline' : 'primary'}
                        onClick={() => startAssessment(skill)}
                        className="text-xs"
                      >
                        {hasVerified ? 'Re-assess' : 'Start Diagnostic'}
                      </Button>
                    ) : (
                      <span className="text-[11px] text-muted-foreground italic">
                        Diagnostic unavailable
                      </span>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Recent Assessment History */}
      {history.length > 0 && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#C2410C]" />
              Recent Diagnostic Attempts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border text-xs">
              {history.slice(0, 5).map((att) => (
                <div key={att.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-foreground">{att.skillName}</span>
                    <span className="text-muted-foreground ml-2">
                      ({att.correctQuestions}/{att.totalQuestions} correct)
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-foreground">{Math.round(att.score)}%</span>
                    <Badge variant="success">Level {att.assessedLevel}/5</Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Diagnostic Player Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={activeSkill ? `Diagnostic: ${activeSkill.name}` : 'Assessment'}
        className="max-w-2xl"
      >
        {isLoadingQuestions ? (
          <div className="py-12 text-center text-sm text-muted-foreground space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#C2410C] mx-auto" />
            <p>Loading curated diagnostic questions...</p>
          </div>
        ) : questionsError ? (
          <div className="py-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
            <p className="text-sm font-semibold text-foreground">Could not load questions</p>
            <p className="text-xs text-muted-foreground">{questionsError}</p>
            <div className="flex justify-center gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                Close
              </Button>
              {activeSkill && (
                <Button size="sm" onClick={() => startAssessment(activeSkill)}>
                  Retry
                </Button>
              )}
            </div>
          </div>
        ) : questions.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <HelpCircle className="w-9 h-9 text-muted-foreground mx-auto" />
            <p className="text-sm font-semibold text-foreground">No Diagnostic Questions Available</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Questions have not been configured for this skill yet.
            </p>
            <Button variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
              Close
            </Button>
          </div>
        ) : assessmentResult ? (
          <div className="space-y-6 py-2">
            <div className="p-6 rounded-2xl bg-secondary/50 border border-border text-center space-y-2">
              <Award className="w-12 h-12 text-[#C2410C] mx-auto" />
              <h3 className="text-2xl font-serif font-bold text-foreground">
                Diagnostic Complete!
              </h3>
              <p className="text-sm text-muted-foreground">
                You scored <strong className="text-foreground">{assessmentResult.scorePercentage}%</strong> ({assessmentResult.correctQuestions}/{assessmentResult.totalQuestions} questions correct)
              </p>
              <div className="pt-2">
                <Badge variant="success" className="text-sm px-4 py-1 font-semibold">
                  Assessed Proficiency: Level {assessmentResult.assessedLevel} of 5
                </Badge>
              </div>
            </div>

            <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
              {assessmentResult.evaluatedAnswers?.map((ans: any, idx: number) => (
                <div
                  key={ans.questionId}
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
                    <span>Question {idx + 1}: {ans.isCorrect ? 'Correct' : 'Incorrect'}</span>
                  </div>
                  <p className="text-muted-foreground pl-6">{ans.explanation}</p>
                </div>
              ))}
            </div>

            <Button onClick={() => setIsModalOpen(false)} className="w-full">
              Close & Update Skill Dashboard
            </Button>
          </div>
        ) : (
          <div className="space-y-5 py-2">
            {/* Progress Bar & Adaptive Difficulty Header */}
            <div className="space-y-2 border-b border-border pb-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">
                  Question {currentQuestionIdx + 1} of{' '}
                  {isAdaptiveMode ? totalAdaptiveTarget : questions.length}
                </span>
                <div className="flex items-center gap-2">
                  {questionSource === 'llm' && (
                    <Badge variant="outline" className="text-[10px]">
                      AI Generated
                    </Badge>
                  )}
                  <Badge
                    variant={
                      (questions[currentQuestionIdx].difficulty || currentDifficulty) === 'advanced'
                        ? 'high'
                        : (questions[currentQuestionIdx].difficulty || currentDifficulty) === 'beginner'
                          ? 'success'
                          : 'neutral'
                    }
                    className="capitalize text-[10px]"
                  >
                    {questions[currentQuestionIdx].difficulty || currentDifficulty}
                  </Badge>
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full bg-[#C2410C] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        ((currentQuestionIdx + 1) /
                          (isAdaptiveMode ? totalAdaptiveTarget : questions.length)) *
                          100
                      )
                    )}%`
                  }}
                />
              </div>
            </div>

            {adaptationNotice && isAdaptiveMode && (
              <div
                className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                  adaptationNotice.wasCorrect
                    ? 'bg-green-500/5 border-green-500/20 text-green-700 dark:text-green-400'
                    : 'bg-amber-500/5 border-amber-500/20 text-amber-700 dark:text-amber-400'
                }`}
              >
                {adaptationNotice.direction === 'up' ? (
                  <TrendingUp className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <span className="font-semibold">
                    Previous answer {adaptationNotice.wasCorrect ? 'correct' : 'incorrect'} — next difficulty adapted to{' '}
                    <span className="capitalize">{adaptationNotice.nextDifficulty}</span>.
                  </span>
                </div>
              </div>
            )}

            {submitError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="text-sm font-semibold text-foreground leading-relaxed">
              {questions[currentQuestionIdx].questionText}
            </div>

            <div className="space-y-2.5">
              {questions[currentQuestionIdx].options.map((opt, optIdx) => {
                const isSelected = (selectedAnswers[questions[currentQuestionIdx].id] || []).includes(opt.id);
                const optionLabel = String.fromCharCode(65 + optIdx);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      toggleOption(
                        questions[currentQuestionIdx].id,
                        opt.id,
                        questions[currentQuestionIdx].type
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
              {isAdaptiveMode ? (
                <>
                  <span className="text-[11px] text-muted-foreground">
                    Adaptive diagnostic adjusts difficulty as you answer
                  </span>
                  {questions.length >= totalAdaptiveTarget ? (
                    <Button
                      size="sm"
                      onClick={() => submitTest()}
                      isLoading={isSubmitting}
                      className="font-semibold shadow-md"
                    >
                      Finish &amp; Calculate Proficiency
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={handleAdaptiveAdvance}
                      isLoading={isAdvancingAdaptive}
                      className="font-semibold flex items-center gap-1.5"
                    >
                      <span>Check &amp; Next Question</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentQuestionIdx === 0}
                    onClick={() => setCurrentQuestionIdx((prev) => Math.max(0, prev - 1))}
                  >
                    Previous
                  </Button>

                  {currentQuestionIdx < questions.length - 1 ? (
                    <Button
                      size="sm"
                      onClick={() => setCurrentQuestionIdx((prev) => Math.min(questions.length - 1, prev + 1))}
                    >
                      Next Question
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => submitTest()}
                      isLoading={isSubmitting}
                      className="font-semibold shadow-md"
                    >
                      Submit Assessment
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
