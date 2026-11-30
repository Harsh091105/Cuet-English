import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { getOrGenerateDailyStudyPlan } from '../services/studyPlanService.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const planDate = (req.query.date as string | undefined) || new Date().toISOString().slice(0, 10);
    const [items, activityLogs, user] = await Promise.all([
      getOrGenerateDailyStudyPlan(userId, planDate),
      prisma.studyActivityLog.findMany({
        where: { userId },
        orderBy: { activityDate: 'desc' },
        take: 14,
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { streakDays: true, dailyStudyMinutes: true },
      }),
    ]);

    res.json({
      planDate,
      items,
      streakDays: user?.streakDays || 0,
      dailyStudyMinutes: user?.dailyStudyMinutes || 45,
      recentLogs: activityLogs,
    });
  } catch (err) {
    console.error('Study plan error:', err);
    res.status(500).json({ error: 'Failed to load daily study plan.' });
  }
});

const PatchPlanItemSchema = z.object({
  isCompleted: z.boolean().optional(),
  completedCount: z.coerce.number().int().min(0).optional(),
});

router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const body = PatchPlanItemSchema.parse(req.body);
    const existing = await prisma.studyPlanItem.findFirst({
      where: { id: String(req.params.id), userId: req.authUser!.userId },
    });
    if (!existing) {
      res.status(404).json({ error: 'Study plan task not found.' });
      return;
    }

    const updated = await prisma.studyPlanItem.update({
      where: { id: existing.id },
      data: {
        ...(body.isCompleted !== undefined
          ? {
              isCompleted: body.isCompleted,
              completedCount: body.isCompleted ? existing.targetCount : 0,
            }
          : {}),
        ...(body.completedCount !== undefined
          ? {
              completedCount: Math.min(existing.targetCount, body.completedCount),
              isCompleted: body.completedCount >= existing.targetCount,
            }
          : {}),
      },
    });
    res.json({ item: updated });
  } catch {
    res.status(400).json({ error: 'Invalid study plan update.' });
  }
});

router.post('/regenerate', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const planDate = new Date().toISOString().slice(0, 10);
    await prisma.studyPlanItem.deleteMany({ where: { userId, planDate } });
    const items = await getOrGenerateDailyStudyPlan(userId, planDate);
    res.json({ planDate, items });
  } catch {
    res.status(500).json({ error: 'Failed to regenerate study plan.' });
  }
});

export default router;
