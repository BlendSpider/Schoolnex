import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Download, RotateCcw, Save } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { SUBJECT_PERFORMANCE_DATA } from '../../data/seedData';
import { Button, ConfirmModal, Field, PageHeader, StatusText, Surface, inputClass } from '../ui/Primitives';
import { exportToCsv, formatCurrency } from '../../lib/utils';

const DONUT_COLORS = ['#10B981', '#2563EB', '#EF4444', '#6366F1'];

export function AnalyticsModule() {
  const { data, notify } = useSchool();

  const teacherLoadData = data.teachers.map((t) => ({
    name: t.name.split(' ')[0],
    hours: t.workloadHours,
    max: t.maxWorkloadHours,
  }));

  const feeComposition = useMemo(() => {
    const collected = data.fees.reduce((s, f) => s + f.paidAmount, 0);
    const pending = data.fees
      .filter((f) => f.status === 'Pending' || f.status === 'Partial')
      .reduce((s, f) => s + Math.max(0, f.amount - f.discount - f.paidAmount), 0);
    const overdue = data.fees
      .filter((f) => f.status === 'Overdue')
      .reduce((s, f) => s + Math.max(0, f.amount - f.discount - f.paidAmount + f.lateFee), 0);
    const advance = data.fees.reduce((s, f) => s + (f.advanceCredit || 0), 0);

    return [
      { name: 'Collected', value: Math.max(1, collected) },
      { name: 'Pending', value: pending },
      { name: 'Overdue', value: overdue },
      { name: 'Advance Credit', value: advance },
    ].filter((item) => item.value > 0);
  }, [data.fees]);

  const totalLedgerVolume = feeComposition.reduce((s, x) => s + x.value, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Part 10 · Live Academic, INR Financial & Faculty Statistics"
        title="Analytics Center"
        subtitle="Explore interactive subject radar charts, INR fee composition, and teacher workload powered by live campus records."
        actions={
          <Button
            variant="outline"
            onClick={() => {
              exportToCsv(
                'schoolnex-analytics-students.csv',
                data.students.map((s) => ({
                  StudentID: s.studentId,
                  Name: s.name,
                  Class: `${s.grade} ${s.section}`,
                  RollNo: s.rollNo,
                  AttendancePct: s.attendancePct,
                  AverageScore: s.averageScore,
                  FeeStatus: s.feeStatus,
                })),
              );
              notify('Analytics dataset exported as CSV.', 'success');
            }}
          >
            <Download className="h-4 w-4" />
            Export Report CSV
          </Button>
        }
      />

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Subject Performance RadarChart */}
        <Surface elevated3d className="lg:col-span-6 p-6">
          <h2 className="text-base font-semibold">Subject Mastery Radar</h2>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 mb-4">
            Average CBSE/NCERT scores compared against target benchmarks (%)
          </p>
          <div className="h-76 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={SUBJECT_PERFORMANCE_DATA}>
                <PolarGrid stroke="var(--color-border)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[50, 100]} tick={{ fill: 'var(--color-text-secondary)', fontSize: 10 }} />
                <Radar
                  name="Class Average"
                  dataKey="average"
                  stroke="#2563EB"
                  strokeWidth={2.2}
                  fill="#2563EB"
                  fillOpacity={0.28}
                  isAnimationActive
                  animationDuration={950}
                />
                <Radar
                  name="Target"
                  dataKey="target"
                  stroke="#6366F1"
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  fill="#6366F1"
                  fillOpacity={0.08}
                  isAnimationActive
                  animationDuration={1100}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        {/* Fee Collection Composition Donut */}
        <Surface elevated3d className="lg:col-span-6 p-6 flex flex-col">
          <h2 className="text-base font-semibold">INR Fee Composition</h2>
          <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 mb-4">
            Live breakdown of collected, pending, overdue, and advance credits
          </p>
          <div className="h-64 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={feeComposition}
                  cx="50%"
                  cy="50%"
                  innerRadius="62%"
                  outerRadius="86%"
                  paddingAngle={4}
                  dataKey="value"
                  isAnimationActive
                  animationDuration={1000}
                >
                  {feeComposition.map((_, idx) => (
                    <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v) => formatCurrency(Number(v))}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[11px] text-[var(--color-text-secondary)]">Total Ledger</span>
              <span className="text-lg font-bold font-display tabular-nums">
                {formatCurrency(totalLedgerVolume)}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 mt-auto border-t border-[var(--color-border)] text-xs">
            {feeComposition.map((item, idx) => (
              <div key={item.name}>
                <div className="flex items-center gap-1.5 text-[var(--color-text-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  <span className="truncate">{item.name}</span>
                </div>
                <p className="font-mono-num font-semibold mt-0.5">{formatCurrency(item.value)}</p>
              </div>
            ))}
          </div>
        </Surface>
      </div>

      {/* Teacher Workload Gradient BarChart */}
      <Surface elevated3d className="p-6">
        <h2 className="text-base font-semibold">Faculty Weekly Workload Distribution</h2>
        <p className="text-xs text-[var(--color-text-secondary)] mt-0.5 mb-5">
          Assigned teaching hours vs contractual weekly capacity
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={teacherLoadData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="loadAssignedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" />
                  <stop offset="100%" stopColor="#1E3A8A" />
                </linearGradient>
                <linearGradient id="loadCapGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#CBD5E1" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="#94A3B8" stopOpacity={0.4} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="hours" name="Assigned Hours" fill="url(#loadAssignedGrad)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={900} />
              <Bar dataKey="max" name="Max Capacity" fill="url(#loadCapGrad)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={1100} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Surface>
    </div>
  );
}

const INTEGRATIONS = [
  { name: 'Firebase Firestore & Auth', category: 'Database & Identity', state: 'Connected' as const, detail: 'Tenant-isolated persistent storage' },
  { name: 'AI School Intelligence', category: 'Server-side AI', state: 'Configured' as const, detail: 'Fee advisor, paper generator & summarizer' },
  { name: 'Email Dispatch (SMTP)', category: 'Messaging', state: 'Adapter Ready' as const, detail: 'Requires mail provider credentials' },
  { name: 'WhatsApp Business & SMS', category: 'Messaging', state: 'Adapter Ready' as const, detail: 'Requires provider webhook configuration' },
  { name: 'UPI & NetBanking Gateway', category: 'Finance (INR)', state: 'Adapter Ready' as const, detail: 'Advance credit ledger & digital receipts active' },
  { name: 'GPS Fleet Tracking', category: 'Transport', state: 'Adapter Ready' as const, detail: 'Mumbai bus route tracking & alerts active' },
];

export function SettingsModule() {
  const { data, updateData, resetDemoData, notify } = useSchool();
  const [tab, setTab] = useState<'school' | 'rbac' | 'integrations' | 'audit'>('school');
  const [resetOpen, setResetOpen] = useState(false);

  const [schoolForm, setSchoolForm] = useState({
    name: data.school.name,
    campus: data.school.campus,
    academicSession: data.school.academicSession,
    principalName: data.school.principalName,
    attendanceThreshold: data.school.attendanceThreshold,
  });

  const handleSaveSchool = (e: React.FormEvent) => {
    e.preventDefault();
    updateData(
      (prev) => ({
        ...prev,
        school: {
          ...prev.school,
          name: schoolForm.name.trim() || prev.school.name,
          campus: schoolForm.campus.trim() || prev.school.campus,
          academicSession: schoolForm.academicSession.trim() || prev.school.academicSession,
          principalName: schoolForm.principalName.trim() || prev.school.principalName,
          attendanceThreshold: Number(schoolForm.attendanceThreshold) || 80,
        },
      }),
      undefined,
      { module: 'Settings', action: 'Updated school configuration', target: schoolForm.name },
    );
    notify('School settings saved.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 01 & 16 · School Profile, RBAC, Integrations & Audit Logs"
        title="Settings & Security Center"
        subtitle="Manage multi-school profile policies, role permissions, integration adapters, and immutable audit history."
        actions={
          <Button variant="outline" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </Button>
        }
      />

      <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)] w-fit flex-wrap">
        {(
          [
            { id: 'school', label: 'School Profile' },
            { id: 'rbac', label: 'Roles & Permissions' },
            { id: 'integrations', label: 'Integrations' },
            { id: 'audit', label: 'Audit Logs' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-[6px] cursor-pointer transition-colors ${
              tab === t.id
                ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                : 'text-[var(--color-text-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'school' && (
        <Surface elevated3d className="p-6 max-w-2xl">
          <form onSubmit={handleSaveSchool} className="space-y-4">
            <Field label="School Name">
              <input value={schoolForm.name} onChange={(e) => setSchoolForm({ ...schoolForm, name: e.target.value })} className={inputClass} />
            </Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Active Campus">
                <input value={schoolForm.campus} onChange={(e) => setSchoolForm({ ...schoolForm, campus: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Academic Session">
                <input value={schoolForm.academicSession} onChange={(e) => setSchoolForm({ ...schoolForm, academicSession: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Principal Name">
                <input value={schoolForm.principalName} onChange={(e) => setSchoolForm({ ...schoolForm, principalName: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Low-Attendance Alert Threshold (%)">
                <input type="number" min={50} max={98} value={schoolForm.attendanceThreshold} onChange={(e) => setSchoolForm({ ...schoolForm, attendanceThreshold: Number(e.target.value) })} className={inputClass} />
              </Field>
            </div>
            <div className="pt-2">
              <Button type="submit">
                <Save className="h-4 w-4" />
                Save Configuration
              </Button>
            </div>
          </form>
        </Surface>
      )}

      {tab === 'rbac' && (
        <Surface elevated3d className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4 text-center">Admin</th>
                <th className="py-3 px-4 text-center">Teacher</th>
                <th className="py-3 px-4 text-center">Student</th>
                <th className="py-3 px-4 text-center">Parent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)] text-xs">
              {[
                ['Student Directory & Admissions', 'Full', 'View', '—', '—'],
                ['Attendance Register', 'Full', 'Mark & View', 'Own View', 'Ward View'],
                ['Examinations & Result Approvals', 'Approve', 'Enter Marks', 'Own Results', 'Ward Results'],
                ['Finance, Advance INR & Receipts', 'Full', '—', 'View / Pay', 'Pay & Receipts'],
                ['Automation Studio & Audit Logs', 'Full', '—', '—', '—'],
                ['AI School Assistant & Fee Advisor', 'Full Scoped', 'Class Scoped', 'Study Scoped', 'Ward Scoped'],
              ].map((row) => (
                <tr key={row[0]}>
                  <td className="py-3 px-4 font-medium text-[var(--color-text-primary)]">{row[0]}</td>
                  {row.slice(1).map((perm, idx) => (
                    <td key={idx} className="py-3 px-4 text-center text-[var(--color-text-secondary)]">{perm}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      {tab === 'integrations' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {INTEGRATIONS.map((intg) => (
            <Surface elevated3d key={intg.name} className="p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs text-[var(--color-text-secondary)]">{intg.category}</span>
                <StatusText
                  status={intg.state}
                  tone={intg.state === 'Connected' ? 'success' : intg.state === 'Configured' ? 'info' : 'neutral'}
                />
              </div>
              <h3 className="text-sm font-semibold">{intg.name}</h3>
              <p className="text-xs text-[var(--color-text-secondary)]">{intg.detail}</p>
            </Surface>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <Surface elevated3d className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Module</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {data.auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)] whitespace-nowrap">{a.timestamp}</td>
                  <td className="py-3 px-4 font-medium whitespace-nowrap">{a.actorName}</td>
                  <td className="py-3 px-4 capitalize text-xs text-[var(--color-text-secondary)]">{a.actorRole}</td>
                  <td className="py-3 px-4 text-xs text-[var(--color-text-secondary)]">{a.module}</td>
                  <td className="py-3 px-4 text-xs">{a.action}</td>
                  <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">{a.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Surface>
      )}

      <ConfirmModal
        open={resetOpen}
        title="Reset workspace data?"
        message="This restores all local school records back to the default VidyaSagar International Academy dataset (INR)."
        confirmLabel="Reset Data"
        onConfirm={resetDemoData}
        onClose={() => setResetOpen(false)}
      />
    </div>
  );
}
