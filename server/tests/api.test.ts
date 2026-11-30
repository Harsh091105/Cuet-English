import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const prismaDir = path.resolve(__dirname, '../prisma');
const devDbPath = path.join(prismaDir, 'dev.db');
const testDbPath = path.join(prismaDir, 'test.db');

// Copy seeded dev.db -> isolated test.db BEFORE importing Prisma/app so dev.db stays untouched
fs.copyFileSync(devDbPath, testDbPath);
process.env.DATABASE_URL = `file:${testDbPath.replace(/\\/g, '/')}`;

const { createApp } = await import('../src/app.js');
const { prisma } = await import('../src/lib/prisma.js');
const app = createApp();

describe('CUET UG English Platform — 4050 Official PYQs & CBT Simulator Verification', () => {
  let studentToken = '';
  let adminToken = '';

  beforeAll(async () => {
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@cuetprep.in', password: 'admin2026' });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  it('registers a new Class 12 student and reflects all 4050 imported Official PYQs and 81 shifts', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Test Aspirant',
      email: 'test.aspirant@cuetprep.in',
      password: 'password123',
      targetScore: 245,
      dailyStudyMinutes: 45,
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('STUDENT');
    studentToken = reg.body.token;

    const dash = await request(app)
      .get('/api/dashboard')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.summary.totalVerifiedPyqs).toBe(4050);
    expect(dash.body.summary.overallAccuracy).toBeNull();

    const chapters = await request(app)
      .get('/api/chapters')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(chapters.status).toBe(200);
    expect(chapters.body.chapters.length).toBe(56);

    const pyqPage = await request(app)
      .get('/api/pyqs?page=1&limit=40')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(pyqPage.status).toBe(200);
    expect(pyqPage.body.totalCount).toBe(4050);
    expect(pyqPage.body.questions).toHaveLength(40);
    expect(pyqPage.body.availableShifts).toHaveLength(81);
  });

  it('rejects gracefully when a selection has 0 matching official PYQs & verifies vocabulary appearances are strictly authentic', async () => {
    const startFail = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ mode: 'MISTAKE_REVISION', totalQuestions: 10, durationMinutes: 15 });
    expect(startFail.status).toBe(400);
    expect(startFail.body.code).toBe('NO_MISTAKES');

    const vocabRes = await request(app)
      .get('/api/vocabulary')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(vocabRes.status).toBe(200);
    expect(vocabRes.body.words.length).toBeGreaterThan(200);
    expect(vocabRes.body.words[0].isVerifiedPyq).toBe(true);
    expect(vocabRes.body.words[0].verifiedAppearancesCount).toBeGreaterThanOrEqual(1);
  });

  it('prevents duplicate PYQ insertion on Admin re-import and blocks student access to Admin endpoints', async () => {
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(forbidden.status).toBe(403);

    const existingQ = await prisma.question.findFirst({ include: { chapter: true } });
    expect(existingQ).toBeTruthy();

    const dupAttempt = await request(app)
      .post('/api/admin/import/commit')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        examYear: existingQ!.examYear,
        shiftName: existingQ!.shiftName,
        sourceType: 'OFFICIAL_PYQ',
        sourceReference: existingQ!.sourceReference,
        questions: [
          {
            ntaQuestionId: existingQ!.ntaQuestionId,
            chapterSlug: existingQ!.chapter.slug,
            questionType: existingQ!.questionType,
            difficulty: 'CUET_LEVEL',
            questionText: existingQ!.questionText,
            optionA: existingQ!.optionA,
            optionB: existingQ!.optionB,
            optionC: existingQ!.optionC,
            optionD: existingQ!.optionD,
            correctOption: existingQ!.correctOption,
            examYear: existingQ!.examYear,
            sourceType: 'OFFICIAL_PYQ',
            sourceReference: existingQ!.sourceReference,
          },
        ],
      });
    expect(dupAttempt.status).toBe(201);
    expect(dupAttempt.body.insertedCount).toBe(0);
    expect(dupAttempt.body.skippedDuplicates).toBe(1);
  });

  it('launches an exact official shift paper (50 Qs in qNo order), hides keys during test, grades +5/-1, and enforces 3-streak mistake mastery', async () => {
    const configsRes = await request(app)
      .get('/api/tests/configs')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(configsRes.status).toBe(200);
    expect(configsRes.body.shifts).toHaveLength(81);

    const shift = configsRes.body.shifts[0];
    const startRes = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: `Shift Paper: ${shift.shiftName}`,
        mode: 'PYQ_YEAR_MOCK',
        pyqSourceId: shift.id,
        totalQuestions: shift.questionCount,
        durationMinutes: 60,
        marksCorrect: 5,
        marksIncorrect: -1,
      });
    expect(startRes.status).toBe(201);
    expect(startRes.body.totalQuestions).toBe(50);

    const attemptId = startRes.body.attemptId;
    const loadActive = await request(app)
      .get(`/api/tests/${attemptId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(loadActive.status).toBe(200);
    expect(loadActive.body.items).toHaveLength(50);
    expect(loadActive.body.items[0].question.correctOption).toBeUndefined();
    expect(loadActive.body.items[0].question.explanation).toBeUndefined();

    // Look up actual answers in isolated DB for test verification only
    const q0 = await prisma.question.findUnique({ where: { id: loadActive.body.items[0].questionId } });
    const q1 = await prisma.question.findUnique({ where: { id: loadActive.body.items[1].questionId } });
    const wrongForQ0 = (['A', 'B', 'C', 'D'] as const).find((o) => o !== q0!.correctOption)!;
    const rightForQ0 = q0!.correctOption as 'A' | 'B' | 'C' | 'D';
    const rightForQ1 = q1!.correctOption as 'A' | 'B' | 'C' | 'D';

    await request(app)
      .patch(`/api/tests/${attemptId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        currentQuestionIndex: 1,
        remainingSeconds: 3500,
        itemUpdate: { orderIndex: 0, selectedOption: wrongForQ0, paletteStatus: 'ATTEMPTED' },
      });

    await request(app)
      .patch(`/api/tests/${attemptId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        currentQuestionIndex: 1,
        remainingSeconds: 3450,
        itemUpdate: { orderIndex: 1, selectedOption: rightForQ1, paletteStatus: 'ATTEMPTED_AND_MARKED' },
      });

    const submitRes = await request(app)
      .post(`/api/tests/${attemptId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ remainingSeconds: 3450 });
    expect(submitRes.status).toBe(200);
    expect(submitRes.body.attempt.scoreObtained).toBe(4); // +5 - 1
    expect(submitRes.body.attempt.correctCount).toBe(1);
    expect(submitRes.body.attempt.incorrectCount).toBe(1);
    expect(submitRes.body.attempt.unattemptedCount).toBe(48);

    // Verify Mistake Notebook captured Q0 and enforces 3 consecutive correct answers for mastery
    const mistakesRes = await request(app)
      .get('/api/mistakes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(mistakesRes.status).toBe(200);
    expect(mistakesRes.body.mistakes).toHaveLength(1);
    const m = mistakesRes.body.mistakes[0];

    await request(app)
      .post(`/api/chapters/${m.chapter.slug}/practice-check`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionId: m.questionId, selectedOption: rightForQ0 });
    const after1 = await request(app)
      .get('/api/mistakes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(after1.body.mistakes).toHaveLength(1);

    await request(app)
      .post(`/api/chapters/${m.chapter.slug}/practice-check`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionId: m.questionId, selectedOption: rightForQ0 });
    await request(app)
      .post(`/api/chapters/${m.chapter.slug}/practice-check`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ questionId: m.questionId, selectedOption: rightForQ0 });
    const after3 = await request(app)
      .get('/api/mistakes')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(after3.body.mistakes).toHaveLength(0);
  });

  it('auto-submits test on timer expiry and responds via Offline Rule Tutor when no LLM key is set', async () => {
    const startRes = await request(app)
      .post('/api/tests/start')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        title: 'Timer Expiry Test',
        mode: 'CUSTOM_MOCK',
        totalQuestions: 5,
        durationMinutes: 5,
        revisionMode: true,
      });
    const attemptId = startRes.body.attemptId;

    const expiryRes = await request(app)
      .patch(`/api/tests/${attemptId}/progress`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ remainingSeconds: 0 });
    expect(expiryRes.status).toBe(200);
    expect(expiryRes.body.autoSubmitted).toBe(true);
    expect(expiryRes.body.attempt.status).toBe('SUBMITTED');

    const tutorRes = await request(app)
      .post('/api/tutor/ask')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ message: 'Explain Subject-Verb Agreement' });
    expect(tutorRes.status).toBe(200);
    expect(tutorRes.body.providerUsed).toBe('OFFLINE_RULE_TUTOR');
    expect(tutorRes.body.isLiveLlm).toBe(false);
    expect(tutorRes.body.assistantMessage.content).toContain('Subject-Verb Agreement');
  });
});
