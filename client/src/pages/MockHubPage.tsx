import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, Clock, MonitorPlay, Play, Settings2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { ChapterSummary } from '../types';
import { EmptyPyqState } from '../components/EmptyPyqState';

interface MockConfig {
  id: string;
  title: string;
  description: string;
  mode: string;
  totalQuestions: number;
  durationMinutes: number;
  marksCorrect: number;
  marksIncorrect: number;
}

interface ShiftItem {
  id: string;
  examYear: number;
  shiftName: string;
  questionCount: number;
}

interface RecentAttempt {
  id: string;
  title: string;
  status: 'IN_PROGRESS' | 'PAUSED' | 'SUBMITTED';
  totalQuestions: number;
  scoreObtained: number;
  maxPossibleScore: number;
  accuracyPercent: number;
  remainingSeconds: number;
  startedAt: string;
}

export function MockHubPage() {
  const navigate = useNavigate();
  const [configs, setConfigs] = useState<MockConfig[]>([]);
  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [selectedShiftYear, setSelectedShiftYear] = useState<string>('ALL');
  const [recentAttempts, setRecentAttempts] = useState<RecentAttempt[]>([]);
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [totalVerifiedPyqs, setTotalVerifiedPyqs] = useState(0);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Custom Mock Generator state
  const [customCount, setCustomCount] = useState(20);
  const [customMinutes, setCustomMinutes] = useState(25);
  const [customYear, setCustomYear] = useState<string>('ALL');
  const [customChapter, setCustomChapter] = useState<string>('ALL');
  const [customDifficulty, setCustomDifficulty] = useState<'ALL' | 'BEGINNER' | 'INTERMEDIATE' | 'CUET_LEVEL' | 'ADVANCED'>('ALL');
  const [isTimed, setIsTimed] = useState(true);
  const [revisionMode, setRevisionMode] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest<{
        configs: MockConfig[];
        shifts: ShiftItem[];
        recentAttempts: RecentAttempt[];
        totalVerifiedPyqs: number;
        availableYears: number[];
      }>('/tests/configs'),
      apiRequest<{ chapters: ChapterSummary[] }>('/chapters'),
    ])
      .then(([testRes, chRes]) => {
        setConfigs(testRes.configs);
        setShifts(testRes.shifts || []);
        setRecentAttempts(testRes.recentAttempts);
        setTotalVerifiedPyqs(testRes.totalVerifiedPyqs);
        setAvailableYears(testRes.availableYears);
        if (testRes.availableYears.length > 0) {
          setSelectedShiftYear(String(testRes.availableYears[0]));
        }
        setChapters(chRes.chapters);
      })
      .finally(() => setLoading(false));
  }, []);

  const startPreset = async (cfg: MockConfig) => {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ attemptId: string }>('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          title: cfg.title,
          mode: 'CBT_FULL_MOCK',
          totalQuestions: cfg.totalQuestions,
          durationMinutes: cfg.durationMinutes,
          marksCorrect: cfg.marksCorrect,
          marksIncorrect: cfg.marksIncorrect,
          isTimed: true,
        }),
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start mock test.');
    } finally {
      setBusy(false);
    }
  };

  const startShiftPaper = async (s: ShiftItem) => {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ attemptId: string }>('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          title: `CUET ${s.examYear} — ${s.shiftName}`,
          mode: 'PYQ_YEAR_MOCK',
          pyqSourceId: s.id,
          examYear: s.examYear,
          totalQuestions: s.questionCount,
          durationMinutes: 60,
          marksCorrect: 5,
          marksIncorrect: -1,
          isTimed: true,
        }),
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start shift mock.');
    } finally {
      setBusy(false);
    }
  };

  const startCustom = async () => {
    setError(null);
    setBusy(true);
    try {
      const res = await apiRequest<{ attemptId: string }>('/tests/start', {
        method: 'POST',
        body: JSON.stringify({
          title: `Custom CUET English Official PYQ Test (${customCount} Qs)`,
          mode: 'CUSTOM_MOCK',
          totalQuestions: customCount,
          durationMinutes: customMinutes,
          marksCorrect: 5,
          marksIncorrect: -1,
          isTimed,
          examYear: customYear !== 'ALL' ? Number(customYear) : null,
          chapterSlug: customChapter !== 'ALL' ? customChapter : null,
          difficulty: customDifficulty,
          revisionMode,
        }),
      });
      navigate(`/exam/${res.attemptId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate custom test.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading CBT examination modes...</div>;
  }

  const filteredShifts =
    selectedShiftYear === 'ALL'
      ? shifts
      : shifts.filter((s) => s.examYear === Number(selectedShiftYear));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            CUET English CBT Examination Simulator &amp; Mock Generator
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Replicates the MKVS / DU-Buddy CBT interface with live countdown, 5-state question palette, Save &amp; Next, Mark for Review, and +5 / -1 evaluation. Verified Official PYQs ready: <strong>{totalVerifiedPyqs}</strong> across <strong>{shifts.length}</strong> shifts.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {error}
        </div>
      )}

      {totalVerifiedPyqs === 0 && (
        <EmptyPyqState
          title="No verified PYQs available yet in the mock test engine."
          description="Every test in this simulator strictly draws from authentic NTA CUET UG English PYQs (zero AI-generated or placeholder questions). Upload official NTA papers or CSV/JSON banks via Admin to unlock all mock tests."
        />
      )}

      {/* Resumable & Recent Test History */}
      {recentAttempts.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Your Active &amp; Recent CBT Attempts
          </h2>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {recentAttempts.map((a) => (
              <div
                key={a.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        a.status === 'SUBMITTED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {a.status}
                    </span>
                    <span className="text-slate-500">{a.totalQuestions} Qs</span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900 dark:text-white">{a.title}</h3>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs dark:border-slate-800">
                  {a.status === 'SUBMITTED' ? (
                    <>
                      <span className="font-semibold text-indigo-600">
                        {a.scoreObtained}/{a.maxPossibleScore} ({a.accuracyPercent}% Acc)
                      </span>
                      <Link
                        to={`/results/${a.id}`}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        Review Answers →
                      </Link>
                    </>
                  ) : (
                    <>
                      <span className="text-slate-500">
                        {Math.floor(a.remainingSeconds / 60)}m left
                      </span>
                      <Link
                        to={`/exam/${a.id}`}
                        className="inline-flex items-center gap-1 rounded bg-amber-500 px-3 py-1 font-semibold text-white hover:bg-amber-600"
                      >
                        <Play className="h-3 w-3" />
                        Resume CBT
                      </Link>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Year & Shift-Wise Papers */}
      {shifts.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <Calendar className="h-5 w-5 text-indigo-600" />
                Attempt Exact Official Shift Papers ({shifts.length} Shifts Available)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Launches the exact 50 questions (Q.1–Q.50) from that official NTA shift in the screenshot CBT simulator.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedShiftYear('ALL')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  selectedShiftYear === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                All ({shifts.length})
              </button>
              {availableYears.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedShiftYear(String(yr))}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    selectedShiftYear === String(yr)
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {yr} ({shifts.filter((s) => s.examYear === yr).length})
                </button>
              ))}
            </div>
          </div>

          <div className="grid max-h-96 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
            {filteredShifts.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {s.examYear} · {s.shiftName}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{s.questionCount} Qs · 60 min · +5/-1</div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => startShiftPaper(s)}
                  className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Official Examination Modes */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          Standard CUET UG English Examination Modes
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {configs.map((cfg) => (
            <div
              key={cfg.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-indigo-600">
                  <span>{cfg.totalQuestions} Questions</span>
                  <span className="flex items-center gap-1 text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {cfg.durationMinutes} mins
                  </span>
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">{cfg.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {cfg.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span className="text-slate-500">
                  Marks: +{cfg.marksCorrect} / {cfg.marksIncorrect}
                </span>
                <button
                  type="button"
                  disabled={busy || totalVerifiedPyqs === 0}
                  onClick={() => startPreset(cfg)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <MonitorPlay className="h-3.5 w-3.5" />
                  Launch CBT
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Intelligent Mock Generator */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <Settings2 className="h-5 w-5 text-indigo-600" />
          Custom Official PYQ Mock Test Generator
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Automatically prioritizes unseen official PYQs and weak chapters unless revision mode is selected.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Questions Count
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={customCount}
              onChange={(e) => setCustomCount(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={120}
              disabled={!isTimed}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Examination Year
            </label>
            <select
              value={customYear}
              onChange={(e) => setCustomYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All Available Years</option>
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Chapter / Topic
            </label>
            <select
              value={customChapter}
              onChange={(e) => setCustomChapter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">All English Chapters</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.title} ({c.verifiedPyqCount})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Difficulty
            </label>
            <select
              value={customDifficulty}
              onChange={(e) => setCustomDifficulty(e.target.value as typeof customDifficulty)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="ALL">Balanced Mix</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="CUET_LEVEL">CUET-Level</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isTimed}
                onChange={(e) => setIsTimed(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Timed Exam Mode (Auto-submit at 00:00)
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={revisionMode}
                onChange={(e) => setRevisionMode(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600"
              />
              Revision Mode (Allow repeating previously attempted PYQs)
            </label>
          </div>

          <button
            type="button"
            disabled={busy || totalVerifiedPyqs === 0}
            onClick={startCustom}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MonitorPlay className="h-4 w-4" />
            Generate &amp; Launch Custom CBT
          </button>
        </div>
      </section>
    </div>
  );
}
