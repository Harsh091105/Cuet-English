export interface ChapterRule {
  title: string;
  rule: string;
  exceptions?: string;
  examples: string[];
}

export interface CommonMistakeItem {
  wrong: string;
  right: string;
  reason: string;
}

export interface ChapterSeedInput {
  slug: string;
  orderIndex: number;
  title: string;
  sectionPart:
    | 'PART_A_CORE_GRAMMAR'
    | 'PART_B_PARTS_OF_SPEECH'
    | 'PART_C_ADVANCED_GRAMMAR'
    | 'PART_D_LITERARY_DEVICES'
    | 'VOCABULARY'
    | 'READING_COMPREHENSION';
  category: 'GRAMMAR' | 'VOCABULARY' | 'READING_COMPREHENSION';
  isOfficialCoreSyllabus: boolean;
  syllabusTag: string;
  summary: string;
  conceptsMarkdown: string;
  rules: ChapterRule[];
  commonMistakes: CommonMistakeItem[];
  cuetPatternNotes: string;
}

export const ENGLISH_CHAPTERS: ChapterSeedInput[] = [
  // =========================================================
  // PART A — CORE GRAMMAR (1 - 14)
  // =========================================================
  {
    slug: 'subject-verb-agreement',
    orderIndex: 1,
    title: 'Subject-Verb Agreement',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Error Detection & Choosing Correct Word)',
    summary: 'Matching verb number and person strictly with the true grammatical subject across compound subjects, prepositional modifiers, and indefinite pronouns.',
    conceptsMarkdown:
      'Subject-Verb Agreement (Concord) requires a finite verb to agree in number (singular/plural) and person with its real subject—not with nouns trapped inside intervening phrases like "of the students" or "along with his friends". Mastering concord immediately unlocks Error Detection, Sentence Improvement, and Fill-in-the-Blank items.',
    rules: [
      {
        title: 'Each / Every / Everyone / Neither / Either',
        rule: 'Distributive and singular indefinite pronouns (each, every, everyone, somebody, nobody, either, neither) always take a singular verb, even when followed by "of + plural noun".',
        exceptions: 'When a plural subject precedes "each" ("The students each have a book"), the verb agrees with the plural subject.',
        examples: [
          'Each of the students has submitted the assignment on time.',
          'Neither of the two proposals seems practical.',
        ],
      },
      {
        title: 'Additive Connectors (as well as, along with, together with, besides)',
        rule: 'When two subjects are joined by "as well as", "along with", "together with", or "in addition to", the verb agrees with the FIRST subject.',
        examples: [
          'The Principal, along with the teachers, is attending the seminar.',
          'My friends, as well as my brother, were excited.',
        ],
      },
      {
        title: 'Correlative Pairs (Neither...nor / Either...or / Not only...but also)',
        rule: 'The verb agrees with the subject CLOSEST (nearest) to the verb.',
        examples: [
          'Neither the players nor the coach was satisfied.',
          'Either the captain or his teammates are responsible.',
        ],
      },
      {
        title: 'A number of vs. The number of',
        rule: '"A number of + plural noun" takes a PLURAL verb (meaning "many"); "The number of + plural noun" takes a SINGULAR verb (referring to the count itself).',
        examples: [
          'A number of candidates have applied for SRCC.',
          'The number of applicants has increased this year.',
        ],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Each of the students have submitted their assignments.',
        right: 'Each of the students has submitted his or her assignment.',
        reason: '"Each" is singular; "of the students" is only a prepositional modifier.',
      },
      {
        wrong: 'One of my friend live in Delhi.',
        right: 'One of my friends lives in Delhi.',
        reason: 'Pattern is "One of + plural noun + singular verb".',
      },
    ],
    cuetPatternNotes: 'Frequently appears in 4-segment Error Spotting, Sentence Correction, and Fill-in-the-Blanks.',
  },
  {
    slug: 'tenses',
    orderIndex: 2,
    title: 'Tenses',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Error Detection & Cloze)',
    summary: 'Time-reference accuracy across Present, Past, and Future aspects, time markers (since/for), and sequence of tenses.',
    conceptsMarkdown:
      'Tenses express both the time of an action and its aspect (simple, continuous, perfect, perfect continuous). In competitive English, tense errors mostly arise from clashing time markers ("yesterday" paired with Present Perfect) or wrong past action sequencing.',
    rules: [
      {
        title: 'Finished Past Time Marker -> Simple Past (V2)',
        rule: 'Words denoting a definite finished past moment (yesterday, ago, last week, in 2022) require Simple Past, NOT Present Perfect.',
        examples: ['I visited North Campus last week. (Not: have visited)'],
      },
      {
        title: 'Since vs. For with Perfect Continuous / Perfect',
        rule: 'Use "since" for a starting point (since 2020, since Monday) and "for" for a duration (for two hours, for three years) with Present/Past Perfect Continuous.',
        exceptions: 'Stative verbs (know, own, believe, love) use Perfect instead of Perfect Continuous ("I have known her for five years").',
        examples: ['She has been preparing for CUET since January.'],
      },
      {
        title: 'Two Past Actions (Earlier vs. Later)',
        rule: 'When two actions happened in the past, the earlier action takes Past Perfect (had + V3) and the later action takes Simple Past (V2).',
        examples: ['The train had already left before we reached the station.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'I am living in Delhi since 2019.',
        right: 'I have been living in Delhi since 2019.',
        reason: 'Actions starting in the past and continuing to the present require Perfect Continuous, not Present Continuous.',
      },
      {
        wrong: 'It is high time we start studying.',
        right: 'It is high time we started studying.',
        reason: '"It is high time / It is time + subject" takes Simple Past (V2).',
      },
    ],
    cuetPatternNotes: 'Tested via time-marker blanks, Cloze passages, and sequence-of-tense sentence corrections.',
  },
  {
    slug: 'question-tags',
    orderIndex: 3,
    title: 'Question Tags',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Grammar for Error Detection & Sentence Improvement',
    summary: 'Short confirmatory mini-questions added at the end of declarative or imperative statements.',
    conceptsMarkdown:
      'A question tag mirrors the auxiliary verb and pronoun subject of the main clause while reversing polarity (positive statement -> negative tag; negative statement -> positive tag).',
    rules: [
      {
        title: 'Polarity Reversal & Negative Words',
        rule: 'Words like seldom, hardly, scarcely, barely, rarely, little, and few make the clause negative in sense, so they require a POSITIVE question tag.',
        examples: ['He seldom misses practice, does he?', 'Little progress has been made, has it?'],
      },
      {
        title: 'Special Tag Forms',
        rule: '"I am" -> "aren\'t I?"; "Let us / Let\'s" -> "shall we?"; Imperatives -> "will you? / won\'t you?"; "Everyone / Somebody" -> plural pronoun "they".',
        examples: ['I am right, aren\'t I?', "Let's revise vocabulary, shall we?"],
      },
    ],
    commonMistakes: [
      {
        wrong: "She hardly ever arrives late, doesn't she?",
        right: 'She hardly ever arrives late, does she?',
        reason: '"Hardly" already carries a negative meaning, so the tag must be positive.',
      },
    ],
    cuetPatternNotes: 'Classic high-scoring rule in Sentence Improvement and Match-the-Following grammar items.',
  },
  {
    slug: 'conditional-sentences',
    orderIndex: 4,
    title: 'Conditional Sentences',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Error Spotting & Choosing Correct Word)',
    summary: 'Zero, First, Second, Third, and Mixed conditionals plus inverted "Had I..." / "Were I..." clauses.',
    conceptsMarkdown:
      'Conditionals connect a condition ("if"-clause) with a result (main clause). CUET frequently tests whether you keep future "will/would" out of the if-clause and balance verb forms accurately.',
    rules: [
      {
        title: 'First Conditional (Real Future)',
        rule: 'If + Simple Present -> will/can/may + V1.',
        examples: ['If you practise regularly, you will cross 95%.'],
      },
      {
        title: 'Second Conditional (Hypothetical Present)',
        rule: 'If + Simple Past / "were" (for all subjects) -> would/could + V1.',
        examples: ['If I were the coordinator, I would schedule daily mocks.'],
      },
      {
        title: 'Third Conditional (Unreal Past)',
        rule: 'If + Past Perfect (had + V3) -> would have + V3. Also supports inversion: "Had + S + V3".',
        examples: ['Had she checked the negative marking, she would have avoided guesswork.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'If he would have worked hard, he would pass.',
        right: 'If he had worked hard, he would have passed.',
        reason: 'Third conditional requires "had + V3" in the if-clause, never "would have".',
      },
    ],
    cuetPatternNotes: 'Appears heavily in Error Detection and Fill-in-the-Blanks.',
  },
  {
    slug: 'modals',
    orderIndex: 5,
    title: 'Modals',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Contextual Choosing Correct Word)',
    summary: 'Expressing ability, permission, obligation, probability, necessity, and past habits using modal auxiliaries.',
    conceptsMarkdown:
      'Modal verbs (can, could, may, might, must, shall, should, will, would, ought to, need, dare, used to) modify the mood of the main verb and never take "-s", "-ed", or "-ing".',
    rules: [
      {
        title: 'Modal + Bare Infinitive (V1)',
        rule: 'Pure modals are followed immediately by the base verb V1 (without "to"). Only "ought" and "used" take "to + V1".',
        examples: ['Candidates must carry their admit card.', 'You ought to respect the deadline.'],
      },
      {
        title: 'Lest ... should',
        rule: 'The conjunction "lest" (meaning "for fear that") is always followed by "should + V1" (or subjunctive V1) and never takes "not".',
        examples: ['Walk carefully lest you should slip.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'You must to complete the mock today.',
        right: 'You must complete the mock today.',
        reason: '"Must" never takes "to" before the main verb.',
      },
    ],
    cuetPatternNotes: 'Common in Cloze tests and Fill-in-the-Blanks testing tone/nuance.',
  },
  {
    slug: 'causative-verbs',
    orderIndex: 6,
    title: 'Causative Verbs',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Grammar for Sentence Correction',
    summary: 'Using make, have, get, and let when one person causes another person or agent to perform an action.',
    conceptsMarkdown:
      'Causative verbs show that the subject arranges or compels an action rather than doing it directly.',
    rules: [
      {
        title: 'Make / Let + Object + Bare V1',
        rule: 'In active voice, "make" and "let" take bare V1 (without "to"). In passive voice, "be made" takes "to + V1".',
        examples: ['The mentor made us revise the rules.', 'We were made to revise the rules.'],
      },
      {
        title: 'Have vs. Get',
        rule: 'Active agent: "have + person + V1" vs. "get + person + to V1". Passive thing: "have/get + object + V3".',
        examples: ['She got her notes bound yesterday.', 'She got the tutor to explain narration.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'He made me to rewrite the essay.',
        right: 'He made me rewrite the essay.',
        reason: 'Active "make" takes a bare infinitive (no "to").',
      },
    ],
    cuetPatternNotes: 'Useful for spotting subtle infinitive/participle errors in Sentence Improvement.',
  },
  {
    slug: 'active-and-passive-voice',
    orderIndex: 7,
    title: 'Active and Passive Voice',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Transformation & Error Detection)',
    summary: 'Converting sentences between active and passive voice across all tenses, modals, and imperatives without shifting tense.',
    conceptsMarkdown:
      'In Active Voice, the subject performs the action; in Passive Voice, the receiver becomes the grammatical subject using the exact matching tense of "be + V3".',
    rules: [
      {
        title: 'Tense Preservation Rule',
        rule: 'Never change tense when changing voice: Simple Present -> is/am/are + V3; Present Continuous -> is/am/are being + V3; Simple Past -> was/were + V3; Perfect -> has/have/had been + V3.',
        examples: ['Active: NTA released the key. -> Passive: The key was released by NTA.'],
      },
      {
        title: 'Fixed Prepositions instead of "by"',
        rule: 'Certain verbs take fixed prepositions in passive voice: known to, surprised at, annoyed with/at, contained in, satisfied with.',
        examples: ['She is known to all students. (Not: known by)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'The question paper was being solve by students.',
        right: 'The question paper was being solved by students.',
        reason: 'Passive always requires past participle V3 ("solved"), never V1.',
      },
    ],
    cuetPatternNotes: 'Tested both directly as voice conversion and inside passive-preposition error detection.',
  },
  {
    slug: 'direct-and-indirect-speech',
    orderIndex: 8,
    title: 'Direct and Indirect Speech / Narration',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Transformation & Reporting)',
    summary: 'Converting direct quoted speech into reported speech with accurate tense backshift, pronouns, and time-place markers.',
    conceptsMarkdown:
      'Narration converts exact spoken words into reported statements, questions, commands, or exclamations while keeping meaning intact.',
    rules: [
      {
        title: 'Backshift Rule & Exceptions',
        rule: 'Past reporting verbs ("said", "told") backshift present tenses to past and simple past to past perfect. Universal truths, habitual facts, and present reporting verbs ("says") do NOT backshift.',
        examples: ['The teacher said that the earth revolves around the sun.'],
      },
      {
        title: 'Interrogative Reporting Order',
        rule: 'Reported questions remove "that", use "if/whether" (for yes/no) or the wh-word, and restore Subject + Verb order (not Verb + Subject).',
        examples: ['He asked me where I was going. (Not: where was I going)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'She asked me that what my target score was.',
        right: 'She asked me what my target score was.',
        reason: 'Never place "that" before a wh-word or "if/whether" in reported questions.',
      },
    ],
    cuetPatternNotes: 'Regular CUET verbal ability question type; eliminate options failing time-word or word-order shifts.',
  },
  {
    slug: 'different-types-of-sentences',
    orderIndex: 9,
    title: 'Different Types of Sentences',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Sentence Structure',
    summary: 'Declarative, Interrogative, Imperative, Exclamatory, plus Simple, Compound, and Complex structural classifications.',
    conceptsMarkdown:
      'Understanding sentence purpose (declarative/interrogative/imperative/exclamatory) and clause structure (simple/compound/complex) underpins punctuation, transformation, and para-jumble fluency.',
    rules: [
      {
        title: 'Simple vs. Compound vs. Complex',
        rule: 'Simple = 1 independent clause; Compound = 2+ independent clauses joined by FANBOYS (for, and, nor, but, or, yet, so); Complex = 1 independent + 1+ dependent clauses.',
        examples: ['Although it rained, the match continued. (Complex)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Although she studied hard, but she felt nervous.',
        right: 'Although she studied hard, she felt nervous.',
        reason: 'Never combine "although/though" with "but" in the same sentence.',
      },
    ],
    cuetPatternNotes: 'Essential background for Transformation, Clauses, and Punctuation.',
  },
  {
    slug: 'sentence-transformation',
    orderIndex: 10,
    title: 'Sentence Transformation',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Equivalent Structure & Degree Shifts)',
    summary: 'Rewriting sentences between affirmative/negative, degrees of comparison, too...to / so...that, and active/passive without changing meaning.',
    conceptsMarkdown:
      'Transformation tests grammatical agility—knowing how to swap structures like "No sooner...than", "Hardly...when", "Too...to", and degrees of comparison cleanly.',
    rules: [
      {
        title: 'No sooner ... than / Hardly ... when',
        rule: '"No sooner" ALWAYS pairs with "than" (and uses inverted past verb: No sooner did/had...). "Hardly / Scarcely" ALWAYS pairs with "when".',
        examples: ['No sooner did the bell ring than the students entered.'],
      },
      {
        title: 'Too ... to -> So ... that ... cannot/could not',
        rule: 'Convert "too + adj + to + V1" into "so + adj + that + subject + cannot/could not + V1".',
        examples: ['The passage is too dense to skim -> The passage is so dense that one cannot skim it.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'No sooner had he arrived when the test began.',
        right: 'No sooner had he arrived than the test began.',
        reason: '"No sooner" strictly pairs with "than", not "when" or "then".',
      },
    ],
    cuetPatternNotes: 'High-yield pattern in sentence improvement and equivalent-meaning items.',
  },
  {
    slug: 'sentence-correction',
    orderIndex: 11,
    title: 'Sentence Correction',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Grammar Accuracy)',
    summary: 'Choosing the grammatically flawless full sentence among four subtle variations.',
    conceptsMarkdown:
      'Sentence Correction checks multiple grammar dimensions simultaneously: parallelism, modifiers, pronoun reference, tense consistency, and idiomatic prepositions.',
    rules: [
      {
        title: 'Parallelism Check',
        rule: 'Items in a list or comparison joined by "and", "or", "both...and", "not only...but also" must share the same grammatical form.',
        examples: ['She enjoys reading essays, solving mocks, and revising vocabulary.'],
      },
      {
        title: 'Avoid Dangling Modifiers',
        rule: 'An opening participial phrase must modify the subject immediately following the comma.',
        examples: ['Walking into the exam hall, I checked my roll number.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Walking down the street, a stray dog bit him.',
        right: 'While he was walking down the street, a stray dog bit him.',
        reason: 'The dangling participle implied the dog was walking down the street as the subject.',
      },
    ],
    cuetPatternNotes: 'Combines modifier, parallel structure, and tense clues in CUET Verbal Ability.',
  },
  {
    slug: 'error-detection',
    orderIndex: 12,
    title: 'Error Detection',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Spotting the Erroneous Segment)',
    summary: 'Pinpointing which segment (a, b, c, or d) of a sentence contains a grammatical, structural, or usage flaw.',
    conceptsMarkdown:
      'Error Detection requires a systematic 5-point scan: (1) Subject-Verb Concord, (2) Tense & Conditionals, (3) Pronoun Case & Agreement, (4) Articles/Prepositions/Redundancy, (5) Parallelism & Modifiers.',
    rules: [
      {
        title: 'Eliminate Common Redundancies',
        rule: 'Watch for double comparatives ("more better"), double negatives ("scarcely...not"), and redundant words ("return back", "cousin brother", "final conclusion", "revert back").',
        examples: ['Please return the library book tomorrow. (Not: return back)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Suppose if you miss the deadline, what happens?',
        right: 'Suppose you miss the deadline, what happens?',
        reason: '"Suppose" and "if" cannot be used together.',
      },
    ],
    cuetPatternNotes: 'Look at your screenshot (Q47): CUET frequently presents a sentence split into a/b/c/d segments.',
  },
  {
    slug: 'sentence-improvement',
    orderIndex: 13,
    title: 'Sentence Improvement',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Phrase Replacement)',
    summary: 'Replacing an underlined phrase with the clearest, most idiomatic, and grammatically accurate alternative (or "No improvement").',
    conceptsMarkdown:
      'Sentence Improvement tests precision—fixing subtle tense, preposition, comparison ("that of" / "those of"), and conciseness issues in an underlined span.',
    rules: [
      {
        title: 'Fair Comparisons ("that of" / "those of")',
        rule: 'Compare like with like: compare climate to climate ("The climate of Shimla is cooler than that of Delhi"), not climate to city.',
        examples: ['The population of Tokyo is greater than that of London.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'The streets of Delhi are wider than Mumbai.',
        right: 'The streets of Delhi are wider than those of Mumbai.',
        reason: 'Plural "streets" requires "those of" when comparing with streets of another city.',
      },
    ],
    cuetPatternNotes: 'Always verify that your replacement fits seamlessly into the un-underlined words.',
  },
  {
    slug: 'fill-in-the-blanks',
    orderIndex: 14,
    title: 'Fill in the Blanks',
    sectionPart: 'PART_A_CORE_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Choosing the Correct Word / Cloze',
    summary: 'Selecting the single word, preposition, phrasal verb, or connector that satisfies both grammar and sentence logic.',
    conceptsMarkdown:
      'Directly corresponds to "Choosing the correct word" in the official CUET English 101 syllabus. Requires reading for tone/contrast signals ("however", "despite", "although") and checking collocations.',
    rules: [
      {
        title: 'Grammar Filter Before Meaning Filter',
        rule: 'First determine the needed part of speech (noun/verb/adj/adv) and required preposition after the blank, then match meaning and tone.',
        examples: ['Despite his ____ preparation, he stayed calm. (rigorous / meticulous)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Picking a synonym with the wrong preposition compatibility.',
        right: 'Always read the word immediately before and after the blank (e.g., "abstain ___" -> from).',
        reason: 'Collocation and fixed prepositions eliminate 2–3 choices instantly.',
      },
    ],
    cuetPatternNotes: 'One of the highest-weightage non-RC sections in CUET English.',
  },

  // =========================================================
  // PART B — PARTS OF SPEECH (15 - 23)
  // =========================================================
  {
    slug: 'noun',
    orderIndex: 15,
    title: 'Noun',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Parts of Speech (Error Detection & Concord)',
    summary: 'Countable vs. uncountable nouns, collective nouns, compound plurals, and apostrophe/possessive rules.',
    conceptsMarkdown:
      'Noun errors are hidden traps in CUET: uncountable nouns treated as plurals (luggage, furniture, advice, information) or nouns ending in "-s" that are actually singular (news, mathematics, physics, innings).',
    rules: [
      {
        title: 'Uncountable Nouns Never Take "-s" or "a/an"',
        rule: 'Advice, information, furniture, luggage, baggage, scenery, poetry, machinery, and stationery remain singular; use "a piece of..." to count them.',
        examples: ['She gave me two pieces of useful advice.'],
      },
      {
        title: 'Always-Plural Nouns (Pair Nouns)',
        rule: 'Scissors, spectacles, trousers, binoculars, premises, and surroundings take plural verbs unless preceded by "a pair of".',
        examples: ['These scissors are sharp.', 'A pair of scissors is on the desk.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'He packed all his luggages.',
        right: 'He packed all his luggage.',
        reason: '"Luggage" is uncountable in English.',
      },
    ],
    cuetPatternNotes: 'Frequently tested via uncountable nouns and possessive apostrophe rules.',
  },
  {
    slug: 'pronoun',
    orderIndex: 16,
    title: 'Pronoun',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Parts of Speech (Case, Order & Relative Pronouns)',
    summary: 'Personal, reflexive, relative (who/whom/which/that), indefinite, and reciprocal pronouns (each other vs. one another).',
    conceptsMarkdown:
      'Pronoun questions test pronoun-antecedent agreement, subject vs. object case ("between you and me"), and relative pronoun choice ("who" for people subject, "whom" for people object, "that" after superlatives/all/only).',
    rules: [
      {
        title: 'Order of Personal Pronouns (2-3-1 vs. 1-2-3)',
        rule: 'For normal positive statements, order singular pronouns 2nd-3rd-1st ("You, he and I"). When admitting guilt/mistake or using plural pronouns, order 1st-2nd-3rd ("I, you and he" / "We, you and they").',
        examples: ['You, she and I will revise together.', 'I, you and he must apologize for the delay.'],
      },
      {
        title: 'Prepositions Take Objective Case',
        rule: 'Words like between, except, besides, let, and like take object pronouns (me, him, her, us, them).',
        examples: ['Between you and me, this rule is easy.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Between you and I, the exam was tough.',
        right: 'Between you and me, the exam was tough.',
        reason: '"Between" is a preposition and takes objective case "me".',
      },
    ],
    cuetPatternNotes: 'Common in Error Spotting ("one\'s" vs "his", "each other" vs "one another", who vs whom).',
  },
  {
    slug: 'articles',
    orderIndex: 17,
    title: 'Articles',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Fill in the Blanks & Error Detection)',
    summary: 'Definite ("the"), Indefinite ("a", "an" by sound), and Zero Article rules.',
    conceptsMarkdown:
      'Article choice depends on phonetic sound (not alphabet letter) for "a/an", specificity/uniqueness for "the", and general/institutional rules for Zero Article.',
    rules: [
      {
        title: 'Sound Determines "a" vs. "an"',
        rule: 'Use "an" before vowel SOUNDS (an hour, an honest man, an M.A., an umbrella); use "a" before consonant SOUNDS (a university, a European, a one-rupee note).',
        examples: ['She aims to study at a university in Delhi.', 'He is an honest candidate.'],
      },
      {
        title: 'Institutional Zero Article vs. Specific "the"',
        rule: 'School, college, hospital, church, prison take NO article when visited for their primary purpose, and take "the" when visited for another reason.',
        examples: ['Students go to college at 9 a.m.', 'The parent went to the college to meet the principal.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'He is an university topper.',
        right: 'He is a university topper.',
        reason: '"University" starts with the consonant /juː/ ("yoo") sound.',
      },
    ],
    cuetPatternNotes: 'Tested heavily in Fill-in-the-Blanks and Cloze passages.',
  },
  {
    slug: 'adjectives',
    orderIndex: 18,
    title: 'Adjectives',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Parts of Speech (Degrees, Latin Comparatives & Quantifiers)',
    summary: 'Degrees of comparison, "-ior" Latin comparatives taking "to", and few/a few/the few vs. little/a little/the little.',
    conceptsMarkdown:
      'Adjectives modify nouns and pronouns. Competitive exams focus on irregular comparatives, non-gradable adjectives (unique, perfect, ideal), and determiner-like quantifiers.',
    rules: [
      {
        title: 'Latin Comparatives Take "to", Not "than"',
        rule: 'Senior, junior, superior, inferior, prior, anterior, posterior, and prefer ALWAYS take "to", never "than" or "more".',
        examples: ['She prefers comprehension practice to rote cramming.'],
      },
      {
        title: 'Few vs. Little Families',
        rule: '"Few/A few/The few" modify plural countable nouns; "Little/A little/The little" modify uncountable nouns. Bare "few/little" = almost none (negative).',
        examples: ['A few students stayed back for doubt clearing.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'This edition is more superior than the old one.',
        right: 'This edition is superior to the old one.',
        reason: 'Never put "more" before "superior", and always pair with "to".',
      },
    ],
    cuetPatternNotes: 'Essential for Error Detection and Sentence Improvement.',
  },
  {
    slug: 'adverbs',
    orderIndex: 19,
    title: 'Adverbs',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Parts of Speech (Inversion, Placement & Confused Adverbs)',
    summary: 'Adverbs of manner/frequency/degree, negative inversion ("Seldom have I..."), and tricky pairs like hard/hardly, late/lately.',
    conceptsMarkdown:
      'Adverbs modify verbs, adjectives, or entire clauses. Sense verbs (look, seem, smell, taste, feel) take adjectives rather than adverbs when acting as linking verbs.',
    rules: [
      {
        title: 'Negative Adverb Inversion',
        rule: 'When a sentence begins with a negative/restrictive adverb (Seldom, Never, Hardly, Scarcely, Not only, Little), invert Auxiliary + Subject before the main verb.',
        examples: ['Seldom have I seen such clarity.', 'Not only did she score well, she also saved time.'],
      },
      {
        title: 'Too Much vs. Much Too',
        rule: '"Too much + Noun" vs. "Much too + Adjective".',
        examples: ['There is too much noise.', 'The schedule is much too hectic.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'The flowers smell sweetly.',
        right: 'The flowers smell sweet.',
        reason: 'Linking/sense verbs describe the subject noun, so they take an adjective.',
      },
    ],
    cuetPatternNotes: 'Frequently tested via inversion and hard/hardly or good/well distinctions.',
  },
  {
    slug: 'prepositions',
    orderIndex: 20,
    title: 'Prepositions',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Fill in the Blanks & Phrasal Collocations)',
    summary: 'Time/place prepositions, fixed verb-preposition pairs, and verbs that take NO preposition in active voice.',
    conceptsMarkdown:
      'Prepositions are among the trickiest scoring areas because Hindi-to-English literal translation misleads students (e.g., "discuss about", "enter into"). Memorizing high-frequency collocations yields instant marks.',
    rules: [
      {
        title: 'No Preposition Verbs (Active Transitive)',
        rule: 'Discuss, describe, emphasize, comprise, await, order, enter (a room), attack, and resemble take NO preposition directly after them in active voice.',
        examples: ['We discussed the 2024 paper. (Not: discussed about)', 'The syllabus comprises three modules.'],
      },
      {
        title: 'Beside vs. Besides; Between vs. Among',
        rule: 'Beside = next to; Besides = in addition to. Between = two (or distinct reciprocal pairs); Among = more than two.',
        examples: ['Besides English, check your domain subjects on the DU portal.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'We are awaiting for the official notice.',
        right: 'We are awaiting the official notice. (or waiting for)',
        reason: '"Await" already contains "for" in meaning.',
      },
    ],
    cuetPatternNotes: 'Tested directly in Cloze tests, Error Detection, and Match-the-Following.',
  },
  {
    slug: 'conjunctions',
    orderIndex: 21,
    title: 'Conjunctions',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Cloze, Connectors & Para Jumbles)',
    summary: 'Coordinating, subordinating, and fixed correlative conjunction pairs.',
    conceptsMarkdown:
      'Conjunctions signal logical flow (addition, contrast, cause, concession, condition) — vital both for Error Spotting and for sequencing Para Jumbles.',
    rules: [
      {
        title: 'Fixed Correlative Pairs',
        rule: 'Not only...but also; Both...and; Neither...nor; Either...or; Though/Although...yet (or comma, never "but"); Scarcely/Hardly...when; No sooner...than; Lest...should.',
        examples: ['Both Harsh and her classmates target DU North Campus.'],
      },
      {
        title: 'Unless vs. Until',
        rule: '"Unless" expresses a condition ("if not"); "Until" expresses time ("up to the time when"). Neither takes "not" inside its own clause.',
        examples: ['You cannot submit unless you confirm.', 'Wait here until the timer ends.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Unless you do not practise, you will not improve.',
        right: 'Unless you practise, you will not improve.',
        reason: '"Unless" already means "if not"; adding "not" creates a double negative.',
      },
    ],
    cuetPatternNotes: 'Key anchor in Para Jumbles, Sentence Rearrangement, and Error Detection.',
  },
  {
    slug: 'verbs',
    orderIndex: 22,
    title: 'Verbs',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Parts of Speech (Transitive/Intransitive & Confused Forms)',
    summary: 'Transitive vs. intransitive verbs, regular/irregular principal parts, and easily confused verb pairs (lie/lay, rise/raise, hang/hanged).',
    conceptsMarkdown:
      'Confused verb pairs (rise vs. raise, lie vs. lay, hanged vs. hung, fall vs. fell) are classic MCQ traps.',
    rules: [
      {
        title: 'Confused Verb Pairs',
        rule: 'Lie (recline): lie–lay–lain; Lie (untruth): lie–lied–lied; Lay (place something): lay–laid–laid. Hang (object): hung; Hang (execute): hanged.',
        examples: ['She laid the question sheet on the table.', 'He lay down to rest.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'The culprit was hung yesterday.',
        right: 'The culprit was hanged yesterday.',
        reason: 'Capital punishment uses "hanged"; pictures/clothes use "hung".',
      },
    ],
    cuetPatternNotes: 'Tested in Fill-in-the-Blanks and Sentence Correction.',
  },
  {
    slug: 'identification-of-parts-of-speech',
    orderIndex: 23,
    title: 'Identification of Parts of Speech',
    sectionPart: 'PART_B_PARTS_OF_SPEECH',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Verbal Ability (Contextual Word Function & Match the Following)',
    summary: 'Identifying whether an underlined word acts as a noun, pronoun, verb, adjective, adverb, preposition, conjunction, or interjection in context.',
    conceptsMarkdown:
      'In English, the same word can switch parts of speech depending on sentence role (e.g., "fast" can be noun, verb, adjective, or adverb). Always inspect syntactic function, not dictionary memory.',
    rules: [
      {
        title: 'Function Determines Part of Speech',
        rule: 'Check what the word modifies or links: modifies noun -> Adjective; modifies verb/adj/adv -> Adverb; takes an object noun -> Preposition; links two clauses -> Conjunction.',
        examples: ['He ran fast (Adverb).', 'He is a fast runner (Adjective).', 'She kept a fast (Noun).'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Assuming every "-ly" word is an adverb.',
        right: 'Words like "friendly", "lovely", "cowardly", "manly" are ADJECTIVES ending in -ly.',
        reason: 'Noun + -ly usually forms an adjective; Adjective + -ly usually forms an adverb.',
      },
    ],
    cuetPatternNotes: 'Directly appears in CUET Match-the-Following and underlined-word identification.',
  },

  // =========================================================
  // PART C — ADVANCED GRAMMAR (24 - 35)
  // =========================================================
  {
    slug: 'clauses',
    orderIndex: 24,
    title: 'Clauses',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar',
    summary: 'Distinguishing independent (main) clauses from dependent (subordinate) clauses by subject-finite-verb completeness.',
    conceptsMarkdown:
      'Every clause has its own Subject + Finite Verb. Knowing where clauses begin and end prevents sentence fragments and comma splices.',
    rules: [
      {
        title: 'Independent vs. Dependent Clause',
        rule: 'An independent clause stands alone as a full sentence; a dependent clause begins with a subordinator/relative word and requires a main clause.',
        examples: ['Because the passage was long (Dependent), I read the questions first (Independent).'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Because I woke up late. (as a standalone sentence)',
        right: 'Because I woke up late, I missed the bus.',
        reason: 'A dependent clause alone is a sentence fragment.',
      },
    ],
    cuetPatternNotes: 'Supports sentence rearrangement, punctuation, and error spotting.',
  },
  {
    slug: 'phrases',
    orderIndex: 25,
    title: 'Phrases',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar',
    summary: 'Noun phrases, prepositional phrases, participial phrases, and appositives (word groups lacking a finite verb).',
    conceptsMarkdown:
      'Unlike clauses, phrases contain no finite subject-verb pair and function together as a single part of speech.',
    rules: [
      {
        title: 'Phrase vs. Clause',
        rule: '"In spite of" is a prepositional phrase (followed by noun/gerund); "Although" is a conjunction introducing a full clause.',
        examples: ['In spite of the rain, they played.', 'Although it rained, they played.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Despite of his illness, he appeared for the test.',
        right: 'Despite his illness, he appeared for the test.',
        reason: 'Use "In spite of" OR "Despite" — never "Despite of".',
      },
    ],
    cuetPatternNotes: 'Tested heavily via "Despite" vs "In spite of" and phrase ordering in rearranging parts.',
  },
  {
    slug: 'types-of-clauses',
    orderIndex: 26,
    title: 'Types of Clauses',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar (Noun, Adjective & Adverb Clauses)',
    summary: 'Identifying Noun Clauses, Adjective (Relative) Clauses, and Adverb Clauses in complex sentences.',
    conceptsMarkdown:
      'Subordinate clauses act as Nouns ("what she said"), Adjectives ("who scored 250"), or Adverbs ("when the bell rang").',
    rules: [
      {
        title: 'Defining vs. Non-Defining Relative Clauses',
        rule: 'Use commas and "which/who" (NOT "that") for non-essential extra info; no commas for essential restrictive info.',
        examples: ['SRCC, which is in North Campus, admits top CUET scorers.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'My mentor, that taught us grammar, retired.',
        right: 'My mentor, who taught us grammar, retired.',
        reason: 'Never use "that" after a comma in non-defining clauses or for persons in formal relative clauses.',
      },
    ],
    cuetPatternNotes: 'Occasionally tested in clause-identification Match-the-Following.',
  },
  {
    slug: 'non-finite-verbs',
    orderIndex: 27,
    title: 'Non-finite Verbs',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar (Gerunds, Participles & Infinitives)',
    summary: 'Verbals (infinitives, gerunds, participles) that do not change form for person, number, or tense.',
    conceptsMarkdown:
      'Finite verbs anchor the tense and agree with the subject; non-finite verbs act as nouns, adjectives, or adverbs.',
    rules: [
      {
        title: 'One Sentence Needs at Least One Finite Verb',
        rule: 'A participle or infinitive alone cannot act as the main predicate verb of a sentence.',
        examples: ['Seeing the timer, she accelerated. ("Seeing" = non-finite; "accelerated" = finite)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'The boy standing near the gate my classmate.',
        right: 'The boy standing near the gate is my classmate.',
        reason: '"Standing" is a participle (non-finite), so a finite verb ("is") is still needed.',
      },
    ],
    cuetPatternNotes: 'Underpins sentence correction and fragment spotting.',
  },
  {
    slug: 'gerunds',
    orderIndex: 28,
    title: 'Gerunds',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar (Verbal Nouns)',
    summary: 'V-ing forms functioning as nouns after prepositions, possessive modifiers, and gerund-taking verbs.',
    conceptsMarkdown:
      'A gerund acts like a noun (subject, object, or object of a preposition). CUET tests fixed "to + gerund" expressions that fool students into using V1.',
    rules: [
      {
        title: 'Fixed "to + Gerund (V-ing)" Phrases',
        rule: 'Look forward to, addicted to, accustomed to, used to (with be/get), object to, with a view to, prone to, and devoted to take V-ing, NOT V1.',
        examples: ['I look forward to hearing from you.', 'With a view to improving accuracy, she reviewed mistakes.'],
      },
      {
        title: 'Possessive Before a Gerund',
        rule: 'Use possessive determiners (my, his, her, John\'s) before a gerund.',
        examples: ['I appreciate your helping me. (Not: you helping)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'I look forward to meet you.',
        right: 'I look forward to meeting you.',
        reason: 'Here "to" is a preposition, so it must take a gerund ("meeting").',
      },
    ],
    cuetPatternNotes: 'Very high-frequency trap in Error Spotting and Fill-in-the-Blanks.',
  },
  {
    slug: 'participles',
    orderIndex: 29,
    title: 'Participles',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar (Verbal Adjectives)',
    summary: 'Present (-ing), Past (V3), and Perfect (having + V3) participles used as modifiers and clause reducers.',
    conceptsMarkdown:
      'Participles function as adjectives. Present participles describe active causes ("boring lecture"), while past participles describe passive states ("bored audience").',
    rules: [
      {
        title: 'Subject Alignment with Opening Participles',
        rule: 'When a sentence starts with "Being..." or "Having + V3...", supply a true subject if the clauses have different subjects (e.g., "It being a rainy day...").',
        examples: ['It being a holiday, the library remained closed.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Being a rainy day, we stayed indoors.',
        right: 'It being a rainy day, we stayed indoors.',
        reason: '"We" were not a rainy day; insert dummy subject "It".',
      },
    ],
    cuetPatternNotes: 'One of the most repeated Class 12 & CUET grammar error patterns.',
  },
  {
    slug: 'infinitives',
    orderIndex: 30,
    title: 'Infinitives',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Advanced Grammar (To-Infinitive vs. Bare Infinitive)',
    summary: 'Using to + V1 vs. bare V1 (without "to") after modals, perception verbs, and "had better / would rather".',
    conceptsMarkdown:
      'Knowing which expressions require bare V1 (had better, would rather, make, let, see/hear in active perception) prevents subtle infinitive errors.',
    rules: [
      {
        title: 'Bare Infinitive Triggers',
        rule: 'Use bare V1 (NO "to") after: had better, would rather, would sooner, cannot but, let, make (active), and "do nothing but".',
        examples: ['You had better revise prepositions today.', 'I would rather read than guess.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'You had better to leave early.',
        right: 'You had better leave early.',
        reason: '"Had better" always takes a bare infinitive.',
      },
    ],
    cuetPatternNotes: 'Tests bare vs. full infinitive in Sentence Improvement.',
  },
  {
    slug: 'determiners',
    orderIndex: 31,
    title: 'Determiners',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Grammar Application (Fill in the Blanks)',
    summary: 'Some/any, much/many, each/every, all/whole, fewer/less, and demonstratives preceding nouns.',
    conceptsMarkdown:
      'Determiners specify quantity, possession, or definiteness before a noun phrase and are heavily tested in Fill-in-the-Blanks and Cloze.',
    rules: [
      {
        title: 'Fewer vs. Less; Many vs. Much',
        rule: 'Use "fewer" and "many" with plural count nouns; use "less" and "much" with uncountable nouns.',
        examples: ['There were fewer mistakes in this mock.', 'She spent less time on easy items.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Less students attended the morning shift.',
        right: 'Fewer students attended the morning shift.',
        reason: '"Students" is countable.',
      },
    ],
    cuetPatternNotes: 'Frequently combined with subject-verb agreement and Cloze blanks.',
  },
  {
    slug: 'subject-and-predicate',
    orderIndex: 32,
    title: 'Subject and Predicate',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Grammar Architecture',
    summary: 'Breaking any English sentence into what/who it is about (Subject) and what is asserted about it (Predicate).',
    conceptsMarkdown:
      'Clearly separating the complete subject from the predicate helps decode long, inverted, or literary sentences in Reading Comprehension and Sentence Rearrangement.',
    rules: [
      {
        title: 'Simple vs. Complete Subject',
        rule: 'Identify the core head noun/pronoun (Simple Subject) separately from its modifiers (Complete Subject) before deciding verb agreement.',
        examples: ['[The carefully curated archive of past CUET shifts] (Complete Subject) [helps students] (Predicate).'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Mistaking the object in a prepositional phrase at the end of a long subject for the head subject.',
        right: 'Find the noun BEFORE the first preposition ("of", "in", "with").',
        reason: 'The head noun governs the predicate verb.',
      },
    ],
    cuetPatternNotes: 'Essential skill for parsing dense RC sentences and jumbled segments.',
  },
  {
    slug: 'punctuation',
    orderIndex: 33,
    title: 'Punctuation',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'Foundational Writing & Apostrophe Mechanics',
    summary: 'Comma splices, semicolons, colons, apostrophes (its vs. it\'s), quotation marks, and hyphens.',
    conceptsMarkdown:
      'Punctuation errors such as "its" vs. "it\'s", plural apostrophes, or comma splices appear in sentence-correction questions and formal writing.',
    rules: [
      {
        title: "Its vs. It's; Whose vs. Who's",
        rule: '"Its" = possessive ("its cover"); "It\'s" = "it is / it has". Never use an apostrophe for possessive pronouns (yours, hers, theirs, ours, its).',
        examples: ["The board published its schedule, and it's clear."],
      },
    ],
    commonMistakes: [
      {
        wrong: "The dog wagged it's tail.",
        right: 'The dog wagged its tail.',
        reason: 'Possessive "its" has NO apostrophe.',
      },
    ],
    cuetPatternNotes: 'Watch especially for apostrophes in possessive pronouns and plural nouns.',
  },
  {
    slug: 'sentence-rearrangement',
    orderIndex: 34,
    title: 'Sentence Rearrangement',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Verbal Ability (Rearranging the Parts)',
    summary: 'Ordering shuffled P/Q/R/S or A/B/C/D sentence segments into one grammatically sound single sentence.',
    conceptsMarkdown:
      'Explicitly named "Rearranging the parts" in the official CUET UG English 101 syllabus. Solving these relies on syntax (Subject -> Verb -> Object -> Modifiers) rather than guesswork.',
    rules: [
      {
        title: 'Syntactic Anchor Method',
        rule: 'Locate the starting Subject NP, find a verb segment that matches its number, link prepositional/relative transitions ("which", "that", "of"), and verify the final closing phrase.',
        examples: ['Look for dangling prepositions at the end of a part (e.g., "...responsible for") — the very next part MUST begin with its noun/gerund object.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Reading all 4 permutations blindly from start to finish.',
        right: 'Find 1 mandatory pair (e.g., Q-S) and eliminate options lacking Q-S.',
        reason: 'Mandatory-pair elimination cuts solving time to under 20 seconds.',
      },
    ],
    cuetPatternNotes: 'Guaranteed core syllabus topic appearing across CUET English shifts.',
  },
  {
    slug: 'para-jumbles',
    orderIndex: 35,
    title: 'Para Jumbles',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Rearranging Sentences into a Coherent Paragraph',
    summary: 'Sequencing 4–5 independent sentences (A/B/C/D/E) into a logically cohesive paragraph.',
    conceptsMarkdown:
      'Para Jumbles extend sentence rearrangement to paragraph discourse: identifying topic introduction, noun-to-pronoun chains, chronology, and logical conclusion.',
    rules: [
      {
        title: 'Topic Sentence & Discourse Links',
        rule: 'Opener introduces a broad concept/full name without opening connectors ("However", "Hence", "He/They"). Full name precedes acronym/pronoun. "A/An + Noun" precedes "The + Noun".',
        examples: ['Sentence introducing "Shri Ram College of Commerce (SRCC)" comes before a sentence saying "The institution...".'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Putting a sentence starting with "Therefore" or "This phenomenon" first.',
        right: 'Sentences beginning with demonstrative/contrastive links always depend on a preceding sentence.',
        reason: 'Referent nouns must be established before pronouns/demonstratives refer back to them.',
      },
    ],
    cuetPatternNotes: 'Core CUET Verbal Ability question type.',
  },

  // =========================================================
  // PART D — LITERARY & LANGUAGE DEVICES (36 - 44)
  // =========================================================
  {
    slug: 'figures-of-speech',
    orderIndex: 36,
    title: 'Figures of Speech (Overview)',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Comprehension & Match the Following',
    summary: 'Master guide to poetic and rhetorical devices tested directly and inside CUET Literary Reading Comprehension passages.',
    conceptsMarkdown:
      'CUET regularly asks students to identify literary devices inside quoted lines from poems/prose or via Match-the-Following columns.',
    rules: [
      {
        title: 'Comparison vs. Sound vs. Contrast Devices',
        rule: 'Group devices mentally: Comparison (Simile, Metaphor, Personification), Sound (Alliteration, Onomatopoeia, Assonance), Contrast/Emphasis (Oxymoron, Hyperbole, Irony, Antithesis, Paradox).',
        examples: ['Match the quoted line to its device category first before picking the exact term.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Confusing Simile with Metaphor or Personification.',
        right: 'Check for explicit "like/as" (Simile), implied identity (Metaphor), or human action/emotion given to inanimate things (Personification).',
        reason: 'Each device has a strict structural cue.',
      },
    ],
    cuetPatternNotes: 'Tested both in Literary RC passages and Match-the-Following questions.',
  },
  {
    slug: 'simile',
    orderIndex: 37,
    title: 'Simile',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Explicit comparison between two fundamentally different things using "like", "as", or "so".',
    conceptsMarkdown: 'A simile highlights a shared quality between two dissimilar entities using an explicit comparative marker.',
    rules: [
      {
        title: 'Two Dissimilar Things + "like / as"',
        rule: 'Comparing similar things ("She looks like her sister") is literal, NOT a simile. Comparing unlike things ("brave as a lion") is a simile.',
        examples: ['The news spread like wildfire.', 'Her mind was as sharp as a razor.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Assuming every sentence containing "like" is a simile.',
        right: '"I like classical music" uses "like" as a verb, not a comparison.',
        reason: 'Simile requires comparison between two distinct nouns/actions.',
      },
    ],
    cuetPatternNotes: 'Often paired against Metaphor in CUET options.',
  },
  {
    slug: 'metaphor',
    orderIndex: 38,
    title: 'Metaphor',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Implied comparison equating one thing directly to another without using "like" or "as".',
    conceptsMarkdown: 'A metaphor asserts A IS B figuratively to transfer qualities vividly.',
    rules: [
      {
        title: 'Direct Identification (No "like / as")',
        rule: 'Spot figurative equivalence ("Time is a thief", "The classroom was a zoo") where literal truth is impossible.',
        examples: ['Hope is the thing with feathers.', 'Books are the mirrors of the soul.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Calling a direct "A is B" figurative line a Simile.',
        right: 'No "like/as" = Metaphor.',
        reason: 'Presence or absence of explicit comparative words separates them.',
      },
    ],
    cuetPatternNotes: 'High-frequency question in Literary passages and Match-the-Following.',
  },
  {
    slug: 'personification',
    orderIndex: 39,
    title: 'Personification',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Attributing human emotions, intentions, speech, or actions to inanimate objects, nature, or abstract ideas.',
    conceptsMarkdown: 'Personification brings abstract ideas ("Justice", "Time", "Death") or nature ("the wind whispered") alive with human agency.',
    rules: [
      {
        title: 'Human Verb / Trait + Non-Human Subject',
        rule: 'Check if a non-human noun performs a distinctly human action (whispered, danced, wept, smiled, marched).',
        examples: ['Opportunity knocked at the door.', 'The angry storm swallowed the harbor.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Confusing Personification with Metaphor.',
        right: 'If the non-human thing specifically receives HUMAN attributes or actions, choose Personification.',
        reason: 'Personification is a specialized subtype of metaphor focused on human traits.',
      },
    ],
    cuetPatternNotes: 'Frequently asked in CUET Literary RC & poetic extracts.',
  },
  {
    slug: 'alliteration',
    orderIndex: 40,
    title: 'Alliteration',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Repetition of the same initial consonant SOUND in closely placed words.',
    conceptsMarkdown: 'Alliteration creates rhythm and musicality through repeated opening consonant sounds (sound, not merely spelling!).',
    rules: [
      {
        title: 'Sound Over Spelling',
        rule: '"Silent sea" is alliteration (/s/ + /s/), whereas "city cat" is NOT (/s/ vs /k/). "Phantom fish" IS alliteration (/f/ + /f/).',
        examples: ['Peter Piper picked a peck of pickled peppers.', 'Fair breeze blew, the white foam flew.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Matching letters visually ("knave king" or "city clock").',
        right: 'Say the opening sounds aloud mentally.',
        reason: 'Phonetic initial consonant sound determines alliteration.',
      },
    ],
    cuetPatternNotes: 'Regular CUET poetic device question.',
  },
  {
    slug: 'hyperbole',
    orderIndex: 41,
    title: 'Hyperbole',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Deliberate, obvious exaggeration used for emphasis, humor, or dramatic effect—not meant literally.',
    conceptsMarkdown: 'Hyperbole stretches truth absurdly beyond realistic bounds ("I told you a million times", "rivers of tears").',
    rules: [
      {
        title: 'Intentional Overstatement',
        rule: 'Ask: "Is this physically/quantitatively absurd to emphasize intensity?" If yes, it is Hyperbole.',
        examples: ['My backpack weighs a ton.', 'She wept an ocean of tears.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Mistaking Hyperbole for literal fact or Irony.',
        right: 'Hyperbole magnifies in the same direction; Irony reverses expected meaning.',
        reason: 'Exaggeration vs. contrast.',
      },
    ],
    cuetPatternNotes: 'Frequently tested in Match-the-Following device sets.',
  },
  {
    slug: 'oxymoron',
    orderIndex: 42,
    title: 'Oxymoron',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Juxtaposing two directly contradictory words side by side in one compact phrase.',
    conceptsMarkdown: 'An oxymoron condenses a contradiction into a tight 2–3 word phrase (e.g., "open secret", "deafening silence", "bittersweet").',
    rules: [
      {
        title: 'Adjacent Opposites (Phrase Level)',
        rule: 'Two contradictory terms sit side-by-side (typically Adjective + Noun) creating a striking nuance.',
        examples: ['Deafening silence', 'Living dead', 'Original copy', 'Cruel kindness'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Confusing Oxymoron with Antithesis or Paradox.',
        right: 'Oxymoron = two adjacent opposite words ("sweet sorrow"); Antithesis = contrasting clauses; Paradox = a seemingly self-contradictory full statement.',
        reason: 'Oxymoron operates at the compact phrase level.',
      },
    ],
    cuetPatternNotes: 'One of the favorite literary device questions in CUET English.',
  },
  {
    slug: 'onomatopoeia',
    orderIndex: 43,
    title: 'Onomatopoeia',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Device',
    summary: 'Words whose pronunciation phonetically imitates the natural sound they describe.',
    conceptsMarkdown: 'Onomatopoeia brings sensory realism through sound-echoing words such as buzz, hiss, rustle, murmur, clang, and splash.',
    rules: [
      {
        title: 'Acoustic Imitation',
        rule: 'The word itself sounds like the noise of the action/object.',
        examples: ['The bees buzzed near the hive.', 'Dry leaves rustled underfoot.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Confusing Onomatopoeia with Alliteration.',
        right: 'Alliteration repeats initial consonants across multiple words; Onomatopoeia is a single sound-imitating word.',
        reason: 'Sentence-level repetition vs. word-level sound imitation.',
      },
    ],
    cuetPatternNotes: 'Common in literary extracts and Match-the-Following.',
  },
  {
    slug: 'other-figures-of-speech',
    orderIndex: 44,
    title: 'Other Relevant Figures of Speech',
    sectionPart: 'PART_D_LITERARY_DEVICES',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Literary Devices (Irony, Pun, Synecdoche, Metonymy, Paradox, Euphemism)',
    summary: 'Irony, Pun, Euphemism, Synecdoche, Metonymy, Paradox, Antithesis, Apostrophe, Transferred Epithet, and Assonance.',
    conceptsMarkdown:
      'Beyond the Big 7, CUET papers test Irony, Pun (wordplay), Synecdoche (part for whole), Metonymy (associated symbol), Paradox, Euphemism (mild phrase for harsh truth), and Transferred Epithet.',
    rules: [
      {
        title: 'Synecdoche vs. Metonymy',
        rule: 'Synecdoche uses a literal PART for the whole ("All hands on deck" = sailors). Metonymy uses an ASSOCIATED symbol ("The Crown" = monarchy, "The pen is mightier than the sword").',
        examples: ['Needs fifty sails (ships — Synecdoche).', 'He read Shakespeare (his works — Metonymy).'],
      },
      {
        title: 'Pun vs. Irony vs. Euphemism',
        rule: 'Pun = double meaning/homophone wordplay; Irony = intended meaning opposite of literal words or outcome; Euphemism = polite substitute ("passed away" for died).',
        examples: ['A pilot has a lot of drive — wait, wrong lane! (Pun)', 'Sleepless night / happy tear (Transferred Epithet)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Mixing up Transferred Epithet with Personification.',
        right: '"Sleepless pillow" transfers a human adjective ("sleepless") onto a pillow without making the pillow a conscious actor.',
        reason: 'Epithet shifts the adjective from the person to the adjacent object.',
      },
    ],
    cuetPatternNotes: 'High-value differentiator for scoring 235+ / 250 in CUET English.',
  },

  // =========================================================
  // VOCABULARY CHAPTERS (45 - 50)
  // =========================================================
  {
    slug: 'synonyms',
    orderIndex: 45,
    title: 'Synonyms',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Verbal Ability (Synonyms)',
    summary: 'Words sharing the closest literal meaning, register, and positive/negative polarity.',
    conceptsMarkdown:
      'Explicitly listed in the CUET UG English 101 syllabus. Solving synonyms accurately relies on root-word decoding (Latin/Greek roots), tone polarity (+/-), and context elimination.',
    rules: [
      {
        title: 'Root + Prefix + Polarity Triangulation',
        rule: 'Check prefix polarity (bene-/eu- = good; mal-/dys- = bad; a-/in-/un- = not) and part-of-speech matching (noun matches noun, verb matches verb).',
        examples: ['Abundant -> Plentiful, Ample, Copious'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Picking a sound-alike distractor or an antonym in haste.',
        right: 'Re-read the prompt header ("Closest in meaning" vs "Opposite in meaning") before clicking.',
        reason: 'Half of vocabulary losses come from misreading Synonym vs Antonym prompts.',
      },
    ],
    cuetPatternNotes: 'Tested both directly and via Match-the-Following 4x4 tables.',
  },
  {
    slug: 'antonyms',
    orderIndex: 46,
    title: 'Antonyms',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Verbal Ability (Antonyms)',
    summary: 'Words expressing direct opposite meaning in identical grammatical category and register.',
    conceptsMarkdown:
      'Explicitly listed in the CUET UG English 101 syllabus. Always lock the exact meaning and positive/negative polarity of the prompt word first.',
    rules: [
      {
        title: 'Opposite Polarity & Part-of-Speech Match',
        rule: 'An adjective prompt requires an adjective antonym; watch for tricky prefixes (e.g., "inflammable" means easily set on fire, NOT non-flammable!).',
        examples: ['Abundant <-> Scarce, Meagre'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Picking a synonym when the heading clearly asks for the Antonym.',
        right: 'Check whether 3 options share the same polarity — the lone opposite-polarity option is often the answer.',
        reason: 'Odd-polarity elimination rescues unfamiliar vocabulary questions.',
      },
    ],
    cuetPatternNotes: 'Appears in direct MCQs, RC vocabulary-in-context, and Match-the-Following.',
  },
  {
    slug: 'one-word-substitution',
    orderIndex: 47,
    title: 'One Word Substitution',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Vocabulary (Match the Following & Direct MCQ)',
    summary: 'Replacing a descriptive definition or phrase with its exact single standard English word.',
    conceptsMarkdown:
      'One Word Substitution tests knowledge of roots (-phobia, -phile, -cide, -cracy, -archy, -logy, -ist, omni-, poly-, mono-, theo-, anthrop-).',
    rules: [
      {
        title: 'Root Family Grouping',
        rule: '-cide (killing), -phobia (fear), -cracy (government), -archy (rule), -log- (word/study), -somn- (sleep), -loqu-/-locut- (speech).',
        examples: ['One who knows everything = Omniscient', 'One who speaks many languages = Polyglot'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Confusing similar roots like "misogynist" vs "misanthrope" or "egoist" vs "egotist".',
        right: 'Memorize exact root pairings: gyn- (women), anthrop- (humankind), gam- (marriage).',
        reason: 'CUET distractors deliberately use sibling words from the same root.',
      },
    ],
    cuetPatternNotes: 'Frequently asked in CUET 4-pair Match-the-Following sets.',
  },
  {
    slug: 'idioms',
    orderIndex: 48,
    title: 'Idioms',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Vocabulary (Figurative Meaning & Match the Following)',
    summary: 'Fixed figurative expressions whose true meaning differs from the literal words.',
    conceptsMarkdown:
      'Idioms test real-world English familiarity. Eliminate choices that translate individual words literally.',
    rules: [
      {
        title: 'Reject Literal Restatements',
        rule: 'An idiom such as "burn the midnight oil" or "bite the bullet" never refers literally to oil or bullets.',
        examples: ['A blessing in disguise = An apparent misfortune that brings good results.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Selecting an option containing the exact nouns from the idiom.',
        right: 'Look for the figurative real-life situation described.',
        reason: 'Distractors often trap students using literal word echoes.',
      },
    ],
    cuetPatternNotes: 'Appears in nearly every CUET English shift, often in Match-the-Following.',
  },
  {
    slug: 'idiomatic-phrases',
    orderIndex: 49,
    title: 'Phrases (Idiomatic & Set Expressions)',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Vocabulary & Foreign/Set Expressions',
    summary: 'Common idiomatic phrases, prepositional phrases, and commonly borrowed Latin/French phrases (e.g., bona fide, ad hoc, status quo).',
    conceptsMarkdown:
      'Set phrases and foreign phrases appear regularly in CUET contextual vocabulary and matching columns.',
    rules: [
      {
        title: 'Contextual Substitution',
        rule: 'Test the option meaning inside a realistic sentence to verify tone and grammatical fit.',
        examples: ['At sixes and sevens = In a state of confusion or disorder.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Mixing up similar-sounding expressions (e.g., "by and large" vs "by and by").',
        right: 'Learn exact pairs side by side with example sentences.',
        reason: 'Small word changes shift meaning entirely.',
      },
    ],
    cuetPatternNotes: 'Appears in Match-the-Following and Fill-in-the-Blanks.',
  },
  {
    slug: 'phrasal-verbs',
    orderIndex: 50,
    title: 'Phrasal Verbs',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Vocabulary & Cloze (Verb + Particle Combinations)',
    summary: 'High-frequency verb + preposition/adverb combinations (put off, give up, call off, look into, bear with, put up with).',
    conceptsMarkdown:
      'A single verb like "put", "take", "look", "bring", or "call" generates 8–12 distinct meanings depending on the particle attached.',
    rules: [
      {
        title: 'Particle Pattern Clues',
        rule: '"Off" often signals cancellation/separation (call off, put off); "out" signals extinction/completion (put out, carry out, run out); "into" signals investigation (look into).',
        examples: ['The board called off the postponed session. (cancelled)'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Confusing "put off" (postpone) with "put out" (extinguish) or "call off" (cancel).',
        right: 'Group phrasal verbs by base verb (PUT, CALL, LOOK, TAKE, TURN) and revise via spaced repetition.',
        reason: 'Similar verb stems create common exam confusion.',
      },
    ],
    cuetPatternNotes: 'Tested heavily in Fill-in-the-Blanks, Cloze, and Match-the-Following.',
  },

  {
    slug: 'confused-words',
    orderIndex: 51,
    title: 'Commonly Confused Words (Homonyms & Paronyms)',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Core CUET Vocabulary (Contextual Word Choice)',
    summary: 'Distinguishing sound-alike or look-alike pairs (affect/effect, principal/principle, stationary/stationery, elicit/illicit, compliment/complement).',
    conceptsMarkdown:
      'Homonyms and paronyms test precision in context. Memorizing exact spelling-to-meaning anchors prevents careless negative marks.',
    rules: [
      {
        title: 'Spelling Anchor Mnemonics',
        rule: 'StationEry = papEr/pEn; StationAry = standing still. ComplEment = complEte; ComplIment = praise (I like compliments). PrincipAl = main/head; PrinciplE = rulE.',
        examples: ['The Principal emphasized ethical principles.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'The new syllabus will effect our timetable.',
        right: 'The new syllabus will affect our timetable.',
        reason: '"Affect" is normally the verb (to influence); "effect" is normally the noun (result).',
      },
    ],
    cuetPatternNotes: 'Frequently tested in Fill-in-the-Blanks and Match-the-Following.',
  },
  {
    slug: 'contextual-vocabulary',
    orderIndex: 52,
    title: 'Contextual Vocabulary',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Vocabulary in Passage & Cloze Context',
    summary: 'Inferring exact word meanings from surrounding sentences, contrast clues, and register inside RC passages and blanks.',
    conceptsMarkdown:
      'Words often carry secondary or nuanced meanings in context. CUET tests whether you pick the meaning that fits THAT specific sentence rather than the first dictionary sense.',
    rules: [
      {
        title: 'Context-Plug Test',
        rule: 'Substitute each option directly back into the passage sentence and verify both grammar and logical flow.',
        examples: ['"The critic offered a pedestrian review" -> here "pedestrian" means dull/unimaginative, not a walker.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Picking the most common everyday meaning without re-reading the sentence.',
        right: 'Re-read the full sentence and adjacent sentence before deciding.',
        reason: 'CUET deliberately tests secondary contextual senses.',
      },
    ],
    cuetPatternNotes: 'Core bridge between Reading Comprehension and Vocabulary.',
  },
  {
    slug: 'frequently-asked-words',
    orderIndex: 53,
    title: 'Frequently Asked PYQ Words',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'High-Frequency Official CUET PYQ Vocabulary',
    summary: 'Words empirically verified as repeated across multiple CUET UG English shifts and years.',
    conceptsMarkdown:
      'This chapter automatically aggregates words that appear repeatedly across your imported official NTA CUET English shifts, highlighting multi-year patterns.',
    rules: [
      {
        title: 'Prioritize Verified Multi-Year Words',
        rule: 'Focus daily spaced repetition on words verified across 2+ shifts or years first.',
        examples: ['Repetition counts here update strictly from imported official NTA papers.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Cramming random word lists while neglecting repeated CUET vocabulary patterns.',
        right: 'Track verified PYQ appearances and master root families first.',
        reason: 'CUET repeatedly tests high-utility academic and literary roots.',
      },
    ],
    cuetPatternNotes: 'Populates automatically from verified PYQ imports.',
  },
  {
    slug: 'advanced-vocabulary',
    orderIndex: 54,
    title: 'Advanced CUET Vocabulary',
    sectionPart: 'VOCABULARY',
    category: 'VOCABULARY',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'High-Difficulty CUET Vocabulary (Synonyms, Antonyms & Tone)',
    summary: 'Challenging academic, literary, and editorial vocabulary tested in tougher CUET shifts and analytical passages.',
    conceptsMarkdown:
      'Crossing from 85% to 95%+ for SRCC requires handling nuanced tone and rare academic vocabulary appearing in 10–15% of tougher items.',
    rules: [
      {
        title: 'Latin/Greek Root Synthesis',
        rule: 'Deconstruct multi-syllable words via roots: equ- (equal), loqu- (speak), greg- (group), vac- (empty), pugn- (fight), luc-/lum- (light).',
        examples: ['Equanimity = evenness of mind under stress.', 'Loquacious = talkative.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Guessing blindly under +5 / -1 negative marking on unknown hard words.',
        right: 'Only attempt if you can eliminate 2 options via roots or polarity.',
        reason: 'Smart skipping prevents -1 penalties from erasing hard-earned RC marks.',
      },
    ],
    cuetPatternNotes: 'Key edge for 95%+ percentile in difficult CUET shifts.',
  },

  // =========================================================
  // READING COMPREHENSION (55)
  // =========================================================
  {
    slug: 'reading-comprehension',
    orderIndex: 55,
    title: 'Reading Comprehension',
    sectionPart: 'READING_COMPREHENSION',
    category: 'READING_COMPREHENSION',
    isOfficialCoreSyllabus: true,
    syllabusTag: 'Official CUET Core — Reading Comprehension (Factual, Narrative & Literary)',
    summary: 'Extracting main ideas, inferences, author tone, supporting evidence, conclusions, and contextual vocabulary across Factual, Narrative, and Literary passages.',
    conceptsMarkdown:
      'Reading Comprehension typically accounts for roughly 45–60% of the CUET UG English paper (usually 3–4 passages of up to ~300 words each). Mastering RC speed + elimination accuracy is the single fastest lever to jump from 50% to 95%+.',
    rules: [
      {
        title: 'Passage-Bound Truth Only',
        rule: 'Never bring outside general knowledge into inference questions. An inference must be logically verifiable strictly from lines inside the passage.',
        examples: ['Eliminate extreme options containing "always", "never", "all", or "only" unless the author explicitly uses extreme language.'],
      },
      {
        title: 'Question Types & Strategy',
        rule: 'Direct factual questions -> scan keywords; Vocabulary-in-context -> re-read the surrounding 2 sentences; Tone -> look at adjectives/adverbs (critical, analytical, laudatory, nostalgic, objective).',
        examples: ['Read the passage paragraph by paragraph, summarizing each paragraph in 5 mental words before attacking the MCQs.'],
      },
    ],
    commonMistakes: [
      {
        wrong: 'Choosing a true real-world statement that is NOT mentioned or implied in the passage.',
        right: 'Verify the exact line number in the passage supporting your choice.',
        reason: 'CUET examiners use plausible outside truths as traps.',
      },
    ],
    cuetPatternNotes: 'Official NTA syllabus covers Factual, Narrative, and Literary passages (max ~300 words each).',
  },
  {
    slug: 'formal-writing-and-letters',
    orderIndex: 56,
    title: 'Formal Writing, Letters & Format Conventions',
    sectionPart: 'PART_C_ADVANCED_GRAMMAR',
    category: 'GRAMMAR',
    isOfficialCoreSyllabus: false,
    syllabusTag: 'CUET 2022–2023 Verbal & Writing Format Questions',
    summary: 'Characteristics of formal vs. informal letters, salutations, subscriptions (Yours faithfully / sincerely), notices, and report conventions.',
    conceptsMarkdown:
      'CUET UG 2022 and 2023 papers included dedicated questions testing CBSE Class 12 formal communication conventions: letter to the editor format, salutations, complimentary closes, and the C\'s of formal correspondence (Concise, Courteous, Clear, Complete).',
    rules: [
      {
        title: 'Formal Letter Salutation & Subscription Pairing',
        rule: 'When addressing an unknown official ("Sir/Madam"), close with "Yours faithfully". When addressing by name ("Dear Mr. Sharma"), close with "Yours sincerely". Notice: NEVER write an apostrophe in "Yours"!',
        examples: ['Letter to the Editor is a formal letter; salutation: Sir/Madam; subscription: Yours truly / Yours sincerely.'],
      },
    ],
    commonMistakes: [
      {
        wrong: "Writing \"Your's sincerely\" or \"Yours obediently\" in a formal business letter.",
        right: 'Write "Yours sincerely" or "Yours faithfully" (no apostrophe).',
        reason: 'Possessive pronouns never take an apostrophe.',
      },
    ],
    cuetPatternNotes: 'Appeared regularly in CUET 2022 & 2023 English shifts.',
  },
];
