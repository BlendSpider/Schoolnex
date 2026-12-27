import React, { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.97 }}
        onClick={install}
        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-small)] border border-[var(--color-primary)]/40 bg-[var(--color-primary-light)] text-[var(--color-primary)] text-xs font-semibold hover:bg-[var(--color-primary)] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        title="Install SCHOOLNEX as an app"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className={compact ? 'hidden md:inline' : ''}>Install App</span>
      </motion.button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-small)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-secondary)] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Share className="h-3.5 w-3.5 shrink-0" />
          <span className={compact ? 'hidden md:inline' : ''}>Install App</span>
        </button>

        <AnimatePresence>
          {showIOSGuide && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowIOSGuide(false)}
                className="absolute inset-0 bg-[#0b1220]/50 backdrop-blur-[2px]"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                className="relative z-10 w-full max-w-sm rounded-[var(--radius-large)] bg-[var(--color-surface)] border border-[var(--color-border)] p-6 shadow-[var(--shadow-elevated)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                    Install on iPhone or iPad
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    aria-label="Close install guide"
                    className="h-7 w-7 inline-flex items-center justify-center rounded-[var(--radius-small)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <ol className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)] list-decimal pl-5 leading-relaxed">
                  <li>
                    Tap the <strong className="text-[var(--color-text-primary)]">Share</strong> icon in Safari&apos;s toolbar.
                  </li>
                  <li>
                    Scroll down and select <strong className="text-[var(--color-text-primary)]">Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong className="text-[var(--color-text-primary)]">Add</strong> to launch SCHOOLNEX full-screen.
                  </li>
                </ol>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="mt-5 w-full h-9 rounded-[var(--radius-small)] bg-[var(--color-primary)] text-white text-sm font-medium hover:bg-[var(--color-primary-dark)] transition-colors cursor-pointer"
                >
                  Got it
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-16 lg:bottom-4 left-4 z-[65] inline-flex items-center gap-2 rounded-[var(--radius-small)] bg-amber-600 text-white px-3.5 py-2 text-xs font-medium shadow-[var(--shadow-elevated)] no-print"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>Offline — Using cached school workspace</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
