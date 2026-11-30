import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { getUserAnalytics } from './analyticsService.js';

export async function askAiEnglishTutor(
  userId: string,
  userMessage: string,
  questionId?: string
): Promise<{
  reply: string;
  providerUsed: 'GEMINI_API' | 'OPENAI_API' | 'OFFLINE_RULE_TUTOR';
  isLiveLlm: boolean;
}> {
  const analytics = await getUserAnalytics(userId);

  let questionContext = '';
  let linkedQuestion = null;
  if (questionId) {
    linkedQuestion = await prisma.question.findUnique({
      where: { id: questionId },
      include: { chapter: true },
    });
    if (linkedQuestion) {
      questionContext = [
        `Linked Official PYQ (${linkedQuestion.examYear}, ${linkedQuestion.chapter.title}):`,
        `Question: ${linkedQuestion.questionText}`,
        `A) ${linkedQuestion.optionA}`,
        `B) ${linkedQuestion.optionB}`,
        `C) ${linkedQuestion.optionC}`,
        `D) ${linkedQuestion.optionD}`,
        `Official Key: ${linkedQuestion.correctOption}`,
        `Stored Explanation: ${linkedQuestion.explanation}`,
      ].join('\n');
    }
  }

  const weakList = analytics.weakestTopics
    .map((t) => `${t.title} (${t.accuracyPercent}%)`)
    .join(', ');

  const studentContext = [
    `Student: ${analytics.user.name} (${analytics.user.classLevel}, targeting ${analytics.user.targetCollege})`,
    `Target Score: ${analytics.user.targetScore}/${analytics.user.targetMaxScore}`,
    `Current Overall Accuracy: ${analytics.summary.overallAccuracy ?? 'Not yet tested'}%`,
    `Weakest Topics: ${weakList || 'No attempts yet'}`,
    `Active Mistakes: ${analytics.summary.activeMistakesCount}`,
  ].join('\n');

  // 1. Real Gemini API integration if configured
  if (env.GEMINI_API_KEY) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [
                {
                  text:
                    'You are a warm, strict, crystal-clear CUET UG English mentor helping a Class 12 student raise her English score toward 95%+ for SRCC. ' +
                    'Use simple student-friendly English, never invent fake PYQs or claim any score guarantees SRCC admission, and ground advice in the student performance data provided.',
                },
              ],
            },
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${studentContext}\n${questionContext}\n\nStudent asks: ${userMessage}`,
                  },
                ],
              },
            ],
            generationConfig: { temperature: 0.4 },
          }),
        }
      );

      if (resp.ok) {
        const data = (await resp.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return { reply: text, providerUsed: 'GEMINI_API', isLiveLlm: true };
        }
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Real OpenAI API integration if configured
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
          temperature: 0.4,
          messages: [
            {
              role: 'system',
              content:
                'You are an expert CUET UG English tutor helping a Class 12 CBSE student targeting SRCC. Keep explanations clear and concise, and strictly stay within CUET UG English.',
            },
            {
              role: 'user',
              content: `${studentContext}\n${questionContext}\n\nStudent question: ${userMessage}`,
            },
          ],
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const text = data.choices?.[0]?.message?.content?.trim();
        if (text) {
          return { reply: text, providerUsed: 'OPENAI_API', isLiveLlm: true };
        }
      }
    } catch {
      // Fallback below
    }
  }

  // 3. Honest Non-AI Fallback using stored chapters, rules, and real student performance
  const lower = userMessage.toLowerCase();
  const chapters = await prisma.englishChapter.findMany({ orderBy: { orderIndex: 'asc' } });

  if (linkedQuestion) {
    const reply = [
      `**Question Breakdown (${linkedQuestion.chapter.title} · CUET ${linkedQuestion.examYear})**`,
      ``,
      `• **Official Answer:** Option **${linkedQuestion.correctOption}**`,
      `• **Explanation:** ${linkedQuestion.explanation}`,
      ``,
      `*(Answered by Offline Rule & Syllabus Tutor — no external LLM API key is configured in .env.)*`,
    ]
      .filter(Boolean)
      .join('\n');

    return { reply, providerUsed: 'OFFLINE_RULE_TUTOR', isLiveLlm: false };
  }

  // Match mentioned chapter or topic keyword
  const matchedChapter = chapters.find(
    (c) =>
      lower.includes(c.title.toLowerCase()) ||
      lower.includes(c.slug.replace(/-/g, ' ')) ||
      (c.slug === 'subject-verb-agreement' && (lower.includes('sva') || lower.includes('concord'))) ||
      (c.slug === 'direct-and-indirect-speech' && lower.includes('narration')) ||
      (c.slug === 'reading-comprehension' && (lower.includes('rc') || lower.includes('passage') || lower.includes('comprehension'))) ||
      (c.slug === 'para-jumbles' && lower.includes('jumble')) ||
      (c.slug === 'active-and-passive-voice' && lower.includes('voice'))
  );

  if (matchedChapter) {
    const rules = JSON.parse(matchedChapter.rulesJson) as Array<{
      title: string;
      rule: string;
      examples: string[];
    }>;
    const mistakes = JSON.parse(matchedChapter.commonMistakesJson) as Array<{
      wrong: string;
      right: string;
      reason: string;
    }>;

    const lines = [
      `**${matchedChapter.title}** *(${matchedChapter.syllabusTag})*`,
      ``,
      matchedChapter.conceptsMarkdown,
      ``,
      `**Key Rules:**`,
      ...rules.slice(0, 3).map((r) => `- **${r.title}:** ${r.rule} *(Ex: ${r.examples[0] || ''})*`),
    ];

    if (mistakes.length > 0) {
      lines.push('', `**Watch Out (Common Trap):**`, `- Wrong: *${mistakes[0].wrong}*`, `- Right: **${mistakes[0].right}** — ${mistakes[0].reason}`);
    }

    lines.push(
      '',
      `**Exam Tip:** ${matchedChapter.cuetPatternNotes}`,
      '',
      `*(Generated from stored syllabus notes by Offline Rule Tutor — add GEMINI_API_KEY or OPENAI_API_KEY in .env for interactive LLM replies.)*`
    );

    return { reply: lines.join('\n'), providerUsed: 'OFFLINE_RULE_TUTOR', isLiveLlm: false };
  }

  // Check if asking about weak topics / what to study / strategy
  if (lower.includes('weak') || lower.includes('recommend') || lower.includes('study') || lower.includes('score') || lower.includes('plan')) {
    const lines = [
      `**Personalised CUET English Guidance for ${analytics.user.name}**`,
      ``,
      `• **Current Accuracy:** ${analytics.summary.overallAccuracy !== null ? `${analytics.summary.overallAccuracy}%` : 'No submitted PYQ attempts yet'}`,
      `• **Next Recommended Focus:** ${analytics.dailyRecommendation}`,
    ];
    if (analytics.weakestTopics.length > 0) {
      lines.push(
        `• **Weakest Chapters Right Now:** ${analytics.weakestTopics
          .slice(0, 3)
          .map((t) => `${t.title} (${t.accuracyPercent}%)`)
          .join(', ')}`
      );
    }
    lines.push(
      '',
      `Ask me any grammar topic name (e.g., *"Explain Subject-Verb Agreement"*, *"Tips for Para Jumbles"*, *"Reading Comprehension strategy"*) to see rules, traps, and examples.`,
      '',
      `*(Offline Rule & Syllabus Tutor mode — configure GEMINI_API_KEY or OPENAI_API_KEY in .env to enable live LLM tutoring.)*`
    );
    return { reply: lines.join('\n'), providerUsed: 'OFFLINE_RULE_TUTOR', isLiveLlm: false };
  }

  // General offline response
  return {
    reply: [
      `I am currently running in **Offline Rule & Syllabus Tutor** mode (no \`GEMINI_API_KEY\` or \`OPENAI_API_KEY\` is set in \`.env\`).`,
      ``,
      `I can help you immediately with:`,
      `• Any of the **55 CUET English chapters** — just mention a topic like *"Subject-Verb Agreement"*, *"Conditionals"*, *"Tenses"*, *"Narration"*, *"Para Jumbles"*, *"Oxymoron"*, or *"Reading Comprehension"*.`,
      `• **Your live performance & what to study next** — ask *"What are my weak topics?"* or *"What should I study today?"*`,
      `• **Explaining a specific PYQ** — click *"Ask AI Tutor"* on any question in your Mistake Notebook or Test Review.`,
    ].join('\n'),
    providerUsed: 'OFFLINE_RULE_TUTOR',
    isLiveLlm: false,
  };
}
