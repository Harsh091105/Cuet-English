import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Check, Flag, Pause, Play, Star } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { PaletteStatus, TestAttemptDetail, TestAttemptItem } from '../types';
import { QuestionContent } from '../components/QuestionContent';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

function getInitials(name: string): string {
  const clean = name.trim().toUpperCase();
  if (!clean) return 'ST';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`;
  return clean.slice(0, 2);
}

export function ExamSimulatorPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState<TestAttemptDetail | null>(null);
  const [items, setItems] = useState<TestAttemptItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lastQuestionTickRef = useRef<number>(Date.now());
  const remainingRef = useRef<number>(0);

  useEffect(() => {
    remainingRef.current = remainingSeconds;
  }, [remainingSeconds]);

  // Load persisted CBT session from backend
  useEffect(() => {
    if (!attemptId) return;
    setLoading(true);
    apiRequest<{ attempt: TestAttemptDetail; items: TestAttemptItem[] }>(`/tests/${attemptId}`)
      .then((res) => {
        if (res.attempt.status === 'SUBMITTED') {
          navigate(`/results/${attemptId}`, { replace: true });
          return;
        }
        setAttempt(res.attempt);
        setItems(res.items);
        setCurrentIndex(res.attempt.currentQuestionIndex || 0);
        setRemainingSeconds(res.attempt.remainingSeconds);
        remainingRef.current = res.attempt.remainingSeconds;
        setIsPaused(res.attempt.status === 'PAUSED');
        lastQuestionTickRef.current = Date.now();
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load CBT exam.');
      })
      .finally(() => setLoading(false));
  }, [attemptId, navigate]);

  const submitExam = useCallback(async () => {
    if (!attemptId || submitting) return;
    setSubmitting(true);
    try {
      await apiRequest(`/tests/${attemptId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ remainingSeconds: remainingRef.current }),
      });
      navigate(`/results/${attemptId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit test.');
      setSubmitting(false);
    }
  }, [attemptId, navigate, submitting]);

  // Live 1-second countdown timer
  useEffect(() => {
    if (!attempt || !attempt.isTimed || isPaused || submitting) return;

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [attempt, isPaused, submitting, submitExam]);

  // Periodic server heartbeat every 8 seconds to prevent accidental data loss
  useEffect(() => {
    if (!attempt || isPaused || submitting) return;
    const heartbeat = window.setInterval(() => {
      if (!attemptId) return;
      void apiRequest(`/tests/${attemptId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({
          currentQuestionIndex: currentIndex,
          remainingSeconds: remainingRef.current,
        }),
      }).catch(() => {});
    }, 8000);
    return () => window.clearInterval(heartbeat);
  }, [attempt, attemptId, currentIndex, isPaused, submitting]);

  // Warn before closing tab during active timed exam
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (attempt && attempt.status !== 'SUBMITTED') {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [attempt]);

  const persistProgress = async (
    nextIndex: number,
    itemPatch?: {
      orderIndex: number;
      selectedOption?: 'A' | 'B' | 'C' | 'D' | null;
      paletteStatus?: PaletteStatus;
      isFlagged?: boolean;
      isStarred?: boolean;
    },
    extraStatus?: 'IN_PROGRESS' | 'PAUSED'
  ) => {
    if (!attemptId) return;
    const now = Date.now();
    const spent = Math.min(300, Math.max(0, Math.round((now - lastQuestionTickRef.current) / 1000)));
    lastQuestionTickRef.current = now;

    try {
      const res = await apiRequest<{ autoSubmitted?: boolean }>(`/tests/${attemptId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({
          currentQuestionIndex: nextIndex,
          remainingSeconds: remainingRef.current,
          ...(extraStatus ? { status: extraStatus } : {}),
          ...(itemPatch
            ? {
                itemUpdate: {
                  ...itemPatch,
                  timeSpentDelta: spent,
                },
              }
            : {}),
        }),
      });
      if (res.autoSubmitted) {
        navigate(`/results/${attemptId}`, { replace: true });
      }
    } catch {
      // Non-fatal transient error; local state remains intact and next heartbeat syncs
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-600">
        Loading CUET CBT Examination Interface...
      </div>
    );
  }
  if (error || !attempt || items.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center">
        <p className="text-sm font-semibold text-rose-600">{error || 'No questions loaded in this test.'}</p>
        <button
          type="button"
          onClick={() => navigate('/mocks')}
          className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Mock Hub
        </button>
      </div>
    );
  }

  const currentItem = items[currentIndex];

  const updateItemLocal = (idx: number, patch: Partial<TestAttemptItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const navigateToIndex = (targetIdx: number, leaveCurrentStatus?: PaletteStatus) => {
    const bounded = Math.max(0, Math.min(items.length - 1, targetIdx));
    const currentStatus =
      leaveCurrentStatus ||
      (currentItem.paletteStatus === 'NOT_VISITED'
        ? currentItem.selectedOption
          ? 'ATTEMPTED'
          : 'NOT_ANSWERED'
        : currentItem.paletteStatus);

    updateItemLocal(currentIndex, { paletteStatus: currentStatus });

    const targetItem = items[bounded];
    if (targetItem.paletteStatus === 'NOT_VISITED') {
      updateItemLocal(bounded, { paletteStatus: 'NOT_ANSWERED' });
    }

    setCurrentIndex(bounded);
    void persistProgress(bounded, {
      orderIndex: currentIndex,
      selectedOption: currentItem.selectedOption,
      paletteStatus: currentStatus,
    });
  };

  const handleSelectOption = (opt: 'A' | 'B' | 'C' | 'D') => {
    updateItemLocal(currentIndex, { selectedOption: opt });
    // Keep immediate selection backed up without advancing yet
    void persistProgress(currentIndex, {
      orderIndex: currentIndex,
      selectedOption: opt,
    });
  };

  const handleSaveAndNext = () => {
    const nextStatus: PaletteStatus = currentItem.selectedOption ? 'ATTEMPTED' : 'NOT_ANSWERED';
    updateItemLocal(currentIndex, { paletteStatus: nextStatus });
    const nextIdx = currentIndex + 1 < items.length ? currentIndex + 1 : currentIndex;
    if (nextIdx !== currentIndex && items[nextIdx].paletteStatus === 'NOT_VISITED') {
      updateItemLocal(nextIdx, { paletteStatus: 'NOT_ANSWERED' });
    }
    setCurrentIndex(nextIdx);
    void persistProgress(nextIdx, {
      orderIndex: currentIndex,
      selectedOption: currentItem.selectedOption,
      paletteStatus: nextStatus,
    });
  };

  const handleClear = () => {
    updateItemLocal(currentIndex, { selectedOption: null, paletteStatus: 'NOT_ANSWERED' });
    void persistProgress(currentIndex, {
      orderIndex: currentIndex,
      selectedOption: null,
      paletteStatus: 'NOT_ANSWERED',
    });
  };

  const handleSaveAndMarkForReview = () => {
    const nextStatus: PaletteStatus = currentItem.selectedOption
      ? 'ATTEMPTED_AND_MARKED'
      : 'MARKED_FOR_REVIEW';
    updateItemLocal(currentIndex, { paletteStatus: nextStatus });
    const nextIdx = currentIndex + 1 < items.length ? currentIndex + 1 : currentIndex;
    if (nextIdx !== currentIndex && items[nextIdx].paletteStatus === 'NOT_VISITED') {
      updateItemLocal(nextIdx, { paletteStatus: 'NOT_ANSWERED' });
    }
    setCurrentIndex(nextIdx);
    void persistProgress(nextIdx, {
      orderIndex: currentIndex,
      selectedOption: currentItem.selectedOption,
      paletteStatus: nextStatus,
    });
  };

  const handleMarkForReviewAndNext = () => {
    const nextStatus: PaletteStatus = currentItem.selectedOption
      ? 'ATTEMPTED_AND_MARKED'
      : 'MARKED_FOR_REVIEW';
    updateItemLocal(currentIndex, { paletteStatus: nextStatus });
    const nextIdx = currentIndex + 1 < items.length ? currentIndex + 1 : currentIndex;
    if (nextIdx !== currentIndex && items[nextIdx].paletteStatus === 'NOT_VISITED') {
      updateItemLocal(nextIdx, { paletteStatus: 'NOT_ANSWERED' });
    }
    setCurrentIndex(nextIdx);
    void persistProgress(nextIdx, {
      orderIndex: currentIndex,
      selectedOption: currentItem.selectedOption,
      paletteStatus: nextStatus,
    });
  };

  const handleTogglePause = () => {
    const nextPaused = !isPaused;
    setIsPaused(nextPaused);
    void persistProgress(currentIndex, undefined, nextPaused ? 'PAUSED' : 'IN_PROGRESS');
  };

  const handleToggleFlag = () => {
    const next = !currentItem.isFlagged;
    updateItemLocal(currentIndex, { isFlagged: next });
    void persistProgress(currentIndex, { orderIndex: currentIndex, isFlagged: next });
  };

  const handleToggleStar = async () => {
    const next = !currentItem.isStarred;
    updateItemLocal(currentIndex, { isStarred: next });
    void persistProgress(currentIndex, { orderIndex: currentIndex, isStarred: next });
    await apiRequest(`/pyqs/${currentItem.questionId}/bookmark`, { method: 'POST' }).catch(() => {});
  };

  // Status counts for Question Status Palette legend
  const counts = {
    NOT_VISITED: items.filter((i) => i.paletteStatus === 'NOT_VISITED').length,
    NOT_ANSWERED: items.filter((i) => i.paletteStatus === 'NOT_ANSWERED').length,
    ATTEMPTED: items.filter((i) => i.paletteStatus === 'ATTEMPTED').length,
    MARKED_FOR_REVIEW: items.filter((i) => i.paletteStatus === 'MARKED_FOR_REVIEW').length,
    ATTEMPTED_AND_MARKED: items.filter((i) => i.paletteStatus === 'ATTEMPTED_AND_MARKED').length,
  };

  const renderPaletteBadge = (status: PaletteStatus, label: string | number, active = false) => {
    const activeRing = active ? 'ring-2 ring-sky-500 ring-offset-1' : '';
    if (status === 'NOT_VISITED') {
      return (
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded border border-slate-400 bg-slate-200 text-xs font-semibold text-slate-700 ${activeRing}`}
        >
          {label}
        </span>
      );
    }
    if (status === 'NOT_ANSWERED') {
      return (
        <span
          className={`cbt-shape-not-answered inline-flex h-8 w-8 items-center justify-center bg-orange-600 text-xs font-bold text-white ${activeRing}`}
        >
          {label}
        </span>
      );
    }
    if (status === 'ATTEMPTED') {
      return (
        <span
          className={`cbt-shape-attempted inline-flex h-8 w-8 items-center justify-center bg-emerald-600 text-xs font-bold text-white ${activeRing}`}
        >
          {label}
        </span>
      );
    }
    if (status === 'MARKED_FOR_REVIEW') {
      return (
        <span
          className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-800 text-xs font-bold text-white ${activeRing}`}
        >
          {label}
        </span>
      );
    }
    return (
      <span
        className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full bg-violet-800 text-xs font-bold text-white ${activeRing}`}
      >
        {label}
        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-sm border border-white bg-emerald-500" />
      </span>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      {/* 1. EXACT MKVS / SCREENSHOT TOP HEADER BAR */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center border border-slate-700 bg-slate-200 text-2xl font-medium text-slate-900">
            {getInitials(attempt.candidateName)}
          </div>
          <div className="space-y-0.5 text-xs sm:text-[13px]">
            <div>
              <span className="text-slate-600">Candidate Name : </span>
              <span className="font-bold text-amber-500">{attempt.candidateName}</span>
            </div>
            <div>
              <span className="text-slate-600">Exam Name : </span>
              <span className="font-bold text-amber-500">{attempt.title}</span>
            </div>
            <div>
              <span className="text-slate-600">Subject Name : </span>
              <span className="font-bold text-amber-500">English</span>
            </div>
            <div className="flex items-center gap-1.5 pt-0.5">
              <span className="text-slate-600">Remaining Time :</span>
              <span className="rounded-full bg-[#0284c7] px-3 py-0.5 font-mono text-xs font-bold tabular-nums text-white">
                {attempt.isTimed ? formatClock(remainingSeconds) : 'Untimed'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleTogglePause}
            className="inline-flex items-center gap-1.5 rounded bg-[#0284c7] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#0369a1]"
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isPaused ? 'Resume Test' : 'Pause Test'}
          </button>
          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="inline-flex items-center gap-1.5 rounded bg-[#10b981] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#059669]"
          >
            <Check className="h-3.5 w-3.5" />
            Submit Test
          </button>
        </div>
      </header>

      {/* 2. AMBER SECTION BAR WITH BLUE ENGLISH TAB */}
      <div className="bg-[#eab308] px-3 py-2">
        <span className="inline-block rounded bg-[#0284c7] px-4 py-1.5 text-xs font-semibold text-white shadow-sm">
          English
        </span>
      </div>

      {/* 3. MAIN SPLIT BODY: LEFT QUESTION DISPLAY + RIGHT PALETTE */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left Question Area */}
        <section className="flex flex-1 flex-col justify-between bg-white">
          <div>
            {/* Question Number Badge & Marks Bar */}
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0284c7] text-xs font-bold text-white">
                  {currentIndex + 1}
                </span>
                <span className="h-6 border-r border-slate-200" />
                <span className="text-[11px] font-medium text-slate-500">
                  {currentItem.question.chapter?.title} · Official PYQ {currentItem.question.examYear}
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="font-medium text-slate-500">Marks:</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">
                  +{attempt.marksCorrect}
                </span>
                <span className="rounded-full bg-rose-50 px-2 py-0.5 font-bold text-rose-600">
                  {attempt.marksIncorrect}
                </span>
                <button
                  type="button"
                  onClick={handleToggleFlag}
                  title="Flag question"
                  className={`rounded p-1 ${
                    currentItem.isFlagged ? 'text-rose-600' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Flag className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleStar}
                  title="Bookmark question"
                  className={`rounded p-1 ${
                    currentItem.isStarred ? 'text-amber-500' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  <Star className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Question Content & Passage */}
            <div className="p-5 sm:p-6">
              {currentItem.question.rcPassage && (
                <div className="mb-5 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-serif text-sm leading-relaxed text-slate-800">
                  <div className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Reading Passage ({currentItem.question.rcPassage.passageType})
                  </div>
                  <p className="whitespace-pre-line">{currentItem.question.rcPassage.passageText}</p>
                </div>
              )}

              <div className="space-y-2">
                <QuestionContent text={currentItem.question.questionText} />

                {currentItem.question.subStatements && (
                  <div className="space-y-1 pl-1 pt-1 text-sm text-slate-800">
                    {currentItem.question.subStatements.map((stmt, i) => (
                      <div key={i}>{stmt}</div>
                    ))}
                  </div>
                )}
              </div>

              {/* 4 Stacked Option Cards with Radio Input */}
              <div className="mt-5 space-y-2.5">
                {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                  const text = currentItem.question[`option${opt}`];
                  const selected = currentItem.selectedOption === opt;
                  return (
                    <label
                      key={opt}
                      onClick={() => handleSelectOption(opt)}
                      className={`flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 text-sm transition ${
                        selected
                          ? 'border-[#0284c7] bg-sky-50/70 font-medium text-slate-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${currentItem.id}`}
                        checked={selected}
                        onChange={() => handleSelectOption(opt)}
                        className="h-4 w-4 accent-[#0284c7]"
                      />
                      <span>
                        <span className="mr-2 font-semibold text-slate-500">{opt}.</span>
                        {text}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom 2-Row CBT Action Footer */}
          <div className="border-t border-slate-200 bg-white">
            <div className="flex flex-wrap items-center gap-2.5 px-4 py-3">
              <button
                type="button"
                onClick={handleSaveAndNext}
                className="rounded bg-[#22c55e] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-sm hover:bg-[#16a34a]"
              >
                Save &amp; Next
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="rounded border border-slate-300 bg-white px-4 py-2 text-xs font-bold uppercase tracking-wide text-slate-700 hover:bg-slate-50"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleSaveAndMarkForReview}
                className="rounded bg-[#f59e0b] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-sm hover:bg-[#d97706]"
              >
                Save &amp; Mark for Review
              </button>
              <button
                type="button"
                onClick={handleMarkForReviewAndNext}
                className="rounded bg-[#0284c7] px-4 py-2 text-xs font-bold uppercase tracking-wide text-white shadow-sm hover:bg-[#0369a1]"
              >
                Mark for Review &amp; Next
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => navigateToIndex(currentIndex - 1)}
                  className="rounded bg-[#0284c7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Back
                </button>
                <span className="text-xs font-semibold text-slate-500">
                  {currentIndex + 1} / {items.length}
                </span>
              </div>
              <button
                type="button"
                disabled={currentIndex >= items.length - 1}
                onClick={() => navigateToIndex(currentIndex + 1)}
                className="rounded bg-[#0284c7] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          </div>
        </section>

        {/* Right Question Status Sidebar */}
        <aside className="w-full shrink-0 border-t border-slate-300 bg-slate-50 lg:w-[295px] lg:border-l lg:border-t-0">
          <div className="p-3.5">
            <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Question Status
            </div>

            <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-2.5 text-[11px] font-medium text-slate-700">
              <div className="flex items-center gap-2">
                {renderPaletteBadge('NOT_VISITED', counts.NOT_VISITED)}
                <span>Not Visited</span>
              </div>
              <div className="flex items-center gap-2">
                {renderPaletteBadge('NOT_ANSWERED', counts.NOT_ANSWERED)}
                <span>Not Answered</span>
              </div>
              <div className="flex items-center gap-2">
                {renderPaletteBadge('ATTEMPTED', counts.ATTEMPTED)}
                <span>Attempted</span>
              </div>
              <div className="flex items-center gap-2">
                {renderPaletteBadge('MARKED_FOR_REVIEW', counts.MARKED_FOR_REVIEW)}
                <span className="leading-tight">Marked for Review</span>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                {renderPaletteBadge('ATTEMPTED_AND_MARKED', counts.ATTEMPTED_AND_MARKED)}
                <span>Attempted &amp; Marked</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-300/80 px-3.5 py-1.5 text-xs font-bold text-slate-700">
            English
          </div>

          <div className="grid grid-cols-6 gap-2 p-3.5">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToIndex(idx)}
                className="flex items-center justify-center focus:outline-none"
                aria-label={`Question ${idx + 1}`}
              >
                {renderPaletteBadge(item.paletteStatus, idx + 1, idx === currentIndex)}
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Pause Overlay */}
      {isPaused && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
            <h2 className="text-xl font-bold text-slate-900">Examination Paused</h2>
            <p className="mt-2 text-sm text-slate-600">
              Your timer is paused at{' '}
              <span className="font-mono font-bold text-sky-700">{formatClock(remainingSeconds)}</span>{' '}
              and all answers are safely saved on the server.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/mocks')}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Save &amp; Exit to Dashboard
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                className="rounded-lg bg-[#0284c7] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0369a1]"
              >
                Resume Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Confirm Test Submission</h2>
            <p className="mt-1 text-xs text-slate-500">
              Review your question status summary before submitting for official scoring.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-emerald-50 p-3">
                <div className="font-bold text-emerald-700">
                  {counts.ATTEMPTED + counts.ATTEMPTED_AND_MARKED}
                </div>
                <div className="text-emerald-800">Attempted</div>
              </div>
              <div className="rounded-lg bg-orange-50 p-3">
                <div className="font-bold text-orange-700">{counts.NOT_ANSWERED}</div>
                <div className="text-orange-800">Not Answered</div>
              </div>
              <div className="rounded-lg bg-violet-50 p-3">
                <div className="font-bold text-violet-700">
                  {counts.MARKED_FOR_REVIEW + counts.ATTEMPTED_AND_MARKED}
                </div>
                <div className="text-violet-800">Marked for Review</div>
              </div>
              <div className="rounded-lg bg-slate-100 p-3">
                <div className="font-bold text-slate-700">{counts.NOT_VISITED}</div>
                <div className="text-slate-700">Not Visited</div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Continue Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={submitExam}
                className="rounded-lg bg-[#10b981] px-5 py-2 text-xs font-semibold text-white hover:bg-[#059669] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
