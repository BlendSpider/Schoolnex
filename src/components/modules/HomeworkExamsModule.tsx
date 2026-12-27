import React, { useState } from 'react';
import { Plus, CheckCircle2, Printer, Sparkles } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { HomeworkRecord } from '../../types/school';
import {
  Button,
  Field,
  Modal,
  PageHeader,
  StatusText,
  Surface,
  inputClass,
  textareaClass,
} from '../ui/Primitives';
import { formatDate } from '../../lib/utils';
import { StudentAvatar } from '../ui/SchoolLogo';

export function HomeworkModule() {
  const { data, activeRole, updateData, notify } = useSchool();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    className: 'Class 10 A',
    subject: 'Mathematics',
    dueDate: '2027-01-05',
    description: '',
  });
  const canEdit = activeRole === 'admin' || activeRole === 'teacher';

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const hw: HomeworkRecord = {
      id: `hw-${Date.now()}`,
      title: form.title.trim(),
      className: form.className,
      subject: form.subject,
      teacherName: data.teachers[0]?.name || 'Faculty',
      dueDate: form.dueDate,
      description: form.description.trim() || 'Complete the assigned chapter exercises and submit before the deadline.',
      submissionsCount: 0,
      totalStudents: 30,
      status: 'Open',
    };
    updateData(
      (prev) => ({ ...prev, homework: [hw, ...prev.homework] }),
      'academics',
      { module: 'Homework', action: 'Published assignment', target: hw.title },
    );
    setAddOpen(false);
    setForm({ title: '', className: 'Class 10 A', subject: 'Mathematics', dueDate: '2027-01-05', description: '' });
    notify(`Assigned "${hw.title}" to ${hw.className}.`, 'success');
  };

  const markGraded = (id: string) => {
    updateData(
      (prev) => ({
        ...prev,
        homework: prev.homework.map((h) =>
          h.id === id ? { ...h, status: 'Graded', submissionsCount: h.totalStudents } : h,
        ),
      }),
      'academics',
      { module: 'Homework', action: 'Marked assignment graded', target: id },
    );
    notify('Assignment marked as graded.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 08 · Assignments & Submission Tracking"
        title="Homework & Assignments"
        subtitle="Create subject-wise assignments, monitor submission ratios, and finalize grading."
        actions={
          canEdit && (
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Assignment
            </Button>
          )
        }
      />

      <div className="grid md:grid-cols-2 gap-5">
        {data.homework.map((hw) => {
          const pct = Math.round((hw.submissionsCount / Math.max(1, hw.totalStudents)) * 100);
          return (
            <Surface key={hw.id} className="p-6 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    {hw.className} · {hw.subject} · Due {formatDate(hw.dueDate)}
                  </p>
                  <StatusText
                    status={hw.status}
                    tone={hw.status === 'Graded' ? 'success' : hw.status === 'Overdue' ? 'danger' : 'info'}
                  />
                </div>
                <h2 className="text-base font-semibold mt-1.5">{hw.title}</h2>
                <p className="text-sm text-[var(--color-text-secondary)] mt-1 leading-relaxed">
                  {hw.description}
                </p>
              </div>
              <div className="space-y-3 pt-3 border-t border-[var(--color-border)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--color-text-secondary)]">Submissions</span>
                  <span className="font-mono-num font-medium">
                    {hw.submissionsCount}/{hw.totalStudents} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                  <div className="h-full bg-[var(--color-primary)] rounded-full" style={{ width: `${pct}%` }} />
                </div>
                {canEdit && hw.status !== 'Graded' && (
                  <Button size="sm" variant="outline" onClick={() => markGraded(hw.id)}>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" />
                    Mark All Graded
                  </Button>
                )}
              </div>
            </Surface>
          );
        })}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Homework Assignment">
        <form onSubmit={handleCreate} className="space-y-4">
          <Field label="Title *">
            <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Chapter 7 Practice Problems" className={inputClass} />
          </Field>
          <div className="grid sm:grid-cols-3 gap-3">
            <Field label="Class">
              <select value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} className={inputClass}>
                {data.classes.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Subject">
              <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Due Date">
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <Field label="Instructions">
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={textareaClass} />
          </Field>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit">Publish Assignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ExamsModule() {
  const { data, activeRole, updateData, notify, setActiveModule } = useSchool();
  const [reportCardOpen, setReportCardOpen] = useState(false);
  const canEdit = activeRole === 'admin' || activeRole === 'teacher';

  const approveMark = (id: string) => {
    updateData(
      (prev) => ({
        ...prev,
        marks: prev.marks.map((m) => (m.id === id ? { ...m, approved: true } : m)),
      }),
      'academics',
      { module: 'Examinations', action: 'Approved marks entry', target: id },
    );
    notify('Result approved and published to student portal.', 'success');
  };

  const sampleStudent = data.students[0];
  const reportMarks = data.marks.filter((m) => m.studentId === sampleStudent?.id);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 09 · Examination Schedule, Approvals & Report Cards"
        title="Examinations & Results"
        subtitle="Manage assessments, verify marks before publishing, print report cards, and launch AI paper generation."
        actions={
          <>
            <Button variant="outline" onClick={() => setReportCardOpen(true)}>
              <Printer className="h-4 w-4" />
              Report Card Preview
            </Button>
            {canEdit && (
              <Button onClick={() => setActiveModule('ai')}>
                <Sparkles className="h-4 w-4" />
                AI Question Paper
              </Button>
            )}
          </>
        }
      />

      <Surface className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
              <th className="py-3 px-4">Examination</th>
              <th className="py-3 px-4">Class</th>
              <th className="py-3 px-4">Mode</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-right">Duration</th>
              <th className="py-3 px-4 text-right">Max Marks</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {data.exams.map((ex) => (
              <tr key={ex.id} className="hover:bg-[var(--color-surface-secondary)]/60">
                <td className="py-3 px-4">
                  <p className="font-medium">{ex.title}</p>
                  <p className="text-xs text-[var(--color-text-secondary)]">{ex.term} · {ex.subject}</p>
                </td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">{ex.className}</td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">{ex.mode}</td>
                <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">{formatDate(ex.date)}</td>
                <td className="py-3 px-4 text-right font-mono-num">{ex.durationMinutes} min</td>
                <td className="py-3 px-4 text-right font-mono-num">{ex.maxMarks}</td>
                <td className="py-3 px-4">
                  <StatusText
                    status={ex.status}
                    tone={ex.status === 'Published' ? 'success' : ex.status === 'Grading' ? 'warning' : 'info'}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>

      <Surface className="overflow-x-auto">
        <div className="px-6 py-4 border-b border-[var(--color-border)]">
          <h2 className="text-base font-semibold">Marks Entry & Result Approval</h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Subject</th>
              <th className="py-3 px-4">Exam</th>
              <th className="py-3 px-4 text-right">Score</th>
              <th className="py-3 px-4">Grade</th>
              <th className="py-3 px-4">Approval</th>
              {canEdit && <th className="py-3 px-4 text-right">Action</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {data.marks.map((m) => {
              const stu = data.students.find((s) => s.id === m.studentId);
              return (
              <tr key={m.id}>
                <td className="py-3 px-4 font-medium whitespace-nowrap">
                  <div className="flex items-center gap-2.5">
                    <StudentAvatar name={m.studentName} src={stu?.avatar} size="sm" />
                    <span>{m.studentName}</span>
                  </div>
                </td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">{m.subject}</td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)]">{m.examTitle}</td>
                <td className="py-3 px-4 text-right font-mono-num">{m.score}/{m.maxMarks}</td>
                <td className="py-3 px-4 font-semibold">{m.grade}</td>
                <td className="py-3 px-4">
                  <StatusText status={m.approved ? 'Approved' : 'Pending Review'} tone={m.approved ? 'success' : 'warning'} />
                </td>
                {canEdit && (
                  <td className="py-3 px-4 text-right">
                    {!m.approved && (
                      <button
                        type="button"
                        onClick={() => approveMark(m.id)}
                        className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                )}
              </tr>
              );
            })}
          </tbody>
        </table>
      </Surface>

      <Modal
        open={reportCardOpen}
        onClose={() => setReportCardOpen(false)}
        title="Official Report Card Preview"
        maxWidth="max-w-2xl"
      >
        {sampleStudent && (
          <div className="space-y-6">
            <div className="border-b border-[var(--color-border)] pb-4 flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold font-display">{data.school.name}</h3>
                <p className="text-xs text-[var(--color-text-secondary)]">{data.school.campus} · Session {data.school.academicSession}</p>
              </div>
              <span className="text-xs font-mono-num text-[var(--color-text-secondary)]">
                {sampleStudent.studentId}
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-4 text-sm items-center">
              <div className="flex items-center gap-2.5">
                <StudentAvatar name={sampleStudent.name} src={sampleStudent.avatar} size="md" />
                <div>
                  <p className="text-xs text-[var(--color-text-secondary)]">Student</p>
                  <p className="font-semibold">{sampleStudent.name}</p>
                </div>
              </div>
              <div><p className="text-xs text-[var(--color-text-secondary)]">Class</p><p className="font-semibold">{sampleStudent.grade} {sampleStudent.section} · Roll #{sampleStudent.rollNo}</p></div>
              <div><p className="text-xs text-[var(--color-text-secondary)]">Attendance</p><p className="font-semibold font-mono-num">{sampleStudent.attendancePct.toFixed(1)}%</p></div>
            </div>
            <table className="w-full text-sm border border-[var(--color-border)]">
              <thead className="bg-[var(--color-surface-secondary)] text-xs">
                <tr>
                  <th className="py-2.5 px-3 text-left">Subject</th>
                  <th className="py-2.5 px-3 text-right">Marks</th>
                  <th className="py-2.5 px-3 text-right">Max</th>
                  <th className="py-2.5 px-3 text-center">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {reportMarks.map((rm) => (
                  <tr key={rm.id}>
                    <td className="py-2.5 px-3">{rm.subject}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{rm.score}</td>
                    <td className="py-2.5 px-3 text-right font-mono-num">{rm.maxMarks}</td>
                    <td className="py-2.5 px-3 text-center font-semibold">{rm.grade}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end gap-2 no-print">
              <Button variant="outline" onClick={() => setReportCardOpen(false)}>Close</Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print Report Card
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
