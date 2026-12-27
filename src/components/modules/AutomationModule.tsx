import React, { useState, useMemo } from 'react';
import { Play, Plus, Search, ArrowRight, ShieldCheck } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { WorkflowRule } from '../../types/school';
import {
  Button,
  Field,
  Modal,
  PageHeader,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives';

const CATEGORIES: ('All' | WorkflowRule['category'])[] = [
  'All',
  'Admissions',
  'Attendance',
  'Academics',
  'Finance',
  'Operations',
  'Communication',
];

export function AutomationModule() {
  const { data, updateData, notify } = useSchool();
  const [tab, setTab] = useState<'templates' | 'logs'>('templates');
  const [category, setCategory] = useState<'All' | WorkflowRule['category']>('All');
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: 'Operations' as WorkflowRule['category'],
    trigger: 'On Record Updated',
    condition: 'status == Overdue',
    action: 'Notify Admin & Queue Email',
    approvalRequired: true,
    description: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.workflows.filter((w) => {
      if (category !== 'All' && w.category !== category) return false;
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.trigger.toLowerCase().includes(q) ||
        w.action.toLowerCase().includes(q)
      );
    });
  }, [data.workflows, category, query]);

  const toggleActive = (id: string) => {
    updateData(
      (prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) => (w.id === id ? { ...w, active: !w.active } : w)),
      }),
      'automation',
      { module: 'Automation', action: 'Toggled workflow status', target: id },
    );
  };

  const toggleApproval = (id: string) => {
    updateData(
      (prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === id ? { ...w, approvalRequired: !w.approvalRequired } : w,
        ),
      }),
      'automation',
      { module: 'Automation', action: 'Updated approval gate', target: id },
    );
  };

  const testRunWorkflow = (wf: WorkflowRule) => {
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    let summary = `Simulated "${wf.trigger}" → evaluated "${wf.condition}" → prepared "${wf.action}".`;
    if (wf.category === 'Attendance') {
      const flagged = data.students.filter((s) => s.attendancePct < data.school.attendanceThreshold);
      summary = `Evaluated ${data.students.length} students. Matched ${flagged.length} below ${data.school.attendanceThreshold}% (${flagged.map((s) => s.name).join(', ') || 'none'}).`;
    } else if (wf.category === 'Finance') {
      const overdue = data.fees.filter((f) => f.status === 'Overdue');
      summary = `Evaluated ${data.fees.length} invoices. Found ${overdue.length} overdue invoice(s) (${overdue.map((f) => f.invoiceNo).join(', ') || 'none'}).`;
    } else if (wf.category === 'Academics') {
      const pending = data.homework.filter((h) => h.status !== 'Graded');
      summary = `Evaluated ${data.homework.length} assignments. ${pending.length} open/overdue requiring follow-up.`;
    }

    updateData(
      (prev) => ({
        ...prev,
        workflows: prev.workflows.map((w) =>
          w.id === wf.id ? { ...w, runCount: w.runCount + 1, lastRun: now } : w,
        ),
        workflowLogs: [
          {
            id: `wl-${Date.now()}`,
            workflowId: wf.id,
            workflowName: wf.name,
            triggerEvent: `Test Run · ${wf.trigger}`,
            status: wf.approvalRequired ? 'Awaiting Approval' : 'Completed',
            summary,
            timestamp: now,
          },
          ...prev.workflowLogs,
        ],
      }),
      'automation',
      { module: 'Automation', action: 'Executed workflow test run', target: wf.name },
    );
    notify(
      wf.approvalRequired
        ? `Test run logged as Awaiting Approval for "${wf.name}".`
        : `Executed "${wf.name}" successfully.`,
      'success',
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const rule: WorkflowRule = {
      id: `wf-custom-${Date.now()}`,
      name: form.name.trim(),
      category: form.category,
      trigger: form.trigger,
      condition: form.condition,
      action: form.action,
      active: true,
      approvalRequired: form.approvalRequired,
      runCount: 0,
      description: form.description.trim() || `Custom workflow: ${form.trigger} → ${form.action}`,
    };
    updateData(
      (prev) => ({ ...prev, workflows: [rule, ...prev.workflows] }),
      'automation',
      { module: 'Automation', action: 'Created custom workflow', target: rule.name },
    );
    setCreateOpen(false);
    setForm({
      name: '',
      category: 'Operations',
      trigger: 'On Record Updated',
      condition: 'status == Overdue',
      action: 'Notify Admin & Queue Email',
      approvalRequired: true,
      description: '',
    });
    notify(`Created workflow "${rule.name}".`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 15 · Event-Driven Engine & 35 Prebuilt Templates"
        title="Automation Studio"
        subtitle="Configure Trigger → Condition → Action rules with approval gates, live test runs, and full execution logs."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Workflow
          </Button>
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)] w-fit">
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] cursor-pointer ${
              tab === 'templates'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-secondary)]'
            }`}
          >
            Workflows ({data.workflows.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('logs')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] cursor-pointer ${
              tab === 'logs'
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-secondary)]'
            }`}
          >
            Execution Logs ({data.workflowLogs.length})
          </button>
        </div>

        {tab === 'templates' && (
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-[var(--color-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search 35+ templates..."
              className={`${inputClass} pl-9`}
            />
          </div>
        )}
      </div>

      {tab === 'templates' ? (
        <>
          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-[var(--radius-small)] border transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[var(--color-primary-light)] border-[var(--color-primary)] text-[var(--color-primary)]'
                    : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((wf) => (
              <Surface key={wf.id} className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs text-[var(--color-text-secondary)]">{wf.category}</span>
                    <button
                      type="button"
                      onClick={() => toggleActive(wf.id)}
                      className={`text-xs font-semibold cursor-pointer ${
                        wf.active ? 'text-[var(--color-success)]' : 'text-[var(--color-text-secondary)]'
                      }`}
                    >
                      {wf.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--color-text-primary)]">{wf.name}</h3>
                  <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">{wf.description}</p>

                  {/* Visual Trigger → Condition → Action chain */}
                  <div className="pt-2 space-y-1 text-[11px] font-mono-num text-[var(--color-text-secondary)]">
                    <div className="flex items-center gap-1.5">
                      <ArrowRight className="h-3 w-3 text-[var(--color-primary)] shrink-0" />
                      <span className="truncate">IF {wf.trigger}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ArrowRight className="h-3 w-3 text-[var(--color-warning)] shrink-0" />
                      <span className="truncate">WHEN {wf.condition}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ArrowRight className="h-3 w-3 text-[var(--color-success)] shrink-0" />
                      <span className="truncate">THEN {wf.action}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--color-border)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleApproval(wf.id)}
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] cursor-pointer"
                  >
                    <ShieldCheck
                      className={`h-3.5 w-3.5 ${
                        wf.approvalRequired ? 'text-[var(--color-primary)]' : 'opacity-40'
                      }`}
                    />
                    {wf.approvalRequired ? 'Approval gate on' : 'Auto-execute'}
                  </button>
                  <Button size="sm" variant="outline" onClick={() => testRunWorkflow(wf)}>
                    <Play className="h-3 w-3" />
                    Test Run
                  </Button>
                </div>
              </Surface>
            ))}
          </div>
        </>
      ) : (
        <Surface className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Workflow</th>
                <th className="py-3 px-4">Trigger Event</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {data.workflowLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="py-3 px-4 font-medium whitespace-nowrap">{log.workflowName}</td>
                  <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{log.triggerEvent}</td>
                  <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)] max-w-md">{log.summary}</td>
                  <td className="py-3 px-4">
                    <StatusText
                      status={log.status}
                      tone={log.status === 'Completed' ? 'success' : log.status === 'Awaiting Approval' ? 'warning' : 'neutral'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Custom Workflow">
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Workflow Name *">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Friday Missing Homework Digest" className={inputClass} />
          </Field>
          <Field label="Category">
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as WorkflowRule['category'] })} className={inputClass}>
              {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Trigger">
            <input value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Condition">
            <input value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Action">
            <input value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value })} className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={form.approvalRequired}
              onChange={(e) => setForm({ ...form, approvalRequired: e.target.checked })}
            />
            <span>Require administrator approval before executing sensitive actions</span>
          </label>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Create Rule</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
