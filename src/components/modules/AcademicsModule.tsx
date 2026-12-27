import React, { useState } from 'react';
import { Plus, Minus, AlertTriangle } from 'lucide-react';
import { useSchool } from '../../context/SchoolContext';
import type { TimetableSlot } from '../../types/school';
import { Button, Field, Modal, PageHeader, Surface, inputClass } from '../ui/Primitives';

const DAYS: TimetableSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const PERIODS = [
  { num: 1, time: '08:15–09:05' },
  { num: 2, time: '09:10–10:00' },
  { num: 3, time: '10:20–11:10' },
  { num: 4, time: '11:15–12:05' },
];

export function AcademicsModule() {
  const { data, activeRole, updateData, notify } = useSchool();
  const canEdit = activeRole === 'admin' || activeRole === 'teacher';

  const adjustChapter = (classId: string, delta: number) => {
    updateData(
      (prev) => ({
        ...prev,
        classes: prev.classes.map((c) => {
          if (c.id !== classId) return c;
          const nextCompleted = Math.max(0, Math.min(c.chaptersTotal, c.chaptersCompleted + delta));
          return {
            ...c,
            chaptersCompleted: nextCompleted,
            syllabusProgress: Math.round((nextCompleted / c.chaptersTotal) * 100),
          };
        }),
      }),
      'directory',
      { module: 'Academics', action: 'Updated syllabus progress', target: classId },
    );
    notify('Syllabus chapter progress updated.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 06 · Curriculum, Classes & Syllabus Progress"
        title="Classes & Syllabus"
        subtitle="Monitor grade sections, room allocations, assigned class teachers, and chapter completion progress."
      />

      <div className="grid md:grid-cols-2 gap-6">
        {data.classes.map((cls) => (
          <Surface key={cls.id} className="p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">{cls.name}</h2>
                <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                  {cls.room} · {cls.classTeacher} · {cls.studentCount}/{cls.capacity} students
                </p>
              </div>
              <span className="text-xl font-bold font-mono-num text-[var(--color-primary)]">
                {cls.syllabusProgress}%
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)] mb-1.5">
                <span>Syllabus Completion</span>
                <span className="font-mono-num">
                  {cls.chaptersCompleted} / {cls.chaptersTotal} chapters
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                <div
                  className="h-full bg-[var(--color-primary)] rounded-full transition-all duration-300"
                  style={{ width: `${cls.syllabusProgress}%` }}
                />
              </div>
            </div>

            <div className="text-xs text-[var(--color-text-secondary)] pt-2 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
              <span>{cls.subjects.join(' · ')}</span>
              {canEdit && (
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="outline" onClick={() => adjustChapter(cls.id, -1)} aria-label="Decrease completed chapter">
                    <Minus className="h-3 w-3" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => adjustChapter(cls.id, 1)} aria-label="Increase completed chapter">
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              )}
            </div>
          </Surface>
        ))}
      </div>
    </div>
  );
}

export function TimetableModule() {
  const { data, activeRole, updateData, notify } = useSchool();
  const [editSlot, setEditSlot] = useState<{ day: TimetableSlot['day']; period: number; time: string } | null>(null);
  const [subject, setSubject] = useState('Mathematics');
  const [teacherName, setTeacherName] = useState(data.teachers[0]?.name || 'Dr. Meenakshi Nair');
  const [room, setRoom] = useState('301');
  const [substituteTeacher, setSubstituteTeacher] = useState('');
  const canEdit = activeRole === 'admin';

  // Detect any teacher double-booking in the same day/period
  const conflicts = data.timetable.filter((slot, idx, arr) =>
    arr.some(
      (other, oIdx) =>
        oIdx !== idx &&
        other.day === slot.day &&
        other.period === slot.period &&
        (other.teacherName === slot.teacherName || other.room === slot.room),
    ),
  );

  const openEditor = (day: TimetableSlot['day'], period: number, time: string) => {
    if (!canEdit) return;
    const existing = data.timetable.find((t) => t.day === day && t.period === period);
    setSubject(existing?.subject || 'Mathematics');
    setTeacherName(existing?.teacherName || data.teachers[0]?.name || '');
    setRoom(existing?.room || '301');
    setSubstituteTeacher(existing?.substituteTeacher || '');
    setEditSlot({ day, period, time });
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSlot) return;
    const existing = data.timetable.find((t) => t.day === editSlot.day && t.period === editSlot.period);
    updateData(
      (prev) => ({
        ...prev,
        timetable: existing
          ? prev.timetable.map((t) =>
              t.id === existing.id
                ? { ...t, subject, teacherName, room, substituteTeacher: substituteTeacher.trim() || undefined }
                : t,
            )
          : [
              ...prev.timetable,
              {
                id: `tt-${Date.now()}`,
                day: editSlot.day,
                period: editSlot.period,
                timeRange: editSlot.time,
                className: 'Class 10 A',
                subject,
                teacherName,
                room,
                substituteTeacher: substituteTeacher.trim() || undefined,
              },
            ],
      }),
      'academics',
      { module: 'Timetable', action: 'Updated schedule period', target: `${editSlot.day} P${editSlot.period}` },
    );
    setEditSlot(null);
    notify('Timetable period saved and conflict-checked.', 'success');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        meta="Module 07 · Class 10 A Weekly Schedule"
        title="Timetable & Scheduling"
        subtitle="Click any period as administrator to update rooms, subjects, or assign substitute teachers."
      />

      {conflicts.length > 0 && (
        <Surface className="p-4 flex items-center gap-3 text-sm text-[var(--color-danger)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Detected {conflicts.length} scheduling conflict(s). Review duplicate teacher or room assignments.</span>
        </Surface>
      )}

      <Surface className="overflow-x-auto">
        <table className="w-full min-w-[740px] text-sm border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/50 text-xs font-medium text-[var(--color-text-secondary)]">
              <th className="py-3 px-4 text-left w-32">Period</th>
              {DAYS.map((day) => (
                <th key={day} className="py-3 px-4 text-left">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {PERIODS.map((p) => (
              <tr key={p.num}>
                <td className="py-4 px-4 align-top">
                  <p className="font-semibold text-xs">Period {p.num}</p>
                  <p className="text-[11px] font-mono-num text-[var(--color-text-secondary)] mt-0.5">
                    {p.time}
                  </p>
                </td>
                {DAYS.map((day) => {
                  const slot = data.timetable.find((t) => t.day === day && t.period === p.num);
                  return (
                    <td key={day} className="p-2 align-top">
                      <button
                        type="button"
                        onClick={() => openEditor(day, p.num, p.time)}
                        className={`w-full text-left p-3 rounded-[var(--radius-small)] border transition-colors min-h-[78px] ${
                          slot
                            ? 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-[var(--color-primary)]'
                            : 'bg-[var(--color-surface-secondary)]/40 border-dashed border-[var(--color-border)] hover:border-[var(--color-primary)]'
                        } ${canEdit ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {slot ? (
                          <>
                            <p className="text-xs font-semibold text-[var(--color-text-primary)]">{slot.subject}</p>
                            <p className="text-[11px] text-[var(--color-text-secondary)] mt-1">{slot.teacherName}</p>
                            <p className="text-[11px] text-[var(--color-text-secondary)] mt-0.5">
                              Room {slot.room}
                              {slot.substituteTeacher ? ` · Sub: ${slot.substituteTeacher}` : ''}
                            </p>
                          </>
                        ) : (
                          <span className="text-[11px] text-[var(--color-text-secondary)]">
                            {canEdit ? '+ Assign' : 'Free'}
                          </span>
                        )}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Surface>

      <Modal
        open={!!editSlot}
        onClose={() => setEditSlot(null)}
        title={`Edit ${editSlot?.day} · Period ${editSlot?.period}`}
        subtitle={editSlot?.time}
      >
        <form onSubmit={handleSaveSlot} className="space-y-4">
          <Field label="Subject">
            <input required value={subject} onChange={(e) => setSubject(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Assigned Teacher">
            <select value={teacherName} onChange={(e) => setTeacherName(e.target.value)} className={inputClass}>
              {data.teachers.map((t) => (
                <option key={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Classroom / Lab">
              <input value={room} onChange={(e) => setRoom(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Substitute Teacher (Optional)">
              <input value={substituteTeacher} onChange={(e) => setSubstituteTeacher(e.target.value)} placeholder="Leave blank if none" className={inputClass} />
            </Field>
          </div>
          <div className="pt-3 flex justify-end gap-2 border-t border-[var(--color-border)]">
            <Button variant="outline" onClick={() => setEditSlot(null)}>Cancel</Button>
            <Button type="submit">Save Period</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
