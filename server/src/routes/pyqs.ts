import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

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

    const [questions, attemptItems, bookmarks, shifts] = await Promise.all([
      prisma.question.findMany({
        where: {
          isVerified: true,
          sourceType:
            sourceType && ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'].includes(sourceType)
              ? sourceType
              : { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] },
          ...(examYear && examYear !== 'ALL' ? { examYear: Number(examYear) } : {}),
          ...(pyqSourceId && pyqSourceId !== 'ALL' ? { pyqSourceId } : {}),
          ...(questionType && questionType !== 'ALL' ? { questionType } : {}),
          ...(difficulty && difficulty !== 'ALL' ? { difficulty } : {}),
          ...(chapterSlug && chapterSlug !== 'ALL' ? { chapter: { slug: chapterSlug } } : {}),
          ...(category && category !== 'ALL' ? { chapter: { category } } : {}),
        },
        include: {
          chapter: { select: { id: true, slug: true, title: true, category: true, sectionPart: true } },
          rcPassage: { select: { id: true, title: true, passageType: true, passageText: true } },
        },
        orderBy: [{ examYear: 'desc' }, { shiftName: 'asc' }, { qNo: 'asc' }, { createdAt: 'desc' }],
      }),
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

    let items = questions.map((q) => {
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

    if (attemptStatus && attemptStatus !== 'ALL') {
      if (attemptStatus === 'ATTEMPTED') {
        items = items.filter((q) => q.userStatus !== 'UNATTEMPTED');
      } else {
        items = items.filter((q) => q.userStatus === attemptStatus);
      }
    }
    if (bookmarked === 'true') {
      items = items.filter((q) => q.isBookmarked);
    }
    if (search && search.trim()) {
      const s = search.trim().toLowerCase();
      items = items.filter(
        (q) =>
          q.questionText.toLowerCase().includes(s) ||
          q.chapter.title.toLowerCase().includes(s) ||
          (q.ntaQuestionId || '').toLowerCase().includes(s) ||
          (q.shiftName || '').toLowerCase().includes(s) ||
          (q.grammarRuleTested || '').toLowerCase().includes(s)
      );
    }

    const totalCount = items.length;
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 40));
    const totalPages = Math.max(1, Math.ceil(totalCount / limitNum));
    const paged = items.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    const availableYears = Array.from(new Set(shifts.map((s) => s.examYear))).sort((a, b) => b - a);

    res.json({
      questions: paged,
      totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages,
      availableYears,
      availableShifts: shifts.map((s) => ({
        id: s.id,
        examYear: s.examYear,
        shiftName: s.shiftName || 'General',
        questionCount: s._count.questions,
      })),
    });
  } catch (err) {
    console.error('PYQ repository error:', err);
    res.status(500).json({ error: 'Failed to load PYQ repository.' });
  }
});

router.get('/analysis', requireAuth, async (_req, res) => {
  try {
    const [questions, vocabAppearances] = await Promise.all([
      prisma.question.findMany({
        where: { isVerified: true, sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] } },
        include: {
          chapter: { select: { slug: true, title: true, category: true } },
        },
      }),
      prisma.vocabularyEntry.findMany({
        where: { isVerifiedPyq: true, verifiedAppearancesCount: { gt: 0 } },
        orderBy: { verifiedAppearancesCount: 'desc' },
        take: 40,
      }),
    ]);

    const byYear: Record<number, number> = {};
    const byChapter = new Map<
      string,
      { slug: string; title: string; category: string; count: number; years: Set<number> }
    >();
    const byConcept = new Map<string, { concept: string; count: number; years: Set<number> }>();

    for (const q of questions) {
      byYear[q.examYear] = (byYear[q.examYear] || 0) + 1;

      const ch = byChapter.get(q.chapter.slug) || {
        slug: q.chapter.slug,
        title: q.chapter.title,
        category: q.chapter.category,
        count: 0,
        years: new Set<number>(),
      };
      ch.count += 1;
      ch.years.add(q.examYear);
      byChapter.set(q.chapter.slug, ch);

      const conceptLabel = q.grammarRuleTested || q.conceptKey || `${q.chapter.title} (${q.questionType})`;
      const cEntry = byConcept.get(conceptLabel) || {
        concept: conceptLabel,
        count: 0,
        years: new Set<number>(),
      };
      cEntry.count += 1;
      cEntry.years.add(q.examYear);
      byConcept.set(conceptLabel, cEntry);
    }

    res.json({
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
    });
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
