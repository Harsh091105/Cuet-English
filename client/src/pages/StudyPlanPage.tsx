import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, CheckSquare, Flame, RefreshCw, Square } from 'lucide-react';
import { apiRequest } from '../api/client';

interface StudyPlanItem {
  id: string;
  planDate: string;
  taskType: string;
  title: string;
  description: string;
  targetCount: number;
  completedCount: number;
  isCompleted: boolean;
  chapterSlug: string | null;
  priorityReason: string;
}

export function StudyPlanPage() {
  const [planDate, setPlanDate] = useState('');
  const [items, setItems] = useState<StudyPlanItem[]>([]);
  const [streakDays, setStreakDays] = useState(0);
  const [dailyMins, setDailyMins] = useState(45);
  const [loading, setLoading] = useState(true);

  const loadPlan = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        planDate: string;
        items: StudyPlanItem[];
        streakDays: number;
        dailyStudyMinutes: number;
      }>('/study-plan');
      setPlanDate(res.planDate);
      setItems(res.items);
      setStreakDays(res.streakDays);
      setDailyMins(res.dailyStudyMinutes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlan();
  }, []);

  const toggleItem = async (item: StudyPlanItem) => {
    const res = await apiRequest<{ item: StudyPlanItem }>(`/study-plan/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !item.isCompleted }),
    });
    setItems((prev) => prev.map((it) => (it.id === item.id ? res.item : it)));
  };

  const regenerate = async () => {
    const res = await apiRequest<{ items: StudyPlanItem[] }>('/study-plan/regenerate', {
      method: 'POST',
    });
    setItems(res.items);
  };

  const completedCount = items.filter((i) => i.isCompleted).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <CalendarCheck className="h-6 w-6 text-indigo-600" />
            Daily English Study Plan ({planDate})
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Realistic {dailyMins}-minute Class 12 board-friendly English roadmap adapting to your weakest topics and due revisions.
          </p>
        </div>

        <button
          type="button"
          onClick={regenerate}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Plan from Live Accuracy
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Tasks Completed Today</div>
          <div className="mt-1 text-2xl font-bold text-emerald-600">
            {completedCount} / {items.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-1 text-xs text-slate-500">
            <Flame className="h-3.5 w-3.5 text-amber-500" /> Study Streak
          </div>
          <div className="mt-1 text-2xl font-bold">{streakDays} days</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500">Daily Target Time</div>
          <div className="mt-1 text-2xl font-bold text-indigo-600">{dailyMins} min</div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Generating study plan...</div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-4 rounded-xl border bg-white p-5 sm:flex-row sm:items-center dark:bg-slate-900 ${
                item.isCompleted
                  ? 'border-emerald-200 bg-emerald-50/30 dark:border-emerald-900/50'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => toggleItem(item)}
                  className="mt-0.5 text-indigo-600"
                  aria-label="Toggle study task"
                >
                  {item.isCompleted ? (
                    <CheckSquare className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <Square className="h-5 w-5 text-slate-400" />
                  )}
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                      {item.taskType.replace(/_/g, ' ')}
                    </span>
                    <h3
                      className={`text-sm font-bold ${
                        item.isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.title}
                    </h3>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.description}</p>
                  <p className="mt-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                    Why today: {item.priorityReason}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {item.chapterSlug ? (
                  <Link
                    to={`/chapters/${item.chapterSlug}`}
                    className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Open Chapter
                  </Link>
                ) : item.taskType === 'MISTAKE_REVISION' ? (
                  <Link
                    to="/mistakes"
                    className="rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                  >
                    Review Mistakes
                  </Link>
                ) : (
                  <Link
                    to="/mocks"
                    className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Launch Mock
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
