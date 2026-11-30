import { useEffect, useState } from 'react';
import { BookOpen, Check, RotateCw, Search, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { EmptyPyqState } from '../components/EmptyPyqState';

interface VocabWord {
  id: string;
  word: string;
  category: string;
  meaningSimple: string;
  hindiMeaning: string | null;
  synonyms: string[];
  antonyms: string[];
  exampleSentence: string;
  contextualUsage: string | null;
  difficulty: string;
  relatedWords: string[];
  memoryTrick: string | null;
  isVerifiedPyq: boolean;
  verifiedAppearancesCount: number;
  appearedYears: number[];
  appearances: Array<{
    examYear: number;
    shiftName: string | null;
    testedAs: string;
    sourceReference: string;
  }>;
  progress: {
    status: string;
    repetitions: number;
    intervalDays: number;
    correctCount: number;
    incorrectCount: number;
    nextReviewAt: string;
  } | null;
}

interface VocabDashboard {
  totalUniqueWords: number;
  totalVerifiedPyqWords: number;
  vocabularyAccuracy: number | null;
  wordsLearntThisWeek: number;
  wordsRequiringRevision: number;
  masteredWordsCount: number;
  mostFrequentlyAppearing: Array<{
    id: string;
    word: string;
    verifiedAppearancesCount: number;
    appearedYears: number[];
  }>;
}

const VOCAB_CATEGORIES = [
  { key: 'ALL', label: 'All Categories' },
  { key: 'SYNONYMS', label: 'Synonyms' },
  { key: 'ANTONYMS', label: 'Antonyms' },
  { key: 'ONE_WORD_SUBSTITUTION', label: 'One Word Substitution' },
  { key: 'IDIOMS', label: 'Idioms' },
  { key: 'PHRASES', label: 'Phrases' },
  { key: 'PHRASAL_VERBS', label: 'Phrasal Verbs' },
  { key: 'CONFUSED_WORDS', label: 'Commonly Confused Words' },
  { key: 'CONTEXTUAL_VOCABULARY', label: 'Contextual Vocabulary' },
  { key: 'FREQUENTLY_ASKED', label: 'Frequently Asked Words' },
  { key: 'ADVANCED_VOCABULARY', label: 'Advanced Vocabulary' },
];

const VOCAB_FILTERS = [
  { key: 'ALL', label: 'All Words' },
  { key: 'MOST_REPEATED', label: 'Most Frequently Repeated (2+)' },
  { key: 'MULTI_YEAR', label: 'Asked in Multiple Years' },
  { key: 'RECENTLY_ASKED', label: 'Recently Asked (2024+)' },
  { key: 'HIGH_PRIORITY', label: 'High-Priority' },
  { key: 'REVIEW_DUE', label: 'Revision Due' },
  { key: 'NEVER_PRACTISED', label: 'Never Practised' },
  { key: 'INCORRECTLY_ANSWERED', label: 'Incorrectly Answered' },
  { key: 'MASTERED', label: 'Mastered' },
];

export function VocabularyPage() {
  const [dashboard, setDashboard] = useState<VocabDashboard | null>(null);
  const [words, setWords] = useState<VocabWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('ALL');
  const [filter, setFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [flashcardIndex, setFlashcardIndex] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);

  const loadVocab = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'ALL') params.set('category', category);
      if (filter !== 'ALL') params.set('filter', filter);
      if (search.trim()) params.set('search', search.trim());

      const [dashRes, listRes] = await Promise.all([
        apiRequest<VocabDashboard>('/vocabulary/dashboard'),
        apiRequest<{ words: VocabWord[] }>(`/vocabulary?${params.toString()}`),
      ]);
      setDashboard(dashRes);
      setWords(listRes.words);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVocab();
  }, [category, filter]);

  const handleReview = async (wordId: string, isCorrect: boolean) => {
    await apiRequest(`/vocabulary/${wordId}/review`, {
      method: 'POST',
      body: JSON.stringify({ isCorrect }),
    });
    setFlipped(false);
    if (flashcardIndex !== null && flashcardIndex + 1 < words.length) {
      setFlashcardIndex(flashcardIndex + 1);
    } else {
      setFlashcardIndex(null);
    }
    loadVocab();
  };

  const activeFlashcard = flashcardIndex !== null ? words[flashcardIndex] : null;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Vocabulary Intelligence & PYQ Frequency System
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tracks verified CUET PYQ vocabulary words, exact appearance counts across years, and schedules spaced repetition.
          </p>
        </div>

        {words.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setFlashcardIndex(0);
              setFlipped(false);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <RotateCw className="h-4 w-4" />
            Start Spaced Repetition Flashcards ({words.length})
          </button>
        )}
      </div>

      {/* Vocabulary Frequency Dashboard */}
      {dashboard && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Total Unique Words</div>
            <div className="mt-1 text-2xl font-bold">{dashboard.totalUniqueWords}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Verified PYQ Words</div>
            <div className="mt-1 text-2xl font-bold text-emerald-600">{dashboard.totalVerifiedPyqWords}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Vocabulary Accuracy</div>
            <div className="mt-1 text-2xl font-bold text-indigo-600">
              {dashboard.vocabularyAccuracy !== null ? `${dashboard.vocabularyAccuracy}%` : '—'}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Learnt This Week</div>
            <div className="mt-1 text-2xl font-bold">{dashboard.wordsLearntThisWeek}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Requiring Revision</div>
            <div className="mt-1 text-2xl font-bold text-amber-600">{dashboard.wordsRequiringRevision}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs text-slate-500">Mastered Words</div>
            <div className="mt-1 text-2xl font-bold text-sky-600">{dashboard.masteredWordsCount}</div>
          </div>
        </div>
      )}

      {/* Spaced Repetition Flashcard Modal/Panel */}
      {activeFlashcard && (
        <div className="rounded-2xl border-2 border-indigo-500 bg-white p-6 shadow-lg dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Spaced Repetition Card {(flashcardIndex ?? 0) + 1} of {words.length} ·{' '}
              {activeFlashcard.category}
            </span>
            <button
              type="button"
              onClick={() => setFlashcardIndex(null)}
              className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
            >
              Close
            </button>
          </div>

          <div className="my-6 text-center">
            <h2 className="text-3xl font-extrabold capitalize text-slate-900 dark:text-white">
              {activeFlashcard.word}
            </h2>
            <p className="mt-2 text-xs text-emerald-600">
              Verified CUET Appearances: {activeFlashcard.verifiedAppearancesCount} (
              {activeFlashcard.appearedYears.join(', ')})
            </p>
          </div>

          {!flipped ? (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setFlipped(true)}
                className="rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Reveal Meaning, Synonyms & Memory Trick
              </button>
            </div>
          ) : (
            <div className="space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-xs font-semibold uppercase text-slate-500">Simple Meaning</div>
                  <p className="mt-1 text-sm font-medium">{activeFlashcard.meaningSimple}</p>
                  {activeFlashcard.hindiMeaning && (
                    <p className="mt-1 text-xs text-indigo-600">Hindi: {activeFlashcard.hindiMeaning}</p>
                  )}
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase text-slate-500">Synonyms / Antonyms</div>
                  <p className="mt-1 text-xs">
                    <strong>Syn:</strong> {activeFlashcard.synonyms.join(', ') || '—'}
                  </p>
                  <p className="mt-1 text-xs">
                    <strong>Ant:</strong> {activeFlashcard.antonyms.join(', ') || '—'}
                  </p>
                </div>
              </div>
              {activeFlashcard.memoryTrick && (
                <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  <strong>Memory Trick:</strong> {activeFlashcard.memoryTrick}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleReview(activeFlashcard.id, false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                >
                  <X className="h-4 w-4" />
                  Needs Early Revision
                </button>
                <button
                  type="button"
                  onClick={() => handleReview(activeFlashcard.id, true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  <Check className="h-4 w-4" />
                  Knew It (Expand Interval)
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadVocab()}
              placeholder="Search verified PYQ word, synonym, antonym, or meaning..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            {VOCAB_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            {VOCAB_FILTERS.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={loadVocab}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-indigo-600"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Word Repository */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading verified PYQ vocabulary...</div>
      ) : words.length === 0 ? (
        <EmptyPyqState
          title="No verified PYQ vocabulary words available yet."
          description="Vocabulary entries and repetition statistics are strictly derived from imported official CUET English PYQs (zero fabricated counts). Upload official NTA question papers or link PYQ vocabulary words in the Admin Panel to populate this intelligence repository."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {words.map((w) => (
            <div
              key={w.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold capitalize text-slate-900 dark:text-white">
                      {w.word}
                    </h3>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
                      {w.category.replace(/_/g, ' ')} · {w.difficulty}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <Sparkles className="h-3 w-3" />
                    {w.verifiedAppearancesCount} Verified PYQ ({w.appearedYears.join(', ')})
                  </span>
                </div>

                <p className="mt-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <strong>Meaning:</strong> {w.meaningSimple}
                </p>
                {w.hindiMeaning && (
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    <strong>Hindi:</strong> {w.hindiMeaning}
                  </p>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                    <div className="font-semibold text-emerald-700 dark:text-emerald-400">Synonyms</div>
                    <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                      {w.synonyms.join(', ') || '—'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/50">
                    <div className="font-semibold text-rose-700 dark:text-rose-400">Antonyms</div>
                    <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                      {w.antonyms.join(', ') || '—'}
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-xs italic text-slate-600 dark:text-slate-400">
                  <BookOpen className="mr-1 inline h-3.5 w-3.5" />
                  "{w.exampleSentence}"
                </p>

                {w.memoryTrick && (
                  <div className="mt-2.5 rounded-lg bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                    <strong>Memory Trick:</strong> {w.memoryTrick}
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                <span className="text-slate-500">
                  Status: <strong>{w.progress?.status || 'NEVER PRACTISED'}</strong>
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleReview(w.id, false)}
                    className="rounded border border-rose-200 px-2.5 py-1 font-medium text-rose-600 hover:bg-rose-50"
                  >
                    Revise Soon
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReview(w.id, true)}
                    className="rounded border border-emerald-200 px-2.5 py-1 font-medium text-emerald-600 hover:bg-emerald-50"
                  >
                    Mark Known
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
