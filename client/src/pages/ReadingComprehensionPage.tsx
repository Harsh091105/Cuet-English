import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Clock, FileText, MonitorPlay } from 'lucide-react';
import { apiRequest } from '../api/client';
import { EmptyPyqState } from '../components/EmptyPyqState';
import { SourceBadge } from '../components/StatusPill';

interface RcPassageSummary {
  id: string;
  title: string;
  passageText: string;
  isTruncatedPreview?: boolean;
  passageType: string;
  lengthCategory: string;
  wordCount: number;
  difficulty: string;
  examYear: number;
  shiftName: string | null;
  sourceType: string;
  sourceReference: string;
  questionCount: number;
  isBookmarked: boolean;
  accuracyPercent: number | null;
  totalTimeSeconds: number;
}

export function ReadingComprehensionPage() {
  const navigate = useNavigate();
  const [passages, setPassages] = useState<RcPassageSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [passageType, setPassageType] = useState('ALL');
  const [lengthCategory, setLengthCategory] = useState('ALL');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [previewPassage, setPreviewPassage] = useState<RcPassageSummary | null>(null);
  const [fontSize, setFontSize] = useState<'text-sm' | 'text-base' | 'text-lg'>('text-base');

  const loadPassages = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (passageType !== 'ALL') params.set('passageType', passageType);
      if (lengthCategory !== 'ALL') params.set('lengthCategory', lengthCategory);
      if (bookmarkedOnly) params.set('bookmarkedOnly', 'true');
      const res = await apiRequest<{ passages: RcPassageSummary[] }>(`/rc?${params.toString()}`);
      setPassages(res.passages);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPassages();
  }, [passageType, lengthCategory, bookmarkedOnly]);

  const toggleBookmark = async (id: string) => {
    await apiRequest(`/rc/${id}/bookmark`, { method: 'POST' });
    loadPassages();
  };

  const openPreview = async (p: RcPassageSummary) => {
    setPreviewPassage(p);
    if (!p.isTruncatedPreview) return;
    try {
      const res = await apiRequest<{ passage: { passageText: string } }>(`/rc/${p.id}`);
      setPreviewPassage((curr) =>
        curr && curr.id === p.id
          ? { ...curr, passageText: res.passage.passageText, isTruncatedPreview: false }
          : curr
      );
    } catch {
      // keep preview snippet if fetch fails
    }
  };

  const launchPassageTest = async (p: RcPassageSummary) => {
    const res = await apiRequest<{ attemptId: string }>('/tests/start', {
      method: 'POST',
      body: JSON.stringify({
        title: `RC Passage (${p.examYear}): ${p.title}`,
        mode: 'RC_PRACTICE',
        rcPassageId: p.id,
        totalQuestions: Math.max(1, p.questionCount),
        durationMinutes: Math.max(8, p.questionCount * 2),
        marksCorrect: 5,
        marksIncorrect: -1,
      }),
    });
    navigate(`/exam/${res.attemptId}`);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Reading Comprehension (Official CUET Passages)
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Factual, Narrative, Literary, and Analytical passages from official NTA CUET English papers with timed split-screen CBT testing.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <select
          value={passageType}
          onChange={(e) => setPassageType(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="ALL">All Passage Types</option>
          <option value="FACTUAL">Factual</option>
          <option value="NARRATIVE">Narrative</option>
          <option value="LITERARY">Literary</option>
          <option value="ANALYTICAL">Analytical</option>
        </select>

        <select
          value={lengthCategory}
          onChange={(e) => setLengthCategory(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
        >
          <option value="ALL">All Lengths</option>
          <option value="SHORT">Short (&lt;180 words)</option>
          <option value="MEDIUM">Medium (180–340 words)</option>
          <option value="LONG">Long (&gt;340 words)</option>
        </select>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={bookmarkedOnly}
            onChange={(e) => setBookmarkedOnly(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          Bookmarked Only
        </label>
      </div>

      {/* Reader Preview Drawer */}
      {previewPassage && (
        <div className="rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm dark:border-indigo-900 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-bold">{previewPassage.title}</h2>
              <p className="text-xs text-slate-500">
                CUET {previewPassage.examYear} · {previewPassage.passageType} · {previewPassage.wordCount} words
              </p>
            </div>
            <div className="flex items-center gap-2">
              {(['text-sm', 'text-base', 'text-lg'] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setFontSize(sz)}
                  className={`rounded border px-2 py-1 text-xs ${
                    fontSize === sz ? 'border-indigo-600 bg-indigo-50 font-bold text-indigo-700' : 'border-slate-200'
                  }`}
                >
                  {['A-', 'A', 'A+'][i]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPreviewPassage(null)}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium"
              >
                Close Reader
              </button>
            </div>
          </div>

          <div className={`mt-4 max-w-4xl whitespace-pre-line font-serif leading-relaxed text-slate-800 dark:text-slate-200 ${fontSize}`}>
            {previewPassage.passageText}
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => launchPassageTest(previewPassage)}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <MonitorPlay className="h-4 w-4" />
              Attempt {previewPassage.questionCount} Passage Questions in CBT Simulator
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading RC passages...</div>
      ) : passages.length === 0 ? (
        <EmptyPyqState title="No verified PYQs available yet." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {passages.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                      CUET {p.examYear}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {p.passageType} · {p.lengthCategory}
                    </span>
                    <SourceBadge sourceType={p.sourceType} />
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(p.id)}
                    className={`rounded-lg p-1.5 ${
                      p.isBookmarked ? 'bg-amber-50 text-amber-600' : 'text-slate-400 hover:bg-slate-100'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="mt-2.5 text-base font-bold text-slate-900 dark:text-white">{p.title}</h3>
                <p className="mt-1.5 line-clamp-3 font-serif text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {p.passageText}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <div className="flex items-center gap-3 text-slate-500">
                  <span className="flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    {p.questionCount} Qs · {p.wordCount} words
                  </span>
                  {p.accuracyPercent !== null && (
                    <span className="font-semibold text-emerald-600">{p.accuracyPercent}% Acc</span>
                  )}
                  {p.totalTimeSeconds > 0 && (
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {p.totalTimeSeconds}s
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void openPreview(p)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-100 dark:border-slate-700"
                  >
                    Read
                  </button>
                  <button
                    type="button"
                    onClick={() => launchPassageTest(p)}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
                  >
                    Practise in CBT
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
