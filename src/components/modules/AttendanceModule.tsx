import React, { useState, useMemo } from 'react';
import { CheckCheck, Download, Bell } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { AttendanceStatus } from '../../types/school';
import { Button, PageHeader, StatusText, Surface } from '../ui/Primitives';
import { StudentAvatar } from '../ui/SchoolLogo';
import { exportToCsv } from '../../lib/utils';

const STATUS_OPTIONS: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Excused'];

export function AttendanceModule() {
  const { data, activeRole, onboardingProfile, updateData, notify } = useSchool();
  const [selectedClass, setSelectedClass] = useState('All');
  const today = new Date().toISOString().slice(0, 10);

  const classOptions = useMemo(
    () => ['All', ...data.classes.map((c) => c.name)],
    [data.classes],
  );

  const studentAvatarMap = useMemo(() => {
    const map = new Map<string, string | undefined>();
    data.students.forEach((s) => map.set(s.id, s.avatar));
    return map;
  }, [data.students]);

  const visibleEntries = useMemo(() => {
    const targetId =
      onboardingProfile?.studentId ||
      (activeRole === 'student' ? data.students[0]?.id : activeRole === 'parent' ? data.students[1]?.id : undefined);
    const base =
      activeRole === 'student' || activeRole === 'parent'
        ? data.attendance.filter((a) => a.studentId === targetId)
        : data.attendance;

    if (selectedClass === 'All') return base;
    return base.filter((a) => a.classId === selectedClass);
  }, [activeRole, onboardingProfile?.studentId, data.attendance, data.students, selectedClass]);

  const counts = useMemo(() => {
    return visibleEntries.reduce(
      (acc, e) => {
        acc[e.status] += 1;
        return acc;
      },
      { Present: 0, Absent: 0, Late: 0, Excused: 0 },
    );
  }, [visibleEntries]);

  const canEdit = activeRole === 'admin' || activeRole === 'teacher';

  const setStatus = (entryId: string, status: AttendanceStatus) => {
    const target = data.attendance.find((a) => a.id === entryId);
    updateData(
      (prev) => ({
        ...prev,
        attendance: prev.attendance.map((a) =>
          a.id === entryId
            ? {
                ...a,
                status,
                checkInTime: status === 'Present' ? '07:55' : status === 'Late' ? '08:20' : undefined,
              }
            : a,
        ),
        workflowLogs:
          status === 'Absent' && target
            ? [
                {
                  id: `wl-${Date.now()}`,
                  workflowId: 'wf-04',
                  workflowName: 'Student absence notification',
                  triggerEvent: `${target.studentName} marked Absent`,
                  status: 'Completed',
                  summary: `Queued guardian notification for ${target.studentName} (${target.classId}).`,
                  timestamp: `${today} ${new Date().toTimeString().slice(0, 5)}`,
                },
                ...prev.workflowLogs,
              ]
            : prev.workflowLogs,
      }),
      'academics',
      { module: 'Attendance', action: `Marked ${status}`, target: target?.studentName || entryId },
    );
    if (status === 'Absent' && target) {
      notify(`${target.studentName} marked absent. Automated parent alert logged.`, 'info');
    }
  };

  const markAllPresent = () => {
    updateData(
      (prev) => ({
        ...prev,
        attendance: prev.attendance.map((a) =>
          selectedClass === 'All' || a.classId === selectedClass
            ? { ...a, status: 'Present', checkInTime: '07:55' }
            : a,
        ),
      }),
      'academics',
      { module: 'Attendance', action: 'Bulk marked Present', target: selectedClass },
    );
    notify(`Marked ${selectedClass === 'All' ? 'all visible classes' : selectedClass} present.`, 'success');
  };

  const triggerLowAttendanceAlert = () => {
    const flagged = data.students.filter((s) => s.attendancePct < data.school.attendanceThreshold);
    updateData(
      (prev) => ({
        ...prev,
        workflowLogs: [
          {
            id: `wl-${Date.now()}`,
            workflowId: 'wf-06',
            workflowName: 'Low attendance alert',
            triggerEvent: 'Manual threshold sweep',
            status: 'Awaiting Approval',
            summary: `Flagged ${flagged.length} students below ${prev.school.attendanceThreshold}%: ${flagged.map((s) => s.name).join(', ')}.`,
            timestamp: `${today} ${new Date().toTimeString().slice(0, 5)}`,
          },
          ...prev.workflowLogs,
        ],
      }),
      'automation',
      { module: 'Attendance', action: 'Ran low-attendance alert sweep', target: `${flagged.length} students` },
    );
    notify(`Flagged ${flagged.length} student(s) in Automation Logs.`, 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta={`Module 05 · Daily Roll & Alert Threshold (${data.school.attendanceThreshold}%)`}
        title="Attendance Management"
        subtitle="Record daily student attendance, handle late arrivals, export registers, and trigger automated absence alerts."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                exportToCsv(
                  'schoolnex-attendance.csv',
                  visibleEntries.map((e) => ({
                    Date: e.date,
                    Class: e.classId,
                    Student: e.studentName,
                    Status: e.status,
                    CheckIn: e.checkInTime || '',
                  })),
                );
                notify('Exported attendance CSV.', 'success');
              }}
            >
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            {canEdit && (
              <>
                <Button variant="outline" onClick={triggerLowAttendanceAlert}>
                  <Bell className="h-4 w-4" />
                  Run Alert Check
                </Button>
                <Button onClick={markAllPresent}>
                  <CheckCheck className="h-4 w-4" />
                  Mark All Present
                </Button>
              </>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--color-border)] rounded-[var(--radius-medium)] bg-[var(--color-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--color-border)]">
        {[
          { label: 'Present', value: counts.Present, color: 'text-[var(--color-success)]' },
          { label: 'Absent', value: counts.Absent, color: 'text-[var(--color-danger)]' },
          { label: 'Late', value: counts.Late, color: 'text-[var(--color-warning)]' },
          { label: 'Excused', value: counts.Excused, color: 'text-[var(--color-info)]' },
        ].map((item) => (
          <div key={item.label} className="p-5">
            <p className="text-xs text-[var(--color-text-secondary)]">{item.label}</p>
            <p className={`text-3xl font-bold font-display tabular-nums mt-1 ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {canEdit && (
        <div className="flex items-center gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)] w-fit flex-wrap">
          {classOptions.map((cls) => (
            <button
              key={cls}
              type="button"
              onClick={() => setSelectedClass(cls)}
              className={`px-3 py-1.5 text-xs font-medium rounded-[6px] transition-colors cursor-pointer whitespace-nowrap ${
                selectedClass === cls
                  ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              {cls}
            </button>
          ))}
        </div>
      )}

      <Surface className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-left text-xs font-medium text-[var(--color-text-secondary)] bg-[var(--color-surface-secondary)]/50">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Class</th>
              <th className="py-3 px-4">Check-in</th>
              <th className="py-3 px-4">Status</th>
              {canEdit && <th className="py-3 px-4 text-right">Mark Status</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {visibleEntries.map((entry) => (
              <tr key={entry.id} className="hover:bg-[var(--color-surface-secondary)]/60">
                <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                  {entry.date}
                </td>
                <td className="py-3 px-4 font-medium whitespace-nowrap">
                  <div className="flex items-center gap-2.5">
                    <StudentAvatar
                      name={entry.studentName}
                      src={studentAvatarMap.get(entry.studentId)}
                      size="sm"
                    />
                    <span>{entry.studentName}</span>
                  </div>
                </td>
                <td className="py-3 px-4 text-[var(--color-text-secondary)] whitespace-nowrap">{entry.classId}</td>
                <td className="py-3 px-4 font-mono-num text-xs text-[var(--color-text-secondary)]">
                  {entry.checkInTime || '—'}
                </td>
                <td className="py-3 px-4">
                  <StatusText
                    status={entry.status}
                    tone={
                      entry.status === 'Present'
                        ? 'success'
                        : entry.status === 'Absent'
                          ? 'danger'
                          : entry.status === 'Late'
                            ? 'warning'
                            : 'info'
                    }
                  />
                </td>
                {canEdit && (
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1 p-0.5 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)]">
                      {STATUS_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setStatus(entry.id, opt)}
                          className={`px-2 py-1 text-[11px] font-medium rounded-[5px] transition-colors cursor-pointer ${
                            entry.status === opt
                              ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                              : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>
    </div>
  );
}
