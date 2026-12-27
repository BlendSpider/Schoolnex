import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  addDoc,
  collection,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import { INITIAL_SCHOOL_DATA } from '../data/seedData';
import type {
  ModuleId,
  SchoolDataState,
  UserRole,
} from '../types/school';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface OnboardingProfile {
  role: UserRole;
  studentId?: string;
  studentName?: string;
  className?: string;
  rollNo?: string;
  relation?: string;
  department?: string;
  campus?: string;
}

interface SchoolContextValue {
  user: User | null;
  authReady: boolean;
  isPreviewMode: boolean;
  onboardingComplete: boolean;
  onboardingProfile: OnboardingProfile | null;
  activeSchoolId: string;
  activeRole: UserRole;
  activeModule: ModuleId;
  darkMode: boolean;
  data: SchoolDataState;
  toasts: ToastItem[];
  syncStatus: 'idle' | 'saving' | 'saved' | 'local';
  setActiveRole: (role: UserRole) => void;
  setActiveModule: (module: ModuleId) => void;
  toggleDarkMode: () => void;
  enterPreviewMode: (role?: UserRole) => void;
  exitToWelcome: () => void;
  completeOnboarding: (profile: OnboardingProfile) => void;
  reopenOnboarding: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  notify: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  updateData: (
    updater: (prev: SchoolDataState) => SchoolDataState,
    sectionKey?: 'directory' | 'academics' | 'finance' | 'operations' | 'automation',
    audit?: { module: string; action: string; target: string },
  ) => void;
  resetDemoData: () => void;
  getAuthorizedContextSummary: () => string;
}

const SchoolContext = createContext<SchoolContextValue | null>(null);

const LOCAL_STORAGE_KEY = 'schoolnex_workspace_in_v2';
const ONBOARDING_STORAGE_KEY = 'schoolnex_onboarding_in_v2';
const THEME_STORAGE_KEY = 'schoolnex_theme_v1';

function nowTimestamp(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 5)}`;
}

function sanitizeSchoolId(uid: string): string {
  return `school_${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

function stripUndefined<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function SchoolProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [onboardingProfile, setOnboardingProfile] = useState<OnboardingProfile | null>(() => {
    try {
      const saved = localStorage.getItem(ONBOARDING_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as OnboardingProfile;
    } catch {
      // ignore
    }
    return null;
  });
  const [onboardingComplete, setOnboardingComplete] = useState<boolean>(() => {
    try {
      return !!localStorage.getItem(ONBOARDING_STORAGE_KEY);
    } catch {
      return false;
    }
  });
  const [activeRole, setActiveRole] = useState<UserRole>('admin');
  const [activeModule, setActiveModule] = useState<ModuleId>('overview');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const [data, setData] = useState<SchoolDataState>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as SchoolDataState;
    } catch {
      // ignore corrupted storage
    }
    return INITIAL_SCHOOL_DATA;
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'local'>('local');
  const saveTimerRef = useRef<number | null>(null);
  const activeSchoolId = user ? sanitizeSchoolId(user.uid) : data.school.id;

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setSyncStatus('saving');
        const schoolId = sanitizeSchoolId(currentUser.uid);
        try {
          const schoolRef = doc(db, 'schools', schoolId);
          const snap = await getDoc(schoolRef);

          if (!snap.exists()) {
            const initialSchool = {
              id: schoolId,
              name: INITIAL_SCHOOL_DATA.school.name,
              code: INITIAL_SCHOOL_DATA.school.code,
              campus: INITIAL_SCHOOL_DATA.school.campus,
              academicSession: INITIAL_SCHOOL_DATA.school.academicSession,
              principalName: currentUser.displayName || INITIAL_SCHOOL_DATA.school.principalName,
              attendanceThreshold: INITIAL_SCHOOL_DATA.school.attendanceThreshold,
              ownerUid: currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            };
            await setDoc(schoolRef, initialSchool);
            await setDoc(doc(db, 'users', currentUser.uid), {
              uid: currentUser.uid,
              displayName: currentUser.displayName || 'School Administrator',
              role: 'admin',
              schoolId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'users', currentUser.uid, 'private', 'info'), {
              uid: currentUser.uid,
              email: currentUser.email || '',
              phone: '',
            });
            await Promise.all([
              setDoc(doc(db, 'schools', schoolId, 'partitions', 'directory'), {
                schoolId,
                ownerUid: currentUser.uid,
                sectionKey: 'directory',
                payload: stripUndefined({
                  students: INITIAL_SCHOOL_DATA.students,
                  teachers: INITIAL_SCHOOL_DATA.teachers,
                  parents: INITIAL_SCHOOL_DATA.parents,
                  classes: INITIAL_SCHOOL_DATA.classes,
                }),
                updatedAt: serverTimestamp(),
              }),
              setDoc(doc(db, 'schools', schoolId, 'partitions', 'academics'), {
                schoolId,
                ownerUid: currentUser.uid,
                sectionKey: 'academics',
                payload: stripUndefined({
                  attendance: INITIAL_SCHOOL_DATA.attendance,
                  timetable: INITIAL_SCHOOL_DATA.timetable,
                  homework: INITIAL_SCHOOL_DATA.homework,
                  exams: INITIAL_SCHOOL_DATA.exams,
                  marks: INITIAL_SCHOOL_DATA.marks,
                }),
                updatedAt: serverTimestamp(),
              }),
              setDoc(doc(db, 'schools', schoolId, 'partitions', 'finance'), {
                schoolId,
                ownerUid: currentUser.uid,
                sectionKey: 'finance',
                payload: stripUndefined({
                  fees: INITIAL_SCHOOL_DATA.fees,
                  payroll: INITIAL_SCHOOL_DATA.payroll,
                }),
                updatedAt: serverTimestamp(),
              }),
              setDoc(doc(db, 'schools', schoolId, 'partitions', 'operations'), {
                schoolId,
                ownerUid: currentUser.uid,
                sectionKey: 'operations',
                payload: stripUndefined({
                  announcements: INITIAL_SCHOOL_DATA.announcements,
                  library: INITIAL_SCHOOL_DATA.library,
                  transport: INITIAL_SCHOOL_DATA.transport,
                  events: INITIAL_SCHOOL_DATA.events,
                  inventory: INITIAL_SCHOOL_DATA.inventory,
                  certificates: INITIAL_SCHOOL_DATA.certificates,
                  leaveRequests: INITIAL_SCHOOL_DATA.leaveRequests,
                }),
                updatedAt: serverTimestamp(),
              }),
              setDoc(doc(db, 'schools', schoolId, 'partitions', 'automation'), {
                schoolId,
                ownerUid: currentUser.uid,
                sectionKey: 'automation',
                payload: stripUndefined({
                  workflows: INITIAL_SCHOOL_DATA.workflows,
                  workflowLogs: INITIAL_SCHOOL_DATA.workflowLogs,
                  auditLogs: INITIAL_SCHOOL_DATA.auditLogs,
                }),
                updatedAt: serverTimestamp(),
              }),
            ]);
            setData((prev) => ({
              ...prev,
              school: {
                ...prev.school,
                id: schoolId,
                ownerUid: currentUser.uid,
                principalName: currentUser.displayName || prev.school.principalName,
              },
            }));
          } else {
            const schoolDoc = snap.data();
            const keys = ['directory', 'academics', 'finance', 'operations', 'automation'] as const;
            const snaps = await Promise.all(
              keys.map((k) => getDoc(doc(db, 'schools', schoolId, 'partitions', k))),
            );
            setData((prev) => {
              const next: SchoolDataState = {
                ...prev,
                school: {
                  ...prev.school,
                  id: schoolId,
                  name: String(schoolDoc.name || prev.school.name),
                  code: String(schoolDoc.code || prev.school.code),
                  campus: String(schoolDoc.campus || prev.school.campus),
                  academicSession: String(schoolDoc.academicSession || prev.school.academicSession),
                  principalName: String(schoolDoc.principalName || prev.school.principalName),
                  attendanceThreshold: Number(schoolDoc.attendanceThreshold || 80),
                  ownerUid: String(schoolDoc.ownerUid || currentUser.uid),
                },
              };
              snaps.forEach((s, idx) => {
                if (!s.exists()) return;
                const payload = s.data().payload as Record<string, unknown> | undefined;
                if (!payload) return;
                const key = keys[idx];
                if (key === 'directory') {
                  if (Array.isArray(payload.students)) next.students = payload.students;
                  if (Array.isArray(payload.teachers)) next.teachers = payload.teachers;
                  if (Array.isArray(payload.parents)) next.parents = payload.parents;
                  if (Array.isArray(payload.classes)) next.classes = payload.classes;
                } else if (key === 'academics') {
                  if (Array.isArray(payload.attendance)) next.attendance = payload.attendance;
                  if (Array.isArray(payload.timetable)) next.timetable = payload.timetable;
                  if (Array.isArray(payload.homework)) next.homework = payload.homework;
                  if (Array.isArray(payload.exams)) next.exams = payload.exams;
                  if (Array.isArray(payload.marks)) next.marks = payload.marks;
                } else if (key === 'finance') {
                  if (Array.isArray(payload.fees)) next.fees = payload.fees;
                  if (Array.isArray(payload.payroll)) next.payroll = payload.payroll;
                } else if (key === 'operations') {
                  if (Array.isArray(payload.announcements)) next.announcements = payload.announcements;
                  if (Array.isArray(payload.library)) next.library = payload.library;
                  if (Array.isArray(payload.transport)) next.transport = payload.transport;
                  if (Array.isArray(payload.events)) next.events = payload.events;
                  if (Array.isArray(payload.inventory)) next.inventory = payload.inventory;
                  if (Array.isArray(payload.certificates)) next.certificates = payload.certificates;
                  if (Array.isArray(payload.leaveRequests)) next.leaveRequests = payload.leaveRequests;
                } else if (key === 'automation') {
                  if (Array.isArray(payload.workflows)) next.workflows = payload.workflows;
                  if (Array.isArray(payload.workflowLogs)) next.workflowLogs = payload.workflowLogs;
                  if (Array.isArray(payload.auditLogs)) next.auditLogs = payload.auditLogs;
                }
              });
              return next;
            });
          }
          setSyncStatus('saved');
          setIsPreviewMode(false);
        } catch (err) {
          console.error('Error hydrating school workspace:', err);
          setSyncStatus('local');
        }
      } else {
        setSyncStatus('local');
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const persistPartition = useCallback(
    (
      nextState: SchoolDataState,
      sectionKey?: 'directory' | 'academics' | 'finance' | 'operations' | 'automation',
      audit?: { module: string; action: string; target: string },
    ) => {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(nextState));
      } catch {
        // ignore storage quota errors
      }
      if (!user) {
        setSyncStatus('local');
        return;
      }
      const schoolId = sanitizeSchoolId(user.uid);
      setSyncStatus('saving');
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          const schoolRef = doc(db, 'schools', schoolId);
          const schoolSnap = await getDoc(schoolRef);
          if (!schoolSnap.exists()) {
            await setDoc(schoolRef, {
              id: schoolId,
              name: nextState.school.name.slice(0, 160),
              code: nextState.school.code.slice(0, 40),
              campus: nextState.school.campus.slice(0, 160),
              academicSession: nextState.school.academicSession.slice(0, 40),
              principalName: (user.displayName || nextState.school.principalName || 'Administrator').slice(0, 120),
              attendanceThreshold: Math.min(98, Math.max(50, Number(nextState.school.attendanceThreshold) || 80)),
              ownerUid: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else if (!sectionKey) {
            await setDoc(
              schoolRef,
              {
                name: nextState.school.name.slice(0, 160),
                code: nextState.school.code.slice(0, 40),
                campus: nextState.school.campus.slice(0, 160),
                academicSession: nextState.school.academicSession.slice(0, 40),
                principalName: nextState.school.principalName.slice(0, 120),
                attendanceThreshold: Math.min(98, Math.max(50, Number(nextState.school.attendanceThreshold) || 80)),
                updatedAt: serverTimestamp(),
              },
              { merge: true },
            );
          }

          if (sectionKey) {
            const payloadMap = {
              directory: {
                students: nextState.students,
                teachers: nextState.teachers,
                parents: nextState.parents,
                classes: nextState.classes,
              },
              academics: {
                attendance: nextState.attendance,
                timetable: nextState.timetable,
                homework: nextState.homework,
                exams: nextState.exams,
                marks: nextState.marks,
              },
              finance: {
                fees: nextState.fees,
                payroll: nextState.payroll,
              },
              operations: {
                announcements: nextState.announcements,
                library: nextState.library,
                transport: nextState.transport,
                events: nextState.events,
                inventory: nextState.inventory,
                certificates: nextState.certificates,
                leaveRequests: nextState.leaveRequests,
              },
              automation: {
                workflows: nextState.workflows,
                workflowLogs: nextState.workflowLogs,
                auditLogs: nextState.auditLogs,
              },
            };
            await setDoc(doc(db, 'schools', schoolId, 'partitions', sectionKey), {
              schoolId,
              ownerUid: user.uid,
              sectionKey,
              payload: stripUndefined(payloadMap[sectionKey]),
              updatedAt: serverTimestamp(),
            });
          }

          if (audit) {
            await addDoc(collection(db, 'schools', schoolId, 'auditLogs'), {
              schoolId,
              actorUid: user.uid,
              actorName: (user.displayName || nextState.school.principalName || 'Administrator').slice(0, 120),
              actorRole: activeRole,
              module: audit.module.slice(0, 60) || 'Workspace',
              action: audit.action.slice(0, 200) || 'Updated record',
              target: audit.target.slice(0, 120) || schoolId,
              createdAt: serverTimestamp(),
            });
          }
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('local');
          try {
            handleFirestoreError(err, OperationType.WRITE, `schools/${schoolId}`);
          } catch {
            notify('Could not sync changes to cloud. Changes are saved locally.', 'error');
          }
        }
      }, 650);
    },
    [user, activeRole, notify],
  );

  const updateData = useCallback(
    (
      updater: (prev: SchoolDataState) => SchoolDataState,
      sectionKey?: 'directory' | 'academics' | 'finance' | 'operations' | 'automation',
      audit?: { module: string; action: string; target: string },
    ) => {
      setData((prev) => {
        let next = updater(prev);
        if (audit) {
          next = {
            ...next,
            auditLogs: [
              {
                id: `aud-${Date.now()}`,
                action: audit.action,
                module: audit.module,
                actorName: user?.displayName || next.school.principalName,
                actorRole: activeRole,
                target: audit.target,
                timestamp: nowTimestamp(),
              },
              ...next.auditLogs.slice(0, 49),
            ],
          };
        }
        persistPartition(next, sectionKey, audit);
        return next;
      });
    },
    [activeRole, persistPartition, user],
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in and synced with your SCHOOLNEX workspace.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or failed.';
      notify(msg, 'error');
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      setIsPreviewMode(false);
      setActiveModule('overview');
      notify('Signed out safely.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to sign out', 'error');
    }
  }, [notify]);

  const enterPreviewMode = useCallback((role: UserRole = 'admin') => {
    setActiveRole(role);
    setActiveModule('overview');
    setIsPreviewMode(true);
    setOnboardingComplete(false);
  }, []);

  const exitToWelcome = useCallback(() => {
    setIsPreviewMode(false);
  }, []);

  const completeOnboarding = useCallback((profile: OnboardingProfile) => {
    setOnboardingProfile(profile);
    setActiveRole(profile.role);
    setOnboardingComplete(true);
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
    notify(`Welcome to your personalized ${profile.role} portal.`, 'success');
  }, [notify]);

  const reopenOnboarding = useCallback(() => {
    setOnboardingComplete(false);
  }, []);

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const resetDemoData = useCallback(() => {
    setData(INITIAL_SCHOOL_DATA);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_SCHOOL_DATA));
    notify('Workspace reset to default VidyaSagar Academy records.', 'info');
  }, [notify]);

  const getAuthorizedContextSummary = useCallback(() => {
    const threshold = data.school.attendanceThreshold;
    const lowAttendance = data.students.filter((s) => s.attendancePct < threshold);
    const overdueFees = data.fees.filter((f) => f.status === 'Overdue');
    const pendingHomework = data.homework.filter((h) => h.status === 'Open' || h.status === 'Overdue');
    const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;

    if (activeRole === 'student') {
      const me = data.students.find((s) => s.id === onboardingProfile?.studentId) || data.students[0];
      return [
        `Student: ${me.name} (${me.studentId}, ${me.grade} ${me.section}, Roll #${me.rollNo})`,
        `Attendance: ${me.attendancePct}%, Average Score: ${me.averageScore}%`,
        `Open Homework: ${data.homework.filter((h) => h.className === `${me.grade} ${me.section}`).map((h) => `${h.title} (${h.subject}, due ${h.dueDate})`).join('; ')}`,
        `Upcoming Exams: ${data.exams.filter((e) => e.status === 'Scheduled').map((e) => `${e.title} on ${e.date}`).join('; ')}`,
      ].join('\n');
    }

    if (activeRole === 'parent') {
      const child = data.students.find((s) => s.id === onboardingProfile?.studentId) || data.students[1];
      const childFees = data.fees.filter((f) => f.studentId === child.id);
      return [
        `Child (Ward): ${child.name} (${child.grade} ${child.section}, Roll #${child.rollNo}), Attendance: ${child.attendancePct}%, Avg Score: ${child.averageScore}%`,
        `Fees (INR): ${childFees.map((f) => `${f.invoiceNo} ${fmt(Math.max(0, f.amount - f.discount - f.paidAmount + f.lateFee))} due (${f.status})`).join('; ')}`,
        `Recent Announcements: ${data.announcements.slice(0, 3).map((a) => a.title).join('; ')}`,
      ].join('\n');
    }

    return [
      `School: ${data.school.name} (${data.school.campus}, Session ${data.school.academicSession}), Currency: INR (₹), Attendance Alert Threshold: ${threshold}%`,
      `Students (${data.students.length} total): ${data.students.map((s) => `${s.name} [${s.studentId}, ${s.grade} ${s.section}, Roll #${s.rollNo}, Att: ${s.attendancePct}%, Avg: ${s.averageScore}%, Fee: ${s.feeStatus}]`).join('; ')}`,
      `Low Attendance Students (<${threshold}%): ${lowAttendance.map((s) => `${s.name} (${s.attendancePct}%, ${s.grade} ${s.section})`).join(', ') || 'None'}`,
      `Today's Attendance Log (${data.attendance.length}): Present ${data.attendance.filter((a) => a.status === 'Present').length}, Absent ${data.attendance.filter((a) => a.status === 'Absent').length}, Late ${data.attendance.filter((a) => a.status === 'Late').length}`,
      `Teachers (${data.teachers.length}): ${data.teachers.map((t) => `${t.name} (${t.department}, ${t.workloadHours}/${t.maxWorkloadHours}h, ${t.status})`).join('; ')}`,
      `Open/Overdue Homework: ${pendingHomework.map((h) => `${h.title} [${h.className}, ${h.submissionsCount}/${h.totalStudents} submitted, ${h.status}]`).join('; ')}`,
      `Fee Invoices (INR): ${data.fees.map((f) => `${f.invoiceNo} ${f.studentName} Total ${fmt(f.amount - f.discount)} Paid ${fmt(f.paidAmount)} Status ${f.status}`).join('; ')}`,
      `Overdue Fees (${overdueFees.length}): ${overdueFees.map((f) => `${f.invoiceNo} ${f.studentName} ${fmt(f.amount - f.discount - f.paidAmount + f.lateFee)} due ${f.dueDate}`).join('; ') || 'None'}`,
      `Upcoming Exams: ${data.exams.filter((e) => e.status === 'Scheduled').map((e) => `${e.title} (${e.className}, ${e.date})`).join('; ')}`,
    ].join('\n');
  }, [activeRole, data, onboardingProfile]);

  return (
    <SchoolContext.Provider
      value={{
        user,
        authReady,
        isPreviewMode,
        onboardingComplete,
        onboardingProfile,
        activeSchoolId,
        activeRole,
        activeModule,
        darkMode,
        data,
        toasts,
        syncStatus,
        setActiveRole,
        setActiveModule,
        toggleDarkMode,
        enterPreviewMode,
        exitToWelcome,
        completeOnboarding,
        reopenOnboarding,
        signInWithGoogle,
        signOutUser,
        notify,
        dismissToast,
        updateData,
        resetDemoData,
        getAuthorizedContextSummary,
      }}
    >
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  const ctx = useContext(SchoolContext);
  if (!ctx) throw new Error('useSchool must be used inside SchoolProvider');
  return ctx;
}
