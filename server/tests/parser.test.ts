import { describe, expect, it } from 'vitest';
import {
  classifyChapterAndType,
  parseCsvQuestions,
  parseJsonQuestions,
  parseNtaAnswerKeyText,
} from '../src/services/pyqParser.js';

describe('NTA PYQ Parser Utilities', () => {
  it('parses NTA Final Answer Key rows by QuestionID and Q.No', () => {
    const rawKeyText = [
      '101 2648391021 2',
      '101 2648391022 2648394088',
      'Q.3 B',
      '4. 1',
    ].join('\n');

    const map = parseNtaAnswerKeyText(rawKeyText);
    expect(map['2648391021']).toBe('2');
    expect(map['2648391022']).toBe('2648394088');
    expect(map['QNO:3']).toBe('B');
    expect(map['QNO:4']).toBe('A');
  });

  it('auto-classifies CUET English question types accurately', () => {
    expect(classifyChapterAndType('Choose the word closest in meaning (synonym) to ABUNDANT')).toEqual({
      chapterSlug: 'synonyms',
      questionType: 'SYNONYM',
    });
    expect(classifyChapterAndType('Identify the figure of speech: "Deafening silence"')).toEqual({
      chapterSlug: 'figures-of-speech',
      questionType: 'FIGURE_OF_SPEECH',
    });
    expect(classifyChapterAndType('Rearrange the following parts (P)(Q)(R)(S) into a sentence')).toEqual({
      chapterSlug: 'sentence-rearrangement',
      questionType: 'SENTENCE_REARRANGEMENT',
    });
  });

  it('validates and parses CSV and JSON official PYQ templates', () => {
    const csv = [
      'ntaQuestionId,examYear,shiftName,sourceType,sourceReference,chapterSlug,questionType,difficulty,questionText,subStatements,optionA,optionB,optionC,optionD,correctOption,explanation',
      'NTA-101,2024,Shift 1,OFFICIAL_PYQ,NTA 2024 PDF,tenses,FILL_IN_BLANK,CUET_LEVEL,"She ____ here since 2020.","","lives","is living","has been living","lived",C,""',
    ].join('\n');

    const csvRes = parseCsvQuestions(csv);
    expect(csvRes.errors).toHaveLength(0);
    expect(csvRes.parsed).toHaveLength(1);
    expect(csvRes.parsed[0].correctOption).toBe('C');

    const jsonRes = parseJsonQuestions({
      examYear: 2024,
      sourceType: 'OFFICIAL_PYQ',
      sourceReference: 'NTA 2024 Official Paper',
      questions: [
        {
          questionText: 'Choose the antonym of SCARCE.',
          optionA: 'Rare',
          optionB: 'Abundant',
          optionC: 'Meagre',
          optionD: 'Sparse',
          correctOption: 'B',
        },
      ],
    });
    expect(jsonRes.errors).toHaveLength(0);
    expect(jsonRes.parsed[0].chapterSlug).toBe('antonyms');

    // Verify uploaded CUET shift-paper format (multi-answer & dropped support)
    const shiftRes = parseJsonQuestions({
      year: 2025,
      dateAndShift: '13 May Shift 1',
      totalQuestions: 2,
      questions: [
        {
          qNo: 1,
          question: 'Identify the correct idiom meaning.',
          options: ['Opt 1', 'Opt 2', 'Opt 3', 'Opt 4'],
          answer: [1, 4],
        },
        {
          qNo: 2,
          question: 'Dropped question example.',
          options: ['A', 'B', 'C', 'D'],
          answer: [],
        },
      ],
    });
    expect(shiftRes.errors).toHaveLength(0);
    expect(shiftRes.parsed[0].acceptedOptions).toEqual(['A', 'D']);
    expect(shiftRes.parsed[0].chapterSlug).toBe('idioms');
    expect(shiftRes.parsed[1].isDropped).toBe(true);
    expect(shiftRes.parsed[1].correctOption).toBe('DROPPED');
  });
});
