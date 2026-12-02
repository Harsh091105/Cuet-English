import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const { category, sectionPart, search } = req.query as Record<string, string | undefined>;

    const chapters = await prisma.englishChapter.findMany({
      where: {
        ...(category ? { category } : {}),
        ...(sectionPart ? { sectionPart } : {}),
      },
      orderBy: { orderIndex: 'asc' },
    });

    const [questionGroups, attemptItems, activeMistakes] = await Promise.all([
      prisma.question.groupBy({
        by: ['chapterId', 'examYear'],
        where: { isVerified: true, sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] } },
        _count: { id: true },
      }),
      prisma.testAttemptItem.findMany({
        where: { attempt: { userId, status: 'SUBMITTED' }, selectedOption: { not: null } },
        select: { questionId: true, isCorrect: true, question: { select: { chapterId: true } } },
      }),
      prisma.mistakeEntry.groupBy({
        by: ['chapterId'],
        where: { userId, isMastered: false },
        _count: { id: true },
      }),
    ]);

    const yearsByChapter = new Map<string, Set<number>>();
    const countByChapter = new Map<string, number>();
    for (const grp of questionGroups) {
      countByChapter.set(grp.chapterId, (countByChapter.get(grp.chapterId) || 0) + grp._count.id);
      if (!yearsByChapter.has(grp.chapterId)) yearsByChapter.set(grp.chapterId, new Set());
      yearsByChapter.get(grp.chapterId)!.add(grp.examYear);
    }

    const statsByChapter = new Map<string, { attempted: number; correct: number; unique: Set<string> }>();
    for (const item of attemptItems) {
      const chId = item.question.chapterId;
      const entry = statsByChapter.get(chId) || { attempted: 0, correct: 0, unique: new Set() };
      entry.attempted += 1;
      if (item.isCorrect) entry.correct += 1;
      entry.unique.add(item.questionId);
      statsByChapter.set(chId, entry);
    }

    const mistakeMap = new Map(activeMistakes.map((m) => [m.chapterId, m._count.id]));

    let result = chapters.map((ch) => {
      const verifiedPyqCount = countByChapter.get(ch.id) || 0;
      const stats = statsByChapter.get(ch.id);
      const attemptedCount = stats?.attempted || 0;
      const correctCount = stats?.correct || 0;
      return {
        id: ch.id,
        slug: ch.slug,
        orderIndex: ch.orderIndex,
        title: ch.title,
        sectionPart: ch.sectionPart,
        category: ch.category,
        isOfficialCoreSyllabus: ch.isOfficialCoreSyllabus,
        syllabusTag: ch.syllabusTag,
        summary: ch.summary,
        verifiedPyqCount,
        availableYears: Array.from(yearsByChapter.get(ch.id) || []).sort((a, b) => b - a),
        attemptedCount,
        correctCount,
        accuracyPercent:
          attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 1000) / 10 : null,
        completionPercent:
          verifiedPyqCount > 0
            ? Math.min(100, Math.round(((stats?.unique.size || 0) / verifiedPyqCount) * 100))
            : 0,
        activeMistakes: mistakeMap.get(ch.id) || 0,
      };
    });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q) ||
          c.syllabusTag.toLowerCase().includes(q)
      );
    }

    res.json({ chapters: result });
  } catch (err) {
    console.error('List chapters error:', err);
    res.status(500).json({ error: 'Failed to load English chapters.' });
  }
});

router.get('/:slug', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const slug = String(req.params.slug);
    const { year, difficulty, status } = req.query as Record<string, string | undefined>;

    const chapter = await prisma.englishChapter.findUnique({ where: { slug } });
    if (!chapter) {
      res.status(404).json({ error: 'Chapter not found.' });
      return;
    }

    const [allChapterQuestions, userAttempts, bookmarks, mistakes] = await Promise.all([
      prisma.question.findMany({
        where: {
          chapterId: chapter.id,
          isVerified: true,
          sourceType: { in: ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] },
        },
        include: {
          rcPassage: { select: { id: true, title: true, passageText: true, passageType: true } },
        },
        orderBy: [{ examYear: 'desc' }, { createdAt: 'asc' }],
      }),
      prisma.testAttemptItem.findMany({
        where: {
          attempt: { userId, status: 'SUBMITTED' },
          selectedOption: { not: null },
          question: { chapterId: chapter.id },
        },
        orderBy: { updatedAt: 'desc' },
        select: {
          questionId: true,
          selectedOption: true,
          isCorrect: true,
          timeSpentSeconds: true,
        },
      }),
      prisma.bookmark.findMany({
        where: { userId, questionId: { not: null } },
        select: { questionId: true },
      }),
      prisma.mistakeEntry.findMany({
        where: { userId, chapterId: chapter.id, isMastered: false },
        include: { question: true },
        orderBy: { lastMistakeAt: 'desc' },
      }),
    ]);

    const bookmarkedSet = new Set(bookmarks.map((b) => b.questionId!));
    const latestAttemptMap = new Map<string, { selectedOption: string | null; isCorrect: boolean | null }>();
    let totalAttemptCount = 0;
    let totalCorrectCount = 0;
    let totalTime = 0;

    for (const item of userAttempts) {
      totalAttemptCount += 1;
      if (item.isCorrect) totalCorrectCount += 1;
      totalTime += item.timeSpentSeconds;
      if (!latestAttemptMap.has(item.questionId)) {
        latestAttemptMap.set(item.questionId, {
          selectedOption: item.selectedOption,
          isCorrect: item.isCorrect,
        });
      }
    }

    const availableYears = Array.from(new Set(allChapterQuestions.map((q) => q.examYear))).sort(
      (a, b) => b - a
    );

    // Concept frequency calculation using actual verified PYQs
    const conceptFreq = new Map<string, { concept: string; count: number; years: Set<number> }>();
    for (const q of allChapterQuestions) {
      const label = q.grammarRuleTested || q.conceptKey || q.questionType;
      const entry = conceptFreq.get(label) || { concept: label, count: 0, years: new Set() };
      entry.count += 1;
      entry.years.add(q.examYear);
      conceptFreq.set(label, entry);
    }

    let filteredQuestions = allChapterQuestions.map((q) => {
      const attemptInfo = latestAttemptMap.get(q.id);
      return {
        ...q,
        acceptedOptions: q.acceptedOptionsJson
          ? (JSON.parse(q.acceptedOptionsJson) as string[])
          : q.correctOption === 'DROPPED'
            ? []
            : [q.correctOption],
        subStatements: q.subStatementsJson ? (JSON.parse(q.subStatementsJson) as string[]) : null,
        isBookmarked: bookmarkedSet.has(q.id),
        userStatus: attemptInfo ? (attemptInfo.isCorrect ? 'CORRECT' : 'INCORRECT') : 'UNATTEMPTED',
        lastSelectedOption: attemptInfo?.selectedOption || null,
      };
    });

    if (year && year !== 'ALL') {
      filteredQuestions = filteredQuestions.filter((q) => q.examYear === Number(year));
    }
    if (difficulty && difficulty !== 'ALL') {
      filteredQuestions = filteredQuestions.filter((q) => q.difficulty === difficulty);
    }
    if (status && status !== 'ALL') {
      if (status === 'BOOKMARKED') {
        filteredQuestions = filteredQuestions.filter((q) => q.isBookmarked);
      } else {
        filteredQuestions = filteredQuestions.filter((q) => q.userStatus === status);
      }
    }

    // Group year-wise per Section 9.1
    const yearGroups: Record<number, typeof filteredQuestions> = {};
    for (const q of filteredQuestions) {
      if (!yearGroups[q.examYear]) yearGroups[q.examYear] = [];
      yearGroups[q.examYear].push(q);
    }

    res.json({
      chapter: {
        ...chapter,
        rules: JSON.parse(chapter.rulesJson),
        commonMistakes: JSON.parse(chapter.commonMistakesJson),
      },
      stats: {
        verifiedPyqCount: allChapterQuestions.length,
        availableYears,
        attemptedCount: totalAttemptCount,
        correctCount: totalCorrectCount,
        uniqueSolved: latestAttemptMap.size,
        accuracyPercent:
          totalAttemptCount > 0
            ? Math.round((totalCorrectCount / totalAttemptCount) * 1000) / 10
            : null,
        avgTimeSeconds: totalAttemptCount > 0 ? Math.round(totalTime / totalAttemptCount) : 0,
        completionPercent:
          allChapterQuestions.length > 0
            ? Math.min(100, Math.round((latestAttemptMap.size / allChapterQuestions.length) * 100))
            : 0,
        activeMistakesCount: mistakes.length,
      },
      conceptFrequency: Array.from(conceptFreq.values())
        .map((c) => ({
          concept: c.concept,
          appearances: c.count,
          years: Array.from(c.years).sort((a, b) => a - b),
        }))
        .sort((a, b) => b.appearances - a.appearances),
      questions: filteredQuestions,
      yearGroups,
      mistakes,
    });
  } catch (err) {
    console.error('Chapter detail error:', err);
    res.status(500).json({ error: 'Failed to load chapter details.' });
  }
});

const PracticeCheckSchema = z.object({
  questionId: z.string().min(1),
  selectedOption: z.enum(['A', 'B', 'C', 'D']),
});

router.post('/:slug/practice-check', requireAuth, async (req, res) => {
  try {
    const userId = req.authUser!.userId;
    const body = PracticeCheckSchema.parse(req.body);

    const question = await prisma.question.findUnique({
      where: { id: body.questionId },
      include: { chapter: true },
    });
    if (!question || !question.isVerified) {
      res.status(404).json({ error: 'Verified PYQ question not found.' });
      return;
    }

    const acceptedOptions: string[] = question.acceptedOptionsJson
      ? JSON.parse(question.acceptedOptionsJson)
      : question.correctOption === 'DROPPED'
        ? []
        : [question.correctOption];
    const isCorrect = question.isDropped || acceptedOptions.includes(body.selectedOption);

    // Persist a lightweight submitted single-question check attempt so stats & mistake notebook stay authoritative
    await prisma.testAttempt.create({
      data: {
        userId,
        title: `Chapter Drill: ${question.chapter.title}`,
        mode: 'CHAPTER_PRACTICE',
        chapterId: question.chapterId,
        examYear: question.examYear,
        totalQuestions: 1,
        durationSeconds: 0,
        remainingSeconds: 0,
        marksCorrect: 5,
        marksIncorrect: -1,
        isTimed: false,
        status: 'SUBMITTED',
        scoreObtained: isCorrect ? 5 : -1,
        maxPossibleScore: 5,
        correctCount: isCorrect ? 1 : 0,
        incorrectCount: isCorrect ? 0 : 1,
        unattemptedCount: 0,
        accuracyPercent: isCorrect ? 100 : 0,
        timeTakenSeconds: 30,
        submittedAt: new Date(),
        items: {
          create: {
            questionId: question.id,
            orderIndex: 0,
            selectedOption: body.selectedOption,
            paletteStatus: 'ATTEMPTED',
            isCorrect,
            marksAwarded: isCorrect ? 5 : -1,
          },
        },
      },
    });

    if (!isCorrect) {
      await prisma.mistakeEntry.upsert({
        where: { userId_questionId: { userId, questionId: question.id } },
        update: {
          lastWrongOption: body.selectedOption,
          mistakeCount: { increment: 1 },
          consecutiveCorrectSinceMistake: 0,
          isMastered: false,
          lastMistakeAt: new Date(),
        },
        create: {
          userId,
          questionId: question.id,
          chapterId: question.chapterId,
          lastWrongOption: body.selectedOption,
          mistakeCount: 1,
          consecutiveCorrectSinceMistake: 0,
          isMastered: false,
        },
      });
    } else {
      const existingMistake = await prisma.mistakeEntry.findUnique({
        where: { userId_questionId: { userId, questionId: question.id } },
      });
      if (existingMistake && !existingMistake.isMastered) {
        const nextStreak = existingMistake.consecutiveCorrectSinceMistake + 1;
        await prisma.mistakeEntry.update({
          where: { id: existingMistake.id },
          data: {
            consecutiveCorrectSinceMistake: nextStreak,
            isMastered: nextStreak >= 3,
            lastReviewedAt: new Date(),
          },
        });
      }
    }

    const today = new Date().toISOString().slice(0, 10);
    await prisma.studyActivityLog.upsert({
      where: { userId_activityDate: { userId, activityDate: today } },
      update: {
        questionsSolved: { increment: 1 },
        correctCount: { increment: isCorrect ? 1 : 0 },
        minutesSpent: { increment: 1 },
      },
      create: {
        userId,
        activityDate: today,
        questionsSolved: 1,
        correctCount: isCorrect ? 1 : 0,
        minutesSpent: 1,
      },
    });

    res.json({
      isCorrect,
      correctOption: question.correctOption,
      acceptedOptions,
      isDropped: question.isDropped,
      explanation: question.explanation,
      grammarRuleTested: question.grammarRuleTested,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid selection.' });
      return;
    }
    res.status(500).json({ error: 'Failed to evaluate answer.' });
  }
});

export default router;
