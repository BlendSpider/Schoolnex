import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, CheckCircle2, Sparkles, Lock } from 'lucide-react';
import { useSchool } from '../context/SchoolContext';
import { ASSETS } from '../data/seedData';
import type { UserRole } from '../types/school';
import { KineticHeading, RevealSection } from './ui/MotionTypography';
import { SchoolLogo } from './ui/SchoolLogo';
import { Button } from './ui/Primitives';
import { PWAInstallButton } from './PWAControls';

const ROLE_OPTIONS: {
  role: UserRole;
  title: string;
  subtitle: string;
  avatar: string;
}[] = [
  { role: 'admin', title: 'Administrator', subtitle: 'Full ERP, INR finance & analytics', avatar: ASSETS.avatarAdmin },
  { role: 'teacher', title: 'Teacher', subtitle: 'Classes, attendance & AI papers', avatar: ASSETS.avatarTeacher },
  { role: 'student', title: 'Student', subtitle: 'Timetable, marks & study AI', avatar: ASSETS.studentAarav },
  { role: 'parent', title: 'Parent', subtitle: 'Ward progress, UPI fees & PTM', avatar: ASSETS.avatarParent },
];

export function WelcomeScreen() {
  const { data, enterPreviewMode, signInWithGoogle } = useSchool();

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--color-background)] text-[var(--color-text-primary)] flex flex-col">
      {/* Smooth Ambient Background Aurora & Perspective Grid */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full bg-blue-500/18 dark:bg-blue-600/22 blur-[120px] snx-orb-a" />
        <div className="absolute top-1/3 -right-40 h-[540px] w-[540px] rounded-full bg-indigo-500/14 dark:bg-indigo-600/20 blur-[130px] snx-orb-b" />
        <div className="absolute inset-0 snx-grid-bg opacity-55" />
      </div>

      {/* Clean Minimal Top Bar */}
      <header className="relative z-20 border-b border-[var(--color-border)] bg-[var(--color-surface)]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <SchoolLogo size={32} />
            <span className="text-lg font-extrabold tracking-tight font-display">SCHOOLNEX</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--color-text-secondary)]">
            <a href="#signin" className="hover:text-[var(--color-text-primary)] transition-colors whitespace-nowrap">
              Authentication
            </a>
            <a href="#roles" className="hover:text-[var(--color-text-primary)] transition-colors whitespace-nowrap">
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <Button size="sm" onClick={signInWithGoogle} className="snx-shimmer">
              Sign In
            </Button>
          </div>
        </div>
      </header>

      {/* Main Split Futuristic Auth Stage */}
      <main id="signin" className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 py-10 lg:py-14 flex items-center">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch w-full">
          {/* Left Architectural Campus Showcase */}
          <motion.div
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between gap-6"
          >
            <div>
              <p className="text-xs font-medium text-[var(--color-text-secondary)] mb-3">
                {data.school.name} · {data.school.campus}
              </p>
              <KineticHeading
                as="h1"
                text="Future-ready school intelligence, crafted for India."
                className="text-[clamp(2.1rem,3.8vw,3.3rem)] font-bold tracking-[-0.025em] leading-[1.08]"
              />
              <RevealSection delay={0.18}>
                <p className="mt-4 text-[15px] leading-relaxed text-[var(--color-text-secondary)] max-w-xl">
                  Authenticate securely to access live attendance, INR fee ledgers with UPI advance payments, CBSE/ICSE examination workflows, 35 smart automations, and AI-powered campus insights.
                </p>
              </RevealSection>
            </div>

            <div className="relative rounded-[var(--radius-large)] overflow-hidden border border-[var(--color-border)] snx-card-3d h-[260px] sm:h-[300px]">
              <img
                src={ASSETS.heroCampus}
                alt="VidyaSagar International Academy modern royal-blue glass campus atrium"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071022]/85 via-[#071022]/25 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                <p className="text-xs text-blue-200 font-medium">
                  Academic Session {data.school.academicSession} · INR (₹) Native ERP
                </p>
                <p className="mt-1 text-base font-semibold">
                  Seamless connected portals for leadership, teachers, students & parents.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right Futuristic Sign-In Gate Card */}
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.52, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex items-center"
          >
            <div className="w-full p-7 sm:p-9 rounded-[var(--radius-extra-large)] bg-[var(--color-surface)]/88 backdrop-blur-xl border border-[var(--color-border)] shadow-[var(--shadow-elevated)] space-y-6">
              <div className="flex items-center gap-3.5">
                <SchoolLogo size={46} animated />
                <div>
                  <h2 className="text-xl font-bold font-display">Sign in to SCHOOLNEX</h2>
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Secure workspace gateway · Personalized onboarding follows
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={signInWithGoogle}
                className="snx-shimmer w-full h-12 px-5 rounded-[var(--radius-medium)] bg-gradient-to-r from-[#2563EB] via-[#2563EB] to-[#1D4ED8] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-[0_12px_28px_-8px_rgba(37,99,235,0.55)] hover:shadow-[0_16px_36px_-8px_rgba(37,99,235,0.7)] active:scale-[0.985] transition-all cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>Continue with Google Account</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3 text-[11px] text-[var(--color-text-secondary)]">
                <div className="h-px flex-1 bg-[var(--color-border)]" />
                <span>or explore a role portal directly</span>
                <div className="h-px flex-1 bg-[var(--color-border)]" />
              </div>

              <div id="roles" className="grid sm:grid-cols-2 gap-3">
                {ROLE_OPTIONS.map((opt, idx) => (
                  <motion.button
                    key={opt.role}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.22 + idx * 0.05, duration: 0.35 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => enterPreviewMode(opt.role)}
                    className="group p-3.5 rounded-[var(--radius-medium)] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/55 hover:bg-[var(--color-surface)] hover:border-[var(--color-primary)] text-left flex items-center gap-3 transition-all cursor-pointer"
                  >
                    <img
                      src={opt.avatar}
                      alt={opt.title}
                      referrerPolicy="no-referrer"
                      className="h-10 w-10 rounded-full object-cover border border-[var(--color-border)] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                        {opt.title}
                      </p>
                      <p className="text-[11px] text-[var(--color-text-secondary)] truncate">
                        {opt.subtitle}
                      </p>
                    </div>
                  </motion.button>
                ))}
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--color-text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  Tenant-isolated cloud sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--color-accent)]" />
                  AI Fee & Exam Assistant
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" />
                  INR (₹) Native
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
