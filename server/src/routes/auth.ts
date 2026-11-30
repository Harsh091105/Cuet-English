import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { comparePassword, hashPassword, signAuthToken } from '../utils/auth.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(6).max(120),
  classLevel: z.string().trim().optional(),
  targetScore: z.coerce.number().min(50).max(250).optional(),
  dailyStudyMinutes: z.coerce.number().min(15).max(360).optional(),
});

const LoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  classLevel: z.string().trim().min(2).max(80).optional(),
  baselinePercent: z.coerce.number().min(0).max(100).optional(),
  targetScore: z.coerce.number().min(0).max(250).optional(),
  targetMaxScore: z.coerce.number().min(100).max(300).optional(),
  dailyStudyMinutes: z.coerce.number().min(15).max(360).optional(),
});

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  targetCollege: true,
  classLevel: true,
  baselinePercent: true,
  targetScore: true,
  targetMaxScore: true,
  dailyStudyMinutes: true,
  streakDays: true,
  createdAt: true,
};

function setAuthCookie(res: import('express').Response, token: string) {
  res.cookie('cuet_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 14 * 24 * 60 * 60 * 1000,
  });
}

router.post('/register', async (req, res) => {
  try {
    const body = RegisterSchema.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        name: body.name,
        email: body.email.toLowerCase(),
        passwordHash,
        role: 'STUDENT',
        classLevel: body.classLevel || 'Class 12 CBSE',
        targetCollege: 'SRCC, University of Delhi',
        baselinePercent: 50,
        targetScore: body.targetScore ?? 240,
        targetMaxScore: 250,
        dailyStudyMinutes: body.dailyStudyMinutes ?? 45,
      },
      select: safeUserSelect,
    });

    const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0]?.message || 'Invalid registration data.' });
      return;
    }
    res.status(500).json({ error: 'Failed to register account.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const body = LoginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email: body.email.toLowerCase() },
    });

    if (!user || !(await comparePassword(body.password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken({ userId: user.id, email: user.email, role: user.role });
    setAuthCookie(res, token);

    const { passwordHash: _, ...safeUser } = user;
    res.json({ user: safeUser, token });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }
    res.status(500).json({ error: 'Failed to log in.' });
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('cuet_token');
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.authUser!.userId },
    select: safeUserSelect,
  });
  res.json({ user });
});

router.patch('/profile', requireAuth, async (req, res) => {
  try {
    const body = UpdateProfileSchema.parse(req.body);
    const updated = await prisma.user.update({
      where: { id: req.authUser!.userId },
      data: body,
      select: safeUserSelect,
    });
    res.json({ user: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0]?.message || 'Invalid profile fields.' });
      return;
    }
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

export default router;
