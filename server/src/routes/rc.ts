import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const { passageType, lengthCategory, examYear, bookmarkedOnly } = req.query as Record<
      string,
      string | undefined
    >;

    const [passages, bookmarks, attemptItems] = await Promise.all([
      prisma.rcPassage.findMany({
        where: {
          isVerified: true,
          sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] },
          ...(passageType && passageType !== 'ALL' ? { passageType } : {}),
          ...(lengthCategory && lengthCategory !== 'ALL' ? { lengthCategory } : {}),
          ...(examYear && examYear !== 'ALL' ? { examYear: Number(examYear) } : {}),
        },
        include: {
          questions: {
            where: { isVerified: true },
            select: { id: true, difficulty: true, questionType: true },
          },
        },
        orderBy: [{ examYear: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.bookmark.findMany({
        where: { userId, rcPassageId: { not: null } },
        select: { rcPassageId: true },
      }),
      prisma.testAttemptItem.findMany({
        where: {
          attempt: { userId, status: 'SUBMITTED' },
          selectedOption: { not: null },
          question: { rcPassageId: { not: null } },
        },
        select: {
          isCorrect: true,
          timeSpentSeconds: true,
          question: { select: { rcPassageId: true } },
        },
      }),
    ]);

    const bookmarkedIds = new Set(bookmarks.map((b) => b.rcPassageId!));
    const statsMap = new Map<string, { attempted: number; correct: number; timeSum: number }>();

    for (const item of attemptItems) {
      const pId = item.question.rcPassageId!;
      const s = statsMap.get(pId) || { attempted: 0, correct: 0, timeSum: 0 };
      s.attempted += 1;
      if (item.isCorrect) s.correct += 1;
      s.timeSum += item.timeSpentSeconds;
      statsMap.set(pId, s);
    }

    let mapped = passages.map((p) => {
      const stats = statsMap.get(p.id);
      const preview = p.passageText.length > 260 ? `${p.passageText.slice(0, 260)}...` : p.passageText;
      return {
        ...p,
        passageText: preview,
        isTruncatedPreview: p.passageText.length > 260,
        questionCount: p.questions.length,
        isBookmarked: bookmarkedIds.has(p.id),
        attemptedCount: stats?.attempted || 0,
        correctCount: stats?.correct || 0,
        accuracyPercent:
          stats && stats.attempted > 0
            ? Math.round((stats.correct / stats.attempted) * 1000) / 10
            : null,
        totalTimeSeconds: stats?.timeSum || 0,
      };
    });

    if (bookmarkedOnly === 'true') {
      mapped = mapped.filter((p) => p.isBookmarked);
    }

    res.json({ passages: mapped });
  } catch (err) {
    console.error('RC list error:', err);
    res.status(500).json({ error: 'Failed to load reading comprehension passages.' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const passage = await prisma.rcPassage.findUnique({
      where: { id: String(req.params.id) },
      include: {
        questions: {
          where: { isVerified: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!passage || !passage.isVerified) {
      res.status(404).json({ error: 'Verified RC passage not found.' });
      return;
    }

    const bookmark = await prisma.bookmark.findFirst({
      where: { userId, rcPassageId: passage.id },
    });

    res.json({
      passage: {
        ...passage,
        isBookmarked: Boolean(bookmark),
        questions: passage.questions.map((q) => ({
          ...q,
          subStatements: q.subStatementsJson ? JSON.parse(q.subStatementsJson) : null,
        })),
      },
    });
  } catch (err) {
    console.error('RC detail error:', err);
    res.status(500).json({ error: 'Failed to load RC passage.' });
  }
});

router.post('/:id/bookmark', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const rcPassageId = String(req.params.id);
    const existing = await prisma.bookmark.findFirst({ where: { userId, rcPassageId } });
    if (existing) {
      await prisma.bookmark.delete({ where: { id: existing.id } });
      res.json({ isBookmarked: false });
      return;
    }
    await prisma.bookmark.create({ data: { userId, rcPassageId } });
    res.json({ isBookmarked: true });
  } catch {
    res.status(500).json({ error: 'Failed to toggle RC bookmark.' });
  }
});

export default router;
