import { prisma } from '../lib/prisma.js';
import { getUserAnalytics } from './analyticsService.js';

export async function getOrGenerateDailyStudyPlan(userId: string, dateStr?: string) {
  const planDate = dateStr || new Date().toISOString().slice(0, 10);

  const existing = await prisma.studyPlanItem.findMany({
    where: { userId, planDate },
    orderBy: { createdAt: 'asc' },
  });

  if (existing.length > 0) {
    return existing;
  }

  const analytics = await getUserAnalytics(userId);
  const weakGrammar = analytics.weakestTopics.find((t) => t.category === 'GRAMMAR');
  const dailyMins = analytics.user.dailyStudyMinutes || 45;

  // Keep workload balanced & realistic for a Class 12 CBSE student
  const itemsToCreate = [
    {
      userId,
      planDate,
      taskType: 'VOCABULARY',
      title:
        analytics.summary.vocabDueCount > 0
          ? `Revise ${Math.min(15, analytics.summary.vocabDueCount)} Due PYQ Vocabulary Words`
          : 'Review Verified PYQ Vocabulary & Idioms',
      description: 'Use Spaced Repetition flashcards & quick synonyms/antonyms drill.',
      targetCount: Math.max(5, Math.min(15, analytics.summary.vocabDueCount || 10)),
      chapterSlug: 'synonyms',
      priorityReason:
        analytics.summary.vocabDueCount > 0
          ? `${analytics.summary.vocabDueCount} words are due for spaced repetition today.`
          : 'Consistent daily vocabulary builds 25–30% of the CUET English score.',
    },
    {
      userId,
      planDate,
      taskType: 'GRAMMAR',
      title: weakGrammar
        ? `Strengthen ${weakGrammar.title} (${weakGrammar.accuracyPercent}% accuracy)`
        : 'Master Core Grammar Chapter & Official PYQs',
      description:
        weakGrammar
          ? `Review rules and solve official PYQs in ${weakGrammar.title}.`
          : 'Study Subject-Verb Agreement or Error Detection rules and solve available PYQs.',
      targetCount: dailyMins >= 60 ? 20 : 12,
      chapterSlug: weakGrammar?.slug || 'subject-verb-agreement',
      priorityReason: weakGrammar
        ? `Current accuracy in ${weakGrammar.title} is ${weakGrammar.accuracyPercent}%.`
        : 'Core high-yield grammar chapter for Error Spotting & Fill in the Blanks.',
    },
    {
      userId,
      planDate,
      taskType: 'RC',
      title: 'Reading Comprehension Timed Passage Drill',
      description: 'Read 1 Factual/Literary CUET passage carefully and track seconds per question.',
      targetCount: 5,
      chapterSlug: 'reading-comprehension',
      priorityReason: 'RC carries ~50% weightage in CUET UG English.',
    },
    {
      userId,
      planDate,
      taskType: 'MISTAKE_REVISION',
      title:
        analytics.summary.activeMistakesCount > 0
          ? `Clear ${Math.min(10, analytics.summary.activeMistakesCount)} Mistake Notebook Questions`
          : 'Weekly PYQ Revision & Error Check',
      description: 'Re-attempt previously incorrect PYQs until mastered (3 consecutive correct attempts).',
      targetCount: Math.max(5, Math.min(10, analytics.summary.activeMistakesCount || 5)),
      chapterSlug: null,
      priorityReason:
        analytics.summary.activeMistakesCount > 0
          ? `You currently have ${analytics.summary.activeMistakesCount} active entries in your Mistake Notebook.`
          : 'Prevent repeated negative marking (-1) mistakes.',
    },
  ];

  // Add weekly mock target on Sundays/Wednesdays or when < 1 mock completed this week
  const dayOfWeek = new Date(planDate).getDay();
  if (dayOfWeek === 0 || dayOfWeek === 3 || analytics.summary.submittedMocksCount === 0) {
    itemsToCreate.push({
      userId,
      planDate,
      taskType: 'MOCK_TEST',
      title: 'Attempt Timed CUET CBT Mock Simulation',
      description: 'Practice full exam pacing (+5 / -1 marking) in the realistic CBT simulator.',
      targetCount: 1,
      chapterSlug: null,
      priorityReason: 'Regular CBT simulation builds speed and negative-marking discipline for SRCC.',
    });
  }

  await prisma.studyPlanItem.createMany({ data: itemsToCreate });

  return prisma.studyPlanItem.findMany({
    where: { userId, planDate },
    orderBy: { createdAt: 'asc' },
  });
}
