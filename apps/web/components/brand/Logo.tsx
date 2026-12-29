import { useId } from 'react';
import { cn } from '../../lib/utils';

const BLUE = '#4A80F5';
const BLUE_DEEP = '#3457E0';
const BLUE_LIGHT = '#6E9AF8';

/**
 * App-tile mark: an "e" living under a roof, on a blue gradient tile.
 *
 * Every few seconds the tile flips over to the Property Advisor's face, a small
 * hand pops up over its top edge and waves, then it flips back. Pure CSS, so it
 * works in server components; people who ask for less motion see the still tile.
 * Pass still for places that must not move.
 */
export function LogoMark({ size = 30, className, still = false }: { size?: number; className?: string; still?: boolean }) {
  const gradientId = useId();
  const tile = (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={still ? className : 'logo-side'}>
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
    </svg>
  );
  if (still) return tile;

  return (
    <span aria-hidden="true" className={cn('logo-mark', className)} style={{ width: size, height: size }}>
      <span className="logo-flip">
        {tile}
        {/* The Advisor's face: a black head inside a turning rainbow ring. */}
        <span className="logo-side logo-back">
          <span className="logo-ring" style={{ filter: `blur(${Math.max(1, size * 0.05)}px)` }} />
          <svg width={size * 0.88} height={size * 0.88} viewBox="0 0 64 64" className="relative">
            <circle cx="32" cy="32" r="31" fill="#0a0a0a" />
            <g className="logo-eyes">
              <rect x="19" y="20.5" width="7.4" height="7.4" rx="3.7" fill="#fff" />
              <rect x="37.6" y="20.5" width="7.4" height="7.4" rx="3.7" fill="#fff" />
            </g>
            <path d="M24 37.5 Q32 45 40 37.5" fill="none" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
          </svg>
        </span>
      </span>
      {/* A small waving hand over the top edge, outside the flip so it never shows mirrored. */}
      <svg className="logo-hand" viewBox="0 0 24 24" style={{ width: size * 0.5, height: size * 0.5, top: -size * 0.34, right: -size * 0.16 }}>
        <g fill="#FFC83D">
          <rect x="6" y="9.5" width="11.5" height="11" rx="4.6" />
          <rect x="6.1" y="3.6" width="2.7" height="10" rx="1.35" />
          <rect x="9.1" y="1.8" width="2.7" height="11" rx="1.35" />
          <rect x="12.1" y="2.6" width="2.7" height="10" rx="1.35" />
          <rect x="15" y="5" width="2.5" height="8.5" rx="1.25" />
          <rect x="2.6" y="10.6" width="2.7" height="7.6" rx="1.35" transform="rotate(-38 3.95 14.4)" />
        </g>
        <g fill="none" stroke="#E2A100" strokeWidth="0.7" strokeLinecap="round" opacity="0.55">
          <path d="M8.8 12.6 V9.8 M11.8 12.4 V9.2 M14.8 12.4 V9.6" />
        </g>
        <g className="logo-hand-lines" fill="none" stroke="#FFC83D" strokeWidth="1.3" strokeLinecap="round">
          <path d="M3.2 6.2 Q2 4.2 2.6 2.2" />
          <path d="M20.6 6 Q22.1 7.6 22 9.8" />
        </g>
      </svg>
    </span>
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
