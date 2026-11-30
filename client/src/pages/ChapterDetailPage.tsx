import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  MonitorPlay,
  RotateCcw,
  Target,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { PyqQuestion } from '../types';
import { EmptyPyqState } from '../components/EmptyPyqState';
import { SyllabusBadge } from '../components/StatusPill';
import { InteractivePyqCard } from '../components/InteractivePyqCard';

interface ChapterDetailResponse {
  chapter: {
    id: string;
    slug: string;
    orderIndex: number;
    title: string;
    category: string;
    sectionPart: string;
    isOfficialCoreSyllabus: boolean;
    syllabusTag: string;
    summary: string;
    conceptsMarkdown: string;
    rules: Array<{ title: string; rule: string; exceptions?: string; examples: string[] }>;
    commonMistakes: Array<{ wrong: string; right: string; reason: string }>;
    cuetPatternNotes: string;
  };
  stats: {
    verifiedPyqCount: number;
    availableYears: number[];
    attemptedCount: number;
    correctCount: number;
    uniqueSolved: number;
    accuracyPercent: number | null;
    avgTimeSeconds: number;
    completionPercent: number;
    activeMistakesCount: number;
  };
  conceptFrequency: Array<{ concept: string; appearances: number; years: number[] }>;
  questions: PyqQuestion[];
  yearGroups: Record<string, PyqQuestion[]>;
  mistakes: Array<{
    id: string;
    mistakeCount: number;
    consecutiveCorrectSinceMistake: number;
    lastWrongOption: string;
    question: PyqQuestion;
  }>;
}

type ChapterTab =
  | 'concepts'
  | 'rules'
  | 'pyqs'
  | 'mock'
  | 'performance'
  | 'mistakes'
  | 'revision';

export function ChapterDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<ChapterDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ChapterTab>('concepts');
  const [yearFilter, setYearFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [visibleLimit, setVisibleLimit] = useState(25);
  const [mockError, setMockError] = useState<string | null>(null);
  const [mockBusy, setMockBusy] = useState(false);

  const loadChapter = async () => {
    if (!slug) return;
    setLoading(true);
    try {
      const res = await apiRequest<ChapterDetailResponse>(`/chapters/${slug}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setVisibleLimit(25);
    loadChapter();
  }, [slug]);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading chapter workspace...</div>;
  }
  if (!data) {
    return <div className="py-12 text-center text-sm text-rose-600">Chapter not found.</div>;
  }

  const { chapter, stats, conceptFrequency, questions, mistakes } = data;

  const filteredQuestions = questions.filter((q) => {
    if (yearFilter !== 'ALL' && q.examYear !== Number(yearFilter)) return false;
    if (difficultyFilter !== 'ALL' && q.difficulty !== difficultyFilter) return false;
    if (statusFilter !== 'ALL') {
      if (statusFilter === 'BOOKMARKED' && !q.isBookmarked) return false;
      if (statusFilter !== 'BOOKMARKED' && q.userStatus !== statusFilter) return false;
    }
    return true;
  });

  const visibleQuestions = filteredQuestions.slice(0, visibleLimit);
  const yearBuckets: Record<number, PyqQuestion[]> = {};
  for (const q of visibleQuestions) {
    if (!yearBuckets[q.examYear]) yearBuckets[q.examYear] = [];
    yearBuckets[q.examYear].push(q);
  }

  const launchChapterMock = async (
    mode: 'CHAPTER_MOCK' | 'MISTAKE_REVISION' | 'BOOKMARK_REVISION',
    count: number
  ) => {
    setMockError(null);
    setMockBusy(true);
    try {
      const res = await apiRequest<{ attemptId: string }>('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          title: `${chapter.title} (${mode === 'MISTAKE_REVISION' ? 'Mistakes' : 'Official PYQ Mock'})`,
          mode,
          chapterSlug: chapter.slug,
          totalQuestions: count,
          durationMinutes: Math.max(10, Math.ceil(count * 1.2)),
          marksCorrect: 5,
          marksIncorrect: -1,
          examYear: yearFilter !== 'ALL' ? Number(yearFilter) : null,
          difficulty: difficultyFilter,
        }),
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (err) {
      setMockError(err instanceof Error ? err.message : 'Unable to launch chapter mock.');
    } finally {
      setMockBusy(false);
    }
  };

  const TABS: Array<{ key: ChapterTab; label: string }> = [
    { key: 'concepts', label: '1. Learn Concepts' },
    { key: 'rules', label: '2. Rules & Examples' },
    { key: 'pyqs', label: `3. PYQs & Practice (${stats.verifiedPyqCount})` },
    { key: 'mock', label: '4. Chapter Mock Test' },
    { key: 'performance', label: '5. My Performance' },
    { key: 'mistakes', label: `6. My Mistakes (${stats.activeMistakesCount})` },
    { key: 'revision', label: '7. Revision' },
  ];

  const filterBar = (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={yearFilter}
          onChange={(e) => {
            setYearFilter(e.target.value);
            setVisibleLimit(25);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="ALL">All Years</option>
          {[2026, 2025, 2024, 2023, 2022].map((y) => (
            <option key={y} value={y}>
              {y} PYQs
            </option>
          ))}
        </select>

        <select
          value={difficultyFilter}
          onChange={(e) => {
            setDifficultyFilter(e.target.value);
            setVisibleLimit(25);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="ALL">All Difficulties</option>
          <option value="BEGINNER">Beginner</option>
          <option value="INTERMEDIATE">Intermediate</option>
          <option value="CUET_LEVEL">CUET-Level</option>
          <option value="ADVANCED">Advanced</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setVisibleLimit(25);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="ALL">All Statuses</option>
          <option value="UNATTEMPTED">Unattempted</option>
          <option value="INCORRECT">Incorrect</option>
          <option value="CORRECT">Correct</option>
          <option value="BOOKMARKED">Bookmarked</option>
        </select>
      </div>

      {conceptFrequency.length > 0 && (
        <div className="text-xs text-slate-600 dark:text-slate-400">
          Top concept: <strong className="text-indigo-600">{conceptFrequency[0].concept}</strong> (
          {conceptFrequency[0].appearances} verified PYQs)
        </div>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <Link
          to="/chapters"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All Chapters
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                Chapter #{chapter.orderIndex}
              </span>
              <SyllabusBadge isCore={chapter.isOfficialCoreSyllabus} />
              <span className="text-xs font-medium text-slate-500">{chapter.syllabusTag}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{chapter.title}</h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400">{chapter.summary}</p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center sm:w-80">
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-lg font-bold text-indigo-600">{stats.verifiedPyqCount}</div>
              <div className="text-[11px] text-slate-500">Official PYQs</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-lg font-bold text-emerald-600">
                {stats.accuracyPercent !== null ? `${stats.accuracyPercent}%` : '—'}
              </div>
              <div className="text-[11px] text-slate-500">Accuracy</div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {stats.completionPercent}%
              </div>
              <div className="text-[11px] text-slate-500">Completed</div>
            </div>
          </div>
        </div>
      </div>

      {/* 8-Tab Chapter Learning Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.key
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: LEARN CONCEPTS */}
      {tab === 'concepts' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-8">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Conceptual Foundation
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {chapter.conceptsMarkdown}
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
              <div className="text-xs font-bold uppercase tracking-wide text-blue-700 dark:text-blue-300">
                CUET UG Exam Question Pattern
              </div>
              <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{chapter.cuetPatternNotes}</p>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
              Common Mistakes to Eliminate
            </h3>
            <div className="space-y-3">
              {chapter.commonMistakes.map((m, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="text-rose-600 line-through dark:text-rose-400">✗ {m.wrong}</div>
                  <div className="mt-1 font-semibold text-emerald-700 dark:text-emerald-400">✓ {m.right}</div>
                  <div className="mt-1.5 text-slate-600 dark:text-slate-400">{m.reason}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RULES & EXAMPLES */}
      {tab === 'rules' && (
        <div className="space-y-4">
          {chapter.rules.map((r, i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-base font-bold text-indigo-700 dark:text-indigo-400">
                Rule {i + 1}: {r.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{r.rule}</p>
              {r.exceptions && (
                <div className="mt-3 rounded-lg bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <strong>Important Exception:</strong> {r.exceptions}
                </div>
              )}
              <div className="mt-3 space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Examples</div>
                {r.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800 dark:bg-slate-800/60 dark:text-slate-200"
                  >
                    • {ex}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: YEAR-WISE PYQS (INTERACTIVE — NO PRE-MARKED ANSWERS!) */}
      {tab === 'pyqs' && (
        <div className="space-y-5">
          {filterBar}

          {filteredQuestions.length === 0 ? (
            <EmptyPyqState title="No verified PYQs available yet." />
          ) : (
            Object.entries(yearBuckets)
              .sort(([a], [b]) => Number(b) - Number(a))
              .map(([yr, qs]) => (
                <div key={yr} className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    CUET UG {yr} Official PYQs ({qs.length} shown)
                  </h3>
                  {qs.map((q, idx) => (
                    <InteractivePyqCard
                      key={q.id}
                      question={q}
                      displayNumber={idx + 1}
                      chapterSlugFallback={chapter.slug}
                    />
                  ))}
                </div>
              ))
          )}
          {filteredQuestions.length > visibleLimit && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 25)}
                className="rounded-lg border border-indigo-200 bg-white px-5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:border-indigo-800 dark:bg-slate-900"
              >
                Load More PYQs (Showing {visibleLimit} of {filteredQuestions.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: CHAPTER MOCK TEST */}
      {tab === 'mock' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <MonitorPlay className="h-5 w-5 text-indigo-600" />
            Dedicated Chapter CBT Mock Test — {chapter.title}
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Launches the realistic screenshot-matched CBT simulator strictly using verified official PYQs from {chapter.title} (+5 / -1 marking).
          </p>

          {mockError && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              {mockError}
            </div>
          )}

          {stats.verifiedPyqCount === 0 ? (
            <div className="mt-4">
              <EmptyPyqState title="No verified PYQs available yet." />
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap gap-3">
              {[10, 20, 30].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={mockBusy}
                  onClick={() => launchChapterMock('CHAPTER_MOCK', Math.min(cnt, stats.verifiedPyqCount))}
                  className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  Start {Math.min(cnt, stats.verifiedPyqCount)}-Question Chapter CBT Mock
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: MY PERFORMANCE */}
      {tab === 'performance' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Total Attempts</div>
            <div className="mt-1 text-2xl font-bold">{stats.attemptedCount}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Correct Answers</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">{stats.correctCount}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Chapter Accuracy</div>
            <div className="mt-1 text-2xl font-bold text-indigo-600">
              {stats.accuracyPercent !== null ? `${stats.accuracyPercent}%` : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Avg Time / Question</div>
            <div className="mt-1 text-2xl font-bold">{stats.avgTimeSeconds}s</div>
          </div>
        </div>
      )}

      {/* TAB 7: MY MISTAKES */}
      {tab === 'mistakes' && (
        <div className="space-y-4">
          {mistakes.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No active mistakes recorded in {chapter.title}.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-rose-600">
                  <AlertTriangle className="h-4 w-4" />
                  {mistakes.length} active mistake(s) in {chapter.title}
                </div>
                <button
                  type="button"
                  onClick={() => launchChapterMock('MISTAKE_REVISION', mistakes.length)}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  Practise My Mistakes ({mistakes.length})
                </button>
              </div>
              {mistakes.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-rose-200 bg-white p-5 dark:border-rose-900/50 dark:bg-slate-900"
                >
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Mistaken {m.mistakeCount}× · Last wrong: Option {m.lastWrongOption}</span>
                    <span>Mastery streak: {m.consecutiveCorrectSinceMistake}/3</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold">{m.question.questionText}</p>
                  <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
                    <strong>Official Answer ({m.question.correctOption}):</strong> {m.question.explanation}
                  </p>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* TAB 8: REVISION */}
      {tab === 'revision' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold">
            <RotateCcw className="h-4 w-4 text-indigo-600" />
            Chapter Revision Options
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Re-test only bookmarked official PYQs or unresolved mistakes in {chapter.title}.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => launchChapterMock('BOOKMARK_REVISION', 20)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700"
            >
              <Bookmark className="h-4 w-4 text-amber-500" />
              Practise Bookmarked PYQs
            </button>
            <button
              type="button"
              onClick={() => launchChapterMock('MISTAKE_REVISION', 20)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Target className="h-4 w-4" />
              Practise Unmastered Mistakes
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
