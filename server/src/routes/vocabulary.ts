import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { recordVocabularyReview } from '../services/spacedRepetitionService.js';

const router = Router();

router.get('/dashboard', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [totalUniqueWords, totalVerifiedPyqWords, topRepeated, progressRows, vocabQuestions] =
      await Promise.all([
        prisma.vocabularyEntry.count(),
        prisma.vocabularyEntry.count({ where: { isVerifiedPyq: true } }),
        prisma.vocabularyEntry.findMany({
          where: { isVerifiedPyq: true, verifiedAppearancesCount: { gt: 0 } },
          orderBy: { verifiedAppearancesCount: 'desc' },
          take: 10,
        }),
        prisma.vocabularyProgress.findMany({ where: { userId } }),
        prisma.testAttemptItem.findMany({
          where: {
            attempt: { userId, status: 'SUBMITTED' },
            selectedOption: { not: null },
            question: { chapter: { category: 'VOCABULARY' } },
          },
          select: { isCorrect: true },
        }),
      ]);

    const totalReviewsCorrect = progressRows.reduce((s, r) => s + r.correctCount, 0);
    const totalReviewsWrong = progressRows.reduce((s, r) => s + r.incorrectCount, 0);
    const totalReviews = totalReviewsCorrect + totalReviewsWrong;

    const qCorrect = vocabQuestions.filter((q) => q.isCorrect).length;
    const combinedAttempts = totalReviews + vocabQuestions.length;
    const combinedCorrect = totalReviewsCorrect + qCorrect;

    const wordsLearntThisWeek = progressRows.filter(
      (r) => r.lastReviewedAt && r.lastReviewedAt >= sevenDaysAgo && r.correctCount > 0
    ).length;

    const wordsRequiringRevision = progressRows.filter(
      (r) => r.status === 'REVIEW_DUE' || (r.status !== 'MASTERED' && r.nextReviewAt <= now)
    ).length;

    res.json({
      totalUniqueWords,
      totalVerifiedPyqWords,
      vocabularyAccuracy:
        combinedAttempts > 0 ? Math.round((combinedCorrect / combinedAttempts) * 1000) / 10 : null,
      wordsLearntThisWeek,
      wordsRequiringRevision,
      masteredWordsCount: progressRows.filter((r) => r.status === 'MASTERED').length,
      mostFrequentlyAppearing: topRepeated.map((w) => ({
        ...w,
        synonyms: JSON.parse(w.synonymsJson),
        antonyms: JSON.parse(w.antonymsJson),
        appearedYears: JSON.parse(w.appearedYearsJson),
      })),
    });
  } catch (err) {
    console.error('Vocab dashboard error:', err);
    res.status(500).json({ error: 'Failed to load vocabulary dashboard.' });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const { category, filter, search } = req.query as Record<string, string | undefined>;
    const now = new Date();

    const entries = await prisma.vocabularyEntry.findMany({
      where: {
        // Strict Official-PYQ-Only Bank: only show verified PYQ vocabulary entries
        isVerifiedPyq: true,
        ...(category && category !== 'ALL' ? { category } : {}),
      },
      include: {
        appearances: {
          orderBy: { examYear: 'desc' },
          select: { examYear: true, shiftName: true, testedAs: true, sourceReference: true, questionId: true },
        },
        progress: {
          where: { userId },
          take: 1,
        },
      },
      orderBy: [{ verifiedAppearancesCount: 'desc' }, { word: 'asc' }],
    });

    let mapped = entries.map((e) => {
      const prog = e.progress[0] || null;
      const appearedYears = JSON.parse(e.appearedYearsJson) as number[];
      return {
        id: e.id,
        word: e.word,
        category: e.category,
        meaningSimple: e.meaningSimple,
        hindiMeaning: e.hindiMeaning,
        synonyms: JSON.parse(e.synonymsJson) as string[],
        antonyms: JSON.parse(e.antonymsJson) as string[],
        exampleSentence: e.exampleSentence,
        contextualUsage: e.contextualUsage,
        difficulty: e.difficulty,
        relatedWords: JSON.parse(e.relatedWordsJson) as string[],
        memoryTrick: e.memoryTrick,
        isVerifiedPyq: e.isVerifiedPyq,
        verifiedAppearancesCount: e.verifiedAppearancesCount,
        appearedYears,
        appearances: e.appearances,
        progress: prog,
      };
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      mapped = mapped.filter(
        (w) =>
          w.word.toLowerCase().includes(q) ||
          w.meaningSimple.toLowerCase().includes(q) ||
          w.synonyms.some((s) => s.toLowerCase().includes(q)) ||
          w.antonyms.some((a) => a.toLowerCase().includes(q))
      );
    }

    if (filter && filter !== 'ALL') {
      if (filter === 'MOST_REPEATED') {
        mapped = mapped.filter((w) => w.verifiedAppearancesCount >= 2);
      } else if (filter === 'MULTI_YEAR') {
        mapped = mapped.filter((w) => w.appearedYears.length >= 2);
      } else if (filter === 'RECENTLY_ASKED') {
        mapped = mapped.filter((w) => w.appearedYears.some((y) => y >= 2024));
      } else if (filter === 'HIGH_PRIORITY') {
        mapped = mapped.filter(
          (w) => w.verifiedAppearancesCount >= 2 || (w.progress?.incorrectCount || 0) > 0
        );
      } else if (filter === 'NEVER_PRACTISED') {
        mapped = mapped.filter((w) => !w.progress);
      } else if (filter === 'INCORRECTLY_ANSWERED') {
        mapped = mapped.filter((w) => (w.progress?.incorrectCount || 0) > 0);
      } else if (filter === 'MASTERED') {
        mapped = mapped.filter((w) => w.progress?.status === 'MASTERED');
      } else if (filter === 'REVIEW_DUE') {
        mapped = mapped.filter(
          (w) => w.progress && (w.progress.status === 'REVIEW_DUE' || w.progress.nextReviewAt <= now)
        );
      }
    }

    res.json({ words: mapped });
  } catch (err) {
    console.error('List vocabulary error:', err);
    res.status(500).json({ error: 'Failed to load vocabulary entries.' });
  }
});

const ReviewSchema = z.object({
  isCorrect: z.boolean(),
});

router.post('/:id/review', requireAuth, async (req, res) => {
  try {
    const body = ReviewSchema.parse(req.body);
    const progress = await recordVocabularyReview(
      req.authUser!.userId,
      String(req.params.id),
      body.isCorrect
    );
    res.json({ progress });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid review payload.' });
      return;
    }
    res.status(500).json({ error: 'Failed to record spaced repetition review.' });
  }
});

export default router;
