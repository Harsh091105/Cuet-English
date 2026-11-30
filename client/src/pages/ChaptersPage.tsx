import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, ChevronRight, Search } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { ChapterSummary } from '../types';
import { SyllabusBadge } from '../components/StatusPill';

const SECTION_LABELS: Record<string, string> = {
  PART_A_CORE_GRAMMAR: 'Part A — Core Grammar (1–14)',
  PART_B_PARTS_OF_SPEECH: 'Part B — Parts of Speech (15–23)',
  PART_C_ADVANCED_GRAMMAR: 'Part C — Advanced Grammar (24–35)',
  PART_D_LITERARY_DEVICES: 'Part D — Literary & Language Devices (36–44)',
  VOCABULARY: 'Vocabulary Categories (45–54)',
  READING_COMPREHENSION: 'Reading Comprehension (55)',
};

export function ChaptersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [chapters, setChapters] = useState<ChapterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const activeCategory = searchParams.get('category') || 'ALL';

  useEffect(() => {
    setLoading(true);
    apiRequest<{ chapters: ChapterSummary[] }>('/chapters')
      .then((res) => setChapters(res.chapters))
      .finally(() => setLoading(false));
  }, []);

  const filtered = chapters.filter((ch) => {
    if (activeCategory !== 'ALL' && ch.category !== activeCategory) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.syllabusTag.toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Group by sectionPart in order
  const grouped: Record<string, ChapterSummary[]> = {};
  for (const ch of filtered) {
    if (!grouped[ch.sectionPart]) grouped[ch.sectionPart] = [];
    grouped[ch.sectionPart].push(ch);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            CUET UG English Complete Chapters
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            55 self-contained English preparation units with conceptual guides, rules, common mistakes, year-wise official PYQs, and chapter mock tests.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapters (e.g. Tenses, Oxymoron)"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: `All Chapters (${chapters.length})` },
          { key: 'GRAMMAR', label: 'Grammar & Literary Devices (44)' },
          { key: 'VOCABULARY', label: 'Vocabulary Chapters (10)' },
          { key: 'READING_COMPREHENSION', label: 'Reading Comprehension (1)' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              if (tab.key === 'ALL') setSearchParams({});
              else setSearchParams({ category: tab.key });
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeCategory === tab.key
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading syllabus chapters...</div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([sectionPart, items]) => (
            <section key={sectionPart} className="space-y-3">
              <h2 className="border-b border-slate-200 pb-2 text-base font-bold text-slate-800 dark:border-slate-800 dark:text-slate-100">
                {SECTION_LABELS[sectionPart] || sectionPart}
              </h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {items.map((ch) => (
                  <Link
                    key={ch.id}
                    to={`/chapters/${ch.slug}`}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-400">
                          #{ch.orderIndex}
                        </span>
                        <SyllabusBadge isCore={ch.isOfficialCoreSyllabus} />
                      </div>
                      <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-indigo-600 dark:text-white">
                        {ch.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {ch.summary}
                      </p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {ch.verifiedPyqCount > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {ch.verifiedPyqCount} Verified PYQs ({ch.availableYears.join(', ')})
                            </span>
                          ) : (
                            <span className="text-slate-400">No verified PYQs yet</span>
                          )}
                        </span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                          {ch.accuracyPercent !== null ? `${ch.accuracyPercent}% Acc` : 'New'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          Learn + PYQs + Mock
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-semibold text-indigo-600 group-hover:translate-x-0.5 transition">
                          Open Chapter
                          <ChevronRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
