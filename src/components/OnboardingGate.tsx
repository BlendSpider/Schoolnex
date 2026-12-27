import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { ASSETS } from '../data/seedData';
import type { UserRole } from '../types/school';
import { SchoolLogo, StudentAvatar } from './ui/SchoolLogo';
import { Button, Field, inputClass } from './ui/Primitives';

const ROLES: { id: UserRole; label: string; desc: string; avatar: string }[] = [
  { id: 'admin', label: 'Administrator', desc: 'Principal / Management', avatar: ASSETS.avatarAdmin },
  { id: 'teacher', label: 'Teacher', desc: 'Faculty & Class Mentor', avatar: ASSETS.avatarTeacher },
  { id: 'student', label: 'Student', desc: 'Select Class & Roll No.', avatar: ASSETS.studentAarav },
  { id: 'parent', label: 'Parent', desc: 'Link Your Ward Details', avatar: ASSETS.avatarParent },
];

export function OnboardingGate({ onFinish }: { onFinish: () => void }) {
  const { data, activeRole, user, completeOnboarding } = useSchool();
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<UserRole>(activeRole);
  const [openingGates, setOpeningGates] = useState(false);

  // Student fields
  const [selectedStudentId, setSelectedStudentId] = useState(data.students[0]?.id || '');
  const [studentClass, setStudentClass] = useState('Class 10 - A');
  const [studentRoll, setStudentRoll] = useState('1');

  // Parent fields
  const [wardId, setWardId] = useState(data.students[1]?.id || data.students[0]?.id || '');
  const [parentRelation, setParentRelation] = useState('Mother');

  // Teacher / Admin fields
  const [department, setDepartment] = useState('Mathematics');
  const [assignedClass, setAssignedClass] = useState('Class 10 A');
  const [campus, setCampus] = useState(data.school.campus);

  const selectedWard = data.students.find((s) => s.id === wardId) || data.students[0];
  const selectedStudent = data.students.find((s) => s.id === selectedStudentId) || data.students[0];

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    completeOnboarding({
      role,
      studentId: role === 'student' ? selectedStudent?.id : role === 'parent' ? selectedWard?.id : undefined,
      studentName: role === 'student' ? selectedStudent?.name : role === 'parent' ? selectedWard?.name : undefined,
      className: role === 'student' ? studentClass : role === 'parent' ? `${selectedWard?.grade} - ${selectedWard?.section}` : assignedClass,
      rollNo: role === 'student' ? studentRoll : role === 'parent' ? String(selectedWard?.rollNo || 1) : undefined,
      relation: role === 'parent' ? parentRelation : undefined,
      department: role === 'teacher' ? department : undefined,
      campus,
    });
    setOpeningGates(true);
    window.setTimeout(onFinish, 980);
  };

  return (
    <div className="fixed inset-0 z-[90] overflow-hidden flex items-center justify-center bg-[#071022]/95">
      {/* Left & Right 3D Sliding Vault Gates */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: openingGates ? '-102%' : '0%' }}
        transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-br from-[#071226] via-[#0B1E42] to-[#112A5C] border-r border-blue-400/20"
      >
        <div className="absolute inset-0 snx-grid-bg opacity-20" />
        <div className="absolute top-1/4 left-1/4 h-72 w-72 rounded-full bg-blue-500/20 blur-[100px] snx-orb-a" />
      </motion.div>
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: openingGates ? '102%' : '0%' }}
        transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
        className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-bl from-[#071226] via-[#0B1E42] to-[#112A5C] border-l border-blue-400/20"
      >
        <div className="absolute inset-0 snx-grid-bg opacity-20" />
        <div className="absolute bottom-1/4 right-1/4 h-72 w-72 rounded-full bg-indigo-500/20 blur-[100px] snx-orb-b" />
      </motion.div>

      {/* Center Interactive Onboarding Card */}
      <AnimatePresence>
        {!openingGates && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.06, filter: 'blur(6px)' }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl mx-4 rounded-[var(--radius-extra-large)] bg-[var(--color-surface)] border border-[var(--color-border)] shadow-[0_32px_90px_rgba(0,0,0,0.45)] overflow-hidden"
          >
            <div className="px-7 py-5 border-b border-[var(--color-border)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <SchoolLogo size={36} />
                <div>
                  <h2 className="text-base font-bold font-display text-[var(--color-text-primary)]">
                    Welcome{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
                  </h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Step {step} of 2 · Configure your {data.school.name} portal
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`h-1.5 w-8 rounded-full transition-colors ${step >= 1 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`} />
                <span className={`h-1.5 w-8 rounded-full transition-colors ${step >= 2 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'}`} />
              </div>
            </div>

            <form onSubmit={handleLaunch} className="p-7 space-y-6">
              {step === 1 ? (
                <motion.div
                  key="step1"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-5"
                >
                  <div>
                    <h3 className="text-xl font-bold font-display">How are you joining today?</h3>
                    <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                      Choose your role so we can personalize your dashboard, class linkage, and AI permissions.
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {ROLES.map((r) => {
                      const active = role === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setRole(r.id)}
                          className={`p-4 rounded-[var(--radius-medium)] border text-left flex items-center gap-3.5 transition-all cursor-pointer ${
                            active
                              ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/60 shadow-sm'
                              : 'border-[var(--color-border)] hover:border-[var(--color-primary)]/60'
                          }`}
                        >
                          <img src={r.avatar} alt={r.label} referrerPolicy="no-referrer" className="h-11 w-11 rounded-full object-cover border border-[var(--color-border)] shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold">{r.label}</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">{r.desc}</p>
                          </div>
                          {active && <CheckCircle2 className="h-4 w-4 text-[var(--color-primary)] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-end pt-2">
                    <Button type="button" size="lg" onClick={() => setStep(2)}>
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="step2"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-5"
                >
                  {role === 'student' && (
                    <>
                      <div>
                        <h3 className="text-xl font-bold font-display">Verify your student profile</h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                          Select your profile, class section, and roll number to load your timetable and marks.
                        </p>
                      </div>
                      <Field label="Select Student Profile">
                        <select
                          value={selectedStudentId}
                          onChange={(e) => {
                            const s = data.students.find((st) => st.id === e.target.value);
                            setSelectedStudentId(e.target.value);
                            if (s) {
                              setStudentClass(`${s.grade} - ${s.section}`);
                              setStudentRoll(String(s.rollNo));
                            }
                          }}
                          className={inputClass}
                        >
                          {data.students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.grade} {s.section} · Roll #{s.rollNo})
                            </option>
                          ))}
                        </select>
                      </Field>
                      {selectedStudent && (
                        <div className="flex items-center gap-3 p-3.5 rounded-[var(--radius-medium)] bg-[var(--color-surface-secondary)]">
                          <StudentAvatar name={selectedStudent.name} src={selectedStudent.avatar} size="lg" />
                          <div>
                            <p className="text-sm font-semibold">{selectedStudent.name}</p>
                            <p className="text-xs text-[var(--color-text-secondary)] font-mono-num">
                              {selectedStudent.studentId} · {selectedStudent.grade} {selectedStudent.section} · Roll {selectedStudent.rollNo}
                            </p>
                          </div>
                        </div>
                      )}
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Field label="Class & Section">
                          <select value={studentClass} onChange={(e) => setStudentClass(e.target.value)} className={inputClass}>
                            <option>Class 9 - B</option>
                            <option>Class 10 - A</option>
                            <option>Class 11 - A</option>
                            <option>Class 12 - A</option>
                          </select>
                        </Field>
                        <Field label="Roll Number">
                          <input value={studentRoll} onChange={(e) => setStudentRoll(e.target.value)} className={inputClass} />
                        </Field>
                      </div>
                    </>
                  )}

                  {role === 'parent' && (
                    <>
                      <div>
                        <h3 className="text-xl font-bold font-display">Link your child (ward)</h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                          Select whose parent you are along with their class and roll number for live alerts and fee receipts.
                        </p>
                      </div>
                      <Field label="Select Your Child">
                        <select value={wardId} onChange={(e) => setWardId(e.target.value)} className={inputClass}>
                          {data.students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} — {s.grade} {s.section} (Roll #{s.rollNo})
                            </option>
                          ))}
                        </select>
                      </Field>
                      {selectedWard && (
                        <div className="flex items-center gap-3.5 p-4 rounded-[var(--radius-medium)] bg-[var(--color-surface-secondary)]">
                          <StudentAvatar name={selectedWard.name} src={selectedWard.avatar} size="lg" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold">{selectedWard.name}</p>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                              {selectedWard.grade} · Section {selectedWard.section} · Roll #{selectedWard.rollNo} · {selectedWard.studentId}
                            </p>
                          </div>
                        </div>
                      )}
                      <Field label="Relationship to Student">
                        <select value={parentRelation} onChange={(e) => setParentRelation(e.target.value)} className={inputClass}>
                          <option>Mother</option>
                          <option>Father</option>
                          <option>Legal Guardian</option>
                        </select>
                      </Field>
                    </>
                  )}

                  {role === 'teacher' && (
                    <>
                      <div>
                        <h3 className="text-xl font-bold font-display">Configure faculty desk</h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                          Choose your primary department and class mentor assignment.
                        </p>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Field label="Department">
                          <select value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass}>
                            <option>Mathematics</option>
                            <option>Sciences</option>
                            <option>English &amp; Humanities</option>
                            <option>Computer Science</option>
                            <option>Chemistry</option>
                          </select>
                        </Field>
                        <Field label="Primary Class">
                          <select value={assignedClass} onChange={(e) => setAssignedClass(e.target.value)} className={inputClass}>
                            {data.classes.map((c) => (
                              <option key={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </>
                  )}

                  {role === 'admin' && (
                    <>
                      <div>
                        <h3 className="text-xl font-bold font-display">Confirm campus command center</h3>
                        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
                          Ready to launch full multi-module administration with INR (₹) accounting and AI intelligence.
                        </p>
                      </div>
                      <Field label="Campus Branch">
                        <input value={campus} onChange={(e) => setCampus(e.target.value)} className={inputClass} />
                      </Field>
                      <div className="p-4 rounded-[var(--radius-medium)] bg-[var(--color-surface-secondary)] text-xs text-[var(--color-text-secondary)] leading-relaxed">
                        Active School: <strong className="text-[var(--color-text-primary)]">{data.school.name}</strong> · Currency: <strong className="text-[var(--color-text-primary)]">INR (₹)</strong> · Session: <strong className="text-[var(--color-text-primary)]">{data.school.academicSession}</strong>
                      </div>
                    </>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-[var(--color-border)]">
                    <Button type="button" variant="ghost" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Button>
                    <Button type="submit" size="lg" className="snx-shimmer">
                      Open Campus Gate
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
