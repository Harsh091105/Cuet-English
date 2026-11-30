import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { askAiEnglishTutor } from '../services/aiTutorService.js';

const router = Router();

router.get('/history', requireAuth, async (req, res) => {
  const messages = await prisma.tutorMessage.findMany({
    where: { userId: req.authUser!.userId },
    orderBy: { createdAt: 'asc' },
    take: 50,
  });
  res.json({
    messages,
    configuredProvider: env.GEMINI_API_KEY
      ? 'GEMINI_API'
      : env.OPENAI_API_KEY
        ? 'OPENAI_API'
        : 'OFFLINE_RULE_TUTOR',
  });
});

const AskSchema = z.object({
  message: z.string().trim().min(2).max(2000),
  questionId: z.string().optional(),
});

router.post('/ask', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const body = AskSchema.parse(req.body);

    const userMsg = await prisma.tutorMessage.create({
      data: {
        userId,
        role: 'user',
        content: body.message,
        providerUsed: 'STUDENT_INPUT',
        questionId: body.questionId || null,
      },
    });

    const response = await askAiEnglishTutor(userId, body.message, body.questionId);

    const assistantMsg = await prisma.tutorMessage.create({
      data: {
        userId,
        role: 'assistant',
        content: response.reply,
        providerUsed: response.providerUsed,
        questionId: body.questionId || null,
      },
    });

    res.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      isLiveLlm: response.isLiveLlm,
      providerUsed: response.providerUsed,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Please type a valid English question.' });
      return;
    }
    res.status(500).json({ error: 'AI English Tutor encountered an error.' });
  }
});

router.delete('/history', requireAuth, async (req, res) => {
  await prisma.tutorMessage.deleteMany({ where: { userId: req.authUser!.userId } });
  res.json({ ok: true });
});

export default router;
