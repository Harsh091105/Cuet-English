import { env } from '../config/env.js';

export interface ExplanationInput {
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: 'A' | 'B' | 'C' | 'D' | 'DROPPED';
  acceptedOptions?: string[];
  isDropped?: boolean;
  chapterTitle: string;
  chapterSlug: string;
  questionType: string;
  grammarRuleTested?: string | null;
  passageText?: string | null;
}

const CHAPTER_RULE_EXPLANATIONS: Record<string, { rule: string; tip: string; hindiHint: string }> = {
  'subject-verb-agreement': {
    rule: 'The verb must agree in number and person with the true grammatical subject (not with a nearby object of a preposition like "of the students"). Singular pronouns like each, every, everyone, neither, either take a singular verb.',
    tip: 'Cross out prepositional phrases ("of...", "along with...", "as well as...") to find the real subject before picking is/are or has/have.',
    hindiHint: 'वाक्य के असली कर्ता (subject) के एकवचन या बहुवचन होने के अनुसार ही क्रिया (verb) चुनें।',
  },
  tenses: {
    rule: 'Match the verb tense to the time marker and sequence of actions (finished past markers like "yesterday/ago" take Simple Past; continuing actions with since/for take Perfect Continuous; earlier of two past actions takes Past Perfect).',
    tip: 'Check time adverbs (since, for, yet, ago, by tomorrow) and sequence of clauses before locking the verb form.',
    hindiHint: 'समय सूचक शब्दों (since, for, yesterday आदि) और क्रियाओं के क्रम के आधार पर सही काल (Tense) चुनें।',
  },
  'question-tags': {
    rule: 'A positive statement takes a negative question tag, and a negative statement (including seldom, hardly, scarcely, never) takes a positive question tag, echoing the auxiliary verb and pronoun subject.',
    tip: 'Remember: "I am" -> "aren\'t I?", "Let us" -> "shall we?", "Everyone/Everybody" -> plural pronoun "they" in the tag.',
    hindiHint: 'सकारात्मक वाक्य के साथ नकारात्मक tag और नकारात्मक वाक्य के साथ सकारात्मक tag लगता है।',
  },
  'conditional-sentences': {
    rule: 'First conditional (If + Present, will + V1); Second conditional (If + V2/were, would + V1); Third conditional (If + had + V3, would have + V3).',
    tip: 'Never put "will" or "would" inside the "if"-clause in standard CUET conditionals.',
    hindiHint: 'If वाले भाग में भविष्य के लिए भी will/would नहीं लगता; दोनों भागों का संतुलन देखें।',
  },
  modals: {
    rule: 'Modal auxiliaries (can, could, may, might, must, should, ought to, used to) take the base infinitive V1 and express obligation, ability, permission, probability, or deduction.',
    tip: 'Read the sentence tone carefully: compulsion ("must"), moral duty ("ought to"), polite request ("could/would"), past habit ("used to").',
    hindiHint: 'Modal के तुरंत बाद क्रिया का पहला रूप (V1) आता है; वाक्य के भाव से सही modal चुनें।',
  },
  'active-and-passive-voice': {
    rule: 'Passive voice transforms Subject + Verb + Object into Object + appropriate "be" form + V3 + (by + Subject), strictly preserving the original tense.',
    tip: 'Identify the active tense first (V2 -> was/were + V3; has/have + V3 -> has/have been + V3; is/are + V-ing -> is/are being + V3).',
    hindiHint: 'Active से Passive बनाते समय Tense नहीं बदलता; केवल "be + V3" जुड़ता है।',
  },
  'direct-and-indirect-speech': {
    rule: 'When the reporting verb is in the past ("said"), shift tense one step back, adjust pronouns by speaker/listener context, and convert time/place words (now -> then, today -> that day, here -> there).',
    tip: 'Universal truths do not backshift. Reported questions drop "that" and use Subject + Verb order.',
    hindiHint: 'Indirect Speech में reporting verb भूतकाल में हो तो काल, सर्वनाम और समय वाले शब्द बदलते हैं।',
  },
  'sentence-transformation': {
    rule: 'Preserve the original core meaning while converting sentence polarity (affirmative/negative), sentence mood (assertive/exclamatory/interrogative), or degree of comparison.',
    tip: 'Watch fixed correlative structures: "No sooner...than", "Hardly...when", "Too...to -> So...that".',
    hindiHint: 'वाक्य का मूल अर्थ बदले बिना उसकी संरचना (जैसे Assertive से Exclamatory) बदलें।',
  },
  prepositions: {
    rule: 'Prepositions encode fixed spatial, temporal, and collocational relationships (e.g., prefer X to Y, senior to, abide by, comply with, abstain from).',
    tip: 'Watch for fixed verb-preposition pairs and transitive verbs taking no preposition in active voice (discuss, enter, comprise, await).',
    hindiHint: 'Fixed prepositions और समय/स्थान के सटीक प्रयोग पर ध्यान दें।',
  },
  articles: {
    rule: 'Use "a" before consonant sounds and "an" before vowel sounds (e.g., an hour, a university); use "the" for specific, unique, superlative, or previously introduced nouns.',
    tip: 'Check the spoken first sound of the next word, not merely its first alphabet letter.',
    hindiHint: 'A/An का चुनाव अक्षर से नहीं बल्कि उच्चारण की ध्वनि (स्वर या व्यंजन ध्वनि) से करें।',
  },
  conjunctions: {
    rule: 'Match clause relationship (addition, contrast, reason, concession, condition) and fixed correlative pairs (although...yet, neither...nor, not only...but also, lest...should).',
    tip: 'Never combine "although" with "but" or put "not" inside an "unless" clause.',
    hindiHint: 'दो वाक्यांशों के बीच के संबंध (विरोध, कारण, शर्त) के अनुसार सही संयोजक चुनें।',
  },
  determiners: {
    rule: 'Use "fewer/many" with countable plurals and "less/much" with uncountables; distinguish bare "few/little" (almost none) from "a few/a little" (some).',
    tip: 'Identify whether the following noun is countable plural or uncountable singular.',
    hindiHint: 'Countable संज्ञा के साथ few/many और uncountable के साथ little/much का प्रयोग करें।',
  },
  'confused-words': {
    rule: 'Verify exact English spelling, vowel patterns (e.g., -ible vs -able, ie vs ei, double consonants), or homonym usage in context.',
    tip: 'Break complex words into prefix + root + suffix to confirm exact spelling or meaning.',
    hindiHint: 'शब्द की सही वर्तनी (spelling) और समान ध्वनि वाले शब्दों के अर्थ-भेद की जांच करें।',
  },
  'formal-writing-and-letters': {
    rule: 'Formal correspondence (such as a Letter to the Editor) uses clear, courteous, concise language, formal salutations ("Sir/Madam"), and accurate subscriptions ("Yours sincerely / faithfully" with no apostrophe).',
    tip: 'Never put an apostrophe in "Yours" and avoid casual/slang phrasing in formal letters.',
    hindiHint: 'औपचारिक पत्र में सटीक अभिवादन, संक्षिप्त भाषा और बिना apostrophe के "Yours sincerely/faithfully" लिखें।',
  },
  synonyms: {
    rule: 'Choose the option closest in meaning, register, and positive/negative tone to the target word.',
    tip: 'Decode prefixes/roots and eliminate options with the opposite polarity.',
    hindiHint: 'शब्द के मूल अर्थ और सकारात्मक/नकारात्मक भाव से सबसे नजदीकी समानार्थी चुनें।',
  },
  antonyms: {
    rule: 'Choose the option expressing the clearest direct opposite meaning in the same grammatical role.',
    tip: 'Define the prompt word first and check polarity (+/-) to avoid picking a synonym by mistake.',
    hindiHint: 'मूल शब्द के बिल्कुल विपरीत अर्थ और भाव वाला विकल्प चुनें।',
  },
  'one-word-substitution': {
    rule: 'Match the full descriptive phrase strictly to the single word encoded by its Greek/Latin roots.',
    tip: 'Check root clues: -cide (kill), -phobia (fear), -cracy (rule), -logy (study), omni- (all), phil- (love), mis- (hate).',
    hindiHint: 'दिए गए वाक्यांश के सटीक अर्थ को रूट शब्दों की मदद से एक शब्द में पहचानें।',
  },
  idioms: {
    rule: 'Idioms express an established figurative meaning rather than a literal word-for-word translation.',
    tip: 'Eliminate options that merely echo literal words from the idiom.',
    hindiHint: 'मुहावरे का शाब्दिक अर्थ नहीं बल्कि उसका लाक्षणिक/छिपा अर्थ चुनें।',
  },
  'idiomatic-phrases': {
    rule: 'Foreign phrases (Latin/French) and idiomatic expressions carry fixed conventional meanings established in academic and literary English.',
    tip: 'Test the chosen meaning directly inside the sentence context to verify natural sense.',
    hindiHint: 'विदेशी या पारंपरिक वाक्यांशों का प्रचलित मानक अर्थ संदर्भ में जांचें।',
  },
  'phrasal-verbs': {
    rule: 'A phrasal verb combines a verb with a particle (up, off, out, into, over) to form an idiomatic meaning distinct from the standalone verb.',
    tip: 'Verify both meaning and prepositional fit inside the sentence.',
    hindiHint: 'मुख्य क्रिया के साथ जुड़े शब्द (particle) से बनने वाले विशेष अर्थ पर ध्यान दें।',
  },
  'figures-of-speech': {
    rule: 'Simile uses like/as; Metaphor equates directly; Personification gives human traits to non-human things; Alliteration repeats initial consonant sounds; Hyperbole exaggerates; Oxymoron pairs adjacent opposites; Onomatopoeia imitates sounds.',
    tip: 'Inspect the exact structural cue (like/as, human verb, opposite pair, sound echo) in the quoted line.',
    hindiHint: 'वाक्य में प्रयुक्त मुख्य अलंकार की पहचान (like/as, मानवीकरण, विरोधाभास, ध्वनि) से उत्तर चुनें।',
  },
};

function tryReconstructRearrangement(questionText: string, chosenText: string): string | null {
  // Extract segments labelled A. / (A) / P. / (P) etc.
  const segmentRegex = /(?:^|\n)\s*\(?([A-EP-S1-5])\)?[.)\s:\-]+\s*([^\n]+)/g;
  const segments = new Map<string, string>();
  let match: RegExpExecArray | null;
  while ((match = segmentRegex.exec(questionText)) !== null) {
    segments.set(match[1].toUpperCase(), match[2].trim());
  }
  if (segments.size < 3) return null;

  // Extract order from option text like "D, A, C, B" or "(B), (A), (D), (C)" or "BDAC"
  const letters = chosenText.toUpperCase().match(/\b[A-EP-S1-5]\b/g) ||
    (chosenText.toUpperCase().replace(/[^A-EP-S1-5]/g, '').length === segments.size
      ? chosenText.toUpperCase().replace(/[^A-EP-S1-5]/g, '').split('')
      : null);

  if (!letters || letters.length < 3) return null;
  const reconstructed = letters.map((k) => segments.get(k)).filter(Boolean);
  if (reconstructed.length < 3) return null;

  return `${letters.join(' → ')}\nReconstructed flow: "${reconstructed.join(' ')}"`;
}

export function generateDeterministicExplanation(input: ExplanationInput): {
  explanation: string;
  grammarRuleTested: string;
  hindiHint: string;
} {
  if (input.isDropped || input.correctOption === 'DROPPED') {
    return {
      explanation:
        'Official NTA Status: This question was marked as DROPPED in the official NTA CUET Final Answer Key (no single valid option key). In official NTA evaluation, full marks are awarded for dropped questions.',
      grammarRuleTested: `${input.chapterTitle} (NTA Dropped Item)`,
      hindiHint: '',
    };
  }

  const optionMap: Record<'A' | 'B' | 'C' | 'D', string> = {
    A: input.optionA,
    B: input.optionB,
    C: input.optionC,
    D: input.optionD,
  };
  const accepted =
    input.acceptedOptions && input.acceptedOptions.length > 0
      ? input.acceptedOptions
      : [input.correctOption];
  const primaryText = optionMap[input.correctOption];
  const answerLabel =
    accepted.length > 1
      ? `Official Accepted Keys: Options ${accepted.join(' & ')} (${accepted
          .map((k) => `${k}: "${optionMap[k as 'A' | 'B' | 'C' | 'D']}"`)
          .join(' | ')})`
      : `Official Answer: Option ${input.correctOption} ("${primaryText}").`;

  // Special enhancement for Rearrangement / Para Jumbles
  if (
    input.chapterSlug === 'sentence-rearrangement' ||
    input.chapterSlug === 'para-jumbles'
  ) {
    const flow = tryReconstructRearrangement(input.questionText, primaryText);
    if (flow) {
      return {
        explanation: `${answerLabel}\n\nOrdered Sequence: ${flow}\n\nStrategy: Lock the opening independent subject/topic segment first, then link mandatory verb-object, pronoun, and connector pairs.`,
        grammarRuleTested: input.grammarRuleTested || input.chapterTitle,
        hindiHint: '',
      };
    }
  }

  // Reading Comprehension explanation
  if (input.chapterSlug === 'reading-comprehension' || input.passageText) {
    return {
      explanation: `${answerLabel}\n\nComprehension Verification: Option ${input.correctOption} aligns directly with the stated evidence and tone in the passage, whereas the remaining distractors distort scope, contradict passage facts, or introduce unsupported assumptions.`,
      grammarRuleTested: input.grammarRuleTested || 'Reading Comprehension Evidence & Inference',
      hindiHint: '',
    };
  }

  const preset =
    CHAPTER_RULE_EXPLANATIONS[input.chapterSlug] ||
    (input.chapterSlug.includes('simile') ||
    input.chapterSlug.includes('metaphor') ||
    input.chapterSlug.includes('personification') ||
    input.chapterSlug.includes('alliteration') ||
    input.chapterSlug.includes('hyperbole') ||
    input.chapterSlug.includes('oxymoron') ||
    input.chapterSlug.includes('onomatopoeia')
      ? CHAPTER_RULE_EXPLANATIONS['figures-of-speech']
      : undefined);

  if (preset) {
    return {
      explanation: [answerLabel, `Concept (${input.chapterTitle}): ${preset.rule}`, `Exam Tip: ${preset.tip}`].join(
        '\n\n'
      ),
      grammarRuleTested: input.grammarRuleTested || input.chapterTitle,
      hindiHint: '',
    };
  }

  return {
    explanation: [
      answerLabel,
      `Concept (${input.chapterTitle}): According to standard CUET UG English (${input.questionType.replace(/_/g, ' ').toLowerCase()}) rules, Option ${input.correctOption} satisfies both the grammatical structure and contextual meaning required by the question stem.`,
    ].join('\n\n'),
    grammarRuleTested: input.grammarRuleTested || input.chapterTitle,
    hindiHint: '',
  };
}

export async function generateSmartExplanation(input: ExplanationInput): Promise<{
  explanation: string;
  grammarRuleTested: string;
  hindiHint: string;
  usedLlm: boolean;
}> {
  const fallback = generateDeterministicExplanation(input);
  if (input.isDropped) return { ...fallback, usedLlm: false };

  if (env.GEMINI_API_KEY) {
    try {
      const prompt = [
        'You are an expert CUET UG English teacher helping a Class 12 student aiming for SRCC.',
        'The question and official NTA answer key below are FIXED facts — do NOT alter or question them.',
        `Topic: ${input.chapterTitle} (${input.questionType})`,
        input.passageText ? `Passage excerpt: ${input.passageText.slice(0, 1200)}` : '',
        `Question: ${input.questionText}`,
        `A) ${input.optionA}`,
        `B) ${input.optionB}`,
        `C) ${input.optionC}`,
        `D) ${input.optionD}`,
        `Official Correct Option: ${input.correctOption}`,
        'Write a crisp, student-friendly English explanation (3-5 sentences) teaching the exact grammar rule / vocabulary meaning / comprehension logic, why the correct option works, and why key distractors are wrong. Return JSON with keys: explanation, grammarRuleTested.',
      ]
        .filter(Boolean)
        .join('\n');

      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
          }),
        }
      );

      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<typeof fallback>;
          if (parsed.explanation) {
            return {
              explanation: parsed.explanation,
              grammarRuleTested: parsed.grammarRuleTested || fallback.grammarRuleTested,
              hindiHint: parsed.hindiHint || fallback.hindiHint,
              usedLlm: true,
            };
          }
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  if (env.OPENAI_API_KEY) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.OPENAI_MODEL,
          response_format: { type: 'json_object' },
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You are a CUET UG English teacher. Explain why the official NTA answer option is correct in simple English. Reply in JSON with keys: explanation, grammarRuleTested.',
            },
            {
              role: 'user',
              content: `Topic: ${input.chapterTitle}\nQuestion: ${input.questionText}\nA) ${input.optionA}\nB) ${input.optionB}\nC) ${input.optionC}\nD) ${input.optionD}\nOfficial Correct Answer: ${input.correctOption}`,
            },
          ],
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const raw = data.choices?.[0]?.message?.content;
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<typeof fallback>;
          if (parsed.explanation) {
            return {
              explanation: parsed.explanation,
              grammarRuleTested: parsed.grammarRuleTested || fallback.grammarRuleTested,
              hindiHint: parsed.hindiHint || fallback.hindiHint,
              usedLlm: true,
            };
          }
        }
      }
    } catch {
      // Fall back cleanly
    }
  }

  return { ...fallback, usedLlm: false };
}
