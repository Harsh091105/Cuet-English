import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  PlusCircle,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { apiRequest } from '../api/client';

interface ParsedPreviewItem {
  ntaQuestionId?: string | null;
  chapterSlug: string;
  questionType: string;
  difficulty: 'BEGINNER' | 'INTERMEDIATE' | 'CUET_LEVEL' | 'ADVANCED';
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  examYear: number;
  shiftName?: string | null;
  sourceType: 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED';
  sourceReference: string;
  passageTitle?: string | null;
  passageType?: 'FACTUAL' | 'NARRATIVE' | 'LITERARY' | 'ANALYTICAL' | null;
  passageText?: string | null;
}

interface AdminOverview {
  counts: {
    totalQuestions: number;
    totalPassages: number;
    totalVocab: number;
    totalChapters: number;
  };
  sources: Array<{
    id: string;
    examYear: number;
    shiftName: string | null;
    sourceType: string;
    sourceReference: string;
    importedAt: string;
    _count: { questions: number };
  }>;
  chapters: Array<{ id: string; slug: string; title: string; category: string }>;
  inboxFiles: Array<{ name: string; sizeBytes: number; extension: string }>;
  inboxDirPath: string;
}

export function AdminPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'pdf' | 'file' | 'inbox' | 'manual'>('pdf');

  // Shared import metadata
  const [examYear, setExamYear] = useState(2024);
  const [shiftName, setShiftName] = useState('Shift 1');
  const [sourceReference, setSourceReference] = useState('NTA Official CUET UG English Paper + Final Answer Key');
  const [sourceType, setSourceType] = useState<'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED'>('OFFICIAL_PYQ');
  const [autoGenerateExplanations, setAutoGenerateExplanations] = useState(true);

  // PDF upload state
  const [questionPdf, setQuestionPdf] = useState<File | null>(null);
  const [answerKeyPdf, setAnswerKeyPdf] = useState<File | null>(null);
  const [structuredFile, setStructuredFile] = useState<File | null>(null);

  // Preview state before commit
  const [previewItems, setPreviewItems] = useState<ParsedPreviewItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Single official PYQ manual form
  const [manual, setManual] = useState<ParsedPreviewItem>({
    ntaQuestionId: '',
    chapterSlug: 'subject-verb-agreement',
    questionType: 'ERROR_DETECTION',
    difficulty: 'CUET_LEVEL',
    questionText: '',
    optionA: '',
    optionB: '',
    optionC: '',
    optionD: '',
    correctOption: 'A',
    explanation: '',
    examYear: 2024,
    shiftName: '',
    sourceType: 'OFFICIAL_PYQ',
    sourceReference: '',
  });

  const loadOverview = async () => {
    const res = await apiRequest<AdminOverview>('/admin/overview');
    setOverview(res);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleParsePdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionPdf) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);
    try {
      const form = new FormData();
      form.append('questionPdf', questionPdf);
      if (answerKeyPdf) form.append('answerKeyPdf', answerKeyPdf);
      form.append('examYear', String(examYear));
      form.append('shiftName', shiftName);
      form.append('sourceReference', sourceReference);
      form.append('sourceType', sourceType);

      const res = await apiRequest<{
        parsedCount: number;
        questions: ParsedPreviewItem[];
        warnings: string[];
      }>('/admin/import/parse-pdf', { method: 'POST', body: form });

      setPreviewItems(res.questions);
      setWarnings(res.warnings);
      setStatusMsg(`Parsed ${res.parsedCount} question(s) from PDF for preview.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF parse failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleParseFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!structuredFile) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    setWarnings([]);
    try {
      const form = new FormData();
      form.append('file', structuredFile);
      form.append('examYear', String(examYear));
      form.append('shiftName', shiftName);
      form.append('sourceReference', sourceReference);
      form.append('sourceType', sourceType);

      const res = await apiRequest<{
        parsedCount: number;
        questions: ParsedPreviewItem[];
        warnings: string[];
      }>('/admin/import/parse-file', { method: 'POST', body: form });

      setPreviewItems(res.questions);
      setWarnings(res.warnings);
      setStatusMsg(`Parsed ${res.parsedCount} question(s) from ${structuredFile.name}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'File parse failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleParseInbox = async (fileName: string) => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const res = await apiRequest<{
        parsedCount: number;
        questions: ParsedPreviewItem[];
        warnings: string[];
      }>('/admin/import/parse-inbox', {
        method: 'POST',
        body: JSON.stringify({
          fileName,
          examYear,
          shiftName,
          sourceReference: `${sourceReference} (${fileName})`,
          sourceType,
        }),
      });
      setPreviewItems(res.questions);
      setWarnings(res.warnings);
      setStatusMsg(`Parsed ${res.parsedCount} question(s) from ${fileName}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Inbox parse failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCommitPreview = async () => {
    if (previewItems.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await apiRequest<{
        insertedCount: number;
        skippedDuplicates: number;
        unknownChapters: string[];
      }>('/admin/import/commit', {
        method: 'POST',
        body: JSON.stringify({
          examYear,
          shiftName,
          sourceType,
          sourceReference,
          autoGenerateExplanations,
          questions: previewItems,
        }),
      });
      setStatusMsg(
        `Successfully imported ${res.insertedCount} official PYQ(s)! Skipped duplicates: ${res.skippedDuplicates}.`
      );
      setPreviewItems([]);
      loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to commit PYQs.');
    } finally {
      setBusy(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await apiRequest('/admin/questions', {
        method: 'POST',
        body: JSON.stringify({
          ...manual,
          examYear: Number(manual.examYear),
        }),
      });
      setStatusMsg('Official PYQ saved with explanation and duplicate check.');
      setManual((prev) => ({
        ...prev,
        ntaQuestionId: '',
        questionText: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
        explanation: '',
      }));
      loadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add official PYQ.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-6 w-6 text-indigo-600" />
            Admin Content &amp; Official CUET PYQ Importer
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Strictly imports verified Official NTA CUET English PYQs (PDF + Answer Key, CSV, or JSON) with duplicate detection and automatic explanation generation.
          </p>
        </div>
      </div>

      {/* Live Counts */}
      {overview && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Verified Official PYQs</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">{overview.counts.totalQuestions}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Verified RC Passages</div>
            <div className="mt-1 text-2xl font-bold">{overview.counts.totalPassages}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">PYQ Vocabulary Words</div>
            <div className="mt-1 text-2xl font-bold">{overview.counts.totalVocab}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">English Chapters</div>
            <div className="mt-1 text-2xl font-bold text-indigo-600">{overview.counts.totalChapters}</div>
          </div>
        </div>
      )}

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Import Metadata Defaults */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Exam Year
          </label>
          <input
            type="number"
            min={2022}
            max={2030}
            value={examYear}
            onChange={(e) => setExamYear(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Paper / Shift
          </label>
          <input
            type="text"
            value={shiftName}
            onChange={(e) => setShiftName(e.target.value)}
            placeholder="e.g. Shift 1 (15 May 2024)"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Source Verification Class
          </label>
          <select
            value={sourceType}
            onChange={(e) => setSourceType(e.target.value as typeof sourceType)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            <option value="OFFICIAL_PYQ">Official NTA PYQ</option>
            <option value="VERIFIED_RECONSTRUCTED">Verified Reconstructed PYQ</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
            Source Reference
          </label>
          <input
            type="text"
            value={sourceReference}
            onChange={(e) => setSourceReference(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'pdf', label: '1. Upload Official NTA PDFs', icon: FileText },
          { key: 'file', label: '2. Bulk Import CSV / JSON', icon: FileSpreadsheet },
          { key: 'inbox', label: '3. Import from pyq-imports/ Folder', icon: FolderOpen },
          { key: 'manual', label: '4. Add Single Official PYQ', icon: PlusCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold ${
                tab === t.key
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'pdf' && (
        <form
          onSubmit={handleParsePdf}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Official NTA Question Paper / Response Sheet PDF *
              </label>
              <input
                type="file"
                accept=".pdf"
                required
                onChange={(e) => setQuestionPdf(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs dark:border-slate-700"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Official NTA Final Answer Key PDF (Optional if keys are inside paper)
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setAnswerKeyPdf(e.target.files?.[0] || null)}
                className="w-full rounded-lg border border-slate-300 p-2 text-xs dark:border-slate-700"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy || !questionPdf}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {busy ? 'Parsing PDF...' : 'Parse NTA PDF for Preview'}
          </button>
        </form>
      )}

      {tab === 'file' && (
        <form
          onSubmit={handleParseFile}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div>
            <label className="mb-1.5 block text-xs font-semibold">
              Upload Structured Official PYQ CSV or JSON
            </label>
            <input
              type="file"
              accept=".csv,.json"
              required
              onChange={(e) => setStructuredFile(e.target.files?.[0] || null)}
              className="w-full rounded-lg border border-slate-300 p-2 text-xs dark:border-slate-700"
            />
            <p className="mt-1 text-xs text-slate-500">
              See exact column schema in <span className="font-mono">d:\Cuet\pyq-imports\templates\</span>. Leave <code>explanation</code> blank to auto-generate teaching explanations!
            </p>
          </div>
          <button
            type="submit"
            disabled={busy || !structuredFile}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            Parse File for Preview
          </button>
        </form>
      )}

      {tab === 'inbox' && overview && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="text-sm font-bold">Inbox Folder: {overview.inboxDirPath}</div>
          {overview.inboxFiles.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              No PDF/CSV/JSON files currently inside <code>pyq-imports/</code>. Drop official NTA files there and reload.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {overview.inboxFiles.map((f) => (
                <div
                  key={f.name}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
                >
                  <span className="font-mono font-semibold">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => handleParseInbox(f.name)}
                    className="rounded bg-indigo-600 px-3 py-1.5 font-semibold text-white hover:bg-indigo-700"
                  >
                    Parse File
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'manual' && overview && (
        <form
          onSubmit={handleManualSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Chapter *</label>
              <select
                value={manual.chapterSlug}
                onChange={(e) => setManual({ ...manual, chapterSlug: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                {overview.chapters.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Exam Year *</label>
              <input
                type="number"
                required
                value={manual.examYear}
                onChange={(e) => setManual({ ...manual, examYear: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Source Reference *</label>
              <input
                type="text"
                required
                value={manual.sourceReference}
                onChange={(e) => setManual({ ...manual, sourceReference: e.target.value })}
                placeholder="e.g. NTA CUET UG 2024 Shift 1"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Official Question Statement *</label>
            <textarea
              rows={3}
              required
              value={manual.questionText}
              onChange={(e) => setManual({ ...manual, questionText: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {(['A', 'B', 'C', 'D'] as const).map((opt) => (
              <div key={opt}>
                <label className="mb-1 block text-xs font-semibold">Option {opt} *</label>
                <input
                  type="text"
                  required
                  value={manual[`option${opt}`]}
                  onChange={(e) => setManual({ ...manual, [`option${opt}`]: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Official NTA Answer Key *</label>
              <select
                value={manual.correctOption}
                onChange={(e) =>
                  setManual({ ...manual, correctOption: e.target.value as 'A' | 'B' | 'C' | 'D' })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="A">Option A</option>
                <option value="B">Option B</option>
                <option value="C">Option C</option>
                <option value="D">Option D</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                Explanation (Optional — Auto-generated if left blank)
              </label>
              <input
                type="text"
                value={manual.explanation}
                onChange={(e) => setManual({ ...manual, explanation: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Save Official PYQ
          </button>
        </form>
      )}

      {/* Warnings & Preview Table before Committing */}
      {warnings.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <strong>Parser Notes:</strong>
          <ul className="mt-1 list-disc pl-4">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {previewItems.length > 0 && overview && (
        <div className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 dark:border-indigo-900 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">
                Import Preview ({previewItems.length} Verified Official PYQ Candidates)
              </h2>
              <label className="mt-1 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={autoGenerateExplanations}
                  onChange={(e) => setAutoGenerateExplanations(e.target.checked)}
                />
                Automatically generate teaching explanations where blank
              </label>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleCommitPreview}
              className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Commit &amp; Save {previewItems.length} Official PYQs
            </button>
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto">
            {previewItems.map((item, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">#{idx + 1} · Key: {item.correctOption}</span>
                  <select
                    value={item.chapterSlug}
                    onChange={(e) =>
                      setPreviewItems((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, chapterSlug: e.target.value } : row))
                      )
                    }
                    className="rounded border border-slate-300 px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                  >
                    {overview.chapters.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mt-1.5 font-medium">{item.questionText}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Imported Sources Audit Log */}
      {overview && overview.sources.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold">Imported Official PYQ Sources</h3>
          <div className="mt-3 space-y-2 text-xs">
            {overview.sources.map((s) => (
              <div key={s.id} className="flex flex-wrap justify-between border-b border-slate-100 py-2 dark:border-slate-800">
                <span>
                  <strong>{s.examYear}</strong> · {s.shiftName || 'General'} · {s.sourceReference}
                </span>
                <span className="font-semibold text-emerald-600">{s._count.questions} questions</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
