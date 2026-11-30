import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Bot, CheckCircle2, Eye, EyeOff, RotateCcw, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { PyqQuestion } from '../types';
import { QuestionContent } from './QuestionContent';
import { SourceBadge } from './StatusPill';

interface PracticeResult {
  isCorrect?: boolean;
  correctOption: string;
  acceptedOptions: string[];
  isDropped?: boolean;
  explanation: string;
  grammarRuleTested?: string | null;
}

export function InteractivePyqCard({
  question,
  displayNumber,
  chapterSlugFallback,
  showChapterBadge = false,
  onBookmarkToggled,
}: {
  question: PyqQuestion;
  displayNumber: number;
  chapterSlugFallback?: string;
  showChapterBadge?: boolean;
  onBookmarkToggled?: () => void;
}) {
  const [selectedOption, setSelectedOption] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState<PracticeResult | null>(null);
  const [checking, setChecking] = useState(false);
  const [bookmarked, setBookmarked] = useState(Boolean(question.isBookmarked));

  const targetSlug = question.chapter?.slug || chapterSlugFallback || 'sentence-correction';
  const accepted =
    feedback?.acceptedOptions ||
    question.acceptedOptions ||
    (question.correctOption && question.correctOption !== 'DROPPED' ? [question.correctOption] : []);

  const handleSelect = async (opt: 'A' | 'B' | 'C' | 'D') => {
    if (checking || selectedOption) return;
    setSelectedOption(opt);
    setChecking(true);
    try {
      const res = await apiRequest<PracticeResult>(`/chapters/${targetSlug}/practice-check`, {
        method: 'POST',
        body: JSON.stringify({ questionId: question.id, selectedOption: opt }),
      });
      setFeedback(res);
      setRevealed(true);
    } finally {
      setChecking(false);
    }
  };

  const handleToggleReveal = () => {
    if (revealed && !selectedOption) {
      setRevealed(false);
      return;
    }
    setRevealed(true);
  };

  const handleReset = () => {
    setSelectedOption(null);
    setFeedback(null);
    setRevealed(false);
  };

  const handleBookmark = async () => {
    const res = await apiRequest<{ isBookmarked: boolean }>(`/pyqs/${question.id}/bookmark`, {
      method: 'POST',
    });
    setBookmarked(res.isBookmarked);
    onBookmarkToggled?.();
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded bg-blue-50 px-2 py-0.5 font-bold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            #{displayNumber} · {question.examYear}
            {question.qNo ? ` · Q.${question.qNo}` : ''}
          </span>
          {showChapterBadge && question.chapter && (
            <Link
              to={`/chapters/${question.chapter.slug}`}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              {question.chapter.title}
            </Link>
          )}
          {question.shiftName && <span className="text-slate-500">{question.shiftName}</span>}
          <SourceBadge sourceType={question.sourceType} />
          {question.userStatus === 'CORRECT' && !selectedOption && (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              Solved Correctly Before
            </span>
          )}
          {question.userStatus === 'INCORRECT' && !selectedOption && (
            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
              Needs Retry
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleBookmark}
          className={`rounded-lg p-1.5 transition ${
            bookmarked
              ? 'bg-amber-50 text-amber-600'
              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Bookmark PYQ"
        >
          <Bookmark className="h-4 w-4" />
        </button>
      </div>

      {question.rcPassage && (
        <div className="mt-3 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-serif text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          <strong className="block pb-1 font-sans text-[11px] uppercase tracking-wide text-slate-500">
            {question.rcPassage.title}
          </strong>
          <p className="whitespace-pre-line">{question.rcPassage.passageText}</p>
        </div>
      )}

      <div className="mt-3">
        <QuestionContent text={question.questionText} />
      </div>

      {/* Interactive Options — No Pre-Marked Correct Answer */}
      <div className="mt-4 space-y-2">
        {(['A', 'B', 'C', 'D'] as const).map((opt) => {
          const optText = question[`option${opt}`];
          const isPicked = selectedOption === opt;
          const isRightOpt = revealed && accepted.includes(opt);
          const isWrongPick = revealed && isPicked && !accepted.includes(opt) && !(feedback?.isDropped || question.isDropped);

          return (
            <button
              key={opt}
              type="button"
              disabled={checking || Boolean(selectedOption)}
              onClick={() => handleSelect(opt)}
              className={`flex w-full items-center justify-between rounded-lg border px-4 py-2.5 text-left text-sm transition ${
                isRightOpt
                  ? 'border-emerald-500 bg-emerald-50 font-medium text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
                  : isWrongPick
                    ? 'border-rose-500 bg-rose-50 text-rose-900 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-200'
                    : isPicked
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/40'
                      : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700 dark:hover:bg-slate-800/50'
              }`}
            >
              <span>
                <strong className="mr-2 text-slate-500 dark:text-slate-400">{opt}.</strong>
                {optText}
              </span>
              {isRightOpt && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
              {isWrongPick && <XCircle className="h-4 w-4 shrink-0 text-rose-600" />}
            </button>
          );
        })}
      </div>

      {/* Controls: Show/Hide Answer + Reset */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {!selectedOption && (
            <button
              type="button"
              onClick={handleToggleReveal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {revealed ? 'Hide Answer' : 'Show Answer & Explanation'}
            </button>
          )}
          {(selectedOption || revealed) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Try Again
            </button>
          )}
        </div>

        {revealed && (
          <Link
            to={`/tutor?questionId=${question.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
          >
            <Bot className="h-3.5 w-3.5" />
            Ask AI Tutor
          </Link>
        )}
      </div>

      {/* Revealed Explanation (Only after clicking an option or clicking Show Answer) */}
      {revealed && (
        <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
          <div className="font-bold text-slate-900 dark:text-white">
            {feedback
              ? feedback.isCorrect
                ? '✓ Correct (+5)'
                : `✗ Incorrect (-1) · Official Key: ${accepted.join(' & ')}`
              : question.isDropped
                ? 'Official Status: Dropped by NTA'
                : `Official NTA Answer Key: Option ${accepted.join(' & ')}`}
          </div>
          <p className="mt-1 whitespace-pre-line">
            {feedback?.explanation || question.explanation}
          </p>
          <div className="mt-1.5 text-[11px] text-slate-500">
            Source: {question.sourceReference}
          </div>
        </div>
      )}
    </div>
  );
}
