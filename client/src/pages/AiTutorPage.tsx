import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bot, Send, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';

interface TutorMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  providerUsed: string;
  createdAt: string;
}

const SUGGESTED_PROMPTS = [
  'Explain Subject-Verb Agreement rules and common CUET traps',
  'How should I approach Reading Comprehension to save time?',
  'What are my weakest English topics right now?',
  'Explain Difference between Simile, Metaphor, and Oxymoron',
  'Tips for solving Para Jumbles quickly',
];

export function AiTutorPage() {
  const [searchParams] = useSearchParams();
  const linkedQuestionId = searchParams.get('questionId') || undefined;

  const [messages, setMessages] = useState<TutorMsg[]>([]);
  const [provider, setProvider] = useState<string>('OFFLINE_RULE_TUTOR');
  const [input, setInput] = useState(
    linkedQuestionId ? 'Explain why the official answer is correct and teach the rule simply.' : ''
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ messages: TutorMsg[]; configuredProvider: string }>('/tutor/history').then(
      (res) => {
        setMessages(res.messages);
        setProvider(res.configuredProvider);
      }
    );
  }, []);

  const sendMessage = async (text: string) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      const res = await apiRequest<{
        userMessage: TutorMsg;
        assistantMessage: TutorMsg;
        providerUsed: string;
      }>('/tutor/ask', {
        method: 'POST',
        body: JSON.stringify({
          message: text.trim(),
          questionId: linkedQuestionId,
        }),
      });
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
      setProvider(res.providerUsed);
      setInput('');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const clearHistory = async () => {
    await apiRequest('/tutor/history', { method: 'DELETE' });
    setMessages([]);
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
            <Bot className="h-6 w-6 text-indigo-600" />
            Personal English Study Assistant
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {provider === 'OFFLINE_RULE_TUTOR'
              ? 'Offline Rule & Syllabus Tutor active (No GEMINI_API_KEY or OPENAI_API_KEY configured in .env — uses stored rules & your real performance).'
              : `Live LLM Tutor connected via ${provider}.`}
          </p>
        </div>

        <button
          type="button"
          onClick={clearHistory}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Chat
        </button>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => void sendMessage(p)}
            className="rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
          >
            {p}
          </button>
        ))}
      </div>

      {/* Message Feed */}
      <div className="min-h-[360px] space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        {messages.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Ask any CUET English grammar, vocabulary, reading comprehension, or mistake question below.
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-100'
                }`}
              >
                <div className="whitespace-pre-line">{m.content}</div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a grammar rule, RC tip, vocabulary trick, or weak area..."
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
          {busy ? 'Thinking...' : 'Ask'}
        </button>
      </form>
    </div>
  );
}
