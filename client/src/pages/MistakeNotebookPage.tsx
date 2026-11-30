import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookMarked, Bot, CheckCircle2, MonitorPlay } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { PyqQuestion } from '../types';
import { SourceBadge } from '../components/StatusPill';

interface MistakeRow {
  id: string;
  lastWrongOption: string;
  mistakeCount: number;
  consecutiveCorrectSinceMistake: number;
  isMastered: boolean;
  lastMistakeAt: string;
  chapter: { id: string; slug: string; title: string; category: string };
  question: PyqQuestion;
}

const FILTERS = [
  { key: 'RECENT', label: 'Recently Incorrect' },
  { key: 'MOST_FREQUENT', label: 'Most Frequently Incorrect' },
  { key: 'GRAMMAR', label: 'Grammar Mistakes' },
  { key: 'VOCABULARY', label: 'Vocabulary Mistakes' },
  { key: 'READING_COMPREHENSION', label: 'Reading Comprehension' },
  { key: 'PYQ_ONLY', label: 'Official PYQ Mistakes' },
];

export function MistakeNotebookPage() {
  const navigate = useNavigate();
  const [mistakes, setMistakes] = useState<MistakeRow[]>([]);
  const [filter, setFilter] = useState('RECENT');
  const [includeMastered, setIncludeMastered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ filter, includeMastered: String(includeMastered) });
    apiRequest<{ mistakes: MistakeRow[] }>(`/mistakes?${params.toString()}`)
      .then((res) => setMistakes(res.mistakes))
      .finally(() => setLoading(false));
  }, [filter, includeMastered]);

  const practiceMistakes = async () => {
    setError(null);
    try {
      const res = await apiRequest<{ attemptId: string }>('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          title: 'Mistake Notebook Revision Test',
          mode: 'MISTAKE_REVISION',
          totalQuestions: Math.min(50, Math.max(1, mistakes.filter((m) => !m.isMastered).length)),
          durationMinutes: 30,
          marksCorrect: 5,
          marksIncorrect: -1,
          revisionMode: true,
        }),
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start mistake revision test.');
    }
  };

  const activeCount = mistakes.filter((m) => !m.isMastered).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <BookMarked className="h-6 w-6 text-rose-600" />
            Personal Mistake Notebook
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every incorrect answer is stored automatically. Questions stay active until answered correctly <strong>3 consecutive times</strong> during revision.
          </p>
        </div>

        <button
          type="button"
          onClick={practiceMistakes}
          disabled={activeCount === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MonitorPlay className="h-4 w-4" />
          Practise My Mistakes ({activeCount})
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === f.key
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={includeMastered}
            onChange={(e) => setIncludeMastered(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Show Mastered Mistakes
        </label>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading mistake notebook...</div>
      ) : mistakes.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h3 className="mt-3 text-base font-bold">No active mistakes right now</h3>
          <p className="mt-1 text-sm text-slate-500">
            Any incorrect answer during practice drills or CBT mocks will automatically be captured here with rule explanations.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {mistakes.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl border bg-white p-5 dark:bg-slate-900 ${
                m.isMastered ? 'border-emerald-200 dark:border-emerald-900/50' : 'border-rose-200 dark:border-rose-900/50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/chapters/${m.chapter.slug}`}
                    className="font-bold text-indigo-600 hover:underline"
                  >
                    {m.chapter.title}
                  </Link>
                  <span className="text-slate-400">· CUET {m.question.examYear}</span>
                  <SourceBadge sourceType={m.question.sourceType} />
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded bg-rose-50 px-2 py-0.5 font-semibold text-rose-700">
                    Mistakes: {m.mistakeCount}×
                  </span>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    Mastery: {m.consecutiveCorrectSinceMistake}/3
                  </span>
                </div>
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                {m.question.questionText}
              </p>

              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                  <strong>Your Incorrect Choice ({m.lastWrongOption}):</strong>{' '}
                  {m.question[`option${m.lastWrongOption as 'A' | 'B' | 'C' | 'D'}`]}
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <strong>Official Answer ({m.question.correctOption}):</strong>{' '}
                  {m.question[`option${m.question.correctOption as 'A' | 'B' | 'C' | 'D'}`]}
                </div>
              </div>

              <div className="mt-3 flex flex-col justify-between gap-2 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/50 sm:flex-row sm:items-end">
                <div>
                  <strong>Rule &amp; Explanation:</strong> {m.question.explanation}
                </div>
                <Link
                  to={`/tutor?questionId=${m.question.id}`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 font-semibold text-indigo-600 hover:bg-indigo-50"
                >
                  <Bot className="h-3.5 w-3.5" />
                  Ask AI Tutor
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
