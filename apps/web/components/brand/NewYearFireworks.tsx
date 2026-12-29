'use client';

import { useEffect, useRef, useState } from 'react';

/** The last moment to show it: the end of 5 January 2027, on the visitor's clock. */
const UNTIL = new Date(2027, 0, 6).getTime();
const SEEN = 'eresi-new-year-2027';

/**
 * Fireworks once each time someone opens the site, until 5 January 2027:
 * rockets rise from the bottom of whatever page they landed on, burst, and the
 * big one spells out "Happy 2027". It never blocks a tap and clears itself in
 * about six seconds. A visit is one browser tab, so moving between pages does
 * not set it off again.
 */
export function NewYearFireworks() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    // The phone app shows its own once per launch; its web pages would otherwise replay it on every tab.
    if (Date.now() >= UNTIL || window.self !== window.top || /eresi-app/i.test(navigator.userAgent)) return;
    try {
      if (sessionStorage.getItem(SEEN)) return;
      sessionStorage.setItem(SEEN, '1');
    } catch { /* Private mode: show it anyway. */ }
    const t = setTimeout(() => setOn(true), 700);
    return () => clearTimeout(t);
  }, []);

  return on ? <Show onDone={() => setOn(false)} /> : null;
}

type Spark = { x: number; y: number; vx: number; vy: number; life: number; decay: number; color: string; size: number; twinkle: boolean; drag: number };
type Rocket = { sx: number; sy: number; tx: number; ty: number; x: number; y: number; t: number; dur: number; trail: { x: number; y: number }[]; colors: string[]; big: boolean; main: boolean };
type Flash = { x: number; y: number; r: number; life: number };
type Launch = { at: number; x: number; y: number; colors: string[]; big?: boolean; main?: boolean };

const GOLD = ['#FFD36E', '#FFB13D', '#FFF3CC', '#FFFFFF'];
const PINK = ['#FF5C8A', '#FF9EC0', '#FFE0EC'];
const CYAN = ['#4FD1FF', '#A6ECFF', '#FFFFFF'];
const VIOLET = ['#A78BFA', '#D6C8FF', '#FFFFFF'];
const GREEN = ['#5BE49B', '#C2F5D9', '#FFFFFF'];
const BLUE = ['#4A80F5', '#9DBBFF', '#FFFFFF'];

const LAUNCHES: Launch[] = [
  { at: 0, x: 0.5, y: 0.36, colors: GOLD, big: true, main: true },
  { at: 420, x: 0.18, y: 0.3, colors: PINK },
  { at: 760, x: 0.82, y: 0.26, colors: CYAN },
  { at: 1500, x: 0.3, y: 0.2, colors: VIOLET },
  { at: 1850, x: 0.72, y: 0.18, colors: GREEN },
  { at: 2500, x: 0.12, y: 0.16, colors: BLUE },
  { at: 2750, x: 0.9, y: 0.2, colors: PINK },
  { at: 3300, x: 0.5, y: 0.14, colors: GOLD, big: true },
];

function Show({ onDone }: { onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [words, setWords] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      setWords(true);
      const t = setTimeout(() => done.current(), 4600);
      return () => clearTimeout(t);
    }
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) { done.current(); return; }

    let w = 0;
    let h = 0;
    let scale = 1;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      scale = Math.max(0.6, Math.min(1.25, Math.min(w, h) / 760));
    };
    size();
    window.addEventListener('resize', size);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const flashes: Flash[] = [];
    let next = 0;
    let start = 0;
    let last = 0;
    let raf = 0;

    const launch = (l: Launch) => {
      const sx = w * (l.x + (Math.random() - 0.5) * 0.06);
      rockets.push({
        sx, sy: h + 12, tx: w * l.x, ty: h * l.y, x: sx, y: h + 12, t: 0,
        dur: (l.main ? 1050 : 900) + Math.random() * 180, trail: [], colors: l.colors, big: !!l.big, main: !!l.main,
      });
    };

    const burst = (r: Rocket) => {
      const n = r.big ? 170 : 105;
      const top = (r.big ? 8.2 : 6) * scale;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        // Every third spark rides the outer ring, so each burst reads as a clean sphere.
        const sp = i % 3 === 0 ? top * (0.92 + Math.random() * 0.08) : top * (0.25 + 0.7 * Math.sqrt(Math.random()));
        sparks.push({
          x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          life: 1, decay: 0.0085 + Math.random() * 0.0075,
          color: r.colors[i % r.colors.length], size: (1.3 + Math.random() * 1.5) * scale,
          twinkle: Math.random() < 0.28, drag: 0.978 + Math.random() * 0.008,
        });
      }
      // A second, slower crackle of gold glitter that hangs and falls.
      for (let i = 0; i < (r.big ? 60 : 28); i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = top * 0.35 * Math.random();
        sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, decay: 0.006 + Math.random() * 0.004, color: '#FFE7A8', size: 1.1 * scale, twinkle: true, drag: 0.96 });
      }
      flashes.push({ x: r.x, y: r.y, r: (r.big ? 170 : 105) * scale, life: 1 });
      if (r.main) setWords(true);
    };

    const frame = (now: number) => {
      if (!start) { start = now; last = now; }
      const dt = Math.min(50, now - last) / 16.67;
      last = now;
      const t = now - start;

      while (next < LAUNCHES.length && LAUNCHES[next].at <= t) launch(LAUNCHES[next++]);

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
        g.addColorStop(0, `rgba(255,240,210,${0.42 * f.life})`);
        g.addColorStop(1, 'rgba(255,240,210,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 1;
        ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        f.life -= 0.07 * dt;
        if (f.life <= 0) flashes.splice(i, 1);
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.t += dt * 16.67;
        const k = Math.min(1, r.t / r.dur);
        const e = 1 - Math.pow(1 - k, 3);
        r.x = r.sx + (r.tx - r.sx) * e + Math.sin(k * 12) * 1.6 * scale;
        r.y = r.sy + (r.ty - r.sy) * e;
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 16) r.trail.shift();
        // The trail: a fading warm streak, brightest at the head.
        for (let j = 1; j < r.trail.length; j++) {
          ctx.globalAlpha = (j / r.trail.length) * 0.85;
          ctx.strokeStyle = '#FFD9A0';
          ctx.lineWidth = (j / r.trail.length) * 2.6 * scale;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(r.trail[j - 1].x, r.trail[j - 1].y);
          ctx.lineTo(r.trail[j].x, r.trail[j].y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.2 * scale, 0, Math.PI * 2);
        ctx.fill();
        if (Math.random() < 0.6) {
          sparks.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 0.8, vy: 0.6 + Math.random(), life: 0.7, decay: 0.03, color: '#FFC77A', size: 1 * scale, twinkle: false, drag: 0.96 });
        }
        if (k >= 1) { burst(r); rockets.splice(i, 1); }
      }

      const g = 0.06 * scale;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        const d = Math.pow(s.drag, dt);
        s.vx *= d;
        s.vy = s.vy * d + g * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0) { sparks.splice(i, 1); continue; }
        if (s.twinkle && Math.random() < 0.35) continue;
        const a = Math.min(1, s.life * 1.4);
        ctx.globalAlpha = a;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s.x - s.vx * 2.4, s.y - s.vy * 2.4);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
        if (s.life > 0.75) {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      if (t > 6400 && !rockets.length && (!sparks.length || t > 8000)) { done.current(); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, []);

  return (
    <div className="ny-wrap" aria-hidden="true">
      <div className="ny-dim" />
      <canvas ref={canvas} className="ny-canvas" />
      {words && (
        <div className="ny-text">
          <span className="ny-glow" />
          <div className="ny-happy">Happy</div>
          <div className="ny-year">
            {'2027'.split('').map((c, i) => <span key={i} style={{ animationDelay: `${140 + i * 95}ms` }}>{c}</span>)}
          </div>
        </div>
      )}
    </div>
  );
}
