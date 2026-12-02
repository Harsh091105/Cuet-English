import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart2, ChevronLeft, ChevronRight, Database, MonitorPlay, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { ChapterSummary, PyqQuestion } from '../types';
import { EmptyPyqState } from '../components/EmptyPyqState';
import { InteractivePyqCard } from '../components/InteractivePyqCard';

interface PyqAnalysis {
  totalVerifiedPyqs: number;
  yearBreakdown: Array<{ year: number; count: number }>;
  topChapters: Array<{ slug: string; title: string; category: string; count: number; years: number[] }>;
  repeatedConcepts: Array<{ concept: string; appearances: number; years: number[] }>;
  repeatedVocabulary: Array<{ id: string; word: string; category: string; appearances: number; years: number[] }>;
}

interface ShiftOption {
  id: string;
  examYear: number;
  shiftName: string;
  questionCount: number;
}

export function PyqRepositoryPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'browse' | 'analysis'>('browse');
  const [questions, setQuestions] = useState<PyqQuestion[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [shifts, setShifts] = useState<ShiftOption[]>([]);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [analysis, setAnalysis] = useState<PyqAnalysis | null>(null);
  const [loading, setLoading] = useState(true);

  const [examYear, setExamYear] = useState('ALL');
  const [pyqSourceId, setPyqSourceId] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [chapterSlug, setChapterSlug] = useState('ALL');
  const [attemptStatus, setAttemptStatus] = useState('ALL');
  const [bookmarked, setBookmarked] = useState(false);
  const [search, setSearch] = useState('');
  const [launchError, setLaunchError] = useState<string | null>(null);

  const loadRepository = async (targetPage = page) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(targetPage), limit: '40' });
      if (examYear !== 'ALL') params.set('examYear', examYear);
      if (pyqSourceId !== 'ALL') params.set('pyqSourceId', pyqSourceId);
      if (category !== 'ALL') params.set('category', category);
      if (chapterSlug !== 'ALL') params.set('chapterSlug', chapterSlug);
      if (attemptStatus !== 'ALL') params.set('attemptStatus', attemptStatus);
      if (bookmarked) params.set('bookmarked', 'true');
      if (search.trim()) params.set('search', search.trim());

      const pyqRes = await apiRequest<{
        questions: PyqQuestion[];
        totalCount: number;
        page: number;
        totalPages: number;
        availableShifts: ShiftOption[];
      }>(`/pyqs?${params.toString()}`);

      setQuestions(pyqRes.questions);
      setTotalCount(pyqRes.totalCount);
      setPage(pyqRes.page);
      setTotalPages(pyqRes.totalPages);
      setShifts(pyqRes.availableShifts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest<{ chapters: ChapterSummary[] }>('/chapters')
      .then((res) => setChapters(res.chapters))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'analysis' && !analysis) {
      apiRequest<PyqAnalysis>('/pyqs/analysis')
        .then(setAnalysis)
        .catch(() => {});
    }
  }, [tab, analysis]);

  useEffect(() => {
    setPage(1);
    void loadRepository(1);
  }, [examYear, pyqSourceId, category, chapterSlug, attemptStatus, bookmarked]);

  const launchAllPyqsTest = async () => {
    setLaunchError(null);
    try {
      const res = await apiRequest<{ attemptId: string }>('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          title:
            pyqSourceId !== 'ALL'
              ? `Official Shift Test (${shifts.find((s) => s.id === pyqSourceId)?.shiftName || ''})`
              : examYear !== 'ALL'
                ? `CUET UG English ${examYear} Official PYQs`
                : 'All Verified CUET UG English PYQs Practice',
          mode: examYear !== 'ALL' || pyqSourceId !== 'ALL' ? 'PYQ_YEAR_MOCK' : 'ALL_PYQ_PRACTICE',
          pyqSourceId: pyqSourceId !== 'ALL' ? pyqSourceId : null,
          examYear: examYear !== 'ALL' ? Number(examYear) : null,
          chapterSlug: chapterSlug !== 'ALL' ? chapterSlug : null,
          totalQuestions: Math.min(50, Math.max(1, totalCount)),
          durationMinutes: Math.min(60, Math.max(10, Math.min(50, totalCount))),
          marksCorrect: 5,
          marksIncorrect: -1,
        }),
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (err) {
      setLaunchError(err instanceof Error ? err.message : 'Unable to start PYQ test.');
    }
  };

  const visibleShifts =
    examYear === 'ALL' ? shifts : shifts.filter((s) => s.examYear === Number(examYear));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Centralised CUET English PYQ Repository
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Interactive topic-wise &amp; year-wise official PYQs — click an option to check your answer and reveal the explanation.
          </p>
        </div>

        <button
          type="button"
          onClick={launchAllPyqsTest}
          disabled={totalCount === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <MonitorPlay className="h-4 w-4" />
          Practise Matching PYQs in CBT ({Math.min(50, totalCount)} Qs)
        </button>
      </div>

      {launchError && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {launchError}
        </div>
      )}

      {/* Mode Switch */}
      <div className="flex gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setTab('browse')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'browse' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 border border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          Browse &amp; Practise PYQs ({totalCount})
        </button>
        <button
          type="button"
          onClick={() => setTab('analysis')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${
            tab === 'analysis' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 border border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300'
          }`}
        >
          <BarChart2 className="h-3.5 w-3.5" />
          Frequency &amp; Repeated Concept Analysis
        </button>
      </div>

      {tab === 'browse' ? (
        <>
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadRepository(1)}
                placeholder="Search question text, shift, or rule..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <select
              value={examYear}
              onChange={(e) => {
                setExamYear(e.target.value);
                setPyqSourceId('ALL');
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All Years</option>
              {[2026, 2025, 2024, 2023, 2022].map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>

            <select
              value={pyqSourceId}
              onChange={(e) => setPyqSourceId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All Shifts ({visibleShifts.length})</option>
              {visibleShifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.examYear} · {s.shiftName} ({s.questionCount})
                </option>
              ))}
            </select>

            <select
              value={chapterSlug}
              onChange={(e) => setChapterSlug(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All Chapters</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.title} ({c.verifiedPyqCount})
                </option>
              ))}
            </select>

            <select
              value={attemptStatus}
              onChange={(e) => setAttemptStatus(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All Statuses</option>
              <option value="UNATTEMPTED">Unattempted</option>
              <option value="ATTEMPTED">Attempted</option>
              <option value="CORRECT">Correct</option>
              <option value="INCORRECT">Incorrect</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={bookmarked}
                  onChange={(e) => setBookmarked(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600"
                />
                Bookmarked Only
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="ALL">All Sections</option>
                <option value="GRAMMAR">Grammar &amp; Devices</option>
                <option value="VOCABULARY">Vocabulary</option>
                <option value="READING_COMPREHENSION">Reading Comprehension</option>
              </select>
            </div>
            <span>
              Page {page} of {totalPages} · {totalCount} verified official PYQ(s)
            </span>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading official PYQs...</div>
          ) : questions.length === 0 ? (
            <EmptyPyqState title="No verified PYQs available yet." />
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <InteractivePyqCard
                  key={q.id}
                  question={q}
                  displayNumber={(page - 1) * 40 + idx + 1}
                  showChapterBadge
                />
              ))}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => void loadRepository(page - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <span className="text-xs font-semibold">
                    Page {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => void loadRepository(page + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-6">
          {!analysis || analysis.totalVerifiedPyqs === 0 ? (
            <EmptyPyqState
              title="No verified PYQ statistics available yet."
              description="Repetition counts and year-wise trends are calculated exclusively from actual imported official PYQ records—never fabricated."
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-bold">Year-Wise Verified PYQ Distribution ({analysis.totalVerifiedPyqs} Total)</h3>
                <div className="mt-3 space-y-2">
                  {analysis.yearBreakdown.map((y) => (
                    <div key={y.year} className="flex items-center justify-between text-sm">
                      <span className="font-semibold">CUET UG {y.year}</span>
                      <span className="rounded bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                        {y.count} verified questions
                      </span>
                    </div>
                  ))}
                </div>

                <h3 className="mt-6 text-base font-bold">Top Chapters by Official PYQ Weightage</h3>
                <div className="mt-3 space-y-2">
                  {analysis.topChapters.slice(0, 12).map((ch) => (
                    <div key={ch.slug} className="flex items-center justify-between text-xs">
                      <span className="font-medium">{ch.title}</span>
                      <span className="font-bold text-indigo-600">{ch.count} Qs</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-base font-bold">Most Repeated Vocabulary Words (Verified Across Shifts)</h3>
                <div className="mt-3 space-y-2">
                  {analysis.repeatedVocabulary.slice(0, 15).map((v) => (
                    <div key={v.id} className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                        {v.word} <span className="text-[11px] font-normal text-slate-400">({v.category})</span>
                      </span>
                      <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                        {v.appearances}× ({v.years.join(', ')})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
