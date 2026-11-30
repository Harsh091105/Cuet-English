import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Info, Save } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function SrccTrackerPage() {
  const { refreshUser } = useAuth();
  const [targetScore, setTargetScore] = useState(240);
  const [dailyMinutes, setDailyMinutes] = useState(45);
  const [baselinePercent, setBaselinePercent] = useState(50);
  const [savedMsg, setSavedMsg] = useState(false);

  const [stats, setStats] = useState<{
    overallAccuracy: number | null;
    overallPreparationProgress: number;
    streakDays: number;
    submittedMocksCount: number;
    weakestTopics: Array<{ title: string; accuracyPercent: number | null }>;
    latestMockScore: number | null;
  } | null>(null);

  useEffect(() => {
    apiRequest<{
      user: { targetScore: number; dailyStudyMinutes: number; baselinePercent: number };
      summary: {
        overallAccuracy: number | null;
        overallPreparationProgress: number;
        streakDays: number;
        submittedMocksCount: number;
      };
      weakestTopics: Array<{ title: string; accuracyPercent: number | null }>;
      mockHistory: Array<{ scoreObtained: number }>;
    }>('/analytics').then((res) => {
      setTargetScore(res.user.targetScore);
      setDailyMinutes(res.user.dailyStudyMinutes);
      setBaselinePercent(res.user.baselinePercent);
      setStats({
        overallAccuracy: res.summary.overallAccuracy,
        overallPreparationProgress: res.summary.overallPreparationProgress,
        streakDays: res.summary.streakDays,
        submittedMocksCount: res.summary.submittedMocksCount,
        weakestTopics: res.weakestTopics,
        latestMockScore:
          res.mockHistory.length > 0
            ? res.mockHistory[res.mockHistory.length - 1].scoreObtained
            : null,
      });
    });
  }, []);

  const handleSaveTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(false);
    await apiRequest('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        targetScore,
        dailyStudyMinutes: dailyMinutes,
        baselinePercent,
      }),
    });
    await refreshUser();
    setSavedMsg(true);
  };

  const targetPercent = Math.round((targetScore / 250) * 100);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-indigo-700 to-blue-700 p-6 text-white shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-100">
          <Award className="h-4 w-4" />
          SRCC English Preparation Target Tracker
        </div>
        <h1 className="mt-2 text-2xl font-bold">CUET UG English Score Progression</h1>
        <p className="mt-1 text-sm text-indigo-100">
          Track your climb from {baselinePercent}% baseline toward your {targetScore}/250 ({targetPercent}%+) CUET English target.
        </p>
      </div>

      {/* Honest DU / SRCC Admission Disclaimer */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <strong>Important Admissions Clarity:</strong> Achieving a high CUET UG English score strengthens your candidacy, <strong>but no single English score guarantees SRCC admission</strong>. Final University of Delhi (CSAS) admission depends on your complete CUET programme requirements, required subject combinations (e.g., for B.Com Hons / B.A. Hons Economics), aggregate normalized score across all counted subjects, category rules, and official annual cutoffs. This platform strictly covers CUET UG English only.
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Target English Score</div>
            <div className="mt-1 text-2xl font-bold text-indigo-600">{targetScore} / 250</div>
            <div className="text-[11px] text-slate-500">{targetPercent}% target</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Current Accuracy</div>
            <div className="mt-1 text-2xl font-bold">
              {stats.overallAccuracy !== null ? `${stats.overallAccuracy}%` : `~${baselinePercent}% baseline`}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Latest Mock Score</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">
              {stats.latestMockScore !== null ? `${stats.latestMockScore}` : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Consistency Streak</div>
            <div className="mt-1 text-2xl font-bold">{stats.streakDays} days</div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveTarget}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-base font-bold">Update Your English Target Settings</h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Target CUET English Score (out of 250)
            </label>
            <input
              type="number"
              min={100}
              max={250}
              value={targetScore}
              onChange={(e) => setTargetScore(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Starting English Baseline (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={baselinePercent}
              onChange={(e) => setBaselinePercent(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Daily English Study Budget (minutes)
            </label>
            <input
              type="number"
              min={15}
              max={240}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Save className="h-4 w-4" />
              Save Target
            </button>
            {savedMsg && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> Saved!
              </span>
            )}
          </div>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Priority Weak Areas Blocking 240+ / 250</h2>
          {!stats || stats.weakestTopics.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No topic weaknesses calculated yet. Complete official PYQ drills or mock tests to identify specific chapters dragging down your score.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {stats.weakestTopics.map((w) => (
                <div key={w.title} className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/50">
                  <span className="font-semibold">{w.title}</span>
                  <span className="font-bold text-rose-600">{w.accuracyPercent}% accuracy</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
