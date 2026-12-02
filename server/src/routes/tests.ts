import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const StartTestSchema = z.object({
  title: z.string().trim().optional(),
  mode: z
    .enum([
      'CBT_FULL_MOCK',
      'CHAPTER_MOCK',
      'PYQ_YEAR_MOCK',
      'MISTAKE_REVISION',
      'RC_PRACTICE',
      'ALL_PYQ_PRACTICE',
      'BOOKMARK_REVISION',
      'CUSTOM_MOCK',
    ])
    .default('CUSTOM_MOCK'),
  totalQuestions: z.coerce.number().int().min(1).max(100).default(50),
  durationMinutes: z.coerce.number().int().min(1).max(180).default(60),
  marksCorrect: z.coerce.number().min(1).max(10).default(5),
  marksIncorrect: z.coerce.number().min(-5).max(0).default(-1),
  isTimed: z.boolean().default(true),
  chapterSlug: z.string().optional().nullable(),
  chapterSlugs: z.array(z.string()).optional(),
  pyqSourceId: z.string().optional().nullable(),
  examYear: z.coerce.number().int().optional().nullable(),
  difficulty: z.enum(['ALL', 'BEGINNER', 'INTERMEDIATE', 'CUET_LEVEL', 'ADVANCED']).default('ALL'),
  rcPassageId: z.string().optional().nullable(),
  revisionMode: z.boolean().default(false),
});

const ProgressPatchSchema = z.object({
  currentQuestionIndex: z.coerce.number().int().min(0).optional(),
  remainingSeconds: z.coerce.number().int().min(0).optional(),
  status: z.enum(['IN_PROGRESS', 'PAUSED']).optional(),
  itemUpdate: z
    .object({
      orderIndex: z.coerce.number().int().min(0),
      selectedOption: z.enum(['A', 'B', 'C', 'D']).nullable().optional(),
      paletteStatus: z
        .enum([
          'NOT_VISITED',
          'NOT_ANSWERED',
          'ATTEMPTED',
          'MARKED_FOR_REVIEW',
          'ATTEMPTED_AND_MARKED',
        ])
        .optional(),
      isFlagged: z.boolean().optional(),
      isStarred: z.boolean().optional(),
      timeSpentDelta: z.coerce.number().int().min(0).max(3600).optional(),
    })
    .optional(),
});

router.get('/configs', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const [configs, recentAttempts, totalVerifiedPyqs, availableYearsRaw, shifts] = await Promise.all([
      prisma.mockTestConfig.findMany({ where: { isActive: true }, orderBy: { totalQuestions: 'desc' } }),
      prisma.testAttempt.findMany({
        where: { userId },
        orderBy: { lastActivityAt: 'desc' },
        take: 12,
        include: { chapter: { select: { title: true, slug: true } } },
      }),
      prisma.question.count({
        where: { isVerified: true, sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] } },
      }),
      prisma.question.findMany({
        where: { isVerified: true, sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] } },
        select: { examYear: true },
        distinct: ['examYear'],
      }),
      prisma.pyqSource.findMany({
        where: { questions: { some: {} } },
        orderBy: [{ examYear: 'desc' }, { shiftName: 'asc' }],
        include: { _count: { select: { questions: true } } },
      }),
    ]);

    res.json({
      configs,
      recentAttempts,
      totalVerifiedPyqs,
      availableYears: availableYearsRaw.map((y) => y.examYear).sort((a, b) => b - a),
      shifts: shifts.map((s) => ({
        id: s.id,
        examYear: s.examYear,
        shiftName: s.shiftName || 'General',
        questionCount: s._count.questions,
      })),
    });
  } catch (err) {
    console.error('Configs error:', err);
    res.status(500).json({ error: 'Failed to load mock test configurations.' });
  }
});

router.post('/start', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const body = StartTestSchema.parse(req.body);

    let chapterIdFilter: string | undefined;
    let chapterIdsFilter: string[] | undefined;
    let chapterTitle: string | undefined;

    if (body.chapterSlug) {
      const ch = await prisma.englishChapter.findUnique({ where: { slug: body.chapterSlug } });
      if (!ch) {
        res.status(404).json({ error: 'Selected chapter not found.' });
        return;
      }
      chapterIdFilter = ch.id;
      chapterTitle = ch.title;
    } else if (body.chapterSlugs && body.chapterSlugs.length > 0) {
      const chs = await prisma.englishChapter.findMany({
        where: { slug: { in: body.chapterSlugs } },
        select: { id: true },
      });
      chapterIdsFilter = chs.map((c) => c.id);
    }

    let questionIdsPool: string[] | undefined;
    if (body.mode === 'MISTAKE_REVISION') {
      const mistakes = await prisma.mistakeEntry.findMany({
        where: { userId, isMastered: false, ...(chapterIdFilter ? { chapterId: chapterIdFilter } : {}) },
        orderBy: [{ mistakeCount: 'desc' }, { lastMistakeAt: 'desc' }],
        select: { questionId: true },
      });
      questionIdsPool = mistakes.map((m) => m.questionId);
      if (questionIdsPool.length === 0) {
        res.status(400).json({
          code: 'NO_MISTAKES',
          error: 'No active mistakes found to practise.',
        });
        return;
      }
    } else if (body.mode === 'BOOKMARK_REVISION') {
      const bookmarks = await prisma.bookmark.findMany({
        where: { userId, questionId: { not: null } },
        select: { questionId: true },
      });
      questionIdsPool = bookmarks.map((b) => b.questionId!);
      if (questionIdsPool.length === 0) {
        res.status(400).json({
          code: 'NO_BOOKMARKS',
          error: 'No bookmarked PYQ questions found yet.',
        });
        return;
      }
    }

    // Strict Official-PYQ-Only Pool query
    const candidateQuestions = await prisma.question.findMany({
      where: {
        isVerified: true,
        sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] },
        ...(questionIdsPool ? { id: { in: questionIdsPool } } : {}),
        ...(body.pyqSourceId ? { pyqSourceId: body.pyqSourceId } : {}),
        ...(chapterIdFilter ? { chapterId: chapterIdFilter } : {}),
        ...(chapterIdsFilter ? { chapterId: { in: chapterIdsFilter } } : {}),
        ...(body.examYear ? { examYear: body.examYear } : {}),
        ...(body.difficulty !== 'ALL' ? { difficulty: body.difficulty } : {}),
        ...(body.rcPassageId ? { rcPassageId: body.rcPassageId } : {}),
      },
      orderBy: body.pyqSourceId ? { qNo: 'asc' } : undefined,
      select: { id: true, chapterId: true, rcPassageId: true, examYear: true, qNo: true },
    });

    if (candidateQuestions.length === 0) {
      res.status(400).json({
        code: 'NO_VERIFIED_PYQS',
        error: 'No verified PYQs available yet for this selection. Import official NTA CUET English papers in Admin first.',
      });
      return;
    }

    // Preserve exact shift order when launching a specific shift paper; otherwise prioritize unseen + weak chapters
    let orderedCandidates = [...candidateQuestions];
    if (
      !body.pyqSourceId &&
      !body.rcPassageId &&
      !body.revisionMode &&
      body.mode !== 'MISTAKE_REVISION' &&
      body.mode !== 'BOOKMARK_REVISION'
    ) {
      const [seenItems, mistakes] = await Promise.all([
        prisma.testAttemptItem.findMany({
          where: { attempt: { userId, status: 'SUBMITTED' }, selectedOption: { not: null } },
          select: { questionId: true },
        }),
        prisma.mistakeEntry.findMany({
          where: { userId, isMastered: false },
          select: { chapterId: true },
        }),
      ]);
      const seenSet = new Set(seenItems.map((i) => i.questionId));
      const weakChapterSet = new Set(mistakes.map((m) => m.chapterId));

      orderedCandidates.sort((a, b) => {
        const aSeen = seenSet.has(a.id) ? 1 : 0;
        const bSeen = seenSet.has(b.id) ? 1 : 0;
        if (aSeen !== bSeen) return aSeen - bSeen;
        const aWeak = weakChapterSet.has(a.chapterId) ? 0 : 1;
        const bWeak = weakChapterSet.has(b.chapterId) ? 0 : 1;
        if (aWeak !== bWeak) return aWeak - bWeak;
        return Math.random() - 0.5;
      });
    }

    // Keep RC passage questions grouped smoothly when possible
    const selected = orderedCandidates.slice(0, body.totalQuestions);
    const actualCount = selected.length;
    const durationSeconds = body.isTimed ? body.durationMinutes * 60 : 0;

    const testTitle =
      body.title ||
      (chapterTitle
        ? `${chapterTitle} — Official PYQ Test`
        : body.examYear
          ? `CUET UG English ${body.examYear} PYQ Paper`
          : body.mode === 'MISTAKE_REVISION'
            ? 'Mistake Notebook Revision Test'
            : `CUET UG English Official PYQ Mock (${actualCount} Qs)`);

    const attempt = await prisma.testAttempt.create({
      data: {
        userId,
        title: testTitle,
        mode: body.mode,
        chapterId: chapterIdFilter || null,
        examYear: body.examYear || null,
        totalQuestions: actualCount,
        durationSeconds,
        remainingSeconds: durationSeconds,
        marksCorrect: body.marksCorrect,
        marksIncorrect: body.marksIncorrect,
        isTimed: body.isTimed,
        status: 'IN_PROGRESS',
        currentQuestionIndex: 0,
        maxPossibleScore: actualCount * body.marksCorrect,
        items: {
          create: selected.map((q, index) => ({
            questionId: q.id,
            orderIndex: index,
            paletteStatus: index === 0 ? 'NOT_ANSWERED' : 'NOT_VISITED',
          })),
        },
      },
      select: { id: true, totalQuestions: true },
    });

    res.status(201).json({ attemptId: attempt.id, totalQuestions: attempt.totalQuestions });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0]?.message || 'Invalid test configuration.' });
      return;
    }
    console.error('Start test error:', err);
    res.status(500).json({ error: 'Failed to start examination.' });
  }
});

async function gradeAndSubmitAttempt(attemptId: string, userId: string) {
  const attempt = await prisma.testAttempt.findFirst({
    where: { id: attemptId, userId },
    include: {
      items: {
        orderBy: { orderIndex: 'asc' },
        include: {
          question: {
            include: { chapter: true },
          },
        },
      },
    },
  });

  if (!attempt) return null;
  if (attempt.status === 'SUBMITTED') return attempt;

  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;
  let scoreObtained = 0;
  let totalTimeSeconds = 0;

  const existingMistakes = await prisma.mistakeEntry.findMany({
    where: {
      userId,
      questionId: { in: attempt.items.map((item) => item.questionId) },
    },
  });
  const mistakeMap = new Map(existingMistakes.map((m) => [m.questionId, m]));
  const itemUpdates: Array<ReturnType<typeof prisma.testAttemptItem.update>> = [];
  const mistakeOps: Array<Promise<unknown>> = [];
  const now = new Date();

  for (const item of attempt.items) {
    totalTimeSeconds += item.timeSpentSeconds;
    const acceptedOptions: string[] = item.question.acceptedOptionsJson
      ? JSON.parse(item.question.acceptedOptionsJson)
      : item.question.correctOption === 'DROPPED'
        ? []
        : [item.question.correctOption];

    if (item.question.isDropped) {
      unattemptedCount += item.selectedOption ? 0 : 1;
      if (item.selectedOption) {
        correctCount += 1;
        scoreObtained += attempt.marksCorrect;
      }
      itemUpdates.push(
        prisma.testAttemptItem.update({
          where: { id: item.id },
          data: {
            isCorrect: item.selectedOption ? true : null,
            marksAwarded: item.selectedOption ? attempt.marksCorrect : 0,
          },
        })
      );
      continue;
    }

    if (!item.selectedOption) {
      unattemptedCount += 1;
      itemUpdates.push(
        prisma.testAttemptItem.update({
          where: { id: item.id },
          data: { isCorrect: null, marksAwarded: 0 },
        })
      );
      continue;
    }

    const isCorrect = acceptedOptions.includes(item.selectedOption);
    const marksAwarded = isCorrect ? attempt.marksCorrect : attempt.marksIncorrect;
    scoreObtained += marksAwarded;
    if (isCorrect) correctCount += 1;
    else incorrectCount += 1;

    itemUpdates.push(
      prisma.testAttemptItem.update({
        where: { id: item.id },
        data: { isCorrect, marksAwarded },
      })
    );

    // Update Mistake Notebook authoritatively (3 consecutive correct attempts required for mastery)
    if (!isCorrect) {
      mistakeOps.push(
        prisma.mistakeEntry.upsert({
          where: { userId_questionId: { userId, questionId: item.questionId } },
          update: {
            lastWrongOption: item.selectedOption,
            mistakeCount: { increment: 1 },
            consecutiveCorrectSinceMistake: 0,
            isMastered: false,
            lastMistakeAt: now,
          },
          create: {
            userId,
            questionId: item.questionId,
            chapterId: item.question.chapterId,
            lastWrongOption: item.selectedOption,
            mistakeCount: 1,
            consecutiveCorrectSinceMistake: 0,
            isMastered: false,
          },
        })
      );
    } else {
      const existingMistake = mistakeMap.get(item.questionId);
      if (existingMistake && !existingMistake.isMastered) {
        const nextStreak = existingMistake.consecutiveCorrectSinceMistake + 1;
        mistakeOps.push(
          prisma.mistakeEntry.update({
            where: { id: existingMistake.id },
            data: {
              consecutiveCorrectSinceMistake: nextStreak,
              isMastered: nextStreak >= 3,
              lastReviewedAt: now,
            },
          })
        );
      }
    }
  }

  if (itemUpdates.length > 0) {
    await prisma.$transaction(itemUpdates);
  }
  if (mistakeOps.length > 0) {
    await Promise.all(mistakeOps);
  }

  const attempted = correctCount + incorrectCount;
  const accuracyPercent = attempted > 0 ? Math.round((correctCount / attempted) * 1000) / 10 : 0;
  const elapsedFromTimer =
    attempt.isTimed && attempt.durationSeconds > 0
      ? Math.max(totalTimeSeconds, attempt.durationSeconds - attempt.remainingSeconds)
      : Math.max(totalTimeSeconds, Math.round((Date.now() - attempt.startedAt.getTime()) / 1000));

  const maxPossibleScore = attempt.totalQuestions * attempt.marksCorrect;
  const submittedAt = new Date();

  const updated = await prisma.testAttempt.update({
    where: { id: attempt.id },
    data: {
      status: 'SUBMITTED',
      scoreObtained,
      maxPossibleScore,
      correctCount,
      incorrectCount,
      unattemptedCount,
      accuracyPercent,
      timeTakenSeconds: elapsedFromTimer,
      submittedAt,
      lastActivityAt: submittedAt,
    },
  });

  // Update daily activity log & study streak
  const today = submittedAt.toISOString().slice(0, 10);
  const yesterday = new Date(submittedAt.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  await prisma.studyActivityLog.upsert({
    where: { userId_activityDate: { userId, activityDate: today } },
    update: {
      questionsSolved: { increment: attempted },
      correctCount: { increment: correctCount },
      minutesSpent: { increment: Math.max(1, Math.round(elapsedFromTimer / 60)) },
    },
    create: {
      userId,
      activityDate: today,
      questionsSolved: attempted,
      correctCount,
      minutesSpent: Math.max(1, Math.round(elapsedFromTimer / 60)),
    },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { lastStudyDate: true, streakDays: true },
  });
  if (user && user.lastStudyDate !== today) {
    const newStreak = user.lastStudyDate === yesterday ? user.streakDays + 1 : 1;
    await prisma.user.update({
      where: { id: userId },
      data: { streakDays: newStreak, lastStudyDate: today },
    });
  }

  return updated;
}

router.get('/:attemptId', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const attempt = await prisma.testAttempt.findFirst({
      where: { id: String(req.params.attemptId), userId },
      include: {
        user: { select: { name: true, targetCollege: true } },
        items: {
          orderBy: { orderIndex: 'asc' },
          include: {
            question: {
              include: {
                chapter: { select: { id: true, slug: true, title: true, category: true } },
                rcPassage: { select: { id: true, title: true, passageText: true, passageType: true } },
              },
            },
          },
        },
      },
    });

    if (!attempt) {
      res.status(404).json({ error: 'Test attempt not found.' });
      return;
    }

    const isSubmitted = attempt.status === 'SUBMITTED';

    // CRITICAL SECURITY RULE: Never expose correctOption or explanation while exam is active!
    const sanitizedItems = attempt.items.map((item) => ({
      id: item.id,
      orderIndex: item.orderIndex,
      questionId: item.questionId,
      selectedOption: item.selectedOption,
      paletteStatus: item.paletteStatus,
      isFlagged: item.isFlagged,
      isStarred: item.isStarred,
      timeSpentSeconds: item.timeSpentSeconds,
      isCorrect: isSubmitted ? item.isCorrect : null,
      marksAwarded: isSubmitted ? item.marksAwarded : null,
      question: {
        id: item.question.id,
        ntaQuestionId: item.question.ntaQuestionId,
        questionType: item.question.questionType,
        difficulty: item.question.difficulty,
        questionText: item.question.questionText,
        subStatements: item.question.subStatementsJson
          ? JSON.parse(item.question.subStatementsJson)
          : null,
        optionA: item.question.optionA,
        optionB: item.question.optionB,
        optionC: item.question.optionC,
        optionD: item.question.optionD,
        examYear: item.question.examYear,
        shiftName: item.question.shiftName,
        sourceType: item.question.sourceType,
        sourceReference: item.question.sourceReference,
        chapter: item.question.chapter,
        rcPassage: item.question.rcPassage,
        ...(isSubmitted
          ? {
              correctOption: item.question.correctOption,
              acceptedOptions: item.question.acceptedOptionsJson
                ? JSON.parse(item.question.acceptedOptionsJson)
                : [item.question.correctOption],
              isDropped: item.question.isDropped,
              explanation: item.question.explanation,
              grammarRuleTested: item.question.grammarRuleTested,
            }
          : {}),
      },
    }));

    // Chapter-wise breakdown on submitted tests
    let chapterBreakdown: Array<{
      chapterTitle: string;
      chapterSlug: string;
      total: number;
      correct: number;
      incorrect: number;
      unattempted: number;
      accuracyPercent: number;
    }> = [];

    if (isSubmitted) {
      const chMap = new Map<
        string,
        { title: string; slug: string; total: number; correct: number; incorrect: number; unattempted: number }
      >();
      for (const item of attempt.items) {
        const ch = item.question.chapter;
        const entry = chMap.get(ch.id) || {
          title: ch.title,
          slug: ch.slug,
          total: 0,
          correct: 0,
          incorrect: 0,
          unattempted: 0,
        };
        entry.total += 1;
        if (!item.selectedOption) entry.unattempted += 1;
        else if (item.isCorrect) entry.correct += 1;
        else entry.incorrect += 1;
        chMap.set(ch.id, entry);
      }
      chapterBreakdown = Array.from(chMap.values()).map((c) => {
        const att = c.correct + c.incorrect;
        return {
          chapterTitle: c.title,
          chapterSlug: c.slug,
          total: c.total,
          correct: c.correct,
          incorrect: c.incorrect,
          unattempted: c.unattempted,
          accuracyPercent: att > 0 ? Math.round((c.correct / att) * 1000) / 10 : 0,
        };
      });
    }

    res.json({
      attempt: {
        id: attempt.id,
        title: attempt.title,
        mode: attempt.mode,
        candidateName: attempt.user.name,
        totalQuestions: attempt.totalQuestions,
        durationSeconds: attempt.durationSeconds,
        remainingSeconds: attempt.remainingSeconds,
        marksCorrect: attempt.marksCorrect,
        marksIncorrect: attempt.marksIncorrect,
        isTimed: attempt.isTimed,
        status: attempt.status,
        currentQuestionIndex: attempt.currentQuestionIndex,
        scoreObtained: attempt.scoreObtained,
        maxPossibleScore: attempt.maxPossibleScore,
        correctCount: attempt.correctCount,
        incorrectCount: attempt.incorrectCount,
        unattemptedCount: attempt.unattemptedCount,
        accuracyPercent: attempt.accuracyPercent,
        timeTakenSeconds: attempt.timeTakenSeconds,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
      },
      items: sanitizedItems,
      chapterBreakdown,
    });
  } catch (err) {
    console.error('Load attempt error:', err);
    res.status(500).json({ error: 'Failed to load test attempt.' });
  }
});

router.patch('/:attemptId/progress', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const body = ProgressPatchSchema.parse(req.body);

    const attempt = await prisma.testAttempt.findFirst({
      where: { id: String(req.params.attemptId), userId },
    });
    if (!attempt) {
      res.status(404).json({ error: 'Test attempt not found.' });
      return;
    }
    if (attempt.status === 'SUBMITTED') {
      res.status(409).json({ error: 'Test already submitted.' });
      return;
    }

    if (body.itemUpdate) {
      const existingItem = await prisma.testAttemptItem.findUnique({
        where: {
          attemptId_orderIndex: {
            attemptId: attempt.id,
            orderIndex: body.itemUpdate.orderIndex,
          },
        },
      });
      if (existingItem) {
        await prisma.testAttemptItem.update({
          where: { id: existingItem.id },
          data: {
            ...(body.itemUpdate.selectedOption !== undefined
              ? { selectedOption: body.itemUpdate.selectedOption }
              : {}),
            ...(body.itemUpdate.paletteStatus
              ? { paletteStatus: body.itemUpdate.paletteStatus }
              : {}),
            ...(body.itemUpdate.isFlagged !== undefined
              ? { isFlagged: body.itemUpdate.isFlagged }
              : {}),
            ...(body.itemUpdate.isStarred !== undefined
              ? { isStarred: body.itemUpdate.isStarred }
              : {}),
            ...(body.itemUpdate.timeSpentDelta
              ? { timeSpentSeconds: { increment: body.itemUpdate.timeSpentDelta } }
              : {}),
          },
        });
      }
    }

    // Auto-submit if timed exam hits 0 remainingSeconds
    if (attempt.isTimed && body.remainingSeconds !== undefined && body.remainingSeconds <= 0) {
      await prisma.testAttempt.update({
        where: { id: attempt.id },
        data: { remainingSeconds: 0 },
      });
      const submitted = await gradeAndSubmitAttempt(attempt.id, userId);
      res.json({ autoSubmitted: true, attempt: submitted });
      return;
    }

    const updated = await prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        ...(body.currentQuestionIndex !== undefined
          ? { currentQuestionIndex: body.currentQuestionIndex }
          : {}),
        ...(body.remainingSeconds !== undefined
          ? { remainingSeconds: body.remainingSeconds }
          : {}),
        ...(body.status ? { status: body.status } : {}),
        lastActivityAt: new Date(),
      },
    });

    res.json({ autoSubmitted: false, attempt: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid progress update payload.' });
      return;
    }
    res.status(500).json({ error: 'Failed to save progress.' });
  }
});

router.post('/:attemptId/submit', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const attemptId = String(req.params.attemptId);
    const body = req.body as { remainingSeconds?: number } | undefined;
    if (typeof body?.remainingSeconds === 'number') {
      await prisma.testAttempt.updateMany({
        where: { id: attemptId, userId, status: { not: 'SUBMITTED' } },
        data: { remainingSeconds: Math.max(0, Math.round(body.remainingSeconds)) },
      });
    }
    const submitted = await gradeAndSubmitAttempt(attemptId, userId);
    if (!submitted) {
      res.status(404).json({ error: 'Test attempt not found.' });
      return;
    }
    res.json({ attempt: submitted });
  } catch (err) {
    console.error('Submit attempt error:', err);
    res.status(500).json({ error: 'Failed to submit examination.' });
  }
});

export default router;
