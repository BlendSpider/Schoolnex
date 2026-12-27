import React, { useState, useMemo } from 'react';
import { Plus, Search, Download, Printer, ArrowUpRight, Trash2 } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { StudentRecord } from '../../types/school';
import {
  Button,
  ConfirmModal,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SlideOver,
  StatusText,
  Surface,
  inputClass,
} from '../ui/Primitives';
import { exportToCsv, formatDate, generateId } from '../../lib/utils';
import { StudentAvatar } from '../ui/SchoolLogo';

export function StudentsModule() {
  const { data, updateData, notify } = useSchool();
  const [query, setQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<StudentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudentRecord | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    grade: 'Class 10',
    section: 'A',
    gender: 'Female' as 'Male' | 'Female' | 'Other',
    guardianName: '',
    guardianPhone: '',
    address: '',
    busRoute: 'R-01 Bandra–Andheri',
  });

  const grades = useMemo(
    () => ['All', ...Array.from(new Set(data.students.map((s) => s.grade)))],
    [data.students],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.students.filter((s) => {
      if (gradeFilter !== 'All' && s.grade !== gradeFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [data.students, query, gradeFilter, statusFilter]);

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.guardianName.trim()) {
      notify('Please provide student name and guardian name.', 'error');
      return;
    }
    const newStudent: StudentRecord = {
      id: `stu-${Date.now()}`,
      studentId: generateId('SNX'),
      name: form.name.trim(),
      email: form.email.trim() || `${form.name.trim().toLowerCase().replace(/\s+/g, '.')}@vidyasagar.edu.in`,
      grade: form.grade,
      section: form.section,
      rollNo: data.students.length + 1,
      gender: form.gender,
      dateOfBirth: '2011-05-15',
      guardianName: form.guardianName.trim(),
      guardianPhone: form.guardianPhone.trim() || '+91 98201 44510',
      address: form.address.trim() || 'Bandra West, Mumbai',
      admissionDate: new Date().toISOString().slice(0, 10),
      attendancePct: 100,
      averageScore: 85,
      feeStatus: 'Pending',
      busRoute: form.busRoute,
      status: 'Active',
    };

    updateData(
      (prev) => ({
        ...prev,
        students: [newStudent, ...prev.students],
        workflowLogs: [
          {
            id: `wl-${Date.now()}`,
            workflowId: 'wf-01',
            workflowName: 'New admission welcome',
            triggerEvent: `Student created: ${newStudent.name}`,
            status: 'Completed',
            summary: `Generated ID ${newStudent.studentId} and queued welcome invite to ${newStudent.guardianName}.`,
            timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
          },
          ...prev.workflowLogs,
        ],
      }),
      'directory',
      { module: 'Students', action: 'Admitted new student', target: newStudent.studentId },
    );
    setAddOpen(false);
    setForm({
      name: '',
      email: '',
      grade: 'Class 10',
      section: 'A',
      gender: 'Female',
      guardianName: '',
      guardianPhone: '',
      address: '',
      busRoute: 'R-01 Bandra–Andheri',
    });
    notify(`Admitted ${newStudent.name} (${newStudent.studentId}). Welcome workflow executed.`, 'success');
  };

  const handlePromote = (student: StudentRecord) => {
    const nextGradeMap: Record<string, string> = {
      'Class 9': 'Class 10',
      'Class 10': 'Class 11',
      'Class 11': 'Class 12',
      'Class 12': 'Graduated',
    };
    const nextGrade = nextGradeMap[student.grade] || student.grade;
    updateData(
      (prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === student.id
            ? {
                ...s,
                grade: nextGrade === 'Graduated' ? s.grade : nextGrade,
                status: nextGrade === 'Graduated' ? 'Archived' : s.status,
              }
            : s,
        ),
      }),
      'directory',
      { module: 'Students', action: `Promoted to ${nextGrade}`, target: student.studentId },
    );
    setSelected((prev) =>
      prev && prev.id === student.id
        ? {
            ...prev,
            grade: nextGrade === 'Graduated' ? prev.grade : nextGrade,
            status: nextGrade === 'Graduated' ? 'Archived' : prev.status,
          }
        : prev,
    );
    notify(`${student.name} updated to ${nextGrade}.`, 'success');
  };

  const handleArchiveDelete = (student: StudentRecord) => {
    updateData(
      (prev) => ({
        ...prev,
        students: prev.students.filter((s) => s.id !== student.id),
      }),
      'directory',
      { module: 'Students', action: 'Removed student record', target: student.studentId },
    );
    if (selected?.id === student.id) setSelected(null);
    notify(`Removed ${student.name}.`, 'info');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 02 · Student Directory & Admissions"
        title="Student Management"
        subtitle="Manage admissions, auto-generated student IDs, profiles, promotions, digital ID cards, and CSV exports."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                exportToCsv(
                  'schoolnex-students.csv',
                  filtered.map((s) => ({
                    StudentID: s.studentId,
                    Name: s.name,
                    Grade: s.grade,
                    Section: s.section,
                    Guardian: s.guardianName,
                    AttendancePct: s.attendancePct,
                    AverageScore: s.averageScore,
                    FeeStatus: s.feeStatus,
                    Status: s.status,
                  })),
                );
                notify('Exported student directory CSV.', 'success');
              }}
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" />
              New Admission
            </Button>
          </>
        }
      />

      <Surface className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-[var(--color-text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, ID, email, or guardian..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="h-9 px-3 rounded-[var(--radius-small)] bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)]"
          >
            {grades.map((g) => (
              <option key={g} value={g}>
                {g === 'All' ? 'All Grades' : g}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 px-3 rounded-[var(--radius-small)] bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)]"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Transferred">Transferred</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
      </Surface>

      <Surface className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="No students match your filters"
            description="Adjust your search query or admit a new student into the school directory."
            action={<Button onClick={() => setAddOpen(true)}>New Admission</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Guardian</th>
                  <th className="py-3 px-4 text-right">Attendance</th>
                  <th className="py-3 px-4 text-right">Avg Score</th>
                  <th className="py-3 px-4">Fees</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filtered.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[var(--color-surface-secondary)]/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                      {s.studentId}
                    </td>
                    <td className="py-3 px-4 font-medium text-[var(--color-text-primary)] whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <StudentAvatar name={s.name} src={s.avatar} size="sm" />
                        <div>
                          <span className="block leading-tight">{s.name}</span>
                          <span className="block text-[11px] font-normal text-[var(--color-text-secondary)]">
                            Roll #{s.rollNo}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-[var(--color-text-secondary)] whitespace-nowrap">
                      {s.grade} {s.section}
                    </td>
                    <td className="py-3 px-4 text-[var(--color-text-secondary)] whitespace-nowrap">
                      {s.guardianName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      <span
                        className={
                          s.attendancePct < data.school.attendanceThreshold
                            ? 'text-[var(--color-danger)] font-semibold'
                            : ''
                        }
                      >
                        {s.attendancePct.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num">
                      {s.averageScore.toFixed(1)}%
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        status={s.feeStatus}
                        tone={
                          s.feeStatus === 'Paid'
                            ? 'success'
                            : s.feeStatus === 'Overdue'
                              ? 'danger'
                              : 'warning'
                        }
                      />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        status={s.status}
                        tone={s.status === 'Active' ? 'success' : 'neutral'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(s)}
                        className="text-xs font-medium text-[var(--color-primary)] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        View profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Surface>

      {/* Admission Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New Student Admission"
        subtitle="Unique student ID and welcome workflow trigger automatically upon submission."
      >
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name *">
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Reyansh Patel"
                className={inputClass}
              />
            </Field>
            <Field label="Student Email">
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Auto-generated if blank"
                className={inputClass}
              />
            </Field>
            <Field label="Class">
              <select
                value={form.grade}
                onChange={(e) => setForm({ ...form, grade: e.target.value })}
                className={inputClass}
              >
                <option>Class 9</option>
                <option>Class 10</option>
                <option>Class 11</option>
                <option>Class 12</option>
              </select>
            </Field>
            <Field label="Section">
              <select
                value={form.section}
                onChange={(e) => setForm({ ...form, section: e.target.value })}
                className={inputClass}
              >
                <option>A</option>
                <option>B</option>
                <option>C</option>
              </select>
            </Field>
            <Field label="Guardian Name *">
              <input
                required
                value={form.guardianName}
                onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                placeholder="e.g. Rajesh Patel"
                className={inputClass}
              />
            </Field>
            <Field label="Guardian Phone">
              <input
                value={form.guardianPhone}
                onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                placeholder="+91 98201 44510"
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Home Address">
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street, city, postal code"
              className={inputClass}
            />
          </Field>
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Complete Admission</Button>
          </div>
        </form>
      </Modal>

      {/* Student Profile Side Sheet + Printable Digital ID */}
      <SlideOver
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Student Profile'}
        subtitle={selected ? `${selected.studentId} · ${selected.grade} ${selected.section}` : ''}
      >
        {selected && (
          <div className="space-y-6">
            <div className="p-5 rounded-[var(--radius-medium)] bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#312E81] text-white shadow-[var(--shadow-3d)]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <StudentAvatar name={selected.name} src={selected.avatar} size="lg" className="ring-white/30" />
                  <div>
                    <p className="text-[11px] font-medium text-white/75">{data.school.name}</p>
                    <h3 className="text-lg font-bold mt-0.5 font-display">{selected.name}</h3>
                    <p className="text-xs text-white/80">
                      {selected.grade} · Section {selected.section} · Roll #{selected.rollNo}
                    </p>
                  </div>
                </div>
                <span className="font-mono-num text-[11px] bg-white/15 px-2 py-1 rounded shrink-0">
                  {selected.studentId}
                </span>
              </div>
              <div className="mt-5 pt-3 border-t border-white/15 flex items-center justify-between text-[11px] text-white/80">
                <span>Session {data.school.academicSession}</span>
                <span>Guardian: {selected.guardianName}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Attendance</p>
                <p className="font-semibold font-mono-num mt-0.5">{selected.attendancePct.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Academic Avg</p>
                <p className="font-semibold font-mono-num mt-0.5">{selected.averageScore.toFixed(1)}%</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Email</p>
                <p className="font-medium mt-0.5 break-all">{selected.email}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Admission Date</p>
                <p className="font-medium mt-0.5">{formatDate(selected.admissionDate)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Guardian Phone</p>
                <p className="font-mono-num mt-0.5">{selected.guardianPhone}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-secondary)]">Transport Route</p>
                <p className="font-medium mt-0.5">{selected.busRoute}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap gap-2">
              <Button size="sm" onClick={() => handlePromote(selected)}>
                <ArrowUpRight className="h-3.5 w-3.5" />
                Promote Grade
              </Button>
              <Button size="sm" variant="outline" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print ID Card
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={() => setDeleteTarget(selected)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            </div>
          </div>
        )}
      </SlideOver>

      <ConfirmModal
        open={!!deleteTarget}
        title="Remove student record?"
        message={`This will permanently remove ${deleteTarget?.name} (${deleteTarget?.studentId}) from the active directory.`}
        confirmLabel="Remove Student"
        onConfirm={() => deleteTarget && handleArchiveDelete(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
