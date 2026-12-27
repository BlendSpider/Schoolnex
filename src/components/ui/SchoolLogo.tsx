import React, { useState } from 'react';
import { cn } from '../../lib/utils';

export function SchoolLogo({
  size = 38,
  className,
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center shrink-0 select-none',
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={animated ? 'drop-shadow-[0_10px_24px_rgba(37,99,235,0.45)]' : ''}
      >
        <defs>
          <linearGradient id="snxShieldGrad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="52%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#153E75" />
          </linearGradient>
          <linearGradient id="snxGoldAccent" x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#BFDBFE" />
          </linearGradient>
        </defs>
        {/* Outer Shield Crest */}
        <path
          d="M32 4L56 13.5V31.5C56 45.8 45.8 55.6 32 60C18.2 55.6 8 45.8 8 31.5V13.5L32 4Z"
          fill="url(#snxShieldGrad)"
          stroke="rgba(255,255,255,0.4)"
          strokeWidth="1.5"
        />
        {/* Inner Facet Line */}
        <path
          d="M32 10L50 17.2V31.2C50 42 42.3 49.6 32 53.3C21.7 49.6 14 42 14 31.2V17.2L32 10Z"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1"
        />
        {/* Academic Cap + Open Book Emblem */}
        <path
          d="M32 19L45 25L32 31L19 25L32 19Z"
          fill="url(#snxGoldAccent)"
        />
        <path
          d="M23 33.5C26 32 29.2 32.3 32 34.2C34.8 32.3 38 32 41 33.5V42.5C38 41.2 34.8 41.5 32 43.3C29.2 41.5 26 41.2 23 42.5V33.5Z"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M32 34.2V43.3" stroke="#FFFFFF" strokeWidth="1.8" />
        {/* Rising apex dot */}
        <circle cx="45" cy="30.5" r="2" fill="#93C5FD" />
      </svg>
    </div>
  );
}

const AVATAR_TONES = [
  'from-blue-600 to-indigo-700',
  'from-sky-600 to-blue-700',
  'from-indigo-600 to-violet-700',
  'from-emerald-600 to-teal-700',
];

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function StudentAvatar({
  name,
  src,
  size = 'md',
  className,
}: {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-8 w-8 text-[11px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-11 w-11 text-sm',
    xl: 'h-14 w-14 text-base',
  };
  const toneIdx = name.split('').reduce((s, c) => s + c.charCodeAt(0), 0) % AVATAR_TONES.length;

  if (!src || failed) {
    return (
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full bg-gradient-to-br text-white font-semibold shrink-0 ring-2 ring-[var(--color-surface)] shadow-xs',
          AVATAR_TONES[toneIdx],
          sizes[size],
          className,
        )}
        aria-label={name}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn(
        'rounded-full object-cover shrink-0 border border-[var(--color-border)] ring-2 ring-[var(--color-surface)] shadow-xs',
        sizes[size],
        className,
      )}
    />
  );
}
