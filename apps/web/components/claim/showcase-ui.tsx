'use client';

import { useEffect, useRef, useState } from 'react';
import { cdnImage } from '../../lib/media/cdn';
import { cn } from '../../lib/utils';
import type { Feature } from './claim-script';

/** Pieces shared by the guided personal pages: the claim page and the agent invite. */

/* ── Opening ────────────────────────────────────────────────────── */

/** The cinematic opening: a photo zooming in behind three lines, then the button whose tap lets the guide speak. */
export function Intro({ image, eyebrow, title, line, onStart, onSkip }: {
  image: string | null; eyebrow: string; title: string; line: string; onStart: () => void; onSkip: () => void;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 3600); return () => clearTimeout(t); }, []);
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black text-white">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cdnImage(image, 1920, 1200)} alt="" className="c-intro-zoom absolute inset-0 h-full w-full object-cover opacity-0" />
      )}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.3),rgba(0,0,0,0.92))]" />
      <div aria-hidden className="c-intro-sweep absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="relative max-w-3xl px-6 text-center">
        <p className="c-line text-[13px] font-semibold uppercase tracking-[0.35em] text-white/70" style={{ animationDelay: '0.3s' }}>
          {eyebrow}
        </p>
        <h1 className="c-line mt-4 text-[clamp(34px,6vw,76px)] font-light leading-[1.02] tracking-[-0.03em]" style={{ animationDelay: '0.9s' }}>
          {title}
        </h1>
        <p className="c-line mx-auto mt-6 max-w-xl text-[17px] leading-7 text-white/80" style={{ animationDelay: '1.8s' }}>
          {line}
        </p>
        <div className="c-line mx-auto mt-10 h-[3px] w-56 overflow-hidden rounded-full bg-white/15" style={{ animationDelay: '2.2s' }}>
          <div className="c-bar h-full bg-white" />
        </div>
        <div className={cn('mt-10 flex flex-col items-center justify-center gap-3 transition-all duration-700 sm:flex-row', ready ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0')}>
          <button type="button" onClick={onStart} className="rounded-full bg-white px-8 py-3.5 text-[16px] font-medium text-black hover:bg-white/90">Show me around</button>
          <button type="button" onClick={onSkip} className="rounded-full px-6 py-3.5 text-[15px] text-white/80 hover:text-white">Skip to sign up</button>
        </div>
        <p className={cn('mt-4 text-[13px] text-white/50 transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}>The Advisor will talk you through it. Turn your sound on.</p>
      </div>
    </div>
  );
}

export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cn('c-reveal', shown && 'c-shown', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/** Counts up when it comes into view. */
export function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => { const p = Math.min(1, (t - t0) / 1400); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref} translate="no">{n.toLocaleString('en-US')}</span>;
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="flex items-center gap-2 text-[13px] font-medium text-[#5f6368]"><span className="h-1.5 w-1.5 rounded-full bg-[#1a73e8]" />{children}</p>;
}

export function FeaturesSection({ features, guided, heading }: { features: Feature[]; guided: number | null; heading: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { if (guided !== null) setI(guided); }, [guided]);
  useEffect(() => {
    if (guided !== null || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % features.length), 6000);
    return () => clearTimeout(t);
  }, [i, guided, paused, features.length]);
  const f = features[i];
  if (!f) return null;
  return (
    <section id="c-features" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <Reveal>
        <Eyebrow>What you get</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">{heading}</h2>
      </Reveal>
      <Reveal delay={100}>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:items-center">
          <div>
            <div className="flex gap-1.5" role="tablist" aria-label="Features">
              {features.map((x, n) => (
                <button key={x.id} type="button" role="tab" aria-selected={n === i} aria-label={x.title} onClick={() => setI(n)} className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
                  <span key={`${i}-${n}`} className={cn('block h-full bg-[#202124]', n < i && 'w-full', n === i && (guided === null && !paused ? 'c-progress' : 'w-full'), n > i && 'w-0')} />
                </button>
              ))}
            </div>
            <div key={f.id} className="c-fade mt-8">
              <p className="text-[14px] text-[#5f6368]" translate="no">{String(i + 1).padStart(2, '0')} / {String(features.length).padStart(2, '0')}</p>
              <h3 className="mt-2 text-[30px] font-light leading-tight tracking-[-0.02em]">{f.title}</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-[#3c4043]">{f.text}</p>
            </div>
          </div>
          <div className="relative aspect-[1040/640] overflow-hidden rounded-[28px] bg-[#f1f3f4]">
            {features.map((x, n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={x.id} src={`/email/features/${x.image}.jpg`} alt={n === i ? x.title : ''} loading="lazy"
                className={cn('absolute inset-0 h-full w-full object-cover transition-all duration-[900ms] ease-out', n === i ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0')} />
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  );
}

export function StickyCta({ label, target = 'c-signup' }: { label: string; target?: string }) {
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const el = document.getElementById(target);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHide(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [target]);
  return (
    <div className={cn('fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-white px-4 py-3 transition-transform duration-300 lg:hidden', hide && 'translate-y-full')}>
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-[14px] leading-tight text-[#3c4043]">{label}</p>
        <a href={`#${target}`} className="rounded-full bg-[#202124] px-5 py-2.5 text-[15px] font-medium text-white">Sign up</a>
      </div>
    </div>
  );
}

export const SHOWCASE_CSS = `
@keyframes c-intro-zoom { 0% { opacity: 0; transform: scale(1.25); } 30% { opacity: .55; } 100% { opacity: .55; transform: scale(1.05); } }
.c-intro-zoom { animation: c-intro-zoom 6s ease-out forwards; }
@keyframes c-line { from { opacity: 0; transform: translateY(18px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
.c-line { opacity: 0; animation: c-line 1.1s cubic-bezier(.2,.7,.2,1) forwards; }
@keyframes c-bar { from { transform: translateX(-100%); } to { transform: translateX(0); } }
.c-bar { animation: c-bar 1.4s 2.3s ease-in-out forwards; transform: translateX(-100%); }
@keyframes c-intro-sweep { from { transform: translateX(0); } to { transform: translateX(400%); } }
.c-intro-sweep { animation: c-intro-sweep 3.5s 1s ease-in-out; }
.c-reveal { opacity: 0; transform: translateY(24px); filter: blur(6px); transition: opacity .9s cubic-bezier(.2,.7,.2,1), transform .9s cubic-bezier(.2,.7,.2,1), filter .9s; }
.c-reveal.c-shown { opacity: 1; transform: none; filter: none; }
@keyframes c-kenburns { from { transform: scale(1.08); } to { transform: scale(1); } }
.c-kenburns { animation: c-kenburns 9s ease-out forwards; }
@keyframes c-progress { from { width: 0; } to { width: 100%; } }
.c-progress { animation: c-progress 6s linear forwards; }
@keyframes c-fade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.c-fade { animation: c-fade .6s ease-out; }
@keyframes c-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
.c-float { animation: c-float 7s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .c-intro-zoom, .c-line, .c-bar, .c-intro-sweep, .c-kenburns, .c-progress, .c-fade, .c-float { animation: none !important; opacity: 1; transform: none; }
  .c-reveal { opacity: 1; transform: none; filter: none; transition: none; }
}
`;
