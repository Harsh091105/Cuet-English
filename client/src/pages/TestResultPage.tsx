import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CheckCircle2, Clock, MinusCircle, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { TestAttemptDetail, TestAttemptItem } from '../types';
import { SourceBadge } from '../components/StatusPill';
import { QuestionContent } from '../components/QuestionContent';

interface ChapterBreakdown {
  chapterTitle: string;
  chapterSlug: string;
  total: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracyPercent: number;
}

export function TestResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<TestAttemptDetail | null>(null);
  const [items, setItems] = useState<TestAttemptItem[]>([]);
  const [breakdown, setBreakdown] = useState<ChapterBreakdown[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'INCORRECT' | 'UNATTEMPTED' | 'CORRECT'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!attemptId) return;
    apiRequest<{
      attempt: TestAttemptDetail;
      items: TestAttemptItem[];
      chapterBreakdown: ChapterBreakdown[];
    }>(`/tests/${attemptId}`)
      .then((res) => {
        if (res.attempt.status !== 'SUBMITTED') {
          navigate(`/exam/${attemptId}`, { replace: true });
          return;
        }
        setAttempt(res.attempt);
        setItems(res.items);
        setBreakdown(res.chapterBreakdown);
      })
      .finally(() => setLoading(false));
  }, [attemptId, navigate]);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading test result analysis...</div>;
  }
  if (!attempt) return null;

  const pct =
    attempt.maxPossibleScore > 0
      ? Math.round((attempt.scoreObtained / attempt.maxPossibleScore) * 1000) / 10
      : 0;
  const avgSec =
    attempt.totalQuestions > 0 ? Math.round(attempt.timeTakenSeconds / attempt.totalQuestions) : 0;

  const filteredItems = items.filter((item) => {
    if (filter === 'INCORRECT') return item.selectedOption !== null && item.isCorrect === false;
    if (filter === 'UNATTEMPTED') return item.selectedOption === null;
    if (filter === 'CORRECT') return item.isCorrect === true;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/mocks"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Mock Tests
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Result &amp; Solution Review — {attempt.title}
          </h1>
        </div>
        <Link
          to="/mistakes"
          className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
        >
          Open Mistake Notebook
        </Link>
      </div>

      {/* Summary Scoreboard */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
          <div className="text-xs text-indigo-700 dark:text-indigo-300">Marks Obtained</div>
          <div className="mt-1 text-xl font-extrabold text-indigo-700 dark:text-indigo-300">
            {attempt.scoreObtained} / {attempt.maxPossibleScore}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Score %</div>
          <div className="mt-1 text-xl font-bold">{pct}%</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Accuracy</div>
          <div className="mt-1 text-xl font-bold text-indigo-600">{attempt.accuracyPercent}%</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Correct</div>
          <div className="mt-1 text-xl font-bold text-emerald-600">{attempt.correctCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Incorrect</div>
          <div className="mt-1 text-xl font-bold text-rose-600">{attempt.incorrectCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Unattempted</div>
          <div className="mt-1 text-xl font-bold text-slate-500">{attempt.unattemptedCount}</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3 w-3" /> Total Time
          </div>
          <div className="mt-1 text-xl font-bold">{Math.round(attempt.timeTakenSeconds / 60)}m</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Avg / Question</div>
          <div className="mt-1 text-xl font-bold">{avgSec}s</div>
        </div>
      </div>

      {/* Chapter-wise Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-bold">Chapter-wise Performance</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-4">Chapter</th>
                <th className="py-2 pr-4">Questions</th>
                <th className="py-2 pr-4">Correct</th>
                <th className="py-2 pr-4">Incorrect</th>
                <th className="py-2 pr-4">Skipped</th>
                <th className="py-2">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {breakdown.map((b) => (
                <tr key={b.chapterSlug}>
                  <td className="py-2.5 pr-4 font-semibold">
                    <Link to={`/chapters/${b.chapterSlug}`} className="text-indigo-600 hover:underline">
                      {b.chapterTitle}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4">{b.total}</td>
                  <td className="py-2.5 pr-4 text-emerald-600">{b.correct}</td>
                  <td className="py-2.5 pr-4 text-rose-600">{b.incorrect}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{b.unattempted}</td>
                  <td className="py-2.5 font-bold">{b.accuracyPercent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Filter & Complete Question Review */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Complete Question-by-Question Review</h2>
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ALL', label: `All (${items.length})` },
            { key: 'INCORRECT', label: `Incorrect (${attempt.incorrectCount})` },
            { key: 'UNATTEMPTED', label: `Unattempted (${attempt.unattemptedCount})` },
            { key: 'CORRECT', label: `Correct (${attempt.correctCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as typeof filter)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === tab.key
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-slate-200">
                  Q.{item.orderIndex + 1} · {item.question.chapter?.title} ({item.question.examYear})
                </span>
                <SourceBadge sourceType={item.question.sourceType} />
              </div>

              <div className="flex items-center gap-2">
                {item.selectedOption === null ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
                    <MinusCircle className="h-3.5 w-3.5" /> Unattempted (0)
                  </span>
                ) : item.isCorrect ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Correct (+{item.marksAwarded})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-semibold text-rose-700">
                    <XCircle className="h-3.5 w-3.5" /> Incorrect ({item.marksAwarded})
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3">
              <QuestionContent text={item.question.questionText} />
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                const accepted = item.question.acceptedOptions || (item.question.correctOption ? [item.question.correctOption] : []);
                const isOfficial = accepted.includes(opt);
                const isStudent = item.selectedOption === opt;
                return (
                  <div
                    key={opt}
                    className={`rounded-lg border px-3 py-2 text-xs ${
                      isOfficial
                        ? 'border-emerald-500 bg-emerald-50 font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
                        : isStudent
                          ? 'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
                          : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40'
                    }`}
                  >
                    <strong>{opt})</strong> {item.question[`option${opt}`]}
                    {isOfficial && <span className="ml-2 text-emerald-700">[Official Key]</span>}
                    {isStudent && !isOfficial && <span className="ml-2 text-rose-700">[Your Answer]</span>}
                  </div>
                );
              })}
            </div>

            <div className="mt-3 flex flex-col justify-between gap-3 rounded-lg bg-slate-50 p-3.5 text-xs leading-relaxed dark:bg-slate-800/50 sm:flex-row sm:items-end">
              <div>
                <strong>Explanation:</strong>{' '}
                <span className="whitespace-pre-line">{item.question.explanation}</span>
              </div>
              <Link
                to={`/tutor?questionId=${item.questionId}`}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 font-semibold text-indigo-600 hover:bg-indigo-50"
              >
                <Bot className="h-3.5 w-3.5" />
                Ask AI Tutor
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
