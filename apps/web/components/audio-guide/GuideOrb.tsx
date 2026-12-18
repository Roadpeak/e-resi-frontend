'use client';

import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';

/**
 * The Smart audio guide's face: the Advisor's sibling, a black head in a
 * turning warm ring, wearing headphones. It blinks now and then and its mouth
 * moves while it talks. Decorative: whatever holds it carries the label.
 */
export function GuideOrb({ size = 36, className, speaking = false }: { size?: number; className?: string; speaking?: boolean }) {
  const [blink, setBlink] = useState(false);
  const [open, setOpen] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t: ReturnType<typeof setTimeout>;
    let shut: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => { setBlink(true); shut = setTimeout(() => setBlink(false), 120); next(); }, 2200 + Math.random() * 3000);
    };
    next();
    return () => { clearTimeout(t); clearTimeout(shut); };
  }, []);

  // Talking: the mouth opens and closes at the pace of speech.
  useEffect(() => {
    if (!speaking || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setOpen(0); return; }
    const m = setInterval(() => setOpen(Math.random()), 140);
    return () => clearInterval(m);
  }, [speaking]);

  const s = size;
  const eyeW = s * 0.11;
  const eyeH = blink ? 2 : eyeW;
  const eyeY = s * 0.4;
  const mouthW = speaking ? s * (0.13 + open * 0.06) : s * 0.2;
  const mouthH = speaking ? s * (0.04 + open * 0.11) : s * 0.06;
  const mouthY = s * 0.6 - mouthH / 2;
  const stroke = Math.max(1.5, s * 0.07);

  return (
    <span aria-hidden className={cn('relative inline-flex shrink-0 items-center justify-center', speaking && 'advisor-orb-thinking', className)} style={{ width: s, height: s }}>
      <span className="advisor-orb-ring absolute inset-0 rounded-full"
        style={{ background: 'conic-gradient(from 0deg, #fb923c, #f472b6, #a78bfa, #38bdf8, #34d399, #fbbf24, #fb923c)', filter: `blur(${s * 0.06}px)`, opacity: 0.9 }} />
      <svg width={s - 4} height={s - 4} viewBox={`0 0 ${s} ${s}`} className="advisor-orb-face absolute" style={{ overflow: 'visible' }}>
        <circle cx={s / 2} cy={s / 2} r={s / 2 - 1} fill="#0a0a0a" />
        {/* Headphones: a band over the head and a cup at each ear. */}
        <path d={`M ${s * 0.2} ${s * 0.5} A ${s * 0.3} ${s * 0.3} 0 0 1 ${s * 0.8} ${s * 0.5}`} fill="none" stroke="#fff" strokeWidth={stroke} strokeLinecap="round" opacity={0.9} />
        <rect x={s * 0.13} y={s * 0.45} width={s * 0.12} height={s * 0.2} rx={s * 0.05} fill="#fff" />
        <rect x={s * 0.75} y={s * 0.45} width={s * 0.12} height={s * 0.2} rx={s * 0.05} fill="#fff" />
        <rect x={s * 0.34} y={eyeY - eyeH / 2} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#fff" className="transition-all duration-75" />
        <rect x={s * 0.55} y={eyeY - eyeH / 2} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#fff" className="transition-all duration-75" />
        <rect x={s / 2 - mouthW / 2} y={mouthY} width={mouthW} height={mouthH} rx={Math.min(mouthH, mouthW) / 2} fill="#fff" className="transition-all duration-100" />
      </svg>
    </span>
  );
}
