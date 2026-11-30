import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import {
  ALLOWED_SOURCE_TYPES,
  ImportedQuestionSchema,
  commitImportedQuestions,
  computeQuestionHash,
  listInboxImportFiles,
  parseCsvQuestions,
  parseJsonQuestions,
  parseNtaAnswerKeyText,
  parseNtaQuestionPdf,
  recalculateVocabularyFrequency,
} from '../services/pyqParser.js';
import { generateSmartExplanation } from '../utils/explanationGenerator.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse') as (buffer: Buffer) => Promise<{ text: string }>;

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

router.use(requireAuth, requireAdmin);

router.get('/overview', async (_req, res) => {
  try {
    const [sources, totalQuestions, totalPassages, totalVocab, chapters, mockConfigs, inboxFiles] =
      await Promise.all([
        prisma.pyqSource.findMany({
          orderBy: [{ examYear: 'desc' }, { importedAt: 'desc' }],
          include: { _count: { select: { questions: true } } },
        }),
        prisma.question.count(),
        prisma.rcPassage.count(),
        prisma.vocabularyEntry.count(),
        prisma.englishChapter.findMany({
          orderBy: { orderIndex: 'asc' },
          select: { id: true, slug: true, title: true, category: true, _count: { select: { questions: true } } },
        }),
        prisma.mockTestConfig.findMany({ orderBy: { totalQuestions: 'desc' } }),
        listInboxImportFiles(),
      ]);

    res.json({
      sources,
      counts: {
        totalQuestions,
        totalPassages,
        totalVocab,
        totalChapters: chapters.length,
      },
      chapters,
      mockConfigs,
      inboxFiles,
      inboxDirPath: env.PYQ_IMPORTS_DIR,
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

router.post(
  '/import/parse-pdf',
  upload.fields([
    { name: 'questionPdf', maxCount: 1 },
    { name: 'answerKeyPdf', maxCount: 1 },
  ]),
  async (req, res) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const questionFile = files?.questionPdf?.[0];
      if (!questionFile) {
        res.status(400).json({ error: 'Please attach the official NTA Question Paper PDF.' });
        return;
      }

      const examYear = Number(req.body.examYear || new Date().getFullYear());
      const shiftName = req.body.shiftName ? String(req.body.shiftName) : undefined;
      const sourceReference = String(
        req.body.sourceReference || `NTA Official PDF (${questionFile.originalname})`
      );
      const sourceType = ALLOWED_SOURCE_TYPES.includes(req.body.sourceType)
        ? (req.body.sourceType as 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED')
        : 'OFFICIAL_PYQ';

      let answerKeyMap: Record<string, string> = {};
      const keyFile = files?.answerKeyPdf?.[0];
      if (keyFile) {
        const keyPdf = await pdfParse(keyFile.buffer);
        answerKeyMap = parseNtaAnswerKeyText(keyPdf.text || '');
      }

      const parsed = await parseNtaQuestionPdf(questionFile.buffer, {
        examYear,
        shiftName,
        sourceReference,
        sourceType,
        answerKeyMap,
      });

      res.json({
        parsedCount: parsed.parsed.length,
        questions: parsed.parsed,
        warnings: parsed.warnings,
        answerKeysDetected: Object.keys(answerKeyMap).length,
        rawTextPreview: parsed.rawTextPreview,
      });
    } catch (err) {
      console.error('Parse PDF error:', err);
      res.status(500).json({ error: 'Failed to parse PDF file.' });
    }
  }
);

router.post('/import/parse-file', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No CSV or JSON file uploaded.' });
      return;
    }

    const ext = path.extname(req.file.originalname).toLowerCase();
    const content = req.file.buffer.toString('utf8');
    const defaults = {
      examYear: req.body.examYear ? Number(req.body.examYear) : undefined,
      shiftName: req.body.shiftName ? String(req.body.shiftName) : undefined,
      sourceReference: req.body.sourceReference ? String(req.body.sourceReference) : undefined,
      sourceType: ALLOWED_SOURCE_TYPES.includes(req.body.sourceType)
        ? (req.body.sourceType as 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED')
        : 'OFFICIAL_PYQ',
    };

    if (ext === '.csv') {
      const result = parseCsvQuestions(content, defaults);
      res.json({ parsedCount: result.parsed.length, questions: result.parsed, warnings: result.errors });
      return;
    }
    if (ext === '.json') {
      const jsonObj = JSON.parse(content);
      const result = parseJsonQuestions(jsonObj, defaults);
      res.json({ parsedCount: result.parsed.length, questions: result.parsed, warnings: result.errors });
      return;
    }

    res.status(400).json({ error: 'Unsupported file format. Upload .csv, .json, or .pdf.' });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to parse file.' });
  }
});

router.post('/import/parse-inbox', async (req, res) => {
  try {
    const fileName = String(req.body.fileName || '');
    const fullPath = path.resolve(env.PYQ_IMPORTS_DIR, fileName);
    if (!fullPath.startsWith(path.resolve(env.PYQ_IMPORTS_DIR) + path.sep)) {
      res.status(400).json({ error: 'Invalid file path inside pyq-imports.' });
      return;
    }
    const safeName = path.basename(fullPath);
    const buffer = await fs.readFile(fullPath);
    const ext = path.extname(safeName).toLowerCase();

    const examYear = Number(req.body.examYear || 2024);
    const shiftName = req.body.shiftName ? String(req.body.shiftName) : undefined;
    const sourceReference = String(req.body.sourceReference || `Inbox File: ${safeName}`);
    const sourceType = ALLOWED_SOURCE_TYPES.includes(req.body.sourceType)
      ? (req.body.sourceType as 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED')
      : 'OFFICIAL_PYQ';

    let answerKeyMap: Record<string, string> = {};
    if (req.body.answerKeyFileName) {
      const keyPath = path.join(env.PYQ_IMPORTS_DIR, path.basename(String(req.body.answerKeyFileName)));
      const keyBuf = await fs.readFile(keyPath);
      const keyPdf = await pdfParse(keyBuf);
      answerKeyMap = parseNtaAnswerKeyText(keyPdf.text || '');
    }

    if (ext === '.pdf') {
      const result = await parseNtaQuestionPdf(buffer, {
        examYear,
        shiftName,
        sourceReference,
        sourceType,
        answerKeyMap,
      });
      res.json({ parsedCount: result.parsed.length, questions: result.parsed, warnings: result.warnings });
      return;
    }
    if (ext === '.csv') {
      const result = parseCsvQuestions(buffer.toString('utf8'), {
        examYear,
        shiftName,
        sourceReference,
        sourceType,
      });
      res.json({ parsedCount: result.parsed.length, questions: result.parsed, warnings: result.errors });
      return;
    }
    if (ext === '.json') {
      const result = parseJsonQuestions(JSON.parse(buffer.toString('utf8')), {
        examYear,
        shiftName,
        sourceReference,
        sourceType,
      });
      res.json({ parsedCount: result.parsed.length, questions: result.parsed, warnings: result.errors });
      return;
    }

    res.status(400).json({ error: 'Unsupported file type in pyq-imports.' });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to parse inbox file.' });
  }
});

const CommitImportSchema = z.object({
  examName: z.string().trim().default('CUET (UG) English (101)'),
  examYear: z.coerce.number().int().min(2022).max(2030),
  examDate: z.string().optional().nullable(),
  shiftName: z.string().optional().nullable(),
  sourceType: z.enum(ALLOWED_SOURCE_TYPES).default('OFFICIAL_PYQ'),
  sourceReference: z.string().trim().min(3),
  autoGenerateExplanations: z.boolean().default(true),
  questions: z.array(ImportedQuestionSchema).min(1),
});

router.post('/import/commit', async (req, res) => {
  try {
    const body = CommitImportSchema.parse(req.body);
    const result = await commitImportedQuestions(body.questions, {
      importedById: req.authUser!.userId,
      examName: body.examName,
      examYear: body.examYear,
      examDate: body.examDate,
      shiftName: body.shiftName,
      sourceType: body.sourceType,
      sourceReference: body.sourceReference,
      autoGenerateExplanations: body.autoGenerateExplanations,
    });
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0]?.message || 'Validation failed for import payload.' });
      return;
    }
    console.error('Commit import error:', err);
    res.status(500).json({ error: 'Failed to commit verified PYQs to database.' });
  }
});

router.post('/questions', async (req, res) => {
  try {
    const validated = ImportedQuestionSchema.parse(req.body);
    const result = await commitImportedQuestions([validated], {
      importedById: req.authUser!.userId,
      examYear: validated.examYear,
      shiftName: validated.shiftName,
      sourceType: validated.sourceType,
      sourceReference: validated.sourceReference,
      autoGenerateExplanations: true,
    });
    if (result.skippedDuplicates > 0) {
      res.status(409).json({ error: 'Duplicate question detected (already exists in Official PYQ bank).' });
      return;
    }
    if (result.unknownChapters.length > 0) {
      res.status(400).json({ error: `Unknown chapter slug: ${result.unknownChapters.join(', ')}` });
      return;
    }
    res.status(201).json(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0]?.message || 'Invalid PYQ fields.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create official PYQ.' });
  }
});

router.patch('/questions/:id', async (req, res) => {
  try {
    const existing = await prisma.question.findUnique({
      where: { id: String(req.params.id) },
      include: { chapter: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Question not found.' });
      return;
    }

    const UpdateSchema = z.object({
      chapterSlug: z.string().optional(),
      questionText: z.string().min(3).optional(),
      optionA: z.string().min(1).optional(),
      optionB: z.string().min(1).optional(),
      optionC: z.string().min(1).optional(),
      optionD: z.string().min(1).optional(),
      correctOption: z.enum(['A', 'B', 'C', 'D']).optional(),
      explanation: z.string().optional(),
      grammarRuleTested: z.string().optional().nullable(),
      hindiHint: z.string().optional().nullable(),
      difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'CUET_LEVEL', 'ADVANCED']).optional(),
      examYear: z.coerce.number().int().min(2022).max(2030).optional(),
      shiftName: z.string().optional().nullable(),
      sourceReference: z.string().min(3).optional(),
      regenerateExplanation: z.boolean().optional(),
    });

    const body = UpdateSchema.parse(req.body);
    let chapterId = existing.chapterId;
    let chapterTitle = existing.chapter.title;
    let chapterSlug = existing.chapter.slug;

    if (body.chapterSlug && body.chapterSlug !== existing.chapter.slug) {
      const ch = await prisma.englishChapter.findUnique({ where: { slug: body.chapterSlug } });
      if (!ch) {
        res.status(400).json({ error: 'Invalid target chapter.' });
        return;
      }
      chapterId = ch.id;
      chapterTitle = ch.title;
      chapterSlug = ch.slug;
    }

    const nextText = body.questionText ?? existing.questionText;
    const nextA = body.optionA ?? existing.optionA;
    const nextB = body.optionB ?? existing.optionB;
    const nextC = body.optionC ?? existing.optionC;
    const nextD = body.optionD ?? existing.optionD;
    const nextCorrect = (body.correctOption ?? existing.correctOption) as 'A' | 'B' | 'C' | 'D';

    let explanation = body.explanation ?? existing.explanation;
    let grammarRuleTested = body.grammarRuleTested !== undefined ? body.grammarRuleTested : existing.grammarRuleTested;
    let hindiHint = body.hindiHint !== undefined ? body.hindiHint : existing.hindiHint;

    if (body.regenerateExplanation) {
      const gen = await generateSmartExplanation({
        questionText: nextText,
        optionA: nextA,
        optionB: nextB,
        optionC: nextC,
        optionD: nextD,
        correctOption: nextCorrect,
        chapterTitle,
        chapterSlug,
        questionType: existing.questionType,
        grammarRuleTested,
      });
      explanation = gen.explanation;
      grammarRuleTested = gen.grammarRuleTested;
      hindiHint = gen.hindiHint;
    }

    const updated = await prisma.question.update({
      where: { id: existing.id },
      data: {
        chapterId,
        questionText: nextText,
        optionA: nextA,
        optionB: nextB,
        optionC: nextC,
        optionD: nextD,
        correctOption: nextCorrect,
        explanation,
        grammarRuleTested,
        hindiHint,
        difficulty: body.difficulty ?? existing.difficulty,
        examYear: body.examYear ?? existing.examYear,
        shiftName: body.shiftName !== undefined ? body.shiftName : existing.shiftName,
        sourceReference: body.sourceReference ?? existing.sourceReference,
        normalizedHash: computeQuestionHash({
          questionText: nextText,
          optionA: nextA,
          optionB: nextB,
          optionC: nextC,
          optionD: nextD,
        }),
      },
    });

    res.json({ question: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to update question.' });
  }
});

router.delete('/questions/:id', async (req, res) => {
  try {
    const questionId = String(req.params.id);
    const vocabLinks = await prisma.vocabularyPyqAppearance.findMany({
      where: { questionId },
      select: { vocabularyId: true },
    });
    await prisma.question.delete({ where: { id: questionId } });
    for (const link of vocabLinks) {
      await recalculateVocabularyFrequency(link.vocabularyId);
    }
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'Question not found.' });
  }
});

router.post('/vocabulary', async (req, res) => {
  try {
    const Schema = z.object({
      word: z.string().trim().min(1),
      category: z.string().trim().min(1),
      meaningSimple: z.string().trim().min(2),
      hindiMeaning: z.string().trim().optional().nullable(),
      synonyms: z.array(z.string()).default([]),
      antonyms: z.array(z.string()).default([]),
      exampleSentence: z.string().trim().min(3),
      contextualUsage: z.string().trim().optional().nullable(),
      difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'CUET_LEVEL', 'ADVANCED']).default('CUET_LEVEL'),
      relatedWords: z.array(z.string()).default([]),
      memoryTrick: z.string().trim().optional().nullable(),
      linkedQuestionId: z.string().optional().nullable(),
      testedAs: z.string().optional().default('SYNONYM'),
    });

    const body = Schema.parse(req.body);
    if (!body.linkedQuestionId) {
      res.status(400).json({
        error: 'Strict Official-PYQ-Only rule: link this vocabulary word to an imported Official PYQ Question ID so its appearance is verified.',
      });
      return;
    }

    const q = await prisma.question.findUnique({ where: { id: body.linkedQuestionId } });
    if (!q || !q.isVerified) {
      res.status(404).json({ error: 'Linked Official PYQ question not found.' });
      return;
    }

    const entry = await prisma.vocabularyEntry.upsert({
      where: { word: body.word.toLowerCase() },
      update: {
        category: body.category,
        meaningSimple: body.meaningSimple,
        hindiMeaning: body.hindiMeaning || null,
        synonymsJson: JSON.stringify(body.synonyms),
        antonymsJson: JSON.stringify(body.antonyms),
        exampleSentence: body.exampleSentence,
        contextualUsage: body.contextualUsage || null,
        difficulty: body.difficulty,
        relatedWordsJson: JSON.stringify(body.relatedWords),
        memoryTrick: body.memoryTrick || null,
        isVerifiedPyq: true,
      },
      create: {
        word: body.word.toLowerCase(),
        category: body.category,
        meaningSimple: body.meaningSimple,
        hindiMeaning: body.hindiMeaning || null,
        synonymsJson: JSON.stringify(body.synonyms),
        antonymsJson: JSON.stringify(body.antonyms),
        exampleSentence: body.exampleSentence,
        contextualUsage: body.contextualUsage || null,
        difficulty: body.difficulty,
        relatedWordsJson: JSON.stringify(body.relatedWords),
        memoryTrick: body.memoryTrick || null,
        isVerifiedPyq: true,
      },
    });

    await prisma.vocabularyPyqAppearance.upsert({
      where: { vocabularyId_questionId: { vocabularyId: entry.id, questionId: q.id } },
      update: { testedAs: body.testedAs },
      create: {
        vocabularyId: entry.id,
        questionId: q.id,
        examYear: q.examYear,
        shiftName: q.shiftName,
        testedAs: body.testedAs,
        sourceReference: q.sourceReference,
      },
    });

    await recalculateVocabularyFrequency(entry.id);
    const updated = await prisma.vocabularyEntry.findUnique({ where: { id: entry.id } });
    res.status(201).json({ entry: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: err.errors[0]?.message || 'Invalid vocabulary input.' });
      return;
    }
    res.status(500).json({ error: 'Failed to save verified PYQ vocabulary.' });
  }
});

router.patch('/mock-configs/:id', async (req, res) => {
  try {
    const Schema = z.object({
      title: z.string().min(3).optional(),
      totalQuestions: z.coerce.number().int().min(1).max(100).optional(),
      durationMinutes: z.coerce.number().int().min(1).max(180).optional(),
      marksCorrect: z.coerce.number().min(1).max(10).optional(),
      marksIncorrect: z.coerce.number().min(-5).max(0).optional(),
      isActive: z.boolean().optional(),
    });
    const body = Schema.parse(req.body);
    const updated = await prisma.mockTestConfig.update({
      where: { id: String(req.params.id) },
      data: body,
    });
    res.json({ config: updated });
  } catch {
    res.status(400).json({ error: 'Failed to update mock test configuration.' });
  }
});

router.patch('/chapters/:slug', async (req, res) => {
  try {
    const Schema = z.object({
      title: z.string().min(2).optional(),
      summary: z.string().min(5).optional(),
      conceptsMarkdown: z.string().min(5).optional(),
      cuetPatternNotes: z.string().min(5).optional(),
      isOfficialCoreSyllabus: z.boolean().optional(),
      syllabusTag: z.string().min(2).optional(),
    });
    const body = Schema.parse(req.body);
    const updated = await prisma.englishChapter.update({
      where: { slug: String(req.params.slug) },
      data: body,
    });
    res.json({ chapter: updated });
  } catch {
    res.status(400).json({ error: 'Failed to update chapter.' });
  }
});

router.post('/chapters', async (req, res) => {
  try {
    const Schema = z.object({
      slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/),
      title: z.string().trim().min(2),
      sectionPart: z.enum([
        'PART_A_CORE_GRAMMAR',
        'PART_B_PARTS_OF_SPEECH',
        'PART_C_ADVANCED_GRAMMAR',
        'PART_D_LITERARY_DEVICES',
        'VOCABULARY',
        'READING_COMPREHENSION',
      ]),
      category: z.enum(['GRAMMAR', 'VOCABULARY', 'READING_COMPREHENSION']),
      isOfficialCoreSyllabus: z.boolean().default(false),
      syllabusTag: z.string().trim().min(2),
      summary: z.string().trim().min(5),
      conceptsMarkdown: z.string().trim().min(5),
      cuetPatternNotes: z.string().trim().min(3),
    });
    const body = Schema.parse(req.body);
    const maxOrder = await prisma.englishChapter.aggregate({ _max: { orderIndex: true } });
    const created = await prisma.englishChapter.create({
      data: {
        ...body,
        orderIndex: (maxOrder._max.orderIndex || 55) + 1,
        rulesJson: '[]',
        commonMistakesJson: '[]',
      },
    });
    res.status(201).json({ chapter: created });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Failed to create chapter.' });
  }
});

export default router;
