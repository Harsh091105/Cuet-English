import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const { filter, includeMastered } = req.query as Record<string, string | undefined>;

    const mistakes = await prisma.mistakeEntry.findMany({
      where: {
        userId,
        ...(includeMastered === 'true' ? {} : { isMastered: false }),
      },
      include: {
        chapter: { select: { id: true, slug: true, title: true, category: true } },
        question: {
          include: {
            rcPassage: { select: { id: true, title: true, passageText: true } },
          },
        },
      },
      orderBy:
        filter === 'MOST_FREQUENT'
          ? [{ mistakeCount: 'desc' }, { lastMistakeAt: 'desc' }]
          : [{ lastMistakeAt: 'desc' }],
    });

    let items = mistakes.map((m) => ({
      ...m,
      question: {
        ...m.question,
        subStatements: m.question.subStatementsJson
          ? JSON.parse(m.question.subStatementsJson)
          : null,
      },
    }));

    if (filter === 'GRAMMAR') {
      items = items.filter((m) => m.chapter.category === 'GRAMMAR');
    } else if (filter === 'VOCABULARY') {
      items = items.filter((m) => m.chapter.category === 'VOCABULARY');
    } else if (filter === 'READING_COMPREHENSION') {
      items = items.filter((m) => m.chapter.category === 'READING_COMPREHENSION');
    } else if (filter === 'PYQ_ONLY') {
      items = items.filter((m) => m.question.sourceType === 'OFFICIAL_PYQ');
    }

    res.json({
      mistakes: items,
      activeCount: items.filter((i) => !i.isMastered).length,
      masteredCount: items.filter((i) => i.isMastered).length,
    });
  } catch (err) {
    console.error('Mistakes list error:', err);
    res.status(500).json({ error: 'Failed to load mistake notebook.' });
  }
});

export default router;
