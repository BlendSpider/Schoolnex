import React from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  Users,
  CalendarCheck,
  CreditCard,
  Award,
  Sparkles,
  Workflow,
  BookOpen,
} from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import { ATTENDANCE_TREND_DATA, FEE_COLLECTION_DATA } from '../../data/seedData';
import { AnimatedCounter } from '../ui/MotionTypography';
import { Button, PageHeader, Surface, StatusText } from '../ui/Primitives';
import { StudentAvatar } from '../ui/SchoolLogo';
import { formatCurrency, formatDate } from '../../lib/utils';

function formatInrShort(val: number): string {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`;
  return `₹${val}`;
}

export function OverviewModule() {
  const { data, activeRole, onboardingProfile, setActiveModule } = useSchool();

  const totalStudents = data.students.filter((s) => s.status === 'Active').length;
  const avgAttendance =
    data.students.reduce((sum, s) => sum + s.attendancePct, 0) /
    Math.max(1, data.students.length);
  const collectedFees = data.fees.reduce((sum, f) => sum + f.paidAmount, 0);
  const pendingFees = data.fees.reduce(
    (sum, f) => sum + Math.max(0, f.amount - f.discount - f.paidAmount),
    0,
  );
  const advanceCredits = data.fees.reduce((sum, f) => sum + (f.advanceCredit || 0), 0);
  const activeWorkflows = data.workflows.filter((w) => w.active).length;
  const lowAttendanceStudents = data.students.filter(
    (s) => s.attendancePct < data.school.attendanceThreshold,
  );

  // Student personal home view
  if (activeRole === 'student') {
    const me =
      (onboardingProfile?.studentId &&
        data.students.find((s) => s.id === onboardingProfile.studentId)) ||
      data.students[0];
    const myHomework = data.homework.filter((h) => h.className === `${me.grade} ${me.section}`);
    const myExams = data.exams.filter((e) => e.status === 'Scheduled');
    const myMarks = data.marks.filter((m) => m.studentId === me.id);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-4">
            <StudentAvatar name={me.name} src={me.avatar} size="xl" />
            <div>
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                {data.school.name} · {me.grade} {me.section} · Roll #{onboardingProfile?.rollNo || me.rollNo} · {me.studentId}
              </p>
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight mt-0.5">
                Namaste, {me.name.split(' ')[0]}
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
                Track your classes, homework, exam schedule, and study progress.
              </p>
            </div>
          </div>
          <Button onClick={() => setActiveModule('ai')}>
            <Sparkles className="h-4 w-4" />
            Open AI Study Assistant
          </Button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Attendance Rate', val: me.attendancePct, dec: 1, suffix: '%', note: `Above ${data.school.attendanceThreshold}% target`, tone: 'text-[var(--color-success)]' },
            { label: 'Academic Average', val: me.averageScore, dec: 1, suffix: '%', note: 'CBSE Grade A Standing', tone: 'text-[var(--color-text-secondary)]' },
            { label: 'Open Homework', val: myHomework.filter((h) => h.status === 'Open').length, dec: 0, suffix: '', note: 'Due this week', tone: 'text-[var(--color-text-secondary)]' },
            { label: 'Upcoming Exams', val: myExams.length, dec: 0, suffix: '', note: 'Term 2 schedule active', tone: 'text-[var(--color-text-secondary)]' },
          ].map((k, i) => (
            <motion.div
              key={k.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.35 }}
            >
              <Surface elevated3d className="p-5 h-full">
                <p className="text-xs text-[var(--color-text-secondary)]">{k.label}</p>
                <p className="text-3xl font-bold mt-1 font-display">
                  <AnimatedCounter value={k.val} decimals={k.dec} suffix={k.suffix} />
                </p>
                <p className={`text-xs mt-1 ${k.tone}`}>{k.note}</p>
              </Surface>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Surface elevated3d className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Assigned Homework</h2>
              <button
                type="button"
                onClick={() => setActiveModule('homework')}
                className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {myHomework.map((hw) => (
                <div key={hw.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{hw.title}</p>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      {hw.subject} · Due {formatDate(hw.dueDate)}
                    </p>
                  </div>
                  <StatusText
                    status={hw.status}
                    tone={hw.status === 'Graded' ? 'success' : hw.status === 'Overdue' ? 'danger' : 'info'}
                  />
                </div>
              ))}
            </div>
          </Surface>

          <Surface elevated3d className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">Recent Examination Marks</h2>
              <button
                type="button"
                onClick={() => setActiveModule('exams')}
                className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                Report card
              </button>
            </div>
            <div className="divide-y divide-[var(--color-border)]">
              {myMarks.map((mk) => (
                <div key={mk.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{mk.subject}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{mk.examTitle}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold font-mono-num">
                      {mk.score}/{mk.maxMarks}
                    </p>
                    <p className="text-xs text-[var(--color-success)] font-medium">Grade {mk.grade}</p>
                  </div>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      </div>
    );
  }

  // Parent personal home view
  if (activeRole === 'parent') {
    const child =
      (onboardingProfile?.studentId &&
        data.students.find((s) => s.id === onboardingProfile.studentId)) ||
      data.students[1];
    const childFees = data.fees.filter((f) => f.studentId === child.id);
    const totalDue = childFees.reduce(
      (sum, f) => sum + Math.max(0, f.amount - f.discount - f.paidAmount + f.lateFee),
      0,
    );

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-4">
            <StudentAvatar name={child.name} src={child.avatar} size="xl" />
            <div>
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                {data.school.name} · Parent Portal{onboardingProfile?.relation ? ` · ${onboardingProfile.relation}` : ''}
              </p>
              <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[var(--color-text-primary)] leading-tight mt-0.5">
                Ward: {child.name}
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)] mt-0.5">
                {child.grade} {child.section} · Roll #{onboardingProfile?.rollNo || child.rollNo} · {child.studentId} · Bus {child.busRoute}
              </p>
            </div>
          </div>
          <Button onClick={() => setActiveModule('finance')}>
            <CreditCard className="h-4 w-4" />
            Pay / Advance Fees
          </Button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Surface elevated3d className="p-5">
            <p className="text-xs text-[var(--color-text-secondary)]">Attendance</p>
            <p className="text-3xl font-bold mt-1 font-display">
              <AnimatedCounter value={child.attendancePct} decimals={1} suffix="%" />
            </p>
            <p className={`text-xs mt-1 ${child.attendancePct < data.school.attendanceThreshold ? 'text-[var(--color-warning)]' : 'text-[var(--color-success)]'}`}>
              {child.attendancePct < data.school.attendanceThreshold
                ? `Below ${data.school.attendanceThreshold}% threshold`
                : `Above ${data.school.attendanceThreshold}% target`}
            </p>
          </Surface>
          <Surface elevated3d className="p-5">
            <p className="text-xs text-[var(--color-text-secondary)]">Average Score</p>
            <p className="text-3xl font-bold mt-1 font-display">
              <AnimatedCounter value={child.averageScore} decimals={1} suffix="%" />
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">Term 1 standing</p>
          </Surface>
          <Surface elevated3d className="p-5">
            <p className="text-xs text-[var(--color-text-secondary)]">Fee Balance (INR)</p>
            <p className="text-3xl font-bold mt-1 font-display">
              <AnimatedCounter value={totalDue} prefix="₹" />
            </p>
            <p className={`text-xs mt-1 ${totalDue > 0 ? 'text-[var(--color-danger)]' : 'text-[var(--color-success)]'}`}>
              {totalDue > 0 ? 'Action needed' : 'All invoices settled'}
            </p>
          </Surface>
          <Surface elevated3d className="p-5">
            <p className="text-xs text-[var(--color-text-secondary)]">School Notices</p>
            <p className="text-3xl font-bold mt-1 font-display">
              <AnimatedCounter value={data.announcements.length} />
            </p>
            <p className="text-xs text-[var(--color-text-secondary)] mt-1">Active circulars</p>
          </Surface>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Surface elevated3d className="p-6">
            <h2 className="text-base font-semibold mb-4">Latest School Circulars</h2>
            <div className="divide-y divide-[var(--color-border)]">
              {data.announcements.slice(0, 3).map((a) => (
                <div key={a.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium">{a.title}</p>
                    <StatusText
                      status={a.priority}
                      tone={a.priority === 'Urgent' ? 'danger' : a.priority === 'Important' ? 'warning' : 'neutral'}
                    />
                  </div>
                  <p className="text-xs text-[var(--color-text-secondary)] mt-1 line-clamp-2">{a.body}</p>
                </div>
              ))}
            </div>
          </Surface>

          <Surface elevated3d className="p-6">
            <h2 className="text-base font-semibold mb-4">Upcoming Events</h2>
            <div className="divide-y divide-[var(--color-border)]">
              {data.events.map((ev) => (
                <div key={ev.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{ev.title}</p>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      {ev.location} · {ev.category}
                    </p>
                  </div>
                  <span className="text-xs font-mono-num text-[var(--color-text-secondary)] shrink-0">
                    {formatDate(ev.date)}
                  </span>
                </div>
              ))}
            </div>
          </Surface>
        </div>
      </div>
    );
  }

  const radialData = [
    {
      name: 'Attendance',
      value: Math.round(avgAttendance * 10) / 10,
      fill: 'url(#radialBlueGrad)',
    },
  ];

  // Admin & Teacher unified operational overview
  return (
    <div className="space-y-6">
      <PageHeader
        meta={`${data.school.campus} · Session ${data.school.academicSession}`}
        title={activeRole === 'teacher' ? 'Faculty Workspace Overview' : 'Administrator Overview'}
        subtitle="Live Indian campus command center across enrollment, attendance, INR fee ledger, examinations, and automations."
        actions={
          <>
            <Button variant="outline" onClick={() => setActiveModule('attendance')}>
              <CalendarCheck className="h-4 w-4" />
              Mark Attendance
            </Button>
            <Button onClick={() => setActiveModule('ai')}>
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </Button>
          </>
        }
      />

      {/* 3D Layered Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Active Students',
            value: totalStudents,
            decimals: 0,
            prefix: '',
            suffix: '',
            note: `Across ${data.classes.length} active sections`,
            noteClass: 'text-[var(--color-text-secondary)]',
            icon: Users,
            iconBg: 'from-blue-600 to-indigo-600',
          },
          {
            label: 'Average Attendance',
            value: avgAttendance,
            decimals: 1,
            prefix: '',
            suffix: '%',
            note: `${lowAttendanceStudents.length} below ${data.school.attendanceThreshold}% alert line`,
            noteClass: 'text-[var(--color-warning)]',
            icon: CalendarCheck,
            iconBg: 'from-emerald-600 to-teal-600',
          },
          {
            label: 'Fees Collected (INR)',
            value: collectedFees,
            decimals: 0,
            prefix: '₹',
            suffix: '',
            note:
              advanceCredits > 0
                ? `${formatCurrency(pendingFees)} pending · ${formatCurrency(advanceCredits)} advance`
                : `${formatCurrency(pendingFees)} pending balance`,
            noteClass: 'text-[var(--color-text-secondary)]',
            icon: CreditCard,
            iconBg: 'from-sky-600 to-blue-700',
          },
          {
            label: 'Active Automations',
            value: activeWorkflows,
            decimals: 0,
            prefix: '',
            suffix: '',
            note: `Of ${data.workflows.length} configured templates`,
            noteClass: 'text-[var(--color-text-secondary)]',
            icon: Workflow,
            iconBg: 'from-indigo-600 to-violet-600',
          },
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.055, duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -3 }}
            >
              <Surface elevated3d className="p-5 h-full relative overflow-hidden">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                    {card.label}
                  </span>
                  <span
                    className={`h-8 w-8 rounded-[10px] bg-gradient-to-br ${card.iconBg} text-white inline-flex items-center justify-center shadow-[0_6px_14px_-4px_rgba(37,99,235,0.45)] shrink-0`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl sm:text-[28px] font-bold font-display tracking-tight">
                  <AnimatedCounter
                    value={card.value}
                    decimals={card.decimals}
                    prefix={card.prefix}
                    suffix={card.suffix}
                  />
                </p>
                <p className={`mt-1.5 text-xs ${card.noteClass}`}>{card.note}</p>
              </Surface>
            </motion.div>
          );
        })}
      </div>

      {/* Motion Graphics Charts Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Surface elevated3d className="lg:col-span-5 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                Weekly Attendance Trend
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                Daily presence rate across sections (%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('analytics')}
              className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Analytics
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ATTENDANCE_TREND_DATA} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="attGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="55%" stopColor="#3B82F6" stopOpacity={0.12} />
                    <stop offset="100%" stopColor="#2563EB" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[85, 100]} tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: '0 12px 28px -8px rgba(15,23,42,0.18)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rate"
                  name="Attendance %"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#attGrad)"
                  isAnimationActive
                  animationDuration={950}
                  activeDot={{ r: 5, fill: '#2563EB', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface elevated3d className="lg:col-span-4 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
                INR Fee Collections
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                Collected vs pending tuition (₹)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveModule('finance')}
              className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Ledger
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={FEE_COLLECTION_DATA} margin={{ top: 8, right: 4, left: -6, bottom: 0 }}>
                <defs>
                  <linearGradient id="feeColGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#1D4ED8" />
                  </linearGradient>
                  <linearGradient id="feePenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#94A3B8" stopOpacity={0.85} />
                    <stop offset="100%" stopColor="#CBD5E1" stopOpacity={0.55} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--color-text-secondary)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatInrShort} tick={{ fill: 'var(--color-text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: '0 12px 28px -8px rgba(15,23,42,0.18)',
                  }}
                />
                <Bar dataKey="collected" name="Collected" fill="url(#feeColGrad)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={900} />
                <Bar dataKey="pending" name="Pending" fill="url(#feePenGrad)" radius={[6, 6, 0, 0]} isAnimationActive animationDuration={1100} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Surface>

        <Surface elevated3d className="lg:col-span-3 p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
              Campus Pulse Gauge
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
              Live attendance health vs {data.school.attendanceThreshold}% goal
            </p>
          </div>
          <div className="h-48 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                cx="50%"
                cy="55%"
                innerRadius="68%"
                outerRadius="96%"
                barSize={14}
                data={radialData}
                startAngle={210}
                endAngle={-30}
              >
                <defs>
                  <linearGradient id="radialBlueGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="100%" stopColor="#4F46E5" />
                  </linearGradient>
                </defs>
                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                <RadialBar
                  background={{ fill: 'var(--color-surface-secondary)' }}
                  dataKey="value"
                  cornerRadius={10}
                  isAnimationActive
                  animationDuration={1100}
                />
              </RadialBarChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pt-3 pointer-events-none">
              <span className="text-3xl font-bold font-display tabular-nums">
                {avgAttendance.toFixed(1)}%
              </span>
              <span className="text-[11px] font-medium text-[var(--color-success)]">
                On Track
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between text-xs pt-3 border-t border-[var(--color-border)]">
            <span className="text-[var(--color-text-secondary)]">Goal</span>
            <span className="font-mono-num font-semibold">{data.school.attendanceThreshold}%</span>
          </div>
        </Surface>
      </div>

      {/* Bottom Action & Activity Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        <Surface elevated3d className="lg:col-span-5 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Students Requiring Attention</h2>
            <button
              type="button"
              onClick={() => setActiveModule('students')}
              className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Directory
            </button>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {lowAttendanceStudents.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar name={s.name} src={s.avatar} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{s.name}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {s.grade} {s.section} · Roll #{s.rollNo} · Fee {s.feeStatus}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-semibold font-mono-num text-[var(--color-danger)] shrink-0">
                  {s.attendancePct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </Surface>

        <Surface elevated3d className="lg:col-span-4 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold">Upcoming Events</h2>
            <button
              type="button"
              onClick={() => setActiveModule('operations')}
              className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              Calendar
            </button>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {data.events.map((ev) => (
              <div key={ev.id} className="py-3">
                <p className="text-sm font-medium">{ev.title}</p>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                  {formatDate(ev.date)} · {ev.location}
                </p>
              </div>
            ))}
          </div>
        </Surface>

        <Surface elevated3d className="lg:col-span-3 p-6">
          <h2 className="text-base font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-2">
            {[
              { label: 'New Student Admission', module: 'students' as const, icon: Users },
              { label: 'Pay / Advance Fees', module: 'finance' as const, icon: CreditCard },
              { label: 'Generate Exam Paper', module: 'ai' as const, icon: Award },
              { label: 'Assign Homework', module: 'homework' as const, icon: BookOpen },
            ].map((q) => {
              const Icon = q.icon;
              return (
                <motion.button
                  key={q.label}
                  type="button"
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => setActiveModule(q.module)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-[var(--radius-small)] border border-[var(--color-border)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-light)]/50 text-xs font-medium transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    {q.label}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--color-text-secondary)]" />
                </motion.button>
              );
            })}
          </div>
        </Surface>
      </div>
    </div>
  );
}
