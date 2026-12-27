import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { SchoolLogo } from './ui/SchoolLogo';

export function OpeningSplash({
  schoolName,
  onComplete,
}: {
  schoolName: string;
  onComplete: () => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 2500);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#071022] text-white"
    >
      {/* Ambient Futuristic Mesh Orbs */}
      <div className="absolute -top-32 -left-24 h-[440px] w-[440px] rounded-full bg-blue-600/35 blur-[110px] snx-orb-a" />
      <div className="absolute -bottom-32 -right-24 h-[460px] w-[460px] rounded-full bg-indigo-600/30 blur-[120px] snx-orb-b" />
      <div className="absolute inset-0 snx-grid-bg opacity-25" />

      {/* Center 3D Animated Emblem */}
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div className="relative flex items-center justify-center mb-7">
          {/* Outer Rotating Ring */}
          <motion.div
            initial={{ opacity: 0, scale: 0.65, rotate: -90 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            className="absolute h-36 w-36 rounded-full border border-blue-400/30"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.75, rotate: 45 }}
            animate={{ opacity: 0.85, scale: 1.06, rotate: 180 }}
            transition={{ duration: 2.2, ease: 'linear' }}
            className="absolute h-44 w-44 rounded-full border border-dashed border-sky-300/25"
          />
          <motion.div
            initial={{ scale: 0.5, opacity: 0, rotateY: -65 }}
            animate={{ scale: 1, opacity: 1, rotateY: 0 }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
            className="p-4 rounded-[26px] bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_24px_60px_rgba(37,99,235,0.45)]"
          >
            <SchoolLogo size={74} animated />
          </motion.div>
        </div>

        <motion.p
          initial={{ opacity: 0, y: 14, letterSpacing: '0.28em' }}
          animate={{ opacity: 0.82, y: 0, letterSpacing: '0.22em' }}
          transition={{ delay: 0.35, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="text-xs font-medium text-sky-200 uppercase mb-2"
        >
          SCHOOLNEX
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="text-3xl sm:text-5xl font-bold tracking-tight font-display bg-gradient-to-b from-white via-white to-blue-200 bg-clip-text text-transparent"
        >
          {schoolName}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 0.72, y: 0 }}
          transition={{ delay: 0.8, duration: 0.55 }}
          className="mt-3 text-sm text-blue-100/80"
        >
          Bandra West Campus, Mumbai · Smart Education Ecosystem
        </motion.p>

        {/* Smooth Progress Bar */}
        <div className="mt-9 w-56 h-1 rounded-full bg-white/12 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.2, duration: 2.05, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: '0% 50%' }}
            className="h-full w-full bg-gradient-to-r from-sky-300 via-blue-400 to-indigo-400 rounded-full"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onComplete}
        className="absolute bottom-8 z-10 text-xs text-blue-200/70 hover:text-white transition-colors cursor-pointer"
      >
        Skip intro
      </button>
    </motion.div>
  );
}
