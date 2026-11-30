import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getUserAnalytics } from '../services/analyticsService.js';
import { getOrGenerateDailyStudyPlan } from '../services/studyPlanService.js';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const [analytics, studyPlan, mockConfigs, activeAttempt] = await Promise.all([
      getUserAnalytics(userId),
      getOrGenerateDailyStudyPlan(userId),
      prisma.mockTestConfig.findMany({ where: { isActive: true }, orderBy: { totalQuestions: 'desc' } }),
      prisma.testAttempt.findFirst({
        where: { userId, status: { in: ['IN_PROGRESS', 'PAUSED'] } },
        orderBy: { lastActivityAt: 'desc' },
        select: {
          id: true,
          title: true,
          mode: true,
          totalQuestions: true,
          remainingSeconds: true,
          status: true,
        },
      }),
    ]);

    res.json({
      ...analytics,
      studyPlan,
      mockConfigs,
      activeAttempt,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: 'Failed to load dashboard.' });
  }
});

export default router;
