import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../api/client';
import type { ChapterSummary } from '../types';

interface AnalyticsResponse {
  summary: {
    overallAccuracy: number | null;
    grammarAccuracy: number | null;
    vocabularyAccuracy: number | null;
    rcAccuracy: number | null;
    questionsAttempted: number;
    questionsCorrect: number;
    activeMistakesCount: number;
    totalPracticeMinutes: number;
    submittedMocksCount: number;
  };
  insights: string[];
  weakestTopics: Array<{
    slug: string;
    title: string;
    accuracyPercent: number | null;
    attemptedCount: number;
  }>;
  strongestTopics: Array<{
    slug: string;
    title: string;
    accuracyPercent: number | null;
    attemptedCount: number;
  }>;
  chapterPerformance: Array<
    ChapterSummary & { chapterId: string; avgTimeSeconds: number }
  >;
  mockHistory: Array<{
    id: string;
    title: string;
    scoreObtained: number;
    maxPossibleScore: number;
    percentage: number;
    accuracyPercent: number;
    correctCount: number;
    incorrectCount: number;
    unattemptedCount: number;
    date: string;
  }>;
}

export function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<AnalyticsResponse>('/analytics')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Computing live analytics...</div>;
  }
  if (!data) return null;

  const { summary, insights, weakestTopics, strongestTopics, chapterPerformance, mockHistory } = data;

  const totalIncorrect = Math.max(0, summary.questionsAttempted - summary.questionsCorrect);
  const totalUnattempted = mockHistory.reduce((s, m) => s + m.unattemptedCount, 0);
  const donutData = [
    { name: 'Correct', value: summary.questionsCorrect, color: '#10b981' },
    { name: 'Incorrect', value: totalIncorrect, color: '#ef4444' },
    { name: 'Unattempted (Mocks)', value: totalUnattempted, color: '#94a3b8' },
  ].filter((d) => d.value > 0);

  const attemptedChapters = chapterPerformance.filter((c) => c.attemptedCount > 0);
  const avgResponseTime =
    attemptedChapters.length > 0
      ? Math.round(
          attemptedChapters.reduce((s, c) => s + c.avgTimeSeconds, 0) / attemptedChapters.length
        )
      : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          CUET UG English Performance Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Every chart and insight below is computed strictly from your recorded official PYQ attempts—never synthetic placeholders.
        </p>
      </div>

      {/* Section Accuracy Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Overall English Accuracy</div>
          <div className="mt-1 text-2xl font-bold text-indigo-600">
            {summary.overallAccuracy !== null ? `${summary.overallAccuracy}%` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Grammar Accuracy</div>
          <div className="mt-1 text-2xl font-bold">
            {summary.grammarAccuracy !== null ? `${summary.grammarAccuracy}%` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Vocabulary Accuracy</div>
          <div className="mt-1 text-2xl font-bold">
            {summary.vocabularyAccuracy !== null ? `${summary.vocabularyAccuracy}%` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">RC Accuracy</div>
          <div className="mt-1 text-2xl font-bold">
            {summary.rcAccuracy !== null ? `${summary.rcAccuracy}%` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Avg Response Time</div>
          <div className="mt-1 text-2xl font-bold">{avgResponseTime}s</div>
        </div>
      </div>

      {/* Intelligent Data-Backed Insights */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
        <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
          Intelligent Performance Insights
        </h2>
        <ul className="mt-2.5 space-y-1.5 text-sm text-slate-800 dark:text-slate-200">
          {insights.map((ins, i) => (
            <li key={i}>• {ins}</li>
          ))}
        </ul>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Line Chart: Mock Score History */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <h3 className="text-base font-bold">Mock Test Score History (%)</h3>
          <div className="mt-4 h-64">
            {mockHistory.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No submitted tests yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockHistory}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="percentage" name="Score %" stroke="#4f46e5" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="accuracyPercent" name="Accuracy %" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Bar Chart: Chapter Accuracy */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-4">
          <h3 className="text-base font-bold">Chapter-wise Accuracy</h3>
          <div className="mt-4 h-64">
            {attemptedChapters.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                Attempt chapter questions to populate accuracy bars.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attemptedChapters.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="title" tick={{ fontSize: 10 }} hide />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="accuracyPercent" name="Accuracy %" fill="#0284c7" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Donut Chart: Correct vs Incorrect vs Unattempted */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-3">
          <h3 className="text-base font-bold">Response Breakdown</h3>
          <div className="mt-4 h-64">
            {donutData.length === 0 ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No responses yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={donutData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3}>
                    {donutData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Weakest vs Strongest + Weak Topic Heatmap */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-rose-600">Most Difficult Topics</h3>
          <div className="mt-3 space-y-2.5">
            {weakestTopics.length === 0 ? (
              <p className="text-xs text-slate-500">No topic attempts yet.</p>
            ) : (
              weakestTopics.map((t) => (
                <div key={t.slug} className="flex items-center justify-between text-xs">
                  <Link to={`/chapters/${t.slug}`} className="font-semibold hover:text-indigo-600">
                    {t.title}
                  </Link>
                  <span className="font-bold text-rose-600">
                    {t.accuracyPercent}% ({t.attemptedCount} Qs)
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-emerald-600">Strongest Topics</h3>
          <div className="mt-3 space-y-2.5">
            {strongestTopics.length === 0 ? (
              <p className="text-xs text-slate-500">No topic attempts yet.</p>
            ) : (
              strongestTopics.map((t) => (
                <div key={t.slug} className="flex items-center justify-between text-xs">
                  <Link to={`/chapters/${t.slug}`} className="font-semibold hover:text-indigo-600">
                    {t.title}
                  </Link>
                  <span className="font-bold text-emerald-600">
                    {t.accuracyPercent}% ({t.attemptedCount} Qs)
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Chapter Heatmap & Completion Bars */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-base font-bold">Chapter Accuracy Heatmap &amp; Completion</h3>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {chapterPerformance.slice(0, 24).map((ch) => {
            const heatClass =
              ch.accuracyPercent === null
                ? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/40'
                : ch.accuracyPercent < 60
                  ? 'border-rose-300 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40'
                  : ch.accuracyPercent < 80
                    ? 'border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40'
                    : 'border-emerald-300 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40';
            return (
              <Link
                key={ch.chapterId}
                to={`/chapters/${ch.slug}`}
                className={`rounded-lg border p-3 text-xs transition hover:shadow-sm ${heatClass}`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="truncate pr-2">{ch.title}</span>
                  <span>{ch.accuracyPercent !== null ? `${ch.accuracyPercent}%` : '—'}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/70 dark:bg-slate-900">
                  <div
                    className="h-full rounded-full bg-indigo-600"
                    style={{ width: `${ch.completionPercent}%` }}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
