import React, { useState } from 'react';
import { Send, Printer, Sparkles, FileText } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { GeneratedPaper } from '../../types/school';
import { Button, Field, PageHeader, Surface, inputClass, textareaClass } from '../ui/Primitives';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Show all students with attendance below the configured threshold.',
  'Prepare a summary of today’s attendance.',
  'Find assignments that have not been fully graded or submitted.',
  'List overdue fee invoices and recommended follow-up actions.',
];

export function AiAssistantModule() {
  const { data, activeRole, getAuthorizedContextSummary, notify } = useSchool();
  const [tab, setTab] = useState<'assistant' | 'paper' | 'summarizer'>('assistant');

  // Assistant state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: `Hello. I am the SCHOOLNEX Intelligence Assistant for ${data.school.name}, scoped strictly to your ${activeRole.toUpperCase()} permissions. Ask me about attendance, overdue fees, homework, exams, or summaries.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);

  // Paper generator state
  const [paperForm, setPaperForm] = useState({
    subject: 'Physics',
    grade: 'Class 10',
    topic: 'Light – Reflection & Refraction (NCERT)',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard' | 'mixed',
    totalMarks: 25,
    questionCount: 5,
    includeAnswerKey: true,
  });
  const [generatingPaper, setGeneratingPaper] = useState(false);
  const [generatedPaper, setGeneratedPaper] = useState<GeneratedPaper | null>(null);

  // Summarizer state
  const [sumKind, setSumKind] = useState<'attendance' | 'academics' | 'document'>('attendance');
  const [sumText, setSumText] = useState('');
  const [summarizing, setSummarizing] = useState(false);
  const [summaryOutput, setSummaryOutput] = useState('');

  const sendQuery = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || asking) return;
    setInput('');
    const nextHistory: ChatMessage[] = [...messages, { role: 'user', text: q }];
    setMessages(nextHistory);
    setAsking(true);
    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          role: activeRole,
          schoolName: data.school.name,
          contextSummary: getAuthorizedContextSummary(),
          history: nextHistory.slice(-8),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'AI assistant failed');
      setMessages((prev) => [...prev, { role: 'assistant', text: json.reply }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${msg}` }]);
      notify(msg, 'error');
    } finally {
      setAsking(false);
    }
  };

  const handleGeneratePaper = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingPaper(true);
    try {
      const res = await fetch('/api/ai/generate-paper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paperForm),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Paper generation failed');
      setGeneratedPaper(json.paper);
      notify('Question paper generated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Generation failed', 'error');
    } finally {
      setGeneratingPaper(false);
    }
  };

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = sumText.trim() || getAuthorizedContextSummary();
    if (content.length < 10) return;
    setSummarizing(true);
    try {
      const res = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: sumKind,
          content,
          schoolName: data.school.name,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Summarization failed');
      setSummaryOutput(json.summary);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Summarization failed', 'error');
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`Module 14 · Role-Scoped Intelligence (${activeRole.toUpperCase()})`}
        title="AI School Assistant"
        subtitle="Query authorized school records, generate structured exam question papers, and summarize academic or administrative documents."
      />

      <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)] w-fit flex-wrap no-print">
        {(
          [
            { id: 'assistant', label: 'School Assistant' },
            { id: 'paper', label: 'Question Paper Generator' },
            { id: 'summarizer', label: 'Document Summarizer' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'assistant' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <Surface className="lg:col-span-8 flex flex-col h-[560px]">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-[var(--radius-medium)] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[var(--color-primary)] text-white'
                        : 'bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)]'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {asking && (
                <div className="flex justify-start">
                  <div className="rounded-[var(--radius-medium)] px-4 py-3 text-xs text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]">
                    Analyzing authorized school records…
                  </div>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuery(input);
              }}
              className="p-4 border-t border-[var(--color-border)] flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about attendance, overdue fees, homework, or summaries..."
                className={inputClass}
              />
              <Button type="submit" loading={asking}>
                <Send className="h-4 w-4" />
                Ask
              </Button>
            </form>
          </Surface>

          <Surface className="lg:col-span-4 p-6 space-y-4 h-fit">
            <h2 className="text-sm font-semibold">Suggested Queries</h2>
            <div className="space-y-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendQuery(q)}
                  className="w-full text-left p-3 rounded-[var(--radius-small)] border border-[var(--color-border)] hover:border-[var(--color-primary)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--color-text-secondary)] pt-3 border-t border-[var(--color-border)] leading-relaxed">
              Responses are strictly scoped to your active role and live school records. Sensitive actions require explicit approval.
            </p>
          </Surface>
        </div>
      )}

      {tab === 'paper' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <Surface className="lg:col-span-4 p-6 h-fit no-print">
            <h2 className="text-base font-semibold mb-4">Paper Configuration</h2>
            <form onSubmit={handleGeneratePaper} className="space-y-4">
              <Field label="Subject">
                <input required value={paperForm.subject} onChange={(e) => setPaperForm({ ...paperForm, subject: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Grade / Class">
                <input required value={paperForm.grade} onChange={(e) => setPaperForm({ ...paperForm, grade: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Topic / Chapter">
                <input required value={paperForm.topic} onChange={(e) => setPaperForm({ ...paperForm, topic: e.target.value })} className={inputClass} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Difficulty">
                  <select value={paperForm.difficulty} onChange={(e) => setPaperForm({ ...paperForm, difficulty: e.target.value as 'easy' | 'medium' | 'hard' | 'mixed' })} className={inputClass}>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                    <option value="mixed">Mixed</option>
                  </select>
                </Field>
                <Field label="Questions">
                  <input type="number" min={3} max={20} value={paperForm.questionCount} onChange={(e) => setPaperForm({ ...paperForm, questionCount: Number(e.target.value) })} className={inputClass} />
                </Field>
              </div>
              <Field label="Total Marks">
                <input type="number" min={5} max={100} value={paperForm.totalMarks} onChange={(e) => setPaperForm({ ...paperForm, totalMarks: Number(e.target.value) })} className={inputClass} />
              </Field>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input type="checkbox" checked={paperForm.includeAnswerKey} onChange={(e) => setPaperForm({ ...paperForm, includeAnswerKey: e.target.checked })} />
                <span>Include answer key & grading notes</span>
              </label>
              <Button type="submit" loading={generatingPaper} className="w-full">
                <Sparkles className="h-4 w-4" />
                Generate Question Paper
              </Button>
            </form>
          </Surface>

          <Surface className="lg:col-span-8 p-6">
            {!generatedPaper ? (
              <div className="py-16 text-center text-[var(--color-text-secondary)] space-y-2">
                <FileText className="h-8 w-8 mx-auto opacity-40" />
                <p className="text-sm font-medium text-[var(--color-text-primary)]">No question paper generated yet</p>
                <p className="text-xs">Configure subject, topic, and marks to create a structured printable assessment.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-[var(--color-border)] pb-4">
                  <div>
                    <h3 className="text-xl font-bold font-display">{generatedPaper.title}</h3>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-1">
                      {paperForm.grade} · {paperForm.subject} · {generatedPaper.estimatedMinutes} min · {paperForm.totalMarks} marks
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => window.print()} className="no-print">
                    <Printer className="h-3.5 w-3.5" />
                    Print
                  </Button>
                </div>
                <div className="space-y-1 text-xs text-[var(--color-text-secondary)]">
                  {generatedPaper.instructions.map((ins, i) => (
                    <p key={i}>{i + 1}. {ins}</p>
                  ))}
                </div>
                <div className="divide-y divide-[var(--color-border)]">
                  {generatedPaper.questions.map((q) => (
                    <div key={q.number} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm font-medium">
                          {q.number}. {q.prompt}
                        </p>
                        <span className="text-xs font-mono-num text-[var(--color-text-secondary)] shrink-0">
                          {q.type} · {q.marks}m
                        </span>
                      </div>
                      {q.options && q.options.length > 0 && (
                        <ul className="pl-5 text-xs text-[var(--color-text-secondary)] space-y-1 list-disc">
                          {q.options.map((opt, oi) => (
                            <li key={oi}>{opt}</li>
                          ))}
                        </ul>
                      )}
                      {paperForm.includeAnswerKey && (
                        <p className="text-xs text-[var(--color-success)] pt-1">
                          Answer: {q.answer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Surface>
        </div>
      )}

      {tab === 'summarizer' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Surface className="p-6">
            <form onSubmit={handleSummarize} className="space-y-4">
              <Field label="Summary Type">
                <select value={sumKind} onChange={(e) => setSumKind(e.target.value as 'attendance' | 'academics' | 'document')} className={inputClass}>
                  <option value="attendance">Attendance Summary (defaults to live records)</option>
                  <option value="academics">Academic Performance Summary</option>
                  <option value="document">Custom Policy / Document Text</option>
                </select>
              </Field>
              <Field label="Content (leave blank to summarize live school records)">
                <textarea rows={8} value={sumText} onChange={(e) => setSumText(e.target.value)} placeholder="Paste policy document, meeting notes, or leave blank to use current authorized school records..." className={textareaClass} />
              </Field>
              <Button type="submit" loading={summarizing}>
                <Sparkles className="h-4 w-4" />
                Generate Summary
              </Button>
            </form>
          </Surface>
          <Surface className="p-6">
            <h2 className="text-base font-semibold mb-3">Executive Summary</h2>
            {summaryOutput ? (
              <div className="text-sm text-[var(--color-text-primary)] leading-relaxed whitespace-pre-wrap">
                {summaryOutput}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Your concise AI-generated briefing will appear here.
              </p>
            )}
          </Surface>
        </div>
      )}
    </div>
  );
}
