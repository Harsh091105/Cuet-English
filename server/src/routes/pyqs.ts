import { Router } from 'express';
import { getCached, setCached } from '../lib/cache.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const QUESTION_ORDER = [
  { examYear: 'desc' as const },
  { shiftName: 'asc' as const },
  { qNo: 'asc' as const },
  { createdAt: 'desc' as const },
];

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const {
      examYear,
      pyqSourceId,
      category,
      chapterSlug,
      questionType,
      difficulty,
      attemptStatus,
      bookmarked,
      sourceType,
      search,
      page = '1',
      limit = '40',
    } = req.query as Record<string, string | undefined>;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 40));

    const [attemptItems, bookmarks, shifts] = await Promise.all([
      prisma.testAttemptItem.findMany({
        where: { attempt: { userId, status: 'SUBMITTED' }, selectedOption: { not: null } },
        orderBy: { updatedAt: 'desc' },
        select: { questionId: true, isCorrect: true, selectedOption: true },
      }),
      prisma.bookmark.findMany({
        where: { userId, questionId: { not: null } },
        select: { questionId: true },
      }),
      prisma.pyqSource.findMany({
        where: { questions: { some: {} } },
        orderBy: [{ examYear: 'desc' }, { shiftName: 'asc' }],
        select: { id: true, examYear: true, shiftName: true, _count: { select: { questions: true } } },
      }),
    ]);

    const statusMap = new Map<string, { isCorrect: boolean | null; selectedOption: string | null }>();
    for (const item of attemptItems) {
      if (!statusMap.has(item.questionId)) {
        statusMap.set(item.questionId, {
          isCorrect: item.isCorrect,
          selectedOption: item.selectedOption,
        });
      }
    }
    const bookmarkedSet = new Set(bookmarks.map((b) => b.questionId!));

    const availableYears = Array.from(new Set(shifts.map((s) => s.examYear))).sort((a, b) => b - a);
    const availableShifts = shifts.map((s) => ({
      id: s.id,
      examYear: s.examYear,
      shiftName: s.shiftName || 'General',
      questionCount: s._count.questions,
    }));

    const chapterFilter: Record<string, string> = {};
    if (chapterSlug && chapterSlug !== 'ALL') chapterFilter.slug = chapterSlug;
    if (category && category !== 'ALL') chapterFilter.category = category;

    const baseWhere: Record<string, unknown> = {
      isVerified: true,
      sourceType:
        sourceType && ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'].includes(sourceType)
          ? sourceType
          : { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] },
      ...(examYear && examYear !== 'ALL' ? { examYear: Number(examYear) } : {}),
      ...(pyqSourceId && pyqSourceId !== 'ALL' ? { pyqSourceId } : {}),
      ...(questionType && questionType !== 'ALL' ? { questionType } : {}),
      ...(difficulty && difficulty !== 'ALL' ? { difficulty } : {}),
      ...(Object.keys(chapterFilter).length > 0 ? { chapter: chapterFilter } : {}),
    };

    // Resolve user-specific ID filters (bookmarks + attempt status) before fetching heavy question payloads
    let allowedIds: Set<string> | null = null;
    if (bookmarked === 'true') {
      allowedIds = new Set(bookmarkedSet);
    }
    if (attemptStatus && attemptStatus !== 'ALL' && attemptStatus !== 'UNATTEMPTED') {
      const matchingStatusIds = new Set<string>();
      for (const [qId, st] of statusMap.entries()) {
        if (
          attemptStatus === 'ATTEMPTED' ||
          (attemptStatus === 'CORRECT' && st.isCorrect) ||
          (attemptStatus === 'INCORRECT' && !st.isCorrect)
        ) {
          matchingStatusIds.add(qId);
        }
      }
      allowedIds = allowedIds
        ? new Set(Array.from(allowedIds).filter((id) => matchingStatusIds.has(id)))
        : matchingStatusIds;
    }
    if (allowedIds !== null && allowedIds.size === 0) {
      res.json({
        questions: [],
        totalCount: 0,
        page: pageNum,
        totalPages: 1,
        availableYears,
        availableShifts,
      });
      return;
    }

    const searchTerm = search?.trim().toLowerCase() || '';
    const needJsIdFilter =
      Boolean(searchTerm) ||
      (attemptStatus === 'UNATTEMPTED' && statusMap.size > 500) ||
      (allowedIds !== null && allowedIds.size > 500);

    let totalCount = 0;
    let pagedQuestions: Array<{
      id: string;
      ntaQuestionId: string | null;
      qNo: number | null;
      normalizedHash: string;
      chapterId: string;
      rcPassageId: string | null;
      pyqSourceId: string;
      questionType: string;
      difficulty: string;
      questionText: string;
      subStatementsJson: string | null;
      optionA: string;
      optionB: string;
      optionC: string;
      optionD: string;
      correctOption: string;
      acceptedOptionsJson: string | null;
      isDropped: boolean;
      explanation: string;
      grammarRuleTested: string | null;
      hindiHint: string | null;
      examYear: number;
      shiftName: string | null;
      sourceType: string;
      sourceReference: string;
      isVerified: boolean;
      conceptKey: string | null;
      createdAt: Date;
      updatedAt: Date;
      chapter: { id: string; slug: string; title: string; category: string; sectionPart: string };
      rcPassage: { id: string; title: string; passageType: string; passageText: string } | null;
    }> = [];

    if (!needJsIdFilter) {
      const sqlWhere: Record<string, unknown> = {
        ...baseWhere,
        ...(allowedIds ? { id: { in: Array.from(allowedIds) } } : {}),
        ...(attemptStatus === 'UNATTEMPTED' && statusMap.size > 0
          ? { id: { notIn: Array.from(statusMap.keys()) } }
          : {}),
      };

      const [count, rows] = await Promise.all([
        prisma.question.count({ where: sqlWhere }),
        prisma.question.findMany({
          where: sqlWhere,
          include: {
            chapter: { select: { id: true, slug: true, title: true, category: true, sectionPart: true } },
            rcPassage: { select: { id: true, title: true, passageType: true, passageText: true } },
          },
          orderBy: QUESTION_ORDER,
          skip: (pageNum - 1) * limitNum,
          take: limitNum,
        }),
      ]);
      totalCount = count;
      pagedQuestions = rows;
    } else {
      // Lightweight projection to apply search/large-set user filters without loading explanations or RC passages
      const candidates = await prisma.question.findMany({
        where: baseWhere,
        select: {
          id: true,
          questionText: true,
          ntaQuestionId: true,
          shiftName: true,
          grammarRuleTested: true,
          chapter: { select: { title: true } },
        },
        orderBy: QUESTION_ORDER,
      });

      const filteredIds = candidates
        .filter((c) => {
          if (allowedIds && !allowedIds.has(c.id)) return false;
          if (attemptStatus === 'UNATTEMPTED' && statusMap.has(c.id)) return false;
          if (searchTerm) {
            return (
              c.questionText.toLowerCase().includes(searchTerm) ||
              c.chapter.title.toLowerCase().includes(searchTerm) ||
              (c.ntaQuestionId || '').toLowerCase().includes(searchTerm) ||
              (c.shiftName || '').toLowerCase().includes(searchTerm) ||
              (c.grammarRuleTested || '').toLowerCase().includes(searchTerm)
            );
          }
          return true;
        })
        .map((c) => c.id);

      totalCount = filteredIds.length;
      const pagedIds = filteredIds.slice((pageNum - 1) * limitNum, pageNum * limitNum);

      if (pagedIds.length > 0) {
        const rows = await prisma.question.findMany({
          where: { id: { in: pagedIds } },
          include: {
            chapter: { select: { id: true, slug: true, title: true, category: true, sectionPart: true } },
            rcPassage: { select: { id: true, title: true, passageType: true, passageText: true } },
          },
        });
        const rowMap = new Map(rows.map((r) => [r.id, r]));
        pagedQuestions = pagedIds.map((id) => rowMap.get(id)!).filter(Boolean);
      }
    }

    const totalPages = Math.max(1, Math.ceil(totalCount / limitNum));
    const items = pagedQuestions.map((q) => {
      const st = statusMap.get(q.id);
      const userStatus = st ? (st.isCorrect ? 'CORRECT' : 'INCORRECT') : 'UNATTEMPTED';
      return {
        ...q,
        acceptedOptions: q.acceptedOptionsJson
          ? (JSON.parse(q.acceptedOptionsJson) as string[])
          : [q.correctOption],
        subStatements: q.subStatementsJson ? JSON.parse(q.subStatementsJson) : null,
        isBookmarked: bookmarkedSet.has(q.id),
        userStatus,
        lastSelectedOption: st?.selectedOption || null,
      };
    });

    res.json({
      questions: items,
      totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages,
      availableYears,
      availableShifts,
    });
  } catch (err) {
    console.error('PYQ repository error:', err);
    res.status(500).json({ error: 'Failed to load PYQ repository.' });
  }
});

router.get('/analysis', requireAuth, async (_req, res) => {
  try {
    const cacheKey = 'pyq_analysis';
    const cached = getCached<Record<string, unknown>>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const [questions, chapters, vocabAppearances] = await Promise.all([
      prisma.question.findMany({
        where: { isVerified: true, sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] } },
        select: {
          examYear: true,
          chapterId: true,
          questionType: true,
          grammarRuleTested: true,
          conceptKey: true,
        },
      }),
      prisma.englishChapter.findMany({
        select: { id: true, slug: true, title: true, category: true },
      }),
      prisma.vocabularyEntry.findMany({
        where: { isVerifiedPyq: true, verifiedAppearancesCount: { gt: 0 } },
        orderBy: { verifiedAppearancesCount: 'desc' },
        take: 40,
      }),
    ]);

    const chapterMap = new Map(chapters.map((c) => [c.id, c]));
    const byYear: Record<number, number> = {};
    const byChapter = new Map<
      string,
      { slug: string; title: string; category: string; count: number; years: Set<number> }
    >();
    const byConcept = new Map<string, { concept: string; count: number; years: Set<number> }>();

    for (const q of questions) {
      byYear[q.examYear] = (byYear[q.examYear] || 0) + 1;
      const chapter = chapterMap.get(q.chapterId);
      if (!chapter) continue;

      const ch = byChapter.get(chapter.slug) || {
        slug: chapter.slug,
        title: chapter.title,
        category: chapter.category,
        count: 0,
        years: new Set<number>(),
      };
      ch.count += 1;
      ch.years.add(q.examYear);
      byChapter.set(chapter.slug, ch);

      const conceptLabel = q.grammarRuleTested || q.conceptKey || `${chapter.title} (${q.questionType})`;
      const cEntry = byConcept.get(conceptLabel) || {
        concept: conceptLabel,
        count: 0,
        years: new Set<number>(),
      };
      cEntry.count += 1;
      cEntry.years.add(q.examYear);
      byConcept.set(conceptLabel, cEntry);
    }

    const payload = {
      totalVerifiedPyqs: questions.length,
      yearBreakdown: Object.entries(byYear)
        .map(([year, count]) => ({ year: Number(year), count }))
        .sort((a, b) => b.year - a.year),
      topChapters: Array.from(byChapter.values())
        .map((c) => ({
          slug: c.slug,
          title: c.title,
          category: c.category,
          count: c.count,
          years: Array.from(c.years).sort((a, b) => a - b),
        }))
        .sort((a, b) => b.count - a.count),
      repeatedConcepts: Array.from(byConcept.values())
        .map((c) => ({
          concept: c.concept,
          appearances: c.count,
          years: Array.from(c.years).sort((a, b) => a - b),
        }))
        .sort((a, b) => b.appearances - a.appearances)
        .slice(0, 25),
      repeatedVocabulary: vocabAppearances.map((v) => ({
        id: v.id,
        word: v.word,
        category: v.category,
        appearances: v.verifiedAppearancesCount,
        years: JSON.parse(v.appearedYearsJson),
      })),
    };

    setCached(cacheKey, payload, 300_000);
    res.json(payload);
  } catch (err) {
    console.error('PYQ analysis error:', err);
    res.status(500).json({ error: 'Failed to analyze PYQ trends.' });
  }
});

router.post('/:id/bookmark', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const questionId = String(req.params.id);
    const existing = await prisma.bookmark.findFirst({ where: { userId, questionId } });
    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      res.json({ isBookmarked: false });
      return;
    }
    await prisma.bookmark.create({ data: { userId, questionId } });
    res.json({ isBookmarked: true });
  } catch {
    res.status(500).json({ error: 'Failed to toggle bookmark.' });
  }
});

export default router;
