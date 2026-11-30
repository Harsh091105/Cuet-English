import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, BookOpenCheck, CheckCircle2, Lock, Mail, Shield, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('harsh@cuetprep.in');
  const [password, setPassword] = useState('cuet2026');
  const [targetScore, setTargetScore] = useState('240');
  const [dailyMinutes, setDailyMinutes] = useState('45');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({
          name,
          email,
          password,
          targetScore: Number(targetScore),
          dailyStudyMinutes: Number(dailyMinutes),
        });
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const quickFill = (role: 'student' | 'admin') => {
    setMode('login');
    setError(null);
    if (role === 'student') {
      setEmail('harsh@cuetprep.in');
      setPassword('cuet2026');
    } else {
      setEmail('admin@cuetprep.in');
      setPassword('admin2026');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 dark:bg-slate-950 lg:px-8">
      <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12">
        {/* Left Info Panel */}
        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-blue-700 via-indigo-700 to-indigo-900 p-8 text-white shadow-lg lg:col-span-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold tracking-wide">
              <Award className="h-3.5 w-3.5" />
              CUET UG ENGLISH (CODE 101) ONLY · SRCC GOAL
            </div>
            <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight">
              Systematic CUET English Preparation — Built Around Official PYQs
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-indigo-100">
              Designed for Class 12 CBSE students aiming to bridge the gap from ~50% baseline accuracy to 95%+ in CUET UG English through authentic previous-year questions, concept mastery, CBT simulation, and targeted mistake revision.
            </p>

            <div className="mt-8 space-y-3 text-sm">
              {[
                '100% Official-PYQ-Only Question Bank (Zero AI-generated or fabricated PYQs)',
                '55 Structured English Chapters (44 Grammar, 10 Vocabulary, Reading Comprehension)',
                'Authentic Screenshot-Fidelity CBT Examination Simulator (+5 / -1)',
                'Auto-Captured Mistake Notebook, Spaced Repetition & Data-Backed Analytics',
              ].map((line) => (
                <div key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span className="text-indigo-50">{line}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-xl border border-white/15 bg-white/10 p-4 text-xs text-indigo-100">
            <div className="font-semibold text-white">Cycle: Learn → Practise → Test → Analyse → Revise → Improve</div>
            <div className="mt-1">
              Exclusive English preparation platform. No Accountancy, Business Studies, Economics, or Maths modules.
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                Student / Admin Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setEmail('');
                  setPassword('');
                  setError(null);
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  mode === 'register'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                New Student Register
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Harshita Verma"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Target Score (/250)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={250}
                    value={targetScore}
                    onChange={(e) => setTargetScore(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Daily Study (mins)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={240}
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
            >
              {busy
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In to English Prep Portal'
                  : 'Create Student Account'}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Quick Access Accounts
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => quickFill('student')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900"
              >
                <BookOpenCheck className="h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">Student (Harsh)</div>
                  <div className="text-[11px] text-slate-500">harsh@cuetprep.in / cuet2026</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => quickFill('admin')}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs hover:border-indigo-300 dark:border-slate-700 dark:bg-slate-900"
              >
                <Shield className="h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-semibold text-slate-800 dark:text-slate-100">Admin (Upload PYQs)</div>
                  <div className="text-[11px] text-slate-500">admin@cuetprep.in / admin2026</div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
