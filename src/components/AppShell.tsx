import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  HeartHandshake,
  CalendarCheck,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Award,
  CreditCard,
  Megaphone,
  Library,
  Bus,
  Workflow,
  Sparkles,
  Boxes,
  BarChart3,
  Settings,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  LogIn,
  SlidersHorizontal,
} from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { ASSETS } from '../data/seedData';
import type { ModuleId, UserRole } from '../types/school';
import { CommandPalette, type CommandItem } from './CommandPalette';
import { PageTransition } from './ui/MotionTypography';
import { SchoolLogo, StudentAvatar } from './ui/SchoolLogo';
import { PWAInstallButton } from './PWAControls';
import { cn } from '../lib/utils';

interface NavEntry {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
  roles: UserRole[];
  keywords: string;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Workspace', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'home dashboard summary kpi' },
  { id: 'students', label: 'Students', icon: Users, group: 'People', roles: ['admin', 'teacher'], keywords: 'admission profile directory roll' },
  { id: 'teachers', label: 'Teachers & Staff', icon: UserCheck, group: 'People', roles: ['admin'], keywords: 'faculty employees leave workload' },
  { id: 'parents', label: 'Parents', icon: HeartHandshake, group: 'People', roles: ['admin', 'teacher'], keywords: 'guardian contacts appointments' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Academics', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'daily roll late absent present' },
  { id: 'academics', label: 'Classes & Syllabus', icon: BookOpen, group: 'Academics', roles: ['admin', 'teacher', 'student'], keywords: 'curriculum subjects chapters' },
  { id: 'timetable', label: 'Timetable', icon: CalendarClock, group: 'Academics', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'schedule period substitute room' },
  { id: 'homework', label: 'Homework', icon: ClipboardList, group: 'Academics', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'assignments submissions grading' },
  { id: 'exams', label: 'Exams & Results', icon: Award, group: 'Academics', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'marks report card paper mcq' },
  { id: 'finance', label: 'Finance & Fees', icon: CreditCard, group: 'Administration', roles: ['admin', 'parent', 'student'], keywords: 'invoices payments receipts tuition inr advance' },
  { id: 'communication', label: 'Communication', icon: Megaphone, group: 'Administration', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'announcements notices messages' },
  { id: 'library', label: 'Library', icon: Library, group: 'Campus', roles: ['admin', 'teacher', 'student'], keywords: 'books issue return inventory' },
  { id: 'transport', label: 'Transport', icon: Bus, group: 'Campus', roles: ['admin', 'parent', 'student'], keywords: 'bus routes vehicles drivers' },
  { id: 'operations', label: 'Operations', icon: Boxes, group: 'Campus', roles: ['admin', 'teacher'], keywords: 'events inventory certificates payroll' },
  { id: 'automation', label: 'Automation Studio', icon: Workflow, group: 'Intelligence', roles: ['admin'], keywords: 'workflows rules templates logs' },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles, group: 'Intelligence', roles: ['admin', 'teacher', 'student', 'parent'], keywords: 'gemini question paper summary chat' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, group: 'Intelligence', roles: ['admin', 'teacher'], keywords: 'charts reports export trends' },
  { id: 'settings', label: 'Settings & Audit', icon: Settings, group: 'System', roles: ['admin'], keywords: 'rbac permissions security integrations branding' },
];

const ROLE_AVATARS: Record<UserRole, string> = {
  admin: ASSETS.avatarAdmin,
  teacher: ASSETS.avatarTeacher,
  student: ASSETS.avatarStudent,
  parent: ASSETS.avatarParent,
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  teacher: 'Teacher',
  student: 'Student',
  parent: 'Parent',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    data,
    user,
    activeRole,
    activeModule,
    darkMode,
    syncStatus,
    onboardingProfile,
    setActiveRole,
    setActiveModule,
    toggleDarkMode,
    signInWithGoogle,
    signOutUser,
    exitToWelcome,
    reopenOnboarding,
  } = useSchool();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(activeRole));
  const groups = Array.from(new Set(visibleNav.map((i) => i.group)));
  const currentEntry = NAV_ITEMS.find((i) => i.id === activeModule) ?? NAV_ITEMS[0];

  const linkedStudent =
    onboardingProfile?.studentId
      ? data.students.find((s) => s.id === onboardingProfile.studentId)
      : activeRole === 'student'
        ? data.students[0]
        : activeRole === 'parent'
          ? data.students[1]
          : undefined;

  const commandItems: CommandItem[] = visibleNav.map((n) => ({
    id: n.id,
    label: n.label,
    group: n.group,
    keywords: n.keywords,
  }));

  useEffect(() => {
    if (!visibleNav.some((n) => n.id === activeModule)) {
      setActiveModule('overview');
    }
  }, [activeRole, activeModule, setActiveModule, visibleNav]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const syncLabel =
    syncStatus === 'saving'
      ? 'Saving…'
      : syncStatus === 'saved'
        ? 'Cloud Synced'
        : 'Local Preview';

  const profileName =
    activeRole === 'student' && linkedStudent
      ? linkedStudent.name
      : activeRole === 'parent' && linkedStudent
        ? `Parent of ${linkedStudent.name.split(' ')[0]}`
        : user?.displayName || data.school.principalName;

  const profileAvatar =
    activeRole === 'student' && linkedStudent?.avatar
      ? linkedStudent.avatar
      : user?.photoURL || ROLE_AVATARS[activeRole];

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full relative">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--color-border)] shrink-0">
        <button
          type="button"
          onClick={() => {
            if (!user) exitToWelcome();
            else setActiveModule('overview');
          }}
          className="flex items-center gap-2.5 text-base font-extrabold tracking-tight text-[var(--color-text-primary)] font-display whitespace-nowrap overflow-hidden cursor-pointer group"
        >
          <motion.div whileHover={{ rotate: -6, scale: 1.06 }} transition={{ type: 'spring', stiffness: 320, damping: 18 }}>
            <SchoolLogo size={28} />
          </motion.div>
          {(!collapsed || isMobile) && (
            <div className="text-left leading-none">
              <span className="block text-sm font-extrabold tracking-tight">SCHOOLNEX</span>
              <span className="block text-[10px] font-medium text-[var(--color-text-secondary)] truncate max-w-[140px]">
                VidyaSagar Academy
              </span>
            </div>
          )}
        </button>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-small)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="h-7 w-7 inline-flex items-center justify-center rounded-[var(--radius-small)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => {
          const items = visibleNav.filter((n) => n.group === group);
          return (
            <div key={group}>
              {(!collapsed || isMobile) && (
                <p className="px-2.5 mb-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
                  {group}
                </p>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <motion.button
                      key={item.id}
                      type="button"
                      whileHover={{ x: collapsed && !isMobile ? 0 : 2 }}
                      whileTap={{ scale: 0.985 }}
                      transition={{ duration: 0.16 }}
                      title={collapsed && !isMobile ? item.label : undefined}
                      onClick={() => {
                        setActiveModule(item.id);
                        if (isMobile) setMobileOpen(false);
                      }}
                      className={cn(
                        'relative w-full flex items-center gap-2.5 px-2.5 h-9 rounded-[var(--radius-small)] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer overflow-hidden',
                        active
                          ? 'text-[var(--color-primary)]'
                          : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={isMobile ? 'activeNavIndicatorMobile' : 'activeNavIndicator'}
                          transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                          className="absolute inset-0 bg-[var(--color-primary-light)] rounded-[var(--radius-small)] shadow-[inset_0_0_0_1px_rgba(37,99,235,0.16)]"
                        />
                      )}
                      <Icon className="relative z-10 h-4 w-4 shrink-0" />
                      {(!collapsed || isMobile) && (
                        <span className="relative z-10 truncate">{item.label}</span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[var(--color-border)] shrink-0 space-y-2.5">
        {(!collapsed || isMobile) && (
          <div>
            <div className="flex items-center justify-between mb-1.5 px-1">
              <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                Active Portal Role
              </p>
              <button
                type="button"
                onClick={reopenOnboarding}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
                title="Reopen onboarding gate to switch class or ward"
              >
                <SlidersHorizontal className="h-3 w-3" />
                Switch
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-[var(--color-surface-secondary)] rounded-[var(--radius-small)]">
              {(['admin', 'teacher', 'student', 'parent'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setActiveRole(role)}
                  className={cn(
                    'py-1 text-[11px] font-medium rounded-[6px] capitalize transition-all duration-200 cursor-pointer',
                    activeRole === role
                      ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-xs'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
                  )}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2.5 px-1">
          <StudentAvatar
            name={profileName}
            src={profileAvatar}
            size="sm"
          />
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[var(--color-text-primary)] truncate">
                {profileName}
              </p>
              <p className="text-[11px] text-[var(--color-text-secondary)] truncate">
                {ROLE_LABELS[activeRole]}
                {onboardingProfile?.className && (activeRole === 'student' || activeRole === 'parent')
                  ? ` · ${onboardingProfile.className}`
                  : ` · ${syncLabel}`}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex bg-[var(--color-background)] text-[var(--color-text-primary)] overflow-x-clip">
      {/* Subtle Ambient Background Orbs (GPU composited, non-interactive) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0 no-print" aria-hidden="true">
        <div className="absolute -top-32 left-[18%] h-[420px] w-[420px] rounded-full bg-blue-500/[0.06] dark:bg-blue-500/[0.09] blur-[90px] snx-orb-a" />
        <div className="absolute bottom-[-120px] right-[-60px] h-[460px] w-[460px] rounded-full bg-indigo-500/[0.06] dark:bg-indigo-500/[0.09] blur-[100px] snx-orb-b" />
      </div>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'relative z-20 hidden lg:flex flex-col shrink-0 bg-[var(--color-surface)]/92 backdrop-blur-xl border-r border-[var(--color-border)] sticky top-0 h-screen transition-[width] duration-250 ease-out no-print',
          collapsed ? 'w-[68px]' : 'w-[252px]',
        )}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-[#0b1220]/50 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[264px] max-w-[82vw] bg-[var(--color-surface)] border-r border-[var(--color-border)] h-full"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-[var(--color-surface)]/90 backdrop-blur-xl border-b border-[var(--color-border)] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden h-9 w-9 inline-flex items-center justify-center rounded-[var(--radius-small)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--color-text-secondary)] hidden sm:inline truncate max-w-[210px]">
                {data.school.name}
              </span>
              <span className="text-[var(--color-border)] hidden sm:inline">/</span>
              <span className="font-semibold text-[var(--color-text-primary)] whitespace-nowrap truncate">
                {currentEntry.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />

            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 h-8 px-3 rounded-[var(--radius-small)] bg-[var(--color-surface-secondary)] text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search modules</span>
              <span className="font-mono-num text-[10px] opacity-75 ml-1">⌘K</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ rotate: 18, scale: 0.92 }}
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="h-8 w-8 inline-flex items-center justify-center rounded-[var(--radius-small)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </motion.button>

            {user ? (
              <button
                type="button"
                onClick={signOutUser}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-small)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-small)] bg-[var(--color-primary)] text-white text-xs font-medium hover:bg-[var(--color-primary-dark)] transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sync Account</span>
              </button>
            )}
          </div>

          {/* Smooth Scroll Progress Indicator */}
          <motion.div
            style={{ scaleX: smoothScroll }}
            className="absolute bottom-[-1px] left-0 right-0 h-[2px] origin-left bg-gradient-to-r from-[#2563EB] via-[#60A5FA] to-[#4F46E5] pointer-events-none"
          />
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          <PageTransition pageKey={`${activeRole}-${activeModule}`}>{children}</PageTransition>
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 lg:hidden h-14 bg-[var(--color-surface)]/95 backdrop-blur-md border-t border-[var(--color-border)] grid grid-cols-4 no-print">
        {(
          [
            { id: 'overview', label: 'Home', icon: LayoutDashboard },
            { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
            { id: 'ai', label: 'AI', icon: Sparkles },
            { id: 'finance', label: 'Fees', icon: CreditCard },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeModule === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveModule(tab.id)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer',
                active ? 'text-[var(--color-primary)]' : 'text-[var(--color-text-secondary)]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobileBottomActive"
                  className="absolute top-0 inset-x-4 h-[2px] bg-[var(--color-primary)] rounded-full"
                />
              )}
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        items={commandItems}
        onSelect={setActiveModule}
      />
    </div>
  );
}
