import { prisma } from '../lib/prisma.js';

/**
 * SM-2 inspired spaced repetition interval progression.
 * Incorrect answer -> resets streak and schedules early review (12 hours / next day).
 * Consecutive correct answers -> expands interval (1d -> 3d -> 7d -> 14d -> 30d+).
 */
export async function recordVocabularyReview(
  userId: string,
  vocabularyId: string,
  isCorrect: boolean
) {
  const existing = await prisma.vocabularyProgress.findUnique({
    where: { userId_vocabularyId: { userId, vocabularyId } },
  });

  const now = new Date();
  let repetitions = existing?.repetitions ?? 0;
  let easeFactor = existing?.easeFactor ?? 2.5;
  let intervalDays = existing?.intervalDays ?? 1;
  let correctCount = existing?.correctCount ?? 0;
  let incorrectCount = existing?.incorrectCount ?? 0;
  let status = 'LEARNING';

  if (isCorrect) {
    correctCount += 1;
    repetitions += 1;
    easeFactor = Math.min(2.8, Math.round((easeFactor + 0.1) * 100) / 100);

    if (repetitions === 1) intervalDays = 1;
    else if (repetitions === 2) intervalDays = 3;
    else if (repetitions === 3) intervalDays = 7;
    else intervalDays = Math.min(60, Math.round(intervalDays * easeFactor));

    status = repetitions >= 3 ? 'MASTERED' : 'LEARNING';
  } else {
    incorrectCount += 1;
    repetitions = 0;
    easeFactor = Math.max(1.3, Math.round((easeFactor - 0.25) * 100) / 100);
    intervalDays = 1;
    status = 'REVIEW_DUE';
  }

  const nextReviewAt = new Date(
    now.getTime() + (isCorrect ? intervalDays * 24 : 12) * 60 * 60 * 1000
  );

  const progress = await prisma.vocabularyProgress.upsert({
    where: { userId_vocabularyId: { userId, vocabularyId } },
    update: {
      status,
      repetitions,
      easeFactor,
      intervalDays,
      correctCount,
      incorrectCount,
      lastReviewedAt: now,
      nextReviewAt,
    },
    create: {
      userId,
      vocabularyId,
      status,
      repetitions,
      easeFactor,
      intervalDays,
      correctCount,
      incorrectCount,
      lastReviewedAt: now,
      nextReviewAt,
    },
  });

  const today = now.toISOString().slice(0, 10);
  await prisma.studyActivityLog.upsert({
    where: { userId_activityDate: { userId, activityDate: today } },
    update: { vocabReviewed: { increment: 1 } },
    create: { userId, activityDate: today, vocabReviewed: 1 },
  });

  return progress;
}
