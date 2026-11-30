import { prisma } from '../lib/prisma.js';

export interface ChapterPerformanceSummary {
  chapterId: string;
  slug: string;
  title: string;
  category: string;
  sectionPart: string;
  isOfficialCoreSyllabus: boolean;
  verifiedPyqCount: number;
  attemptedCount: number;
  correctCount: number;
  accuracyPercent: number | null;
  avgTimeSeconds: number;
  activeMistakes: number;
  completionPercent: number;
}

export async function getUserAnalytics(userId: string) {
  const [user, chapters, questionCounts, attemptItems, submittedAttempts, mistakes, activityLogs, vocabProgress] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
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
        },
      }),
      prisma.englishChapter.findMany({ orderBy: { orderIndex: 'asc' } }),
      prisma.question.groupBy({
        by: ['chapterId'],
        where: { isVerified: true, sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] } },
        _count: { id: true },
      }),
      prisma.testAttemptItem.findMany({
        where: {
          attempt: { userId, status: 'SUBMITTED' },
          selectedOption: { not: null },
        },
        select: {
          questionId: true,
          isCorrect: true,
          timeSpentSeconds: true,
          question: {
            select: {
              chapterId: true,
              chapter: { select: { category: true, title: true, slug: true } },
            },
          },
        },
      }),
      prisma.testAttempt.findMany({
        where: { userId, status: 'SUBMITTED' },
        orderBy: { submittedAt: 'asc' },
        select: {
          id: true,
          title: true,
          mode: true,
          scoreObtained: true,
          maxPossibleScore: true,
          correctCount: true,
          incorrectCount: true,
          unattemptedCount: true,
          accuracyPercent: true,
          timeTakenSeconds: true,
          totalQuestions: true,
          submittedAt: true,
        },
      }),
      prisma.mistakeEntry.findMany({
        where: { userId, isMastered: false },
        select: { chapterId: true, mistakeCount: true },
      }),
      prisma.studyActivityLog.findMany({
        where: { userId },
        orderBy: { activityDate: 'asc' },
        take: 14,
      }),
      prisma.vocabularyProgress.findMany({
        where: { userId },
        select: { status: true, correctCount: true, incorrectCount: true, nextReviewAt: true },
      }),
    ]);

  if (!user) throw new Error('User not found');

  const pyqCountByChapter = new Map(questionCounts.map((q) => [q.chapterId, q._count.id]));
  const totalVerifiedPyqs = questionCounts.reduce((sum, q) => sum + q._count.id, 0);

  const uniqueSolvedByChapter = new Map<string, Set<string>>();
  const statsByChapter = new Map<
    string,
    { attempted: number; correct: number; timeSum: number }
  >();

  const categoryTotals: Record<
    string,
    { attempted: number; correct: number; timeSum: number }
  > = {
    GRAMMAR: { attempted: 0, correct: 0, timeSum: 0 },
    VOCABULARY: { attempted: 0, correct: 0, timeSum: 0 },
    READING_COMPREHENSION: { attempted: 0, correct: 0, timeSum: 0 },
  };

  for (const item of attemptItems) {
    const chId = item.question.chapterId;
    const cat = item.question.chapter.category;

    if (!uniqueSolvedByChapter.has(chId)) uniqueSolvedByChapter.set(chId, new Set());
    uniqueSolvedByChapter.get(chId)!.add(item.questionId);

    const chStat = statsByChapter.get(chId) || { attempted: 0, correct: 0, timeSum: 0 };
    chStat.attempted += 1;
    if (item.isCorrect) chStat.correct += 1;
    chStat.timeSum += item.timeSpentSeconds;
    statsByChapter.set(chId, chStat);

    if (categoryTotals[cat]) {
      categoryTotals[cat].attempted += 1;
      if (item.isCorrect) categoryTotals[cat].correct += 1;
      categoryTotals[cat].timeSum += item.timeSpentSeconds;
    }
  }

  const mistakesByChapter = new Map<string, number>();
  for (const m of mistakes) {
    mistakesByChapter.set(m.chapterId, (mistakesByChapter.get(m.chapterId) || 0) + 1);
  }

  const chapterPerformance: ChapterPerformanceSummary[] = chapters.map((ch) => {
    const verifiedPyqCount = pyqCountByChapter.get(ch.id) || 0;
    const chStat = statsByChapter.get(ch.id);
    const attemptedCount = chStat?.attempted || 0;
    const correctCount = chStat?.correct || 0;
    const uniqueSolved = uniqueSolvedByChapter.get(ch.id)?.size || 0;
    const accuracyPercent =
      attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 1000) / 10 : null;
    const completionPercent =
      verifiedPyqCount > 0 ? Math.min(100, Math.round((uniqueSolved / verifiedPyqCount) * 100)) : 0;

    return {
      chapterId: ch.id,
      slug: ch.slug,
      title: ch.title,
      category: ch.category,
      sectionPart: ch.sectionPart,
      isOfficialCoreSyllabus: ch.isOfficialCoreSyllabus,
      verifiedPyqCount,
      attemptedCount,
      correctCount,
      accuracyPercent,
      avgTimeSeconds: attemptedCount > 0 ? Math.round((chStat?.timeSum || 0) / attemptedCount) : 0,
      activeMistakes: mistakesByChapter.get(ch.id) || 0,
      completionPercent,
    };
  });

  const questionsAttempted = attemptItems.length;
  const questionsCorrect = attemptItems.filter((i) => i.isCorrect).length;
  const overallAccuracy =
    questionsAttempted > 0 ? Math.round((questionsCorrect / questionsAttempted) * 1000) / 10 : null;

  const totalPracticeSeconds =
    submittedAttempts.reduce((acc, a) => acc + a.timeTakenSeconds, 0) ||
    activityLogs.reduce((acc, l) => acc + l.minutesSpent * 60, 0);

  const uniqueSolvedTotal = new Set(attemptItems.map((i) => i.questionId)).size;
  const overallPreparationProgress =
    totalVerifiedPyqs > 0 ? Math.min(100, Math.round((uniqueSolvedTotal / totalVerifiedPyqs) * 100)) : 0;

  const practisedChapters = chapterPerformance.filter((c) => c.attemptedCount > 0 && c.accuracyPercent !== null);
  const weakestTopics = [...practisedChapters]
    .sort((a, b) => (a.accuracyPercent ?? 100) - (b.accuracyPercent ?? 100))
    .slice(0, 5);
  const strongestTopics = [...practisedChapters]
    .sort((a, b) => (b.accuracyPercent ?? 0) - (a.accuracyPercent ?? 0))
    .slice(0, 5);

  // Real data-driven recommendation (no fabricated statistics)
  let dailyRecommendation = '';
  let recommendationAction: { label: string; route: string } = {
    label: 'Open Bulk PYQ Importer',
    route: '/admin',
  };

  if (totalVerifiedPyqs === 0) {
    dailyRecommendation =
      'No verified CUET English PYQs have been imported yet. Upload official NTA question papers/CSVs in the Admin Importer while revising core Grammar & RC concepts.';
    recommendationAction = { label: 'Import Official PYQs', route: '/admin' };
  } else if (mistakes.length >= 5) {
    const worstMistakeChapter = weakestTopics[0];
    dailyRecommendation = worstMistakeChapter
      ? `You have ${mistakes.length} unresolved mistakes (weakest: ${worstMistakeChapter.title} at ${worstMistakeChapter.accuracyPercent}% accuracy). Practise your Mistake Notebook before taking a full mock.`
      : `You have ${mistakes.length} unresolved mistakes. Complete a targeted Mistake Revision session before attempting another mock.`;
    recommendationAction = { label: 'Practise My Mistakes', route: '/mistakes' };
  } else if (weakestTopics.length > 0 && (weakestTopics[0].accuracyPercent ?? 100) < 75) {
    const weak = weakestTopics[0];
    dailyRecommendation = `Your accuracy in ${weak.title} is ${weak.accuracyPercent}%. Complete a focused official PYQ practice session in ${weak.title} before attempting another mock test.`;
    recommendationAction = { label: `Practise ${weak.title}`, route: `/chapters/${weak.slug}` };
  } else if (submittedAttempts.length === 0) {
    dailyRecommendation = `${totalVerifiedPyqs} verified official CUET English PYQs are ready. Take a 20-question diagnostic PYQ test to establish your live accuracy baseline.`;
    recommendationAction = { label: 'Start Diagnostic PYQ Test', route: '/mocks' };
  } else {
    dailyRecommendation = `Your overall accuracy is ${overallAccuracy}%. Maintain consistency with today's CUET English study plan and review spaced-repetition vocabulary.`;
    recommendationAction = { label: 'Open Daily Study Plan', route: '/study-plan' };
  }

  // Real data-driven insights
  const insights: string[] = [];
  if (totalVerifiedPyqs === 0) {
    insights.push('No verified official PYQs imported yet — insights will compute dynamically as soon as official papers are imported and attempted.');
  } else if (questionsAttempted === 0) {
    insights.push(`${totalVerifiedPyqs} verified official PYQs are loaded. Attempt your first practice or mock test to unlock personalized accuracy insights.`);
  } else {
    for (const weak of weakestTopics.slice(0, 2)) {
      if ((weak.accuracyPercent ?? 100) < 75) {
        insights.push(
          `Your accuracy in ${weak.title} is ${weak.accuracyPercent}% across ${weak.attemptedCount} attempted official PYQs — review its rules and examples before re-testing.`
        );
      }
    }
    const rcStat = categoryTotals.READING_COMPREHENSION;
    if (rcStat.attempted > 0) {
      const avgRcTime = Math.round(rcStat.timeSum / rcStat.attempted);
      const rcAcc = Math.round((rcStat.correct / rcStat.attempted) * 100);
      if (avgRcTime > 90) {
        insights.push(
          `Average Reading Comprehension response time is ${avgRcTime}s per question (${rcAcc}% accuracy). Practice paragraph summarization to drop under 60s/question.`
        );
      } else {
        insights.push(
          `Reading Comprehension accuracy stands at ${rcAcc}% with ${avgRcTime}s average time per question.`
        );
      }
    }
    if (submittedAttempts.length >= 2) {
      const firstAcc = submittedAttempts[0].accuracyPercent;
      const latestAcc = submittedAttempts[submittedAttempts.length - 1].accuracyPercent;
      const delta = Math.round((latestAcc - firstAcc) * 10) / 10;
      if (delta > 0) {
        insights.push(`Your test accuracy improved by +${delta}% from ${firstAcc}% to ${latestAcc}% across your submitted attempts.`);
      } else if (delta < 0) {
        insights.push(`Latest test accuracy (${latestAcc}%) dipped ${Math.abs(delta)}% below your first attempt (${firstAcc}%). Revisit your Mistake Notebook.`);
      }
    }
  }

  const now = new Date();
  const vocabDueCount = vocabProgress.filter((v) => v.status !== 'MASTERED' && v.nextReviewAt <= now).length;
  const vocabMasteredCount = vocabProgress.filter((v) => v.status === 'MASTERED').length;

  return {
    user,
    summary: {
      totalVerifiedPyqs,
      uniqueSolvedTotal,
      overallPreparationProgress,
      questionsAttempted,
      questionsCorrect,
      overallAccuracy,
      totalPracticeMinutes: Math.round(totalPracticeSeconds / 60),
      streakDays: user.streakDays,
      activeMistakesCount: mistakes.length,
      submittedMocksCount: submittedAttempts.length,
      vocabDueCount,
      vocabMasteredCount,
      grammarAccuracy:
        categoryTotals.GRAMMAR.attempted > 0
          ? Math.round((categoryTotals.GRAMMAR.correct / categoryTotals.GRAMMAR.attempted) * 1000) / 10
          : null,
      vocabularyAccuracy:
        categoryTotals.VOCABULARY.attempted > 0
          ? Math.round((categoryTotals.VOCABULARY.correct / categoryTotals.VOCABULARY.attempted) * 1000) / 10
          : null,
      rcAccuracy:
        categoryTotals.READING_COMPREHENSION.attempted > 0
          ? Math.round(
              (categoryTotals.READING_COMPREHENSION.correct /
                categoryTotals.READING_COMPREHENSION.attempted) *
                1000
            ) / 10
          : null,
    },
    dailyRecommendation,
    recommendationAction,
    insights,
    weakestTopics,
    strongestTopics,
    chapterPerformance,
    mockHistory: submittedAttempts.map((a) => ({
      id: a.id,
      title: a.title,
      mode: a.mode,
      scoreObtained: a.scoreObtained,
      maxPossibleScore: a.maxPossibleScore,
      percentage:
        a.maxPossibleScore > 0 ? Math.round((a.scoreObtained / a.maxPossibleScore) * 1000) / 10 : 0,
      accuracyPercent: a.accuracyPercent,
      correctCount: a.correctCount,
      incorrectCount: a.incorrectCount,
      unattemptedCount: a.unattemptedCount,
      date: a.submittedAt ? a.submittedAt.toISOString().slice(0, 10) : '',
    })),
    weeklyPerformance: activityLogs.map((l) => ({
      date: l.activityDate,
      questionsSolved: l.questionsSolved,
      accuracy: l.questionsSolved > 0 ? Math.round((l.correctCount / l.questionsSolved) * 100) : 0,
      minutesSpent: l.minutesSpent,
    })),
  };
}
