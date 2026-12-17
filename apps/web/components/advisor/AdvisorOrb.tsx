'use client';

import { useEffect, useState } from 'react';
import { cn } from '../../lib/utils';

type Mood = 'neutral' | 'happy' | 'curious';
const MOODS: Mood[] = ['neutral', 'happy', 'curious', 'neutral', 'neutral'];

/**
 * The Property Advisor's face: a small black head inside a turning rainbow
 * ring that floats, blinks now and then and changes its smile. Decorative —
 * whatever holds it carries the label. While `thinking`, the ring spins
 * fast and the eyes glance from side to side.
 */
export function AdvisorOrb({ size = 36, className, thinking = false }: { size?: number; className?: string; thinking?: boolean }) {
  const [blink, setBlink] = useState(false);
  const [mood, setMood] = useState<Mood>('neutral');
  const [look, setLook] = useState(0);

  useEffect(() => {
    if (!thinking || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setLook(0); return; }
    const seq = [-1, -1, 1, 1, 0, 1, -1, 0];
    let i = 0;
    const t = setInterval(() => { i = (i + 1) % seq.length; setLook(seq[i]); }, 420);
    return () => clearInterval(t);
  }, [thinking]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let t: ReturnType<typeof setTimeout>;
    let open: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        setBlink(true);
        open = setTimeout(() => setBlink(false), 120);
        next();
      }, 2000 + Math.random() * 3000);
    };
    next();
    let i = 0;
    const m = setInterval(() => { i = (i + 1) % MOODS.length; setMood(MOODS[i]); }, 3000);
    return () => { clearTimeout(t); clearTimeout(open); clearInterval(m); };
  }, []);

  const s = size;
  const eyeW = s * 0.115;
  const eyeH = blink ? 2 : eyeW;
  const eyeY = s * 0.38;
  const dx = look * s * 0.06;
  const mouthW = thinking ? s * 0.1 : mood === 'happy' ? s * 0.22 : s * 0.16;
  const mouthH = mood === 'happy' ? s * 0.07 : s * 0.055;
  const mouthY = mood === 'curious' ? s * 0.56 : s * 0.54;

  return (
    <span aria-hidden className={cn('relative inline-flex shrink-0 items-center justify-center', thinking && 'advisor-orb-thinking', className)} style={{ width: s, height: s }}>
      <span className="advisor-orb-ring absolute inset-0 rounded-full"
        style={{ background: 'conic-gradient(from 0deg, #a78bfa, #60a5fa, #34d399, #fbbf24, #f472b6, #a78bfa)', filter: `blur(${s * 0.06}px)`, opacity: 0.9 }} />
      <svg width={s - 4} height={s - 4} viewBox={`0 0 ${s} ${s}`} className="advisor-orb-face absolute" style={{ overflow: 'visible' }}>
        <circle cx={s / 2} cy={s / 2} r={s / 2 - 1} fill="#0a0a0a" />
        <rect x={s * 0.3 + dx} y={eyeY - eyeH / 2} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#fff" className="transition-all duration-75" />
        <rect x={s * 0.585 + dx} y={eyeY - eyeH / 2} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#fff" className="transition-all duration-75" />
        <rect x={s / 2 - mouthW / 2} y={mouthY} width={mouthW} height={mouthH} rx={s * 0.04} fill="#fff" className="transition-all duration-500" />
      </svg>
    </span>
  );
}
