import { useId } from 'react';
import { cn } from '../../lib/utils';

const BLUE = '#4A80F5';
const BLUE_DEEP = '#3457E0';
const BLUE_LIGHT = '#6E9AF8';

/** Santa hat season: 1 December to 6 January. */
function festive(d = new Date()) {
  const m = d.getMonth();
  return m === 11 || (m === 0 && d.getDate() <= 6);
}

/** A small Santa hat tipped over the tile's top-right corner. */
function SantaHat() {
  return (
    <g transform="translate(44 6) rotate(18)">
      <path
        d="M-15 -1 C -13 -20 0 -33 14 -31 C 20 -30 24 -25 23 -19 C 15 -22 9 -14 15 -1 Z"
        fill="#D62839"
      />
      <path d="M-15 -1 C -13 -20 0 -33 14 -31 C 3 -27 -6 -16 -9 -1 Z" fill="#B11E2E" opacity="0.5" />
      <rect x="-18" y="-4.5" width="36" height="9" rx="4.5" fill="#fff" stroke="#D5DAE3" strokeWidth="1" />
      <circle cx="23" cy="-19" r="5" fill="#fff" stroke="#D5DAE3" strokeWidth="1" />
    </g>
  );
}

/** App-tile mark: an "e" living under a roof, on a blue gradient tile. */
export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  const gradientId = useId();
  const hat = festive();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      style={hat ? { overflow: 'visible' } : undefined}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={BLUE} />
          <stop offset="1" stopColor={BLUE_DEEP} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="17" fill={`url(#${gradientId})`} />
      <path
        d="M15 27 L32 13 L49 27"
        fill="none"
        stroke="#fff"
        strokeWidth="6.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="32"
        y="52"
        textAnchor="middle"
        fontFamily="var(--font-geist), ui-rounded, system-ui, sans-serif"
        fontSize="30"
        fontWeight="600"
        fill="#fff"
      >
        e
      </text>
      {hat && <SantaHat />}
    </svg>
  );
}

/**
 * "e-resi" wordmark — the hyphen is a small roof chevron in resi blue.
 * Text inherits currentColor; size it with a text-* / font-size class.
 * Set onDark for the lighter blue accent on dark grounds.
 */
export function Wordmark({ className, onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span
      className={cn('inline-flex items-center font-sans font-medium tracking-tight leading-none', className)}
      aria-label="e-resi"
    >
      <span aria-hidden="true">e</span>
      <svg
        viewBox="0 0 24 14"
        className="w-[0.52em] mx-[0.07em] -translate-y-[0.06em]"
        aria-hidden="true"
      >
        <path
          d="M4 11 L12 4 L20 11"
          fill="none"
          stroke={onDark ? BLUE_LIGHT : BLUE}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span aria-hidden="true">resi</span>
    </span>
  );
}

/** Full lockup: tile mark + wordmark. */
export function Logo({
  markSize = 30,
  onDark = false,
  className,
  textClassName,
}: {
  markSize?: number;
  onDark?: boolean;
  className?: string;
  textClassName?: string;
}) {
  return (
    <span translate="no" className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={markSize} />
      <Wordmark onDark={onDark} className={textClassName} />
    </span>
  );
}
