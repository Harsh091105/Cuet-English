import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getUserAnalytics } from '../services/analyticsService.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const analytics = await getUserAnalytics(req.authUser!.userId);
    res.json(analytics);
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to load performance analytics.' });
  }
});

export default router;
