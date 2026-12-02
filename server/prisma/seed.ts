import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/auth.js';
import { ENGLISH_CHAPTERS } from './chaptersData.js';

const prisma = new PrismaClient();

async function main() {
  const forceSeed = process.argv.includes('--force');
  if (!forceSeed) {
    const [chapterCount, userCount, configCount] = await Promise.all([
      prisma.englishChapter.count(),
      prisma.user.count(),
      prisma.mockTestConfig.count(),
    ]);
    if (chapterCount >= ENGLISH_CHAPTERS.length && userCount >= 2 && configCount >= 6) {
      console.log('Database foundation already seeded — skipping redundant upserts.');
      return;
    }
  }

  console.log('Seeding CUET UG English platform foundation...');

  // 1. Upsert all 55 English chapters (44 Grammar + 10 Vocabulary + Reading Comprehension)
  for (const ch of ENGLISH_CHAPTERS) {
    await prisma.englishChapter.upsert({
      where: { slug: ch.slug },
      update: {
        orderIndex: ch.orderIndex,
        title: ch.title,
        sectionPart: ch.sectionPart,
        category: ch.category,
        isOfficialCoreSyllabus: ch.isOfficialCoreSyllabus,
        syllabusTag: ch.syllabusTag,
        summary: ch.summary,
        conceptsMarkdown: ch.conceptsMarkdown,
        rulesJson: JSON.stringify(ch.rules),
        commonMistakesJson: JSON.stringify(ch.commonMistakes),
        cuetPatternNotes: ch.cuetPatternNotes,
      },
      create: {
        slug: ch.slug,
        orderIndex: ch.orderIndex,
        title: ch.title,
        sectionPart: ch.sectionPart,
        category: ch.category,
        isOfficialCoreSyllabus: ch.isOfficialCoreSyllabus,
        syllabusTag: ch.syllabusTag,
        summary: ch.summary,
        conceptsMarkdown: ch.conceptsMarkdown,
        rulesJson: JSON.stringify(ch.rules),
        commonMistakesJson: JSON.stringify(ch.commonMistakes),
        cuetPatternNotes: ch.cuetPatternNotes,
      },
    });
  }
  console.log(`Seeded ${ENGLISH_CHAPTERS.length} English syllabus chapters.`);

  // 2. Seed primary student (Harsh) & Admin user if missing
  const studentPasswordHash = await hashPassword('cuet2026');
  await prisma.user.upsert({
    where: { email: 'harsh@cuetprep.in' },
    update: {},
    create: {
      name: 'Harsh',
      email: 'harsh@cuetprep.in',
      passwordHash: studentPasswordHash,
      role: 'STUDENT',
      targetCollege: 'SRCC, University of Delhi',
      classLevel: 'Class 12 CBSE',
      baselinePercent: 50,
      targetScore: 240,
      targetMaxScore: 250,
      dailyStudyMinutes: 45,
      streakDays: 0,
    },
  });

  const adminPasswordHash = await hashPassword('admin2026');
  await prisma.user.upsert({
    where: { email: 'admin@cuetprep.in' },
    update: {},
    create: {
      name: 'CUET Content Admin',
      email: 'admin@cuetprep.in',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      targetCollege: 'SRCC, University of Delhi',
      classLevel: 'Educator / Content Manager',
      baselinePercent: 100,
      targetScore: 250,
      targetMaxScore: 250,
      dailyStudyMinutes: 60,
      streakDays: 0,
    },
  });

  // 3. Seed configurable Official Mock Test Presets
  const existingConfigs = await prisma.mockTestConfig.count();
  if (existingConfigs === 0) {
    await prisma.mockTestConfig.createMany({
      data: [
        {
          title: 'Full-Length CUET UG English Mock (Latest Official Pattern)',
          description:
            'Latest NTA CUET UG English (Code 101) full simulation: 50 compulsory questions, 60 minutes, +5 / -1 marking (Max 250 marks). Strictly pulls verified official PYQs.',
          mode: 'FULL_MOCK_LATEST',
          totalQuestions: 50,
          durationMinutes: 60,
          marksCorrect: 5,
          marksIncorrect: -1,
          isActive: true,
        },
        {
          title: '50-Question English PYQ Marathon',
          description:
            'Comprehensive 50-question official PYQ mock test covering Reading Comprehension, Verbal Ability, Grammar, and Vocabulary.',
          mode: 'ENGLISH_50',
          totalQuestions: 50,
          durationMinutes: 60,
          marksCorrect: 5,
          marksIncorrect: -1,
          isActive: true,
        },
        {
          title: 'CUET 2022–2024 Classic 40-Question Shift Simulation',
          description:
            '40-question, 45-minute simulation matching the 2022–2024 attempt structure (+5 / -1, Max 200 marks).',
          mode: 'OFFICIAL_SHIFT_MOCK',
          totalQuestions: 40,
          durationMinutes: 45,
          marksCorrect: 5,
          marksIncorrect: -1,
          isActive: true,
        },
        {
          title: '30-Question Topic & Section Drill',
          description:
            'Focused 30-question official PYQ drill (35 minutes) for targeted accuracy building.',
          mode: 'TOPIC_30',
          totalQuestions: 30,
          durationMinutes: 35,
          marksCorrect: 5,
          marksIncorrect: -1,
          isActive: true,
        },
        {
          title: '20-Question Daily Practice Test',
          description:
            'Balanced 20-question official PYQ test (25 minutes) suitable alongside Class 12 board prep.',
          mode: 'PRACTICE_20',
          totalQuestions: 20,
          durationMinutes: 25,
          marksCorrect: 5,
          marksIncorrect: -1,
          isActive: true,
        },
        {
          title: '10-Question Quick Official PYQ Sprint',
          description:
            'Fast 10-question timed check (12 minutes) using verified official CUET English PYQs.',
          mode: 'QUICK_10',
          totalQuestions: 10,
          durationMinutes: 12,
          marksCorrect: 5,
          marksIncorrect: -1,
          isActive: true,
        },
      ],
    });
  }

  // NOTE: Under Strict Official-PYQ-Only policy, ZERO questions, ZERO passages, and ZERO fake progress are seeded.
  console.log('Seed complete. Zero fabricated questions inserted (Strict Official-PYQ-Only mode).');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
