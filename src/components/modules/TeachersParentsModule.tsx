import React, { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { TeacherRecord } from '../../types/school';
import {
  Button,
  Field,
  Modal,
  PageHeader,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives';
import { generateId } from '../../lib/utils';

export function TeachersModule() {
  const { data, updateData, notify } = useSchool();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    department: 'Mathematics',
    subjects: '',
    classesAssigned: 'Class 10 A',
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const record: TeacherRecord = {
      id: `tch-${Date.now()}`,
      employeeId: generateId('EMP'),
      name: form.name.trim(),
      email: form.email.trim() || `${form.name.toLowerCase().replace(/\s+/g, '.')}@vidyasagar.edu.in`,
      phone: '+91 98201 77412',
      department: form.department,
      subjects: form.subjects ? form.subjects.split(',').map((s) => s.trim()).filter(Boolean) : [form.department],
      classesAssigned: [form.classesAssigned],
      workloadHours: 18,
      maxWorkloadHours: 28,
      attendancePct: 100,
      leaveBalance: 12,
      performanceScore: 90,
      status: 'Active',
    };
    updateData(
      (prev) => ({ ...prev, teachers: [record, ...prev.teachers] }),
      'directory',
      { module: 'Teachers', action: 'Added faculty profile', target: record.employeeId },
    );
    setAddOpen(false);
    setForm({ name: '', email: '', department: 'Mathematics', subjects: '', classesAssigned: 'Class 10 A' });
    notify(`Added ${record.name} (${record.employeeId}).`, 'success');
  };

  const handleLeaveDecision = (leaveId: string, status: 'Approved' | 'Rejected') => {
    updateData(
      (prev) => ({
        ...prev,
        leaveRequests: prev.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status } : l)),
      }),
      'operations',
      { module: 'Leave', action: `${status} leave request`, target: leaveId },
    );
    notify(`Leave request ${status.toLowerCase()}.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 03 · Faculty Directory, Workload & Leaves"
        title="Teachers & Staff"
        subtitle="Track employee IDs, subject mappings, weekly teaching load, attendance, and leave approvals."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Teacher
          </Button>
        }
      />

      <Surface className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
              <th className="py-3 px-4">Employee ID</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Subjects</th>
              <th className="py-3 px-4">Weekly Load</th>
              <th className="py-3 px-4 text-right">Attendance</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {data.teachers.map((t) => {
              const pct = Math.min(100, Math.round((t.workloadHours / t.maxWorkloadHours) * 100));
              return (
                <tr key={t.id} className="hover:bg-[var(--color-surface-secondary)]/60">
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">{t.employeeId}</td>
                  <td className="py-3 px-4 font-medium">{t.name}</td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">{t.department}</td>
                  <td className="py-3 px-4 text-[var(--color-text-secondary)]">{t.subjects.join(', ')}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2 min-w-[120px]">
                      <div className="flex-1 h-1.5 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                        <div className="h-full bg-[var(--color-primary)] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-mono-num text-[var(--color-text-secondary)]">
                        {t.workloadHours}/{t.maxWorkloadHours}h
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num">{t.attendancePct.toFixed(1)}%</td>
                  <td className="py-3 px-4">
                    <StatusText
                      status={t.status}
                      tone={t.status === 'Active' ? 'success' : t.status === 'On Leave' ? 'warning' : 'neutral'}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Surface>

      <Surface className="p-6">
        <h2 className="text-base font-semibold mb-4">Leave Applications & Approvals</h2>
        <div className="divide-y divide-[var(--color-border)]">
          {data.leaveRequests.map((lr) => (
            <div key={lr.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">
                  {lr.applicantName} <span className="text-xs font-normal text-[var(--color-text-secondary)]">· {lr.role}</span>
                </p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                  {lr.fromDate} to {lr.toDate} · {lr.reason}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {lr.status === 'Pending' ? (
                  <>
                    <Button size="sm" variant="outline" onClick={() => handleLeaveDecision(lr.id, 'Approved')}>
                      <Check className="h-3.5 w-3.5 text-[var(--color-success)]" />
                      Approve
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleLeaveDecision(lr.id, 'Rejected')}>
                      <X className="h-3.5 w-3.5 text-[var(--color-danger)]" />
                      Reject
                    </Button>
                  </>
                ) : (
                  <StatusText status={lr.status} tone={lr.status === 'Approved' ? 'success' : 'danger'} />
                )}
              </div>
            </div>
          ))}
        </div>
      </Surface>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Teacher / Staff Member">
        <form onSubmit={handleAdd} className="space-y-4">
          <Field label="Full Name *">
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Email">
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Department">
              <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className={inputClass}>
                <option>Mathematics</option>
                <option>Sciences</option>
                <option>Humanities</option>
                <option>Computer Science</option>
                <option>Chemistry</option>
              </select>
            </Field>
            <Field label="Assigned Class">
              <select value={form.classesAssigned} onChange={(e) => setForm({ ...form, classesAssigned: e.target.value })} className={inputClass}>
                {data.classes.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Subjects (comma-separated)">
            <input value={form.subjects} onChange={(e) => setForm({ ...form, subjects: e.target.value })} placeholder="Mathematics, Trigonometry" className={inputClass} />
          </Field>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Save Faculty</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ParentsModule() {
  const { data, updateData, notify } = useSchool();

  const toggleVerified = (id: string) => {
    updateData(
      (prev) => ({
        ...prev,
        parents: prev.parents.map((p) => (p.id === id ? { ...p, verified: !p.verified } : p)),
      }),
      'directory',
      { module: 'Parents', action: 'Updated parent verification', target: id },
    );
    notify('Parent verification status updated.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 04 · Guardians & Family Relationships"
        title="Parent Management"
        subtitle="Manage guardian verification, linked students, emergency contacts, and preferred notification channels."
      />
      <Surface className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
              <th className="py-3 px-4">Guardian Name</th>
              <th className="py-3 px-4">Linked Children</th>
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-4">Channel</th>
              <th className="py-3 px-4">Last Active</th>
              <th className="py-3 px-4">Verification</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {data.parents.map((p) => (
              <tr key={p.id} className="hover:bg-[var(--color-surface-secondary)]/60">
                <td className="py-3 px-4">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">{p.relation}</p>
                </td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">
                  {p.linkedStudentNames.join(', ')}
                </td>
                <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">
                  {p.phone}
                </td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">{p.preferredChannel}</td>
                <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{p.lastActive}</td>
                <td className="py-3 px-4">
                  <StatusText status={p.verified ? 'Verified' : 'Pending'} tone={p.verified ? 'success' : 'warning'} />
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleVerified(p.id)}
                    className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    {p.verified ? 'Revoke' : 'Verify'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>
    </div>
  );
}
