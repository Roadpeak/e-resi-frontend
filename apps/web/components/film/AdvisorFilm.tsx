'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * "Meet the e-resi Advisor": a 20 second film, drawn live in the page.
 *
 * Every frame is a pure function of the time `t` (seconds), so it can be
 * played in the browser or stepped frame by frame and recorded to a video
 * (?record=1 exposes window.__film.set(t)). Homes, names and figures are
 * illustrations.
 */

export const FILM_LENGTH = 20;

/**
 * The cut: each scene's original stretch of time (left) is played in its new
 * slot (right), quicker. Scenes not listed are left out of the 20 seconds.
 */
const CUT: [number, number, number, number][] = [
  [0, 4.4, 0, 2.4],        // Hello, Amina
  [4.4, 7.4, 2.4, 4.2],    // as easy as a conversation
  [7.4, 11.7, 4.2, 6.6],   // the question
  [11.6, 18.0, 6.6, 10.4], // the answer and three homes
  [20.8, 26.4, 10.4, 13.6], // the real cost
  [29.2, 34.2, 13.6, 16.0], // the mortgage ring
  [34.2, 36.3, 16.0, 17.4], // buying, renting
  [42.0, 46.0, 17.4, 20.0], // sign-off
];
/** Plays scenes in new slots: [scene start, scene end, slot start, slot end]. */
export const makeCut = (plan: [number, number, number, number][]) => (t: number) => {
  const seg = plan.find(([, , s, e]) => t >= s && t < e) ?? plan[plan.length - 1];
  const [os, oe, ns, ne] = seg;
  return os + ((Math.min(t, ne) - ns) / (ne - ns)) * (oe - os);
};
const cut = makeCut(CUT);
const W = 1920, H = 1080;

// ─── Timing helpers ───────────────────────────────────────────────────────────
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const prog = (t: number, s: number, e: number) => clamp((t - s) / (e - s));
export const out3 = (x: number) => 1 - Math.pow(1 - x, 3);
export const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const typed = (s: string, p: number) => s.slice(0, Math.round(s.length * clamp(p)));
export const fade = (t: number, s: number, e: number, d = 0.35) => Math.min(prog(t, s, s + d), 1 - prog(t, e - d, e));

export const GRAD = 'linear-gradient(90deg, #ff3b6b 0%, #ff7a45 35%, #b46bff 70%, #6a8bff 100%)';
export const gradText: React.CSSProperties = { background: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' };
export const IMG = { a: '/images/prop2.jpg', b: '/images/prop3.jpg', c: '/images/prop1.jpg', d: '/images/prop4.jpg', e: '/images/prop5.jpg', night: '/images/nairobi-skyline-night.jpg', dusk: '/images/nairobi-skyline-dusk.jpg', tower: '/images/hero-mobile-tower.jpg' };

// ─── The Advisor's face, drawn from t (no timers) ─────────────────────────────
export function Orb({ t, size }: { t: number; size: number }) {
  const s = size;
  const blink = (t % 3.3) < 0.13;
  const mood = Math.floor(t / 2.2) % 3; // 0 neutral, 1 happy, 2 curious
  const eyeW = s * 0.115, eyeH = blink ? Math.max(2, s * 0.02) : eyeW;
  const mouthW = mood === 1 ? s * 0.22 : s * 0.16, mouthH = mood === 1 ? s * 0.07 : s * 0.055;
  const mouthY = mood === 2 ? s * 0.56 : s * 0.54;
  const float = Math.sin(t * Math.PI * 0.66) * s * 0.03;
  return (
    <div style={{ position: 'relative', width: s, height: s }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', transform: `rotate(${t * 120}deg)`, filter: `blur(${s * 0.06}px)`, opacity: 0.95,
        background: 'conic-gradient(from 0deg, #a78bfa, #60a5fa, #34d399, #fbbf24, #f472b6, #a78bfa)' }} />
      <svg width={s - 4} height={s - 4} viewBox={`0 0 ${s} ${s}`} style={{ position: 'absolute', left: 2, top: 2, transform: `translateY(${float}px)`, overflow: 'visible' }}>
        <circle cx={s / 2} cy={s / 2} r={s / 2 - 1} fill="#0a0a0a" />
        <rect x={s * 0.3} y={s * 0.38 - eyeH / 2} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#fff" />
        <rect x={s * 0.585} y={s * 0.38 - eyeH / 2} width={eyeW} height={eyeH} rx={eyeW / 2} fill="#fff" />
        <rect x={s / 2 - mouthW / 2} y={mouthY} width={mouthW} height={mouthH} rx={s * 0.04} fill="#fff" />
      </svg>
    </div>
  );
}

// ─── Building blocks ──────────────────────────────────────────────────────────
export function Window({ children, glow = 1, style }: { children: React.ReactNode; glow?: number; style?: React.CSSProperties }) {
  return (
    <div style={{
      position: 'absolute', borderRadius: 34, background: '#101014', overflow: 'hidden',
      boxShadow: `0 0 0 2px rgba(255,255,255,0.08), 0 0 ${60 * glow}px ${8 * glow}px rgba(180,107,255,${0.35 * glow}), 0 ${30 * glow}px ${90 * glow}px rgba(255,59,107,${0.25 * glow})`,
      ...style,
    }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: 34, padding: 2, background: GRAD, WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude', opacity: 0.8 * glow }} />
      {children}
    </div>
  );
}

/** Centered words with a gradient pill sweeping over the key phrase. */
export function Kinetic({ t, s, e, before, hi, after, size = 110 }: { t: number; s: number; e: number; before: string; hi: string; after?: string; size?: number }) {
  const a = fade(t, s, e, 0.3);
  const sweep = out3(prog(t, s + 0.55, s + 1.25));
  const lift = (1 - out3(prog(t, s, s + 0.5))) * 30;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: a, transform: `translateY(${lift}px)` }}>
      <p style={{ fontSize: size, fontWeight: 600, letterSpacing: '-0.035em', color: '#fff', whiteSpace: 'nowrap' }}>
        {before}{' '}
        <span style={{ position: 'relative', display: 'inline-block', padding: '0 26px' }}>
          <span style={{ position: 'absolute', inset: '6px 0', borderRadius: 999, background: GRAD, transformOrigin: 'left center', transform: `scaleX(${sweep})`, opacity: 0.95 }} />
          <span style={{ position: 'relative', color: sweep > 0.55 ? '#fff' : 'transparent', ...(sweep > 0.55 ? {} : gradText) }}>{hi}</span>
        </span>
        {after ? <> {after}</> : null}
      </p>
    </div>
  );
}

/**
 * An opener that calls the audience out at once: their name with the pill
 * sweeping across it, three quick promises, then "This one's for you."
 * Fills 0 to `end` seconds.
 */
export function Callout({ t, lead, who, beats, end = 4.4 }: { t: number; lead: string; who: string; beats: string[]; end?: number }) {
  const nameEnd = 1.6;
  const beatLen = (end - nameEnd - 0.7) / beats.length;
  if (t < nameEnd) return <Kinetic t={t} s={0} e={nameEnd} before={lead} hi={who} size={132} />;
  const i = Math.floor((t - nameEnd) / beatLen);
  if (i < beats.length) {
    const s = nameEnd + i * beatLen;
    const p = prog(t, s, s + beatLen);
    return (
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontSize: 150, fontWeight: 650, letterSpacing: '-0.045em', transform: `scale(${1.06 - out3(Math.min(1, p * 3)) * 0.06})`, opacity: Math.min(1, p * 6), ...gradText }}>{beats[i]}</p>
      </div>
    );
  }
  const s = end - 0.7;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: Math.min(prog(t, s, s + 0.15), 1 - prog(t, end - 0.12, end)) }}>
      <p style={{ fontSize: 120, fontWeight: 600, letterSpacing: '-0.04em', color: '#fff' }}>This one’s for you.</p>
    </div>
  );
}

export function Home({ src, title, line, price, style }: { src: string; title: string; line: string; price: string; style?: React.CSSProperties }) {
  return (
    <div style={{ position: 'absolute', width: 420, borderRadius: 28, overflow: 'hidden', background: '#17171c', boxShadow: '0 0 0 2px rgba(255,255,255,0.1), 0 0 50px rgba(255,90,120,0.35), 0 40px 80px rgba(0,0,0,0.6)', ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" style={{ width: '100%', height: 270, objectFit: 'cover', display: 'block' }} />
      <div style={{ padding: '20px 24px 24px' }}>
        <p style={{ fontSize: 26, fontWeight: 700, color: '#fff' }}>{title}</p>
        <p style={{ marginTop: 4, fontSize: 20, color: 'rgba(255,255,255,0.6)' }}>{line}</p>
        <p style={{ marginTop: 14, fontSize: 30, fontWeight: 800, ...gradText }}>{price}</p>
      </div>
    </div>
  );
}

export const money = (n: number) => `KES ${Math.round(n).toLocaleString('en-KE')}`;

// ─── The film ─────────────────────────────────────────────────────────────────
function Frame({ t }: { t: number }) {
  const scenes: React.ReactNode[] = [];

  // 1. Greeting window, tilted, glowing (0–4.2)
  if (t < 4.4) {
    const a = fade(t, 0, 4.4, 0.6);
    const tilt = 14 - out3(prog(t, 0, 3.6)) * 8;
    const z = out3(prog(t, 0, 4.2));
    scenes.push(
      <div key="s1" style={{ position: 'absolute', inset: 0, perspective: 1800, opacity: a }}>
        <Window glow={0.4 + z * 0.8} style={{ left: 260, top: 150, width: 1400, height: 780, transform: `rotateY(${-tilt}deg) rotateX(${tilt * 0.35}deg) scale(${0.9 + z * 0.08})` }}>
          <div style={{ position: 'absolute', left: 36, top: 30, display: 'flex', alignItems: 'center', gap: 14, color: '#fff', fontSize: 24, fontWeight: 700 }}>
            <span style={{ width: 34, height: 34, borderRadius: 10, background: '#2f6bff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>e</span> e-resi Advisor
          </div>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
            <Orb t={t} size={130} />
            <p style={{ fontSize: 92, fontWeight: 600, letterSpacing: '-0.03em', ...gradText }}>{typed('Hello, Amina', prog(t, 0.7, 1.9))}</p>
          </div>
          <div style={{ position: 'absolute', left: 220, right: 220, bottom: 70, height: 84, borderRadius: 999, background: '#1d1d24', boxShadow: '0 0 0 1px rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', padding: '0 36px', color: 'rgba(255,255,255,0.45)', fontSize: 26 }}>
            Ask anything about property in Kenya
          </div>
        </Window>
      </div>,
    );
  }

  // 2. Kinetic words (4.4–7.4)
  if (t >= 4.3 && t < 7.5) scenes.push(<Kinetic key="s2" t={t} s={4.4} e={7.4} before="Finding a home, as easy as" hi="a conversation" size={80} />);

  // 3. Push into the window: the question types (7.4–11.6)
  const Q1 = '2 bedroom in Kilimani under 12M, near a good school';
  if (t >= 7.3 && t < 11.8) {
    const a = fade(t, 7.4, 11.8, 0.3);
    const push = inOut(prog(t, 7.4, 9));
    scenes.push(
      <div key="s3" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1600 }}>
        <Window glow={1} style={{ left: 120, top: 330, width: 1680, height: 420, transform: `rotateX(${(1 - push) * 18}deg) scale(${1.1 - push * 0.1})` }}>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: '0 70px', gap: 30 }}>
            <Orb t={t} size={110} />
            <p style={{ fontSize: 62, fontWeight: 500, color: '#fff', letterSpacing: '-0.02em' }}>
              {typed(Q1, prog(t, 8.3, 10.6))}<span style={{ opacity: Math.floor(t * 2.5) % 2 ? 1 : 0, color: '#ff5a7a' }}>|</span>
            </p>
          </div>
        </Window>
      </div>,
    );
  }

  // 4. The answer streams, homes float up (11.6–18)
  if (t >= 11.5 && t < 18.2) {
    const a = fade(t, 11.6, 18.2, 0.35);
    const A1 = 'Here are three that fit, each within a short walk of a well-rated school:';
    const cards: [string, string, string, string, number][] = [
      [IMG.a, '2 bed apartment', 'Kilimani · 600 m to school', 'KES 11.5M', 13.4],
      [IMG.b, '2 bed + study', 'Kilimani · 900 m to school', 'KES 11.9M', 14.0],
      [IMG.c, '2 bed, pool & gym', 'Kilimani · 450 m to school', 'KES 10.8M', 14.6],
    ];
    scenes.push(
      <div key="s4" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 2000 }}>
        <div style={{ position: 'absolute', left: 120, top: 110, display: 'flex', gap: 26, alignItems: 'flex-start', width: 1680 }}>
          <Orb t={t} size={86} />
          <p style={{ fontSize: 46, lineHeight: 1.3, color: '#fff', fontWeight: 500, letterSpacing: '-0.015em', maxWidth: 1500 }}>{typed(A1, prog(t, 12, 13.6))}</p>
        </div>
        {cards.map(([src, title, line, price, at], i) => {
          const p = out3(prog(t, at, at + 0.9));
          return <Home key={i} src={src} title={title} line={line} price={price}
            style={{ left: 200 + i * 520, top: 380, opacity: p, transform: `translateY(${(1 - p) * 120}px) rotateY(${(i - 1) * -10}deg) rotateX(${(1 - p) * 20}deg)` }} />;
        })}
      </div>,
    );
  }

  // 5. Kinetic: real cost (18–20.8)
  if (t >= 17.9 && t < 20.9) scenes.push(<Kinetic key="s5" t={t} s={18} e={20.8} before="Know the" hi="real cost" />);

  // 6. Costs panel with a floating Ask pill (20.8–26.4)
  if (t >= 20.7 && t < 26.6) {
    const a = fade(t, 20.8, 26.6, 0.35);
    const price = 11_500_000;
    const rows: [string, number][] = [['Stamp duty, 4%', price * 0.04], ['Legal fees, about 1%', price * 0.01], ['Valuation', 30_000], ['Mortgage arrangement, 1% of loan', price * 0.8 * 0.01]];
    const total = rows.reduce((n, [, v]) => n + v, 0);
    const pill = out3(prog(t, 23.6, 24.3));
    scenes.push(
      <div key="s6" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1800 }}>
        <Window glow={0.9} style={{ left: 300, top: 120, width: 1320, height: 840, transform: `rotateY(${8 - out3(prog(t, 20.8, 24)) * 6}deg) rotateX(4deg)` }}>
          <div style={{ padding: '60px 80px' }}>
            <p style={{ fontSize: 30, color: 'rgba(255,255,255,0.55)' }}>On top of a KES 11.5M home</p>
            <div style={{ marginTop: 34 }}>
              {rows.map(([label, v], i) => {
                const p = out3(prog(t, 21.3 + i * 0.4, 21.9 + i * 0.4));
                const hl = i === 0 && t > 23.4;
                return (
                  <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '22px 24px', borderRadius: 18, marginBottom: 6, opacity: p, transform: `translateX(${(1 - p) * -40}px)`,
                    background: hl ? 'rgba(180,107,255,0.28)' : 'transparent' }}>
                    <span style={{ fontSize: 40, color: '#fff' }}>{label}</span>
                    <span style={{ fontSize: 42, fontWeight: 700, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{money(v * clamp(p * 1.05))}</span>
                  </div>
                );
              })}
              <div style={{ marginTop: 22, borderTop: '2px solid rgba(255,255,255,0.12)', paddingTop: 26, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '26px 24px 0', opacity: prog(t, 22.9, 23.4) }}>
                <span style={{ fontSize: 40, color: '#fff', fontWeight: 600 }}>About</span>
                <span style={{ fontSize: 60, fontWeight: 800, ...gradText }}>{money(total * prog(t, 22.9, 23.8))}</span>
              </div>
            </div>
          </div>
        </Window>
        <div style={{ position: 'absolute', left: 1010, top: 150, opacity: pill, transform: `translateY(${(1 - pill) * 20}px) scale(${0.9 + pill * 0.1})`,
          display: 'flex', alignItems: 'center', gap: 16, padding: '22px 34px', borderRadius: 22, background: '#1b1b22', boxShadow: '0 0 0 2px rgba(255,255,255,0.12), 0 0 60px rgba(180,107,255,0.6)' }}>
          <Orb t={t} size={46} />
          <span style={{ fontSize: 30, color: '#fff' }}>Ask the Advisor: who pays stamp duty?</span>
        </div>
      </div>,
    );
  }

  // 7. Kinetic: mortgage (26.4–29.2)
  if (t >= 26.3 && t < 29.3) scenes.push(<Kinetic key="s7" t={t} s={26.4} e={29.2} before="Plan your" hi="mortgage" />);

  // 8. Repayment ring (29.2–34.2)
  if (t >= 29.1 && t < 34.4) {
    const a = fade(t, 29.2, 34.4, 0.35);
    const fill = out3(prog(t, 29.8, 31.8));
    const monthly = 107_800, income = 250_000;
    const share = monthly / income;
    const R = 230, C = 2 * Math.PI * R;
    scenes.push(
      <div key="s8" style={{ position: 'absolute', inset: 0, opacity: a, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 120 }}>
        <div style={{ position: 'relative', width: 560, height: 560 }}>
          <svg width={560} height={560} style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)', filter: 'drop-shadow(0 0 24px rgba(255,90,120,0.6))' }}>
            <defs><linearGradient id="ring" x1="0" x2="1"><stop offset="0" stopColor="#ff3b6b" /><stop offset="0.5" stopColor="#ff7a45" /><stop offset="1" stopColor="#b46bff" /></linearGradient></defs>
            <circle cx={280} cy={280} r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={34} />
            <circle cx={280} cy={280} r={R} fill="none" stroke="url(#ring)" strokeWidth={34} strokeLinecap="round" strokeDasharray={`${C * share * fill} ${C}`} />
          </svg>
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <p style={{ fontSize: 30, color: 'rgba(255,255,255,0.6)' }}>A month</p>
            <p style={{ fontSize: 76, fontWeight: 800, color: '#fff', fontVariantNumeric: 'tabular-nums' }}>{money(monthly * fill)}</p>
            <p style={{ fontSize: 28, color: 'rgba(255,255,255,0.6)' }}>{Math.round(share * 100 * fill)}% of KES 250K</p>
          </div>
        </div>
        <div style={{ maxWidth: 680 }}>
          {[['20% deposit', 'KES 2.3M down'], ['20 years at 13%', 'on a KES 9.2M loan'], ['Make it lighter', '25 years: about KES 103,800']].map(([h, l], i) => {
            const p = out3(prog(t, 30.6 + i * 0.5, 31.3 + i * 0.5));
            return (
              <div key={h} style={{ marginBottom: 40, opacity: p, transform: `translateX(${(1 - p) * 40}px)` }}>
                <p style={{ fontSize: 52, fontWeight: 700, ...(i === 2 ? gradText : { color: '#fff' }) }}>{h}</p>
                <p style={{ fontSize: 32, color: 'rgba(255,255,255,0.6)' }}>{l}</p>
              </div>
            );
          })}
        </div>
      </div>,
    );
  }

  // 9. Word montage over Nairobi (34.2–38.4)
  const words: [string, string][] = [['buying', IMG.d], ['renting', IMG.e], ['areas', IMG.dusk], ['agents', IMG.tower]];
  words.forEach(([w, img], i) => {
    const s = 34.2 + i * 1.05, e = s + 1.05;
    if (t >= s && t < e) {
      const p = prog(t, s, e);
      scenes.push(
        <div key={`w${i}`} style={{ position: 'absolute', inset: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.12 - p * 0.08})`, filter: 'brightness(0.42) saturate(1.1)' }} />
          <p style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 170, fontWeight: 600, letterSpacing: '-0.04em', ...gradText }}>{w}</p>
        </div>,
      );
    }
  });

  // 10. Viewing booked (38.4–42)
  if (t >= 38.3 && t < 42.2) {
    const a = fade(t, 38.4, 42.2, 0.35);
    const pop = out3(prog(t, 38.6, 39.4));
    const ok = out3(prog(t, 40, 40.5));
    scenes.push(
      <div key="s10" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1800 }}>
        <p style={{ position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', fontSize: 56, color: '#fff', fontWeight: 500 }}>
          {typed('Book me a viewing on Saturday morning', prog(t, 38.5, 39.8))}
        </p>
        <Window glow={1} style={{ left: 560, top: 300, width: 800, height: 520, opacity: pop, transform: `scale(${0.85 + pop * 0.15}) rotateX(${(1 - pop) * 20}deg)` }}>
          <div style={{ padding: '50px 60px', color: '#fff' }}>
            <p style={{ fontSize: 28, color: 'rgba(255,255,255,0.55)' }}>Viewing</p>
            <p style={{ marginTop: 8, fontSize: 52, fontWeight: 700 }}>Saturday, 10:00</p>
            <p style={{ marginTop: 6, fontSize: 30, color: 'rgba(255,255,255,0.65)' }}>2 bed apartment · Kilimani</p>
            <div style={{ marginTop: 60, display: 'inline-flex', alignItems: 'center', gap: 16, padding: '22px 34px', borderRadius: 999, background: ok > 0.5 ? '#1f8f4e' : 'rgba(255,255,255,0.08)', transform: `scale(${1 + Math.sin(ok * Math.PI) * 0.08})` }}>
              <span style={{ fontSize: 34 }}>{ok > 0.5 ? '✓' : '…'}</span>
              <span style={{ fontSize: 32, fontWeight: 700 }}>{ok > 0.5 ? 'Booked. The agent has your details.' : 'Booking'}</span>
            </div>
          </div>
        </Window>
      </div>,
    );
  }

  // 11. Back to the window, then the sign-off (42–46)
  if (t >= 41.9) {
    const a = prog(t, 42, 42.5);
    const z = out3(prog(t, 42.4, 44));
    scenes.push(
      <div key="s11" style={{ position: 'absolute', inset: 0, opacity: a, perspective: 1800 }}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40, transform: `scale(${0.94 + z * 0.06})` }}>
          <Orb t={t} size={200} />
          <p style={{ fontSize: 104, fontWeight: 600, letterSpacing: '-0.035em', color: '#fff', opacity: prog(t, 42.6, 43.2) }}>
            Ask the <span style={gradText}>e-resi Advisor</span>
          </p>
          <p style={{ fontSize: 38, color: 'rgba(255,255,255,0.65)', opacity: prog(t, 43.2, 43.8) }}>Buying, renting, mortgages and areas. Free, in seconds.</p>
          <p style={{ marginTop: 10, fontSize: 40, fontWeight: 700, color: '#fff', opacity: prog(t, 43.8, 44.4) }}>e-resi.com/advisor</p>
        </div>
      </div>,
    );
  }

  return (
    <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(120% 90% at 50% 110%, #1a0f22 0%, #07070a 55%, #000 100%)', overflow: 'hidden' }}>
      {scenes}
    </div>
  );
}

declare global { interface Window { __film?: { set: (t: number) => Promise<void>; length: number } } }

/**
 * Plays a film: fitted to the window and looping, or (record) stepped frame by
 * frame through window.__film.set(t) so it can be captured to a video.
 */
export function FilmPlayer({ length, render, record = false }: { length: number; render: (t: number) => React.ReactNode; record?: boolean }) {
  const [t, setT] = useState(0);
  const [scale, setScale] = useState(1);
  const resolveRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / W, window.innerHeight / H));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  useEffect(() => {
    if (record) {
      window.__film = { length, set: (v: number) => new Promise<void>((res) => { resolveRef.current = res; setT(v); }) };
      return;
    }
    let raf = 0; const start = performance.now();
    const tick = (now: number) => { setT(((now - start) / 1000) % length); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [record, length]);

  useEffect(() => {
    if (!resolveRef.current) return;
    const done = resolveRef.current; resolveRef.current = null;
    requestAnimationFrame(() => requestAnimationFrame(() => done()));
  }, [t]);

  return (
    <div className="font-google" style={{ position: 'fixed', inset: 0, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <div style={{ width: W, height: H, flex: 'none', position: 'relative', transform: `scale(${scale})`, transformOrigin: 'center' }}>
        {render(t)}
      </div>
    </div>
  );
}

export function AdvisorFilm({ record = false }: { record?: boolean }) {
  return <FilmPlayer length={FILM_LENGTH} record={record} render={(t) => <Frame t={cut(t)} />} />;
}
