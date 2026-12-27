import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { AnnouncementRecord } from '../../types/school';
import { Button, Field, PageHeader, StatusText, Surface, inputClass, textareaClass } from '../ui/Primitives';

export function CommunicationModule() {
  const { data, activeRole, updateData, notify } = useSchool();
  const canSend = activeRole === 'admin' || activeRole === 'teacher';

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<AnnouncementRecord['audience']>('All');
  const [priority, setPriority] = useState<AnnouncementRecord['priority']>('Normal');
  const [draftTopic, setDraftTopic] = useState('');
  const [drafting, setDrafting] = useState(false);

  const handleAiDraft = async () => {
    const promptTopic = draftTopic.trim() || title.trim();
    if (!promptTopic) {
      notify('Enter a short topic for the AI draft first.', 'error');
      return;
    }
    setDrafting(true);
    try {
      const res = await fetch('/api/ai/draft-announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: promptTopic,
          audience: audience.toLowerCase(),
          tone: priority === 'Urgent' ? 'urgent' : 'warm',
          schoolName: data.school.name,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to draft announcement');
      setTitle(json.draft.title || '');
      setBody(json.draft.body || '');
      notify('AI drafted announcement ready for review.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to generate draft', 'error');
    } finally {
      setDrafting(false);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const item: AnnouncementRecord = {
      id: `ann-${Date.now()}`,
      title: title.trim(),
      body: body.trim(),
      audience,
      authorName: data.school.principalName,
      channels: priority === 'Urgent' ? ['Email', 'SMS', 'WhatsApp', 'Push'] : ['Email', 'Push', 'Portal'],
      priority,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      deliveredCount: audience === 'All' ? 412 : audience === 'Parents' ? 168 : 34,
    };
    updateData(
      (prev) => ({ ...prev, announcements: [item, ...prev.announcements] }),
      'operations',
      { module: 'Communication', action: 'Published announcement', target: item.title },
    );
    setTitle('');
    setBody('');
    setDraftTopic('');
    notify(`Announcement published to ${item.deliveredCount} recipients.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 11 · Announcements & Multi-Channel Notices"
        title="Communication Center"
        subtitle="Publish school-wide or class notices, draft copy with Gemini AI, and track delivery channels."
      />

      <div className="grid lg:grid-cols-12 gap-6">
        {canSend && (
          <Surface className="lg:col-span-5 p-6">
            <h2 className="text-base font-semibold mb-4">Compose Announcement</h2>
            <form onSubmit={handlePublish} className="space-y-4">
              <div className="p-3.5 rounded-[var(--radius-small)] bg-[var(--color-primary-light)]/50 border border-[var(--color-border)] space-y-2.5">
                <p className="text-xs font-medium text-[var(--color-text-primary)]">
                  Draft with AI Assistant
                </p>
                <div className="flex gap-2">
                  <input
                    value={draftTopic}
                    onChange={(e) => setDraftTopic(e.target.value)}
                    placeholder="e.g. Tomorrow's math exam starts 08:30"
                    className={inputClass}
                  />
                  <Button type="button" size="sm" variant="outline" loading={drafting} onClick={handleAiDraft}>
                    <Sparkles className="h-3.5 w-3.5" />
                    Draft
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Audience">
                  <select value={audience} onChange={(e) => setAudience(e.target.value as AnnouncementRecord['audience'])} className={inputClass}>
                    <option>All</option>
                    <option>Parents</option>
                    <option>Teachers</option>
                    <option>Students</option>
                    <option>Class</option>
                  </select>
                </Field>
                <Field label="Priority">
                  <select value={priority} onChange={(e) => setPriority(e.target.value as AnnouncementRecord['priority'])} className={inputClass}>
                    <option>Normal</option>
                    <option>Important</option>
                    <option>Urgent</option>
                  </select>
                </Field>
              </div>
              <Field label="Headline *">
                <input required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Message Body *">
                <textarea required rows={5} value={body} onChange={(e) => setBody(e.target.value)} className={textareaClass} />
              </Field>
              <Button type="submit" className="w-full">
                <Send className="h-4 w-4" />
                Publish Notice
              </Button>
            </form>
          </Surface>
        )}

        <Surface className={canSend ? 'lg:col-span-7 p-6' : 'lg:col-span-12 p-6'}>
          <h2 className="text-base font-semibold mb-4">Published Notices</h2>
          <div className="divide-y divide-[var(--color-border)]">
            {data.announcements.map((a) => (
              <article key={a.id} className="py-4 first:pt-0">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{a.title}</h3>
                  <StatusText
                    status={a.priority}
                    tone={a.priority === 'Urgent' ? 'danger' : a.priority === 'Important' ? 'warning' : 'neutral'}
                  />
                </div>
                <p className="text-sm text-[var(--color-text-secondary)] mt-1.5 leading-relaxed whitespace-pre-line">
                  {a.body}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--color-text-secondary)]">
                  <span>{a.authorName}</span>
                  <span>·</span>
                  <span>{a.audience}</span>
                  <span>·</span>
                  <span>{a.channels.join(', ')}</span>
                  <span>·</span>
                  <span className="font-mono-num">{a.deliveredCount} delivered</span>
                  <span>·</span>
                  <span className="font-mono-num">{a.createdAt}</span>
                </div>
              </article>
            ))}
          </div>
        </Surface>
      </div>
    </div>
  );
}
