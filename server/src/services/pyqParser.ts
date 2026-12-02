import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { parse as parseCsv } from 'csv-parse/sync';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { invalidateCache } from '../lib/cache.js';
import { generateDeterministicExplanation, generateSmartExplanation } from '../utils/explanationGenerator.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse') as (buffer: Buffer) => Promise<{ text: string; numpages: number }>;

export const ALLOWED_SOURCE_TYPES = ['OFFICIAL_PYQ', 'VERIFIED_RECONSTRUCTED'] as const;
export const ALLOWED_OPTIONS = ['A', 'B', 'C', 'D'] as const;

export const ImportedQuestionSchema = z.object({
  ntaQuestionId: z.string().trim().optional().nullable(),
  qNo: z.coerce.number().int().optional().nullable(),
  chapterSlug: z.string().trim().min(1),
  questionType: z.string().trim().min(1).default('GRAMMAR_MCQ'),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'CUET_LEVEL', 'ADVANCED']).default('CUET_LEVEL'),
  questionText: z.string().trim().min(2),
  subStatements: z.array(z.string()).optional().nullable(),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  correctOption: z.enum(['A', 'B', 'C', 'D', 'DROPPED']),
  acceptedOptions: z.array(z.enum(ALLOWED_OPTIONS)).optional(),
  isDropped: z.boolean().optional().default(false),
  explanation: z.string().trim().optional().default(''),
  grammarRuleTested: z.string().trim().optional().nullable(),
  hindiHint: z.string().trim().optional().nullable(),
  conceptKey: z.string().trim().optional().nullable(),
  examYear: z.coerce.number().int().min(2022).max(2030),
  shiftName: z.string().trim().optional().nullable(),
  sourceType: z.enum(ALLOWED_SOURCE_TYPES).default('OFFICIAL_PYQ'),
  sourceReference: z.string().trim().min(3),
  passageTitle: z.string().trim().optional().nullable(),
  passageType: z.enum(['FACTUAL', 'NARRATIVE', 'LITERARY', 'ANALYTICAL']).optional().nullable(),
  passageText: z.string().trim().optional().nullable(),
  vocabularyWords: z
    .array(
      z.object({
        word: z.string().trim().min(1),
        category: z.string().trim().default('FREQUENTLY_ASKED'),
        meaningSimple: z.string().trim().optional(),
        hindiMeaning: z.string().trim().optional(),
        synonyms: z.array(z.string()).optional(),
        antonyms: z.array(z.string()).optional(),
        exampleSentence: z.string().trim().optional(),
        memoryTrick: z.string().trim().optional(),
        testedAs: z.string().trim().default('SYNONYM'),
      })
    )
    .optional(),
});

export type ImportedQuestionInput = z.infer<typeof ImportedQuestionSchema>;

export function computeQuestionHash(q: {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
}): string {
  const norm = [q.questionText, q.optionA, q.optionB, q.optionC, q.optionD]
    .map((s) => s.toLowerCase().replace(/\s+/g, ' ').trim())
    .join('||');
  return crypto.createHash('sha256').update(norm).digest('hex');
}

const PREPOSITION_OPTIONS = new Set([
  'in', 'on', 'at', 'by', 'for', 'with', 'into', 'upon', 'to', 'from', 'of',
  'between', 'among', 'since', 'beside', 'besides', 'against', 'under', 'over',
  'through', 'across', 'about', 'off', 'onto', 'towards', 'within', 'without',
]);

const ARTICLE_OPTIONS = new Set(['a', 'an', 'the', 'no article', 'none']);

const MODAL_OPTIONS = new Set([
  'can', 'could', 'may', 'might', 'must', 'shall', 'should', 'will', 'would',
  'ought', 'ought to', 'used to', 'need', 'dare',
]);

const CONJUNCTION_OPTIONS = new Set([
  'although', 'though', 'yet', 'but', 'because', 'since', 'unless', 'until',
  'while', 'whereas', 'however', 'therefore', 'moreover', 'nor', 'than', 'lest',
]);

const DETERMINER_OPTIONS = new Set([
  'few', 'a few', 'the few', 'little', 'a little', 'the little',
  'many', 'much', 'some', 'any', 'fewer', 'less', 'each', 'every', 'several',
]);

export function classifyChapterAndType(
  text: string,
  options: string[] = [],
  hasPassage = false
): {
  chapterSlug: string;
  questionType: string;
} {
  if (hasPassage) {
    return { chapterSlug: 'reading-comprehension', questionType: 'READING_COMPREHENSION' };
  }

  const lower = text.toLowerCase();
  const normOpts = options.map((o) => o.toLowerCase().trim());

  // 1. Rearranging & Para Jumbles
  if (/rearrange|re-arrange|jumble|correct order|sequence|arrange the following/.test(lower)) {
    if (lower.includes('paragraph') || lower.includes('sentences into')) {
      return { chapterSlug: 'para-jumbles', questionType: 'PARA_JUMBLE' };
    }
    return { chapterSlug: 'sentence-rearrangement', questionType: 'SENTENCE_REARRANGEMENT' };
  }

  // 2. Formal Letters & Writing Format (2022–2023)
  if (/formal letter|informal letter|letter to the editor|salutation|subscription|complimentary close|notice writing|circular/.test(lower)) {
    return { chapterSlug: 'formal-writing-and-letters', questionType: 'GRAMMAR_MCQ' };
  }

  // 3. Figures of Speech / Poetic Devices
  if (
    /figure of speech|poetic device|literary device/.test(lower) ||
    /simile|metaphor|personification|alliteration|hyperbole|oxymoron|onomatopoeia|transferred epithet|synecdoche|metonymy|antithesis|paradox|pun|irony/.test(
      lower + ' ' + normOpts.join(' ')
    )
  ) {
    if (/match list|match the following/.test(lower)) {
      return { chapterSlug: 'figures-of-speech', questionType: 'MATCH_THE_FOLLOWING' };
    }
    if (lower.includes('oxymoron')) return { chapterSlug: 'oxymoron', questionType: 'FIGURE_OF_SPEECH' };
    if (lower.includes('onomatopoeia')) return { chapterSlug: 'onomatopoeia', questionType: 'FIGURE_OF_SPEECH' };
    if (lower.includes('alliteration')) return { chapterSlug: 'alliteration', questionType: 'FIGURE_OF_SPEECH' };
    if (lower.includes('personification')) return { chapterSlug: 'personification', questionType: 'FIGURE_OF_SPEECH' };
    if (lower.includes('hyperbole')) return { chapterSlug: 'hyperbole', questionType: 'FIGURE_OF_SPEECH' };
    if (lower.includes('simile')) return { chapterSlug: 'simile', questionType: 'FIGURE_OF_SPEECH' };
    if (lower.includes('metaphor')) return { chapterSlug: 'metaphor', questionType: 'FIGURE_OF_SPEECH' };
    return { chapterSlug: 'figures-of-speech', questionType: 'FIGURE_OF_SPEECH' };
  }

  // 4. Active / Passive Voice & Narration
  if (/passive voice|active voice|active form|passive form/.test(lower)) {
    return { chapterSlug: 'active-and-passive-voice', questionType: 'GRAMMAR_MCQ' };
  }
  if (/indirect speech|direct speech|reported speech|narration/.test(lower)) {
    return { chapterSlug: 'direct-and-indirect-speech', questionType: 'GRAMMAR_MCQ' };
  }

  // 5. Question Tags & Parts of Speech
  if (/question tag/.test(lower)) {
    return { chapterSlug: 'question-tags', questionType: 'GRAMMAR_MCQ' };
  }
  if (/part of speech|parts of speech/.test(lower)) {
    return { chapterSlug: 'identification-of-parts-of-speech', questionType: 'GRAMMAR_MCQ' };
  }

  // 6. Sentence Transformation (Exclamatory / Assertive / Affirmative / Negative / Degrees)
  if (/exclamatory|assertive|interrogative|affirmative|negative form|transformation|no sooner|too\s+.*\s+to/.test(lower)) {
    return { chapterSlug: 'sentence-transformation', questionType: 'GRAMMAR_MCQ' };
  }

  // 7. Vocabulary Categories
  if (/antonym|opposite in meaning|opposite of|farthest in meaning|most dissimilar/.test(lower)) {
    return { chapterSlug: 'antonyms', questionType: 'ANTONYM' };
  }
  if (/synonym|similar in meaning|closest in meaning|same meaning|means the same|nearest in meaning|closest to|means ['"‘]/.test(lower)) {
    return { chapterSlug: 'synonyms', questionType: 'SYNONYM' };
  }
  if (/one word|one-word|substitute for the given|replace the given group|can replace the given expression|denotes one/.test(lower)) {
    return { chapterSlug: 'one-word-substitution', questionType: 'ONE_WORD_SUBSTITUTION' };
  }
  if (/phrasal verb/.test(lower)) {
    return { chapterSlug: 'phrasal-verbs', questionType: 'PHRASAL_VERB' };
  }
  if (/foreign word|foreign phrase|latin phrase|french phrase|bona fide|ad hoc|malafide|alter ego|nom de plume|bon appetit|status quo/.test(lower)) {
    return { chapterSlug: 'idiomatic-phrases', questionType: 'IDIOM_PHRASE' };
  }
  if (/idiom|proverb|underlined part|explains the given expression/.test(lower)) {
    return { chapterSlug: 'idioms', questionType: 'IDIOM_PHRASE' };
  }
  if (/homonym|paronym|correctly spelt|correct spelling|rightly spelt|spelling/.test(lower)) {
    return { chapterSlug: 'confused-words', questionType: 'CONTEXTUAL_VOCAB' };
  }
  if (/same relationship|same relation|similar relation/.test(lower)) {
    return { chapterSlug: 'contextual-vocabulary', questionType: 'CONTEXTUAL_VOCAB' };
  }

  // 8. Match List I / II classification
  if (/match.*list|match the following/.test(lower)) {
    if (lower.includes('idiom')) return { chapterSlug: 'idioms', questionType: 'MATCH_THE_FOLLOWING' };
    if (lower.includes('phrasal') || /\b(put|laid|lay|look|call|give|turn|break)\s+(off|up|out|down|into|away|on)\b/.test(lower)) {
      return { chapterSlug: 'phrasal-verbs', questionType: 'MATCH_THE_FOLLOWING' };
    }
    if (lower.includes('antonym') || lower.includes('opposite')) {
      return { chapterSlug: 'antonyms', questionType: 'MATCH_THE_FOLLOWING' };
    }
    if (lower.includes('synonym') || lower.includes('meaning')) {
      return { chapterSlug: 'synonyms', questionType: 'MATCH_THE_FOLLOWING' };
    }
    if (lower.includes('one word')) {
      return { chapterSlug: 'one-word-substitution', questionType: 'MATCH_THE_FOLLOWING' };
    }
    return { chapterSlug: 'contextual-vocabulary', questionType: 'MATCH_THE_FOLLOWING' };
  }

  // 9. Specific Grammar Checks (Error Detection, Gerunds, Clauses, Verbals, Fill-in-Blanks sub-routing)
  if (/\bgerund\b/.test(lower)) return { chapterSlug: 'gerunds', questionType: 'GRAMMAR_MCQ' };
  if (/\bparticiple\b/.test(lower)) return { chapterSlug: 'participles', questionType: 'GRAMMAR_MCQ' };
  if (/\binfinitive\b/.test(lower)) return { chapterSlug: 'infinitives', questionType: 'GRAMMAR_MCQ' };
  if (/adjectival phrase|adverbial phrase|noun phrase/.test(lower)) {
    return { chapterSlug: 'phrases', questionType: 'GRAMMAR_MCQ' };
  }
  if (/\bclause\b/.test(lower)) return { chapterSlug: 'types-of-clauses', questionType: 'GRAMMAR_MCQ' };
  if (/punctuation|apostrophe|semicolon|comma/.test(lower)) {
    return { chapterSlug: 'punctuation', questionType: 'GRAMMAR_MCQ' };
  }

  // Option-based precise routing for Fill-in-the-Blanks & Error Detection
  const prepCount = normOpts.filter((o) => PREPOSITION_OPTIONS.has(o)).length;
  if (prepCount >= 3) return { chapterSlug: 'prepositions', questionType: 'FILL_IN_BLANK' };

  const artCount = normOpts.filter((o) => ARTICLE_OPTIONS.has(o)).length;
  if (artCount >= 3) return { chapterSlug: 'articles', questionType: 'FILL_IN_BLANK' };

  const modalCount = normOpts.filter((o) => MODAL_OPTIONS.has(o)).length;
  if (modalCount >= 3) return { chapterSlug: 'modals', questionType: 'FILL_IN_BLANK' };

  const conjCount = normOpts.filter((o) => CONJUNCTION_OPTIONS.has(o)).length;
  if (conjCount >= 3) return { chapterSlug: 'conjunctions', questionType: 'FILL_IN_BLANK' };

  const detCount = normOpts.filter((o) => DETERMINER_OPTIONS.has(o)).length;
  if (detCount >= 3) return { chapterSlug: 'determiners', questionType: 'FILL_IN_BLANK' };

  if (/\b(if|had|were|would have)\b/.test(lower) && /will|would|had|if /.test(lower)) {
    if (normOpts.some((o) => /would|had|were|will/.test(o))) {
      return { chapterSlug: 'conditional-sentences', questionType: 'FILL_IN_BLANK' };
    }
  }

  if (/error|incorrect segment|grammatically incorrect/.test(lower)) {
    if (/\b(each|every|neither|either|along with|as well as|one of the)\b/.test(lower)) {
      return { chapterSlug: 'subject-verb-agreement', questionType: 'ERROR_DETECTION' };
    }
    return { chapterSlug: 'error-detection', questionType: 'ERROR_DETECTION' };
  }

  if (/fill in the blank|_{3,}|-{3,}|choose the correct word|appropriate word|appropriate option/.test(lower)) {
    if (/\b(since|for|yesterday|ago|already|yet|before)\b/.test(lower)) {
      return { chapterSlug: 'tenses', questionType: 'FILL_IN_BLANK' };
    }
    return { chapterSlug: 'fill-in-the-blanks', questionType: 'FILL_IN_BLANK' };
  }

  return { chapterSlug: 'sentence-correction', questionType: 'GRAMMAR_MCQ' };
}

export function extractVocabularyFromPyq(q: {
  chapterSlug: string;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: string;
}): Array<{
  word: string;
  category: string;
  meaningSimple: string;
  hindiMeaning?: string;
  synonyms: string[];
  antonyms: string[];
  exampleSentence: string;
  memoryTrick?: string;
  testedAs: string;
}> {
  const optionMap: Record<string, string> = {
    A: q.optionA,
    B: q.optionB,
    C: q.optionC,
    D: q.optionD,
  };
  const ansText = optionMap[q.correctOption] || '';
  const text = q.questionText.trim();

  // Extract word/idiom from single-item prompts (skip multi-pair Match List tables)
  if (text.includes('|')) return [];

  if (q.chapterSlug === 'synonyms' || q.chapterSlug === 'antonyms') {
    const quoted = text.match(/["'‘“]([A-Za-z\- ]{3,35})["'’”]/);
    const colonLine = text.match(/:\s*\n?\s*([A-Za-z\-]{3,28})\s*$/);
    const target = (quoted?.[1] || colonLine?.[1] || '').trim().toLowerCase();
    if (!target || target.split(/\s+/).length > 2 || /^(option|word|sentence|meaning)$/i.test(target)) {
      return [];
    }

    const isSyn = q.chapterSlug === 'synonyms';
    return [
      {
        word: target,
        category: isSyn ? 'SYNONYMS' : 'ANTONYMS',
        meaningSimple: isSyn
          ? `Tested in CUET as synonym of "${ansText}".`
          : `Tested in CUET as antonym of "${ansText}".`,
        synonyms: isSyn && ansText ? [ansText] : [],
        antonyms: !isSyn && ansText ? [ansText] : [],
        exampleSentence: text,
        testedAs: isSyn ? 'SYNONYM' : 'ANTONYM',
      },
    ];
  }

  if (q.chapterSlug === 'idioms' || q.chapterSlug === 'idiomatic-phrases') {
    const quoted = text.match(/["'‘“]([^"'’”]{4,60})["'’”]/);
    const colonLine = text.match(/:\s*\n\s*([^\n]{4,60})\s*$/);
    const phrase = (quoted?.[1] || colonLine?.[1] || '').trim().toLowerCase();
    if (!phrase || phrase.length < 4 || phrase.includes('choose')) return [];
    return [
      {
        word: phrase,
        category: q.chapterSlug === 'idioms' ? 'IDIOMS' : 'PHRASES',
        meaningSimple: ansText || `Idiomatic expression tested in CUET.`,
        synonyms: [],
        antonyms: [],
        exampleSentence: text,
        testedAs: 'IDIOM',
      },
    ];
  }

  if (q.chapterSlug === 'one-word-substitution' && ansText && ansText.split(/\s+/).length <= 2) {
    const cleanAns = ansText.trim().toLowerCase();
    if (/^[a-z\-]{3,30}$/.test(cleanAns)) {
      const defLine = text.split('\n').slice(-1)[0]?.trim() || text;
      return [
        {
          word: cleanAns,
          category: 'ONE_WORD_SUBSTITUTION',
          meaningSimple: defLine,
          synonyms: [],
          antonyms: [],
          exampleSentence: text,
          testedAs: 'OWS',
        },
      ];
    }
  }

  return [];
}

/**
 * Parse NTA Final Answer Key PDF / text into a map: QuestionID -> 'A' | 'B' | 'C' | 'D' (or OptionID)
 */
export function parseNtaAnswerKeyText(rawText: string): Record<string, string> {
  const map: Record<string, string> = {};
  const lines = rawText.split(/\r?\n/);

  for (const line of lines) {
    const twoIdMatch = line.match(/\b(\d{8,14})\s+(\d{8,14}|[1-4]|[A-D])\b/i);
    if (twoIdMatch) {
      const [, qId, ans] = twoIdMatch;
      map[qId] = ans.toUpperCase();
      continue;
    }
    const qNoMatch = line.match(/(?:Q\.?\s*)?(\d{1,3})[\s:.\-]+([1-4A-D])\b/i);
    if (qNoMatch) {
      const [, num, ans] = qNoMatch;
      const normalized =
        ans === '1' ? 'A' : ans === '2' ? 'B' : ans === '3' ? 'C' : ans === '4' ? 'D' : ans.toUpperCase();
      map[`QNO:${num}`] = normalized;
    }
  }
  return map;
}

function optionIndexToLetter(val: string | number | undefined): 'A' | 'B' | 'C' | 'D' | null {
  if (val === undefined || val === null) return null;
  const clean = String(val).trim().toUpperCase();
  if (clean === '1' || clean === 'A') return 'A';
  if (clean === '2' || clean === 'B') return 'B';
  if (clean === '3' || clean === 'C') return 'C';
  if (clean === '4' || clean === 'D') return 'D';
  return null;
}

export async function parseNtaQuestionPdf(
  pdfBuffer: Buffer,
  options: {
    examYear: number;
    shiftName?: string;
    sourceReference: string;
    sourceType?: 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED';
    answerKeyMap?: Record<string, string>;
  }
): Promise<{
  parsed: ImportedQuestionInput[];
  warnings: string[];
  rawTextPreview: string;
}> {
  const data = await pdfParse(pdfBuffer);
  const text = data.text || '';
  const warnings: string[] = [];
  const parsed: ImportedQuestionInput[] = [];
  const keyMap = options.answerKeyMap || {};

  const ntaBlocks = text.split(/(?=Question\s*ID\s*:)/i);
  if (ntaBlocks.length > 2) {
    let qCounter = 0;
    for (const block of ntaBlocks) {
      const qIdMatch = block.match(/Question\s*ID\s*:\s*(\d+)/i);
      if (!qIdMatch) continue;
      qCounter += 1;
      const ntaQuestionId = qIdMatch[1];

      const opt1Id = block.match(/Option\s*1\s*ID\s*:\s*(\d+)/i)?.[1];
      const opt2Id = block.match(/Option\s*2\s*ID\s*:\s*(\d+)/i)?.[1];
      const opt3Id = block.match(/Option\s*3\s*ID\s*:\s*(\d+)/i)?.[1];
      const opt4Id = block.match(/Option\s*4\s*ID\s*:\s*(\d+)/i)?.[1];

      const qTextMatch = block.match(
        /Q\.\d+\s*([\s\S]*?)(?=(?:\n\s*(?:Ans|Options)\b|\n\s*1\s*[.)]))/i
      );
      const opt1 = block.match(/\n\s*1\s*[.)]\s*([\s\S]*?)(?=\n\s*2\s*[.)])/i)?.[1]?.trim();
      const opt2 = block.match(/\n\s*2\s*[.)]\s*([\s\S]*?)(?=\n\s*3\s*[.)])/i)?.[1]?.trim();
      const opt3 = block.match(/\n\s*3\s*[.)]\s*([\s\S]*?)(?=\n\s*4\s*[.)])/i)?.[1]?.trim();
      const opt4 = block
        .match(/\n\s*4\s*[.)]\s*([\s\S]*?)(?=(?:Question\s*ID|Status\s*:|$))/i)?.[1]
        ?.trim();

      let resolvedCorrect: 'A' | 'B' | 'C' | 'D' | null = null;
      const mappedKey = keyMap[ntaQuestionId] || keyMap[`QNO:${qCounter}`];
      if (mappedKey) {
        if (mappedKey === opt1Id) resolvedCorrect = 'A';
        else if (mappedKey === opt2Id) resolvedCorrect = 'B';
        else if (mappedKey === opt3Id) resolvedCorrect = 'C';
        else if (mappedKey === opt4Id) resolvedCorrect = 'D';
        else resolvedCorrect = optionIndexToLetter(mappedKey);
      }

      if (!resolvedCorrect) {
        const chosenMatch = block.match(/(?:Correct\s*Option|Answer)\s*:\s*([1-4A-D])/i)?.[1];
        resolvedCorrect = optionIndexToLetter(chosenMatch);
      }

      const questionText = (qTextMatch?.[1] || '').replace(/\s+/g, ' ').trim();
      if (!questionText || !opt1 || !opt2 || !opt3 || !opt4) {
        warnings.push(`Question ID ${ntaQuestionId}: could not extract all 4 options cleanly.`);
        continue;
      }
      if (!resolvedCorrect) {
        warnings.push(`Question ID ${ntaQuestionId}: missing official answer key match.`);
        continue;
      }

      const cleanOpts = [opt1, opt2, opt3, opt4].map((o) => o.replace(/\s+/g, ' ').trim());
      const { chapterSlug, questionType } = classifyChapterAndType(questionText, cleanOpts, false);
      parsed.push({
        ntaQuestionId,
        qNo: qCounter,
        chapterSlug,
        questionType,
        difficulty: 'CUET_LEVEL',
        questionText,
        optionA: cleanOpts[0],
        optionB: cleanOpts[1],
        optionC: cleanOpts[2],
        optionD: cleanOpts[3],
        correctOption: resolvedCorrect,
        acceptedOptions: [resolvedCorrect],
        isDropped: false,
        explanation: '',
        examYear: options.examYear,
        shiftName: options.shiftName || null,
        sourceType: options.sourceType || 'OFFICIAL_PYQ',
        sourceReference: options.sourceReference,
      });
    }
  } else {
    const numberedBlocks = text.split(/\n(?=(?:Q\.?\s*)?\d{1,3}\s*[.)]\s+)/i);
    for (const block of numberedBlocks) {
      const head = block.match(/^(?:Q\.?\s*)?(\d{1,3})\s*[.)]\s+([\s\S]*)/i);
      if (!head) continue;
      const [, qNum, body] = head;

      const optMatch = body.match(
        /([\s\S]*?)\n\s*\(?[Aa1]\)?[.)]\s*([\s\S]*?)\n\s*\(?[Bb2]\)?[.)]\s*([\s\S]*?)\n\s*\(?[Cc3]\)?[.)]\s*([\s\S]*?)\n\s*\(?[Dd4]\)?[.)]\s*([\s\S]*)/
      );
      if (!optMatch) continue;

      const [, qStem, oA, oB, oC, oDRest] = optMatch;
      const ansInline = oDRest.match(/(?:Answer|Ans|Correct\s*Key)\s*[:\-]\s*\(?([A-D1-4])\)?/i)?.[1];
      const oDClean = oDRest.split(/(?:Answer|Ans|Correct\s*Key|Explanation)\s*[:\-]/i)[0].trim();

      const resolvedCorrect =
        optionIndexToLetter(ansInline) || optionIndexToLetter(keyMap[`QNO:${qNum}`]);

      if (!resolvedCorrect) {
        warnings.push(`Q.${qNum}: extracted options, but no verified answer key was found.`);
        continue;
      }

      const questionText = qStem.replace(/\s+/g, ' ').trim();
      const cleanOpts = [oA, oB, oC, oDClean].map((o) => o.replace(/\s+/g, ' ').trim());
      const { chapterSlug, questionType } = classifyChapterAndType(questionText, cleanOpts, false);
      parsed.push({
        ntaQuestionId: `PDF-Q${qNum}-${options.examYear}`,
        qNo: Number(qNum),
        chapterSlug,
        questionType,
        difficulty: 'CUET_LEVEL',
        questionText,
        optionA: cleanOpts[0],
        optionB: cleanOpts[1],
        optionC: cleanOpts[2],
        optionD: cleanOpts[3],
        correctOption: resolvedCorrect,
        acceptedOptions: [resolvedCorrect],
        isDropped: false,
        explanation: '',
        examYear: options.examYear,
        shiftName: options.shiftName || null,
        sourceType: options.sourceType || 'OFFICIAL_PYQ',
        sourceReference: options.sourceReference,
      });
    }
  }

  if (parsed.length === 0) {
    warnings.push(
      'No complete questions with verified answer keys were auto-detected from this PDF layout.'
    );
  }

  return {
    parsed,
    warnings,
    rawTextPreview: text.slice(0, 1500),
  };
}

export function parseCsvQuestions(
  csvContent: string,
  defaults?: {
    examYear?: number;
    shiftName?: string;
    sourceReference?: string;
    sourceType?: 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED';
  }
): { parsed: ImportedQuestionInput[]; errors: string[] } {
  const records = parseCsv(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  const parsed: ImportedQuestionInput[] = [];
  const errors: string[] = [];

  records.forEach((row, idx) => {
    try {
      const subStatements = row.subStatements
        ? row.subStatements.split('||').map((s) => s.trim()).filter(Boolean)
        : null;
      const cls = classifyChapterAndType(
        row.questionText || '',
        [row.optionA || '', row.optionB || '', row.optionC || '', row.optionD || ''],
        Boolean(row.passageText && row.passageText.trim().length > 20)
      );
      const corr = (row.correctOption?.toUpperCase() || 'A') as 'A' | 'B' | 'C' | 'D';

      const validated = ImportedQuestionSchema.parse({
        ntaQuestionId: row.ntaQuestionId || null,
        qNo: row.qNo ? Number(row.qNo) : idx + 1,
        chapterSlug: row.chapterSlug || cls.chapterSlug,
        questionType: row.questionType || cls.questionType,
        difficulty: row.difficulty || 'CUET_LEVEL',
        questionText: row.questionText,
        subStatements,
        optionA: row.optionA,
        optionB: row.optionB,
        optionC: row.optionC,
        optionD: row.optionD,
        correctOption: corr,
        acceptedOptions: [corr],
        isDropped: false,
        explanation: row.explanation || '',
        grammarRuleTested: row.grammarRuleTested || null,
        hindiHint: row.hindiHint || null,
        conceptKey: row.conceptKey || null,
        examYear: row.examYear || defaults?.examYear,
        shiftName: row.shiftName || defaults?.shiftName || null,
        sourceType: row.sourceType || defaults?.sourceType || 'OFFICIAL_PYQ',
        sourceReference: row.sourceReference || defaults?.sourceReference,
        passageTitle: row.passageTitle || null,
        passageType: row.passageType || null,
        passageText: row.passageText || null,
      });
      parsed.push(validated);
    } catch (err) {
      errors.push(`Row ${idx + 2}: ${err instanceof Error ? err.message : 'Invalid row format'}`);
    }
  });

  return { parsed, errors };
}

/**
 * Parses BOTH our standard template JSON AND the uploaded CUET shift-paper JSON format:
 * { year, dateAndShift, totalQuestions, questions: [{ qNo, passage, question, options: [4], answer: [1..4] }] }
 */
export function parseJsonQuestions(
  jsonInput: unknown,
  defaults?: {
    examYear?: number;
    shiftName?: string;
    sourceReference?: string;
    sourceType?: 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED';
  }
): { parsed: ImportedQuestionInput[]; errors: string[]; meta?: { examYear: number; shiftName?: string } } {
  const payload = jsonInput as Record<string, unknown>;
  const items = Array.isArray(jsonInput)
    ? jsonInput
    : Array.isArray(payload?.questions)
      ? payload.questions
      : [];

  const fileYear = Number(payload?.examYear || payload?.year || defaults?.examYear);
  const fileShift =
    (payload?.shiftName as string | undefined) ||
    (payload?.dateAndShift as string | undefined) ||
    defaults?.shiftName;
  const fileSourceRef =
    (payload?.sourceReference as string | undefined) ||
    defaults?.sourceReference ||
    (fileYear && fileShift ? `CUET (UG) ${fileYear} Official Paper — ${fileShift}` : undefined);
  const fileSourceType =
    (payload?.sourceType as 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED' | undefined) ||
    defaults?.sourceType ||
    'OFFICIAL_PYQ';

  const passagesById = new Map<string, { title: string; passageType: string; passageText: string }>();
  if (Array.isArray(payload?.passages)) {
    for (const p of payload.passages as Array<Record<string, string>>) {
      if (p.id && p.passageText) {
        passagesById.set(p.id, {
          title: p.title || 'CUET Reading Comprehension Passage',
          passageType: p.passageType || 'FACTUAL',
          passageText: p.passageText,
        });
      }
    }
  }

  const parsed: ImportedQuestionInput[] = [];
  const errors: string[] = [];

  items.forEach((raw, idx) => {
    const item = raw as Record<string, unknown>;
    try {
      // Detect shift-paper array format: { qNo, passage, question, options: [...], answer: [...] }
      const isShiftPaperFormat =
        Array.isArray(item.options) && typeof item.question === 'string';

      if (isShiftPaperFormat) {
        const opts = (item.options as string[]).map((o) => String(o).trim());
        const qText = String(item.question).trim();
        const passageText = typeof item.passage === 'string' && item.passage.trim().length > 0
          ? item.passage.trim()
          : null;
        const ansArray = Array.isArray(item.answer) ? (item.answer as Array<number | string>) : [];
        const acceptedOptions = ansArray
          .map((a) => optionIndexToLetter(a))
          .filter((x): x is 'A' | 'B' | 'C' | 'D' => x !== null);
        const isDropped = acceptedOptions.length === 0;
        const primaryCorrect: 'A' | 'B' | 'C' | 'D' | 'DROPPED' =
          acceptedOptions[0] || 'DROPPED';

        const cls = classifyChapterAndType(qText, opts, Boolean(passageText));
        const qNo = item.qNo ? Number(item.qNo) : idx + 1;
        const shiftSlug = (fileShift || 'shift').replace(/[^a-z0-9]/gi, '-').toLowerCase();

        const validated = ImportedQuestionSchema.parse({
          ntaQuestionId: `CUET-${fileYear}-${shiftSlug}-Q${qNo}`,
          qNo,
          chapterSlug: (item.chapterSlug as string | undefined) || cls.chapterSlug,
          questionType: (item.questionType as string | undefined) || cls.questionType,
          difficulty: 'CUET_LEVEL',
          questionText: qText,
          optionA: opts[0] || 'Option A',
          optionB: opts[1] || 'Option B',
          optionC: opts[2] || 'Option C',
          optionD: opts[3] || 'Option D',
          correctOption: primaryCorrect,
          acceptedOptions,
          isDropped,
          explanation: (item.explanation as string | undefined) || '',
          examYear: fileYear,
          shiftName: fileShift || null,
          sourceType: fileSourceType,
          sourceReference: fileSourceRef,
          passageTitle: passageText
            ? `${fileYear} ${fileShift || ''} — Reading Passage`.trim()
            : null,
          passageType: 'FACTUAL',
          passageText,
        });
        parsed.push(validated);
        return;
      }

      const linkedPassage = item.passageId ? passagesById.get(String(item.passageId)) : undefined;
      const cls = classifyChapterAndType(
        String(item.questionText || ''),
        [
          String(item.optionA || ''),
          String(item.optionB || ''),
          String(item.optionC || ''),
          String(item.optionD || ''),
        ],
        Boolean(item.passageText || linkedPassage?.passageText)
      );

      const validated = ImportedQuestionSchema.parse({
        ...item,
        qNo: item.qNo ? Number(item.qNo) : idx + 1,
        chapterSlug: item.chapterSlug || cls.chapterSlug,
        questionType: item.questionType || cls.questionType,
        examYear: item.examYear || fileYear,
        shiftName: item.shiftName || fileShift || null,
        sourceType: item.sourceType || fileSourceType,
        sourceReference: item.sourceReference || fileSourceRef,
        passageTitle: item.passageTitle || linkedPassage?.title || null,
        passageType: item.passageType || linkedPassage?.passageType || null,
        passageText: item.passageText || linkedPassage?.passageText || null,
      });
      parsed.push(validated);
    } catch (err) {
      errors.push(`Item ${idx + 1}: ${err instanceof Error ? err.message : 'Invalid item'}`);
    }
  });

  return {
    parsed,
    errors,
    meta: { examYear: fileYear, shiftName: fileShift },
  };
}

export async function commitImportedQuestions(
  questions: ImportedQuestionInput[],
  meta: {
    importedById?: string;
    examName?: string;
    examYear: number;
    examDate?: string | null;
    shiftName?: string | null;
    sourceType: 'OFFICIAL_PYQ' | 'VERIFIED_RECONSTRUCTED';
    sourceReference: string;
    autoGenerateExplanations?: boolean;
    useLlmForExplanations?: boolean;
  }
): Promise<{
  insertedCount: number;
  skippedDuplicates: number;
  unknownChapters: string[];
  pyqSourceId: string;
}> {
  const chapters = await prisma.englishChapter.findMany();
  const chapterMap = new Map(chapters.map((c) => [c.slug, c]));

  // Reuse existing PyqSource if identical examYear + shiftName + sourceReference already exists
  let pyqSource = await prisma.pyqSource.findFirst({
    where: {
      examYear: meta.examYear,
      shiftName: meta.shiftName || null,
      sourceReference: meta.sourceReference,
    },
  });
  let createdNewSource = false;

  if (!pyqSource) {
    pyqSource = await prisma.pyqSource.create({
      data: {
        examName: meta.examName || 'CUET (UG) English (101)',
        examYear: meta.examYear,
        examDate: meta.examDate || null,
        shiftName: meta.shiftName || null,
        sourceType: meta.sourceType,
        sourceReference: meta.sourceReference,
        answerKeyVerified: true,
        importedById: meta.importedById || null,
      },
    });
    createdNewSource = true;
  }

  let insertedCount = 0;
  let skippedDuplicates = 0;
  const unknownChapters = new Set<string>();
  const touchedVocabIds = new Set<string>();

  const validCandidates: Array<{
    q: ImportedQuestionInput;
    chapter: (typeof chapters)[number];
    normalizedHash: string;
  }> = [];

  for (const q of questions) {
    const chapter = chapterMap.get(q.chapterSlug);
    if (!chapter) {
      unknownChapters.add(q.chapterSlug);
      continue;
    }
    validCandidates.push({ q, chapter, normalizedHash: computeQuestionHash(q) });
  }

  if (validCandidates.length === 0) {
    if (createdNewSource) {
      await prisma.pyqSource.delete({ where: { id: pyqSource.id } });
    }
    return {
      insertedCount: 0,
      skippedDuplicates: 0,
      unknownChapters: Array.from(unknownChapters),
      pyqSourceId: pyqSource.id,
    };
  }

  const candidateHashes = Array.from(new Set(validCandidates.map((c) => c.normalizedHash)));
  const candidateNtaIds = Array.from(
    new Set(validCandidates.map((c) => c.q.ntaQuestionId).filter((v): v is string => Boolean(v)))
  );
  const candidateYears = Array.from(new Set(validCandidates.map((c) => c.q.examYear)));

  const [existingQuestions, existingPassages] = await Promise.all([
    prisma.question.findMany({
      where: {
        OR: [
          { normalizedHash: { in: candidateHashes } },
          ...(candidateNtaIds.length > 0 ? [{ ntaQuestionId: { in: candidateNtaIds } }] : []),
        ],
      },
      select: { normalizedHash: true, ntaQuestionId: true },
    }),
    prisma.rcPassage.findMany({
      where: { examYear: { in: candidateYears } },
      select: { id: true, examYear: true, passageText: true },
    }),
  ]);

  const seenHashes = new Set(existingQuestions.map((row) => row.normalizedHash));
  const seenNtaIds = new Set(
    existingQuestions.map((row) => row.ntaQuestionId).filter((v): v is string => Boolean(v))
  );

  const passageCache = new Map<string, string>();
  const hashPassage = (year: number, text: string) =>
    crypto.createHash('sha256').update(`${year}::${text.toLowerCase()}`).digest('hex');

  for (const p of existingPassages) {
    passageCache.set(hashPassage(p.examYear, p.passageText.trim()), p.id);
  }

  const newPassages: Array<{
    id: string;
    title: string;
    passageText: string;
    passageType: string;
    lengthCategory: string;
    wordCount: number;
    difficulty: string;
    examYear: number;
    shiftName: string | null;
    sourceType: string;
    sourceReference: string;
    isVerified: boolean;
  }> = [];

  const pendingQuestions: Array<{
    id: string;
    q: ImportedQuestionInput;
    chapter: (typeof chapters)[number];
    normalizedHash: string;
    rcPassageId: string | null;
    finalExplanation: string;
    finalRule: string | null;
    finalHindi: string | null;
    acceptedList: string[];
    vocabItems: Array<{
      word: string;
      category?: string;
      meaningSimple?: string;
      hindiMeaning?: string;
      synonyms?: string[];
      antonyms?: string[];
      exampleSentence?: string;
      memoryTrick?: string;
      testedAs?: string;
    }>;
  }> = [];

  const allVocabWords = new Set<string>();

  for (const { q, chapter, normalizedHash } of validCandidates) {
    if (seenHashes.has(normalizedHash) || (q.ntaQuestionId && seenNtaIds.has(q.ntaQuestionId))) {
      skippedDuplicates += 1;
      continue;
    }
    seenHashes.add(normalizedHash);
    if (q.ntaQuestionId) seenNtaIds.add(q.ntaQuestionId);

    let rcPassageId: string | null = null;
    if (q.passageText && q.passageText.trim().length > 20) {
      const cleanPassage = q.passageText.trim();
      const passageKey = hashPassage(q.examYear, cleanPassage);
      const cachedPassageId = passageCache.get(passageKey);
      if (cachedPassageId) {
        rcPassageId = cachedPassageId;
      } else {
        rcPassageId = crypto.randomUUID();
        const wordCount = cleanPassage.split(/\s+/).length;
        const lengthCategory = wordCount < 180 ? 'SHORT' : wordCount <= 340 ? 'MEDIUM' : 'LONG';
        newPassages.push({
          id: rcPassageId,
          title: q.passageTitle || `CUET ${q.examYear} English Passage`,
          passageText: cleanPassage,
          passageType: q.passageType || 'FACTUAL',
          lengthCategory,
          wordCount,
          difficulty: q.difficulty,
          examYear: q.examYear,
          shiftName: q.shiftName || meta.shiftName || null,
          sourceType: q.sourceType,
          sourceReference: q.sourceReference,
          isVerified: true,
        });
        passageCache.set(passageKey, rcPassageId);
      }
    }

    let finalExplanation = q.explanation;
    let finalRule = q.grammarRuleTested || null;
    let finalHindi = q.hindiHint || null;

    if (!finalExplanation && meta.autoGenerateExplanations !== false) {
      const genInput = {
        questionText: q.questionText,
        optionA: q.optionA,
        optionB: q.optionB,
        optionC: q.optionC,
        optionD: q.optionD,
        correctOption: q.correctOption,
        acceptedOptions: q.acceptedOptions,
        isDropped: q.isDropped,
        chapterTitle: chapter.title,
        chapterSlug: chapter.slug,
        questionType: q.questionType,
        grammarRuleTested: finalRule,
        passageText: q.passageText,
      };
      const generated =
        meta.useLlmForExplanations !== false
          ? await generateSmartExplanation(genInput)
          : generateDeterministicExplanation(genInput);
      finalExplanation = generated.explanation;
      finalRule = finalRule || generated.grammarRuleTested;
      finalHindi = finalHindi || generated.hindiHint;
    }

    const acceptedList =
      q.acceptedOptions && q.acceptedOptions.length > 0
        ? q.acceptedOptions
        : q.isDropped || q.correctOption === 'DROPPED'
          ? []
          : [q.correctOption];

    const vocabItems =
      q.vocabularyWords && q.vocabularyWords.length > 0
        ? q.vocabularyWords
        : extractVocabularyFromPyq({
            chapterSlug: chapter.slug,
            questionText: q.questionText,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            correctOption: q.correctOption,
          });

    for (const v of vocabItems) {
      const w = v.word.trim().toLowerCase();
      if (w) allVocabWords.add(w);
    }

    pendingQuestions.push({
      id: crypto.randomUUID(),
      q,
      chapter,
      normalizedHash,
      rcPassageId,
      finalExplanation: finalExplanation || `Official NTA Answer Key: Option ${q.correctOption}.`,
      finalRule,
      finalHindi,
      acceptedList,
      vocabItems,
    });
  }

  if (newPassages.length > 0) {
    await prisma.rcPassage.createMany({ data: newPassages });
  }

  if (pendingQuestions.length > 0) {
    await prisma.question.createMany({
      data: pendingQuestions.map((item) => ({
        id: item.id,
        ntaQuestionId: item.q.ntaQuestionId || null,
        qNo: item.q.qNo ?? null,
        normalizedHash: item.normalizedHash,
        chapterId: item.chapter.id,
        rcPassageId: item.rcPassageId,
        pyqSourceId: pyqSource.id,
        questionType: item.q.questionType,
        difficulty: item.q.difficulty,
        questionText: item.q.questionText,
        subStatementsJson: item.q.subStatements ? JSON.stringify(item.q.subStatements) : null,
        optionA: item.q.optionA,
        optionB: item.q.optionB,
        optionC: item.q.optionC,
        optionD: item.q.optionD,
        correctOption: item.q.correctOption,
        acceptedOptionsJson: JSON.stringify(item.acceptedList),
        isDropped: Boolean(item.q.isDropped || item.q.correctOption === 'DROPPED'),
        explanation: item.finalExplanation,
        grammarRuleTested: item.finalRule,
        hindiHint: item.finalHindi,
        examYear: item.q.examYear,
        shiftName: item.q.shiftName || meta.shiftName || null,
        sourceType: item.q.sourceType,
        sourceReference: item.q.sourceReference,
        isVerified: true,
        conceptKey:
          item.q.conceptKey || `${item.chapter.slug}:${item.q.questionType.toLowerCase()}`,
      })),
    });
    insertedCount = pendingQuestions.length;
  }

  if (allVocabWords.size > 0) {
    const existingVocabs = await prisma.vocabularyEntry.findMany({
      where: { word: { in: Array.from(allVocabWords) } },
      select: { id: true, word: true },
    });
    const vocabIdByWord = new Map(existingVocabs.map((v) => [v.word, v.id]));
    const newVocabsToCreate = new Map<
      string,
      {
        id: string;
        word: string;
        category: string;
        meaningSimple: string;
        hindiMeaning: string | null;
        synonymsJson: string;
        antonymsJson: string;
        exampleSentence: string;
        contextualUsage: string;
        difficulty: string;
        relatedWordsJson: string;
        memoryTrick: string | null;
        isVerifiedPyq: boolean;
      }
    >();
    const vocabUpdates: Array<Promise<unknown>> = [];
    const seenAppearancePairs = new Set<string>();
    const appearancesToCreate: Array<{
      vocabularyId: string;
      questionId: string;
      examYear: number;
      shiftName: string | null;
      testedAs: string;
      sourceReference: string;
    }> = [];

    for (const item of pendingQuestions) {
      for (const vocab of item.vocabItems) {
        const cleanWord = vocab.word.trim().toLowerCase();
        if (!cleanWord) continue;

        let vocabId = vocabIdByWord.get(cleanWord);
        if (!vocabId) {
          vocabId = crypto.randomUUID();
          vocabIdByWord.set(cleanWord, vocabId);
          newVocabsToCreate.set(cleanWord, {
            id: vocabId,
            word: cleanWord,
            category: vocab.category || 'FREQUENTLY_ASKED',
            meaningSimple:
              vocab.meaningSimple || `Tested in CUET ${item.q.examYear} (${item.q.questionType})`,
            hindiMeaning: vocab.hindiMeaning || null,
            synonymsJson: JSON.stringify(vocab.synonyms || []),
            antonymsJson: JSON.stringify(vocab.antonyms || []),
            exampleSentence: vocab.exampleSentence || item.q.questionText,
            contextualUsage: item.q.questionText,
            difficulty: item.q.difficulty,
            relatedWordsJson: '[]',
            memoryTrick: vocab.memoryTrick || null,
            isVerifiedPyq: true,
          });
        } else if (
          vocab.meaningSimple ||
          vocab.hindiMeaning ||
          (vocab.synonyms && vocab.synonyms.length > 0) ||
          (vocab.antonyms && vocab.antonyms.length > 0) ||
          vocab.exampleSentence ||
          vocab.memoryTrick
        ) {
          vocabUpdates.push(
            prisma.vocabularyEntry.update({
              where: { id: vocabId },
              data: {
                isVerifiedPyq: true,
                ...(vocab.meaningSimple ? { meaningSimple: vocab.meaningSimple } : {}),
                ...(vocab.hindiMeaning ? { hindiMeaning: vocab.hindiMeaning } : {}),
                ...(vocab.synonyms && vocab.synonyms.length > 0
                  ? { synonymsJson: JSON.stringify(vocab.synonyms) }
                  : {}),
                ...(vocab.antonyms && vocab.antonyms.length > 0
                  ? { antonymsJson: JSON.stringify(vocab.antonyms) }
                  : {}),
                ...(vocab.exampleSentence ? { exampleSentence: vocab.exampleSentence } : {}),
                ...(vocab.memoryTrick ? { memoryTrick: vocab.memoryTrick } : {}),
              },
            })
          );
        }

        const pairKey = `${vocabId}::${item.id}`;
        if (!seenAppearancePairs.has(pairKey)) {
          seenAppearancePairs.add(pairKey);
          appearancesToCreate.push({
            vocabularyId: vocabId,
            questionId: item.id,
            examYear: item.q.examYear,
            shiftName: item.q.shiftName || meta.shiftName || null,
            testedAs: vocab.testedAs || 'SYNONYM',
            sourceReference: item.q.sourceReference,
          });
        }
        touchedVocabIds.add(vocabId);
      }
    }

    if (newVocabsToCreate.size > 0) {
      await prisma.vocabularyEntry.createMany({ data: Array.from(newVocabsToCreate.values()) });
    }
    if (vocabUpdates.length > 0) {
      await Promise.all(vocabUpdates);
    }
    if (appearancesToCreate.length > 0) {
      await prisma.vocabularyPyqAppearance.createMany({ data: appearancesToCreate });
    }
  }

  if (touchedVocabIds.size > 0) {
    const vocabIdList = Array.from(touchedVocabIds);
    const allAppearances = await prisma.vocabularyPyqAppearance.findMany({
      where: { vocabularyId: { in: vocabIdList } },
      select: { vocabularyId: true, examYear: true },
    });
    const byVocab = new Map<string, number[]>();
    for (const a of allAppearances) {
      const list = byVocab.get(a.vocabularyId) || [];
      list.push(a.examYear);
      byVocab.set(a.vocabularyId, list);
    }
    for (let i = 0; i < vocabIdList.length; i += 15) {
      const batch = vocabIdList.slice(i, i + 15);
      await Promise.all(
        batch.map((vId) => {
          const years = byVocab.get(vId) || [];
          const uniqueYears = Array.from(new Set(years)).sort((a, b) => a - b);
          return prisma.vocabularyEntry.update({
            where: { id: vId },
            data: {
              isVerifiedPyq: years.length > 0,
              verifiedAppearancesCount: years.length,
              appearedYearsJson: JSON.stringify(uniqueYears),
            },
          });
        })
      );
    }
  }

  if (createdNewSource && insertedCount === 0) {
    await prisma.pyqSource.delete({ where: { id: pyqSource.id } });
  }
  if (insertedCount > 0) {
    invalidateCache('pyq_');
  }

  return {
    insertedCount,
    skippedDuplicates,
    unknownChapters: Array.from(unknownChapters),
    pyqSourceId: pyqSource.id,
  };
}

export async function recalculateVocabularyFrequency(vocabularyId: string): Promise<void> {
  const appearances = await prisma.vocabularyPyqAppearance.findMany({
    where: { vocabularyId },
    select: { examYear: true },
  });
  const uniqueYears = Array.from(new Set(appearances.map((a) => a.examYear))).sort((a, b) => a - b);

  await prisma.vocabularyEntry.update({
    where: { id: vocabularyId },
    data: {
      isVerifiedPyq: appearances.length > 0,
      verifiedAppearancesCount: appearances.length,
      appearedYearsJson: JSON.stringify(uniqueYears),
    },
  });
}

export async function listInboxImportFiles(): Promise<
  Array<{ name: string; sizeBytes: number; extension: string; modifiedAt: string }>
> {
  const files: Array<{ name: string; sizeBytes: number; extension: string; modifiedAt: string }> = [];
  async function walk(dir: string, prefix = '') {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) {
          if (entry.name === 'templates') continue;
          await walk(path.join(dir, entry.name), prefix ? `${prefix}/${entry.name}` : entry.name);
          continue;
        }
        const ext = path.extname(entry.name).toLowerCase();
        if (!['.pdf', '.csv', '.json'].includes(ext)) continue;
        const stat = await fs.stat(path.join(dir, entry.name));
        files.push({
          name: prefix ? `${prefix}/${entry.name}` : entry.name,
          sizeBytes: stat.size,
          extension: ext,
          modifiedAt: stat.mtime.toISOString(),
        });
      }
    } catch {
      // ignore missing dirs
    }
  }
  await walk(env.PYQ_IMPORTS_DIR);
  return files;
}
