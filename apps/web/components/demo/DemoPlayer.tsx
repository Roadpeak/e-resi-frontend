'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, Box, CalendarCheck, ChevronLeft, ChevronRight, Clapperboard, Headset, Home, KeyRound,
  Loader2, MessageCircle, Pause, Phone, Play, RotateCcw, X, type LucideIcon,
} from 'lucide-react';
import { demoPageUrl, useDemoProperty, type DemoProperty } from '../../lib/demo';

/**
 * The guided property demo.
 *
 * A cinematic welcome, then the demo property's own page in a frame, driven
 * from here: scroll to a part, light it up, say what it is in a line or two,
 * move on. The page is the real one (the customise preview, so no analytics),
 * same-origin, so the guide reads its layout directly. Anything this listing
 * lacks (tours, homes to reserve) is still explained on a card, so the demo
 * always covers every feature, then it hands back to the listings.
 */

interface Step {
  id: string;
  /** Where to point, first match wins. Missing: show `card` on its own, or skip. */
  select?: string[];
  title: string;
  text: string;
  /** Show this even when nothing on the page matches. */
  card?: LucideIcon;
  /** Open a live preview of one of the tours alongside. */
  tour?: boolean;
  ms?: number;
}

const STEPS: Step[] = [
  { id: 'hero', select: ['#top section'], title: 'Every listing gets its own website', text: 'Built automatically the moment a development is listed: photos or a hero film up top, the price, and the buttons buyers need.' },
  { id: 'hero-tours', select: ['#top section a[href*="/tour/"]'], title: 'Tours, one tap away', text: 'Film, 3D and 360° tours open straight from the top of the page.' },
  { id: 'chat', select: ['#top section [aria-label*="Chat" i]', '[aria-label*="Chat" i]'], title: 'Chat with the seller', text: 'Buyers message the developer or agent right here. Replies reach the seller’s phone and email, and the buyer’s too.', card: MessageCircle },
  { id: 'call', select: ['#top section [aria-label^="Call" i]', '[aria-label^="Call" i]'], title: 'Call or WhatsApp', text: 'One tap to call or WhatsApp. Agents’ numbers sit behind a quick phone check, so every caller becomes a lead.', card: Phone },
  { id: 'overview', select: ['#overview'], title: 'The story and who is behind it', text: 'What makes the place special, who is building or selling it, and how to reach them.' },
  { id: 'gallery', select: ['#gallery'], title: 'Every photo, full screen', text: 'Photos of the homes and of the area around them, opened full screen with a swipe.' },
  { id: 'tours', select: ['#tours'], title: 'Walk through before visiting', text: 'A cinematic film, a 3D model to orbit and walk through, and 360° rooms. Here is one running live.', card: Box, tour: true, ms: 13000 },
  { id: 'vr', select: ['#tours a[href*="/tour/vr"]', 'a[href*="/tour/vr"]'], title: 'Step inside with a VR headset', text: 'Open the page in a Meta Quest, Pico or Apple Vision Pro browser and walk the rooms at full scale. On a phone, turn it to look around.', card: Headset },
  { id: 'units', select: ['#units'], title: 'Every home, with live availability', text: 'Each home type with its size, price and how many are left, kept up to date by the seller.', card: Home },
  { id: 'reserve', select: ['#unit-list a', '#unit-list button', '#units a', '#units button'], title: 'Reserve a unit', text: 'Buyers pick the exact unit and reserve it with the developer. The reservation is tracked all the way to the sale, and payment goes straight to the developer.', card: KeyRound },
  { id: 'floorplans', select: ['#floorplans'], title: 'Floor plans', text: 'Every layout, zoomable, next to the homes it belongs to.' },
  { id: 'construction', select: ['#construction'], title: 'Building progress', text: 'Off-plan buyers follow every floor going up, with photos and dates.' },
  { id: 'location', select: ['#location'], title: 'The neighbourhood', text: 'The map, schools, hospitals, malls and how far each one is.' },
  { id: 'amenities', select: ['#amenities'], title: 'What is nearby', text: 'Everyday places around the development, sorted by kind.' },
  { id: 'weather', select: ['#weather'], title: 'Sun and rain, month by month', text: 'How much sun the building gets and the weather through the year.' },
  { id: 'booking', select: ['#booking'], title: 'Book a viewing', text: 'In person or as a live video tour. The request lands in the seller’s calendar and both sides get reminders.', card: CalendarCheck },
];

const STEP_MS = 6200;
type Phase = 'intro' | 'guide' | 'end';

export function DemoPlayer() {
  const router = useRouter();
  const { data: demo, isError } = useDemoProperty();
  const [phase, setPhase] = useState<Phase>('intro');
  const [introDone, setIntroDone] = useState(false);
  const [frameReady, setFrameReady] = useState(false);

  // The welcome runs at least this long; the page loads behind it.
  useEffect(() => { const t = setTimeout(() => setIntroDone(true), 5200); return () => clearTimeout(t); }, []);
  useEffect(() => { if (introDone && frameReady && phase === 'intro') setPhase('guide'); }, [introDone, frameReady, phase]);

  const leave = useCallback(() => router.push('/'), [router]);

  if (isError) {
    return <Centered><p className="text-[18px]">The demo could not start right now.</p><Link href="/" className="mt-6 rounded-full bg-white px-6 py-3 font-bold text-black">Back to listings</Link></Centered>;
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden bg-black text-white">
      {demo && phase !== 'end' && <Guide demo={demo} running={phase === 'guide'} onReady={() => setFrameReady(true)} onEnd={() => setPhase('end')} onExit={leave} />}
      {phase === 'intro' && <Intro demo={demo ?? null} onSkip={() => setIntroDone(true)} waiting={introDone && !frameReady} />}
      {phase === 'end' && <End demo={demo!} onReplay={() => { setPhase('intro'); setIntroDone(false); setFrameReady(false); setTimeout(() => setIntroDone(true), 2500); }} onLeave={leave} />}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black px-6 text-center text-white">{children}</div>;
}

/* ── The welcome ───────────────────────────────────────────────── */

function Intro({ demo, onSkip, waiting }: { demo: DemoProperty | null; onSkip: () => void; waiting: boolean }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden bg-black">
      {demo?.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={demo.image} alt="" className="intro-zoom absolute inset-0 h-full w-full object-cover opacity-0" />
      )}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.25),rgba(0,0,0,0.9))]" />
      <div aria-hidden className="intro-sweep absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="relative max-w-3xl px-6 text-center">
        <p className="intro-line text-[13px] font-semibold uppercase tracking-[0.35em] text-white/70" style={{ animationDelay: '0.3s' }}>Welcome to</p>
        <h1 className="intro-line mt-4 text-[clamp(34px,6vw,76px)] font-semibold leading-[1.02] tracking-[-0.03em]" style={{ animationDelay: '0.9s' }}>The property exploration demo</h1>
        <p className="intro-line mx-auto mt-6 max-w-xl text-[17px] leading-7 text-white/80" style={{ animationDelay: '1.8s' }}>
          Sit back. We will open {demo ? <strong className="font-semibold text-white">{demo.name}</strong> : 'a real listing'} and show you everything a home on e-resi can do.
        </p>
        <div className="intro-line mx-auto mt-10 h-[3px] w-56 overflow-hidden rounded-full bg-white/15" style={{ animationDelay: '2.4s' }}>
          <div className="intro-bar h-full bg-white" />
        </div>
        {waiting && <p className="mt-5 flex items-center justify-center gap-2 text-[14px] text-white/70"><Loader2 size={16} className="animate-spin" /> Opening the property…</p>}
      </div>
      <button type="button" onClick={onSkip} className="absolute bottom-8 right-8 rounded-full border border-white/30 px-5 py-2.5 text-[14px] font-medium text-white/90 hover:bg-white/10">Skip intro</button>
      <Link href="/" className="absolute left-6 top-6 flex items-center gap-1.5 text-[14px] text-white/70 hover:text-white"><ArrowLeft size={16} /> Listings</Link>
      <style>{`
        @keyframes intro-zoom { 0% { opacity: 0; transform: scale(1.25); } 30% { opacity: .55; } 100% { opacity: .55; transform: scale(1.05); } }
        .intro-zoom { animation: intro-zoom 6s ease-out forwards; }
        @keyframes intro-line { from { opacity: 0; transform: translateY(18px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
        .intro-line { opacity: 0; animation: intro-line 1.1s cubic-bezier(.2,.7,.2,1) forwards; }
        @keyframes intro-bar { from { transform: translateX(-100%); } to { transform: translateX(0); } }
        .intro-bar { animation: intro-bar 2.6s 2.5s ease-in-out forwards; transform: translateX(-100%); }
        @keyframes intro-sweep { from { transform: translateX(0); } to { transform: translateX(400%); } }
        .intro-sweep { animation: intro-sweep 3.5s 1s ease-in-out; }
        @media (prefers-reduced-motion: reduce) { .intro-zoom, .intro-line, .intro-bar, .intro-sweep { animation: none; opacity: 1; transform: none; } }
      `}</style>
    </div>
  );
}

/* ── The guide ─────────────────────────────────────────────────── */

interface Box2 { x: number; y: number; w: number; h: number }

function Guide({ demo, running, onReady, onEnd, onExit }: { demo: DemoProperty; running: boolean; onReady: () => void; onEnd: () => void; onExit: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [box, setBox] = useState<Box2 | null>(null);
  const target = useRef<Element | null>(null);

  const doc = () => frame.current?.contentDocument ?? null;
  const find = (s: Step) => {
    const d = doc(); if (!d) return null;
    for (const q of s.select ?? []) {
      try { const el = d.querySelector(q); if (el && (el as HTMLElement).offsetParent !== null) return el; } catch { /* a selector this browser cannot read */ }
    }
    return null;
  };

  // Once the page is in: hide its cookie and install prompts, and keep only the steps that apply.
  function loaded() {
    const d = doc(); if (!d) return;
    const style = d.createElement('style');
    style.textContent = 'html{scroll-behavior:smooth} [data-install-prompt],[data-cookie-banner]{display:none!important}';
    d.head.appendChild(style);
    setTimeout(() => {
      setSteps(STEPS.filter((s) => find(s) || s.card));
      onReady();
    }, 600);
  }

  const step = steps[at];

  // Point at the current step: scroll it into view, then follow it while the page settles.
  useEffect(() => {
    if (!running || !step) return;
    const el = find(step);
    target.current = el;
    if (el) el.scrollIntoView({ behavior: 'smooth', block: step.id.startsWith('hero') || step.id === 'chat' || step.id === 'call' ? 'center' : 'start' });
    else setBox(null);
    let raf = 0;
    const follow = () => {
      const t = target.current; const f = frame.current;
      if (t && f) {
        const r = t.getBoundingClientRect(); const fr = f.getBoundingClientRect();
        const pad = 8;
        const y = Math.max(fr.top + 4, fr.top + r.top - pad);
        const bottom = Math.min(fr.bottom - 4, fr.top + r.bottom + pad);
        setBox({ x: fr.left + r.left - pad, y, w: r.width + pad * 2, h: Math.max(40, bottom - y) });
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, step]);

  // Move on by itself unless paused.
  useEffect(() => {
    if (!running || paused || !step) return;
    const t = setTimeout(() => (at + 1 < steps.length ? setAt(at + 1) : onEnd()), step.ms ?? STEP_MS);
    return () => clearTimeout(t);
  }, [running, paused, step, at, steps.length, onEnd]);

  // Keys: space pauses, arrows step, Escape leaves.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'ArrowRight') setAt((i) => Math.min(i + 1, steps.length - 1));
      else if (e.key === 'ArrowLeft') setAt((i) => Math.max(i - 1, 0));
      else if (e.key === 'Escape') onExit();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [steps.length, onExit]);

  const tour = step?.tour ? demo.tours[0] ?? null : null;
  const lonely = step && !box && step.card;

  return (
    <div className="absolute inset-0">
      <iframe ref={frame} src={demoPageUrl(demo.slug)} title={`${demo.name}, guided demo`} onLoad={loaded}
        className="absolute inset-0 h-full w-full border-0 bg-white" style={{ pointerEvents: 'none' }} />

      {running && step && (
        <>
          {/* The spotlight: everything else dims. */}
          {box ? (
            <div aria-hidden className="pointer-events-none absolute rounded-2xl ring-[3px] ring-white transition-all duration-700 ease-[cubic-bezier(.65,0,.35,1)]"
              style={{ left: box.x, top: box.y, width: box.w, height: box.h, boxShadow: '0 0 0 9999px rgba(8,10,16,0.62), 0 0 40px 6px rgba(255,255,255,0.35)' }} />
          ) : <div aria-hidden className="pointer-events-none absolute inset-0 bg-[rgba(8,10,16,0.62)] transition-opacity duration-700" />}

          <Note step={step} box={lonely ? null : box} index={at} count={steps.length} />

          {tour && <TourPreview slug={demo.slug} kind={tour} />}
        </>
      )}

      {running && (
        <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-2 p-4">
          <div className="flex items-center gap-1 rounded-full bg-black/80 p-1.5 shadow-2xl backdrop-blur">
            <Btn label="Previous" onClick={() => setAt((i) => Math.max(0, i - 1))}><ChevronLeft size={18} /></Btn>
            <Btn label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)}>{paused ? <Play size={17} className="fill-current" /> : <Pause size={17} className="fill-current" />}</Btn>
            <Btn label="Next" onClick={() => (at + 1 < steps.length ? setAt(at + 1) : onEnd())}><ChevronRight size={18} /></Btn>
            <div className="mx-2 hidden items-center gap-1 sm:flex">
              {steps.map((s, i) => <button key={s.id} type="button" aria-label={s.title} onClick={() => setAt(i)} className={`h-1.5 rounded-full transition-all ${i === at ? 'w-6 bg-white' : i < at ? 'w-1.5 bg-white/70' : 'w-1.5 bg-white/25'}`} />)}
            </div>
            <Btn label="Leave the demo" onClick={onExit}><X size={18} /></Btn>
          </div>
        </div>
      )}
    </div>
  );
}

function Btn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/15">{children}</button>;
}

/** The little brief beside whatever is lit up; on its own card when the page has nothing to point at. */
function Note({ step, box, index, count }: { step: Step; box: Box2 | null; index: number; count: number }) {
  const Icon = step.card;
  const vw = typeof window === 'undefined' ? 1200 : window.innerWidth;
  const vh = typeof window === 'undefined' ? 800 : window.innerHeight;
  const width = Math.min(380, vw - 32);
  let style: React.CSSProperties;
  if (!box) style = { left: (vw - width) / 2, top: vh / 2 - 120, width };
  else {
    const below = box.y + box.h + 16;
    const fitsBelow = below + 190 < vh - 80;
    const top = fitsBelow ? below : Math.max(16, box.y - 206);
    const left = Math.min(Math.max(16, box.x), vw - width - 16);
    style = { left, top: box.h > vh * 0.55 ? Math.max(16, vh - 290) : top, width };
  }
  return (
    <div key={step.id} role="status" aria-live="polite" className="note-in absolute z-10 rounded-2xl bg-white p-5 text-[#141414] shadow-[0_20px_60px_rgba(0,0,0,0.45)] transition-all duration-500" style={style}>
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6b6b6b]">{index + 1} of {count}</p>
      <p className="mt-1.5 flex items-center gap-2 text-[19px] font-bold leading-6">{!box && Icon && <Icon size={20} aria-hidden />}{step.title}</p>
      <p className="mt-1.5 text-[15px] leading-[22px] text-[#3c3c3c]">{step.text}</p>
      {!box && <p className="mt-3 text-[13px] text-[#6b6b6b]">This listing does not use it yet. Every listing can.</p>}
      <style>{`@keyframes note-in { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } } .note-in { animation: note-in .45s cubic-bezier(.2,.7,.2,1); }`}</style>
    </div>
  );
}

/** One of the tours, running live in a window over the page for a few seconds. */
function TourPreview({ slug, kind }: { slug: string; kind: 'cinematic' | '3d' | 'vr' }) {
  const label = { cinematic: 'Film tour', '3d': '3D tour', vr: '360° tour' }[kind];
  const Icon = { cinematic: Clapperboard, '3d': Box, vr: Headset }[kind];
  return (
    <div className="note-in absolute right-4 top-4 z-10 w-[min(560px,calc(100vw-32px))] overflow-hidden rounded-2xl bg-black shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-white/20 sm:right-6 sm:top-6">
      <p className="flex items-center gap-2 px-4 py-2.5 text-[13px] font-semibold"><Icon size={15} /> {label}, live <span className="ml-auto flex items-center gap-1.5 text-white/60"><span className="h-2 w-2 animate-pulse rounded-full bg-[#ff3b5c]" /> playing</span></p>
      <iframe src={`/${slug}/tour/${kind}`} title={label} className="aspect-video w-full border-0" allow="autoplay; fullscreen; xr-spatial-tracking" />
    </div>
  );
}

/* ── The end ───────────────────────────────────────────────────── */

function End({ demo, onReplay, onLeave }: { demo: DemoProperty; onReplay: () => void; onLeave: () => void }) {
  const [left, setLeft] = useState(10);
  useEffect(() => {
    if (left <= 0) { onLeave(); return; }
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left, onLeave]);
  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
      {demo.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={demo.image} alt="" className="absolute inset-0 h-full w-full scale-105 object-cover opacity-40 blur-sm" />
      )}
      <div aria-hidden className="absolute inset-0 bg-black/60" />
      <div className="note-in relative max-w-xl px-6 text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[0.3em] text-white/70">That was the tour</p>
        <h2 className="mt-4 text-[clamp(30px,5vw,56px)] font-semibold leading-[1.05] tracking-[-0.03em]">Every home on e-resi works like this</h2>
        <p className="mx-auto mt-5 max-w-md text-[16px] leading-7 text-white/80">Tours, VR, viewings, chat and reservations, on every listing. Taking you back to the listings in {left}s.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onLeave} className="rounded-full bg-white px-6 py-3 text-[15px] font-bold text-black">Back to listings</button>
          <Link href={`/${demo.slug}`} className="rounded-full border border-white/40 px-6 py-3 text-[15px] font-semibold text-white hover:bg-white/10">Open {demo.name}</Link>
          <button type="button" onClick={onReplay} className="flex items-center gap-2 rounded-full px-5 py-3 text-[15px] text-white/80 hover:text-white"><RotateCcw size={16} /> Watch again</button>
        </div>
      </div>
      <style>{`@keyframes note-in { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } } .note-in { animation: note-in .6s cubic-bezier(.2,.7,.2,1); }`}</style>
    </div>
  );
}
