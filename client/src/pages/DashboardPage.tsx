import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarCheck,
  Clock,
  Database,
  FileText,
  Flame,
  Layers,
  MonitorPlay,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../api/client';
import type { UserProfile } from '../types';

interface DashboardResponse {
  user: UserProfile;
  summary: {
    totalVerifiedPyqs: number;
    uniqueSolvedTotal: number;
    overallPreparationProgress: number;
    questionsAttempted: number;
    questionsCorrect: number;
    overallAccuracy: number | null;
    totalPracticeMinutes: number;
    streakDays: number;
    activeMistakesCount: number;
    submittedMocksCount: number;
    vocabDueCount: number;
  };
  dailyRecommendation: string;
  recommendationAction: { label: string; route: string };
  weeklyPerformance: Array<{
    date: string;
    questionsSolved: number;
    accuracy: number;
    minutesSpent: number;
  }>;
  activeAttempt: {
    id: string;
    title: string;
    totalQuestions: number;
    remainingSeconds: number;
    status: string;
  } | null;
}

const QUICK_ACCESS_CARDS = [
  {
    title: 'Continue Learning',
    desc: 'Structured grammar & verbal concepts across 55 chapters',
    to: '/chapters',
    icon: Layers,
    accent: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300',
  },
  {
    title: 'English Vocabulary',
    desc: 'PYQ frequency tracker & spaced repetition flashcards',
    to: '/vocabulary',
    icon: BookOpen,
    accent: 'text-sky-600 bg-sky-50 dark:bg-sky-950/60 dark:text-sky-300',
  },
  {
    title: 'Grammar Practice',
    desc: 'Core rules, exceptions & official chapter-wise PYQs',
    to: '/chapters?category=GRAMMAR',
    icon: Sparkles,
    accent: 'text-violet-600 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300',
  },
  {
    title: 'Reading Comprehension',
    desc: 'Factual, narrative & literary passages with timers',
    to: '/rc',
    icon: FileText,
    accent: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300',
  },
  {
    title: 'CUET English PYQs',
    desc: 'Centralised year-wise & shift-wise authentic PYQ vault',
    to: '/pyqs',
    icon: Database,
    accent: 'text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300',
  },
  {
    title: 'Full-Length English Mocks',
    desc: 'Screenshot-authentic CBT exam simulator (+5 / -1)',
    to: '/mocks',
    icon: MonitorPlay,
    accent: 'text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-300',
  },
  {
    title: 'Mistake Notebook',
    desc: 'Auto-saved errors requiring 3 correct revisions to master',
    to: '/mistakes',
    icon: BookMarked,
    accent: 'text-rose-600 bg-rose-50 dark:bg-rose-950/60 dark:text-rose-300',
  },
  {
    title: 'Daily Practice Plan',
    desc: 'Balanced Class 12 daily English study checklist',
    to: '/study-plan',
    icon: CalendarCheck,
    accent: 'text-teal-600 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300',
  },
  {
    title: 'Performance Analytics',
    desc: 'Chapter accuracy bars, weak heatmaps & score history',
    to: '/analytics',
    icon: BarChart3,
    accent: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/60 dark:text-cyan-300',
  },
];

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashboardResponse>('/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading English preparation dashboard...</div>;
  }
  if (!data) return null;

  const { user, summary, dailyRecommendation, recommendationAction, weeklyPerformance, activeAttempt } =
    data;

  const targetPercent = Math.round((user.targetScore / user.targetMaxScore) * 100);
  const currentLevelLabel =
    summary.overallAccuracy === null
      ? `Baseline ~${user.baselinePercent}% (No PYQ attempts yet)`
      : summary.overallAccuracy >= 90
        ? `Exam-Ready (${summary.overallAccuracy}%)`
        : summary.overallAccuracy >= 75
          ? `Advancing (${summary.overallAccuracy}%)`
          : `Building Foundations (${summary.overallAccuracy}%)`;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Welcome back, {user.name}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Award className="h-3.5 w-3.5" />
              {user.targetCollege}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Level: <span className="font-semibold text-slate-800 dark:text-slate-200">{currentLevelLabel}</span> ·
            Target English Score:{' '}
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              {user.targetScore}/{user.targetMaxScore} ({targetPercent}%+)
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {activeAttempt && (
            <Link
              to={`/exam/${activeAttempt.id}`}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-amber-600"
            >
              <Play className="h-4 w-4" />
              Resume Test ({activeAttempt.status === 'PAUSED' ? 'Paused' : 'In Progress'})
            </Link>
          )}
          <Link
            to="/srcc-tracker"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Target className="h-4 w-4 text-indigo-600" />
            SRCC Tracker
          </Link>
        </div>
      </div>

      {/* Data-Driven Daily Study Recommendation */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-5 sm:flex-row sm:items-center dark:border-indigo-900/70 dark:bg-indigo-950/30">
        <div className="space-y-1">
          <div className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Daily Study Recommendation (Based on Actual Performance)
          </div>
          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
            {dailyRecommendation}
          </p>
        </div>
        <Link
          to={recommendationAction.route}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          {recommendationAction.label}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Key Metric Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500">Overall Progress</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.overallPreparationProgress}%
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${summary.overallPreparationProgress}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500">English Accuracy</div>
          <div className="mt-1 text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            {summary.overallAccuracy !== null ? `${summary.overallAccuracy}%` : '—'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Target: {targetPercent}%+
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500">Questions Attempted</div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.questionsAttempted}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Official PYQs loaded: {summary.totalVerifiedPyqs}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-medium text-slate-500">Answered Correctly</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {summary.questionsCorrect}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Active mistakes: {summary.activeMistakesCount}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            Study Streak
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.streakDays} {summary.streakDays === 1 ? 'day' : 'days'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Daily consistency</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
            <Clock className="h-3.5 w-3.5 text-blue-500" />
            Practice Time
          </div>
          <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {summary.totalPracticeMinutes}m
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {summary.submittedMocksCount} submitted tests
          </div>
        </div>
      </div>

      {/* Weekly Performance Graph + Quick Access Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Weekly Performance Graph
              </h2>
              <p className="text-xs text-slate-500">
                Accuracy % & questions solved per study session
              </p>
            </div>
            <Link to="/analytics" className="text-xs font-semibold text-indigo-600 hover:underline">
              Full Analytics →
            </Link>
          </div>

          <div className="mt-4 h-64">
            {weeklyPerformance.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center text-xs text-slate-500 dark:border-slate-800">
                No study activity logged yet. Complete your first Official PYQ drill or mock test to plot your accuracy trajectory.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weeklyPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    name="Accuracy %"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Quick Access Modules (English Only)
            </h2>
            <span className="text-xs text-slate-500">9 core preparation modules</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {QUICK_ACCESS_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  to={card.to}
                  className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                >
                  <div>
                    <div className={`inline-flex rounded-lg p-2 ${card.accent}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <h3 className="mt-3 text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-slate-100">
                      {card.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {card.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
