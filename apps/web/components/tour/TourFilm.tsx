'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Pause, Play, RotateCcw } from 'lucide-react';
import { FloatButton, TourFrame, TourMessage } from './TourFrame';
import type { TourData } from '../../lib/tour/data';
import type { CinematicScene } from '../../lib/types';
import { filmCover, scrollFilmUrls } from '../../lib/media/video';
import { cn } from '../../lib/utils';

/** How far to scroll for each second of film: slow enough to look round, as on foot. */
const PX_PER_SECOND = 260;
/** A little still time at each end of a film, so its name can be read. */
const HOLD = 0.35;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/**
 * The scroll-through: scrolling walks you through the homes.
 *
 * The film does not play. Where the page is scrolled to decides the moment
 * shown, forwards and backwards, so the visitor sets the pace and can stop and
 * look at anything. Several films follow one another as rooms do.
 */
export default function TourFilm({ tour }: { tour: TourData }) {
  return (
    <TourFrame tour={tour} kind="film" dark>
      {tour.films.length ? <Walk tour={tour} films={tour.films} /> : <TourMessage title="No film yet">{tour.name} doesn’t have a film yet.</TourMessage>}
    </TourFrame>
  );
}

interface Part { length: number; tall: boolean; src: string | null; ready: boolean; loaded: number; failed: boolean }
const EMPTY: Part = { length: 0, tall: false, src: null, ready: false, loaded: 0, failed: false };

function Walk({ tour, films }: { tour: TourData; films: CinematicScene[] }) {
  const page = useRef<HTMLDivElement>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const glow = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [parts, setParts] = useState<Part[]>(() => films.map(() => EMPTY));
  const [light, setLight] = useState<boolean | null>(null);
  const [at, setAt] = useState(0);
  const [begun, setBegun] = useState(false);
  const [done, setDone] = useState(false);
  const [auto, setAuto] = useState(false);
  const [height, setHeight] = useState(800);
  const part = (i: number, p: Partial<Part>) => setParts((all) => all.map((x, n) => (n === i ? { ...x, ...p } : x)));

  useEffect(() => {
    const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    setLight(window.matchMedia('(max-width: 767px)').matches || !!line?.saveData || /2g|3g/.test(line?.effectiveType ?? ''));
    const size = () => setHeight(page.current?.clientHeight ?? window.innerHeight);
    size();
    window.addEventListener('resize', size);
    return () => window.removeEventListener('resize', size);
  }, []);

  // Where each film begins down the page. A film not read yet is given half a minute's room.
  const plan = useMemo(() => {
    let y = 0;
    return parts.map((p) => {
      const run = (p.length || 30) * PX_PER_SECOND + height * HOLD * 2;
      const from = y;
      y += run;
      return { from, run };
    });
  }, [parts, height]);
  const total = plan.reduce((n, p) => n + p.run, 0);

  /**
   * Bring a film in whole, then let it be scrolled: from memory any moment shows
   * at once. On a line too slow for that to be worth the wait it is read from the
   * network as it is needed instead.
   */
  const wanted = useRef(new Set<number>());
  const blobs = useRef<string[]>([]);
  const nextReady = !!parts[at]?.ready;
  useEffect(() => {
    if (light === null) return;
    for (const i of nextReady ? [at, at + 1] : [at]) {
      if (i >= films.length || wanted.current.has(i)) continue;
      wanted.current.add(i);
      void (async () => {
        for (const url of scrollFilmUrls(films[i]!.videoUrl, light)) {
          const stop = new AbortController();
          try {
            const res = await fetch(url, { signal: stop.signal });
            if (!res.ok || !res.body) continue;
            const size = Number(res.headers.get('content-length')) || 0;
            const began = performance.now();
            const chunks: BlobPart[] = [];
            let got = 0;
            let told = 0;
            let slow = false;
            const reader = res.body.getReader();
            for (;;) {
              const { done: end, value } = await reader.read();
              if (end) break;
              chunks.push(value);
              got += value.byteLength;
              if (size && got / size - told > 0.03) { told = got / size; part(i, { loaded: told }); }
              if (performance.now() - began > 4000 && size && got / size < 0.3) { slow = true; break; }
            }
            if (slow) { stop.abort(); part(i, { src: url, ready: true }); return; }
            const blob = URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' }));
            blobs.current.push(blob);
            part(i, { src: blob, loaded: 1, ready: true });
            return;
          } catch { /* Try the next one. */ }
        }
        part(i, { failed: true });
      })();
    }
  }, [at, light, films, nextReady]);
  useEffect(() => () => blobs.current.forEach((b) => URL.revokeObjectURL(b)), []);

  // Scrolling, turned into a moment of film.
  const live = useRef({ plan, total, parts, height, auto });
  live.current = { plan, total, parts, height, auto };
  useEffect(() => {
    const el = page.current;
    if (!el) return undefined;
    let raf = 0;
    let shown = -1;
    let last = performance.now();
    let state = { at: -1, begun: false, done: false };
    let drift = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const { plan: rows, total: all, parts: list, height: h, auto: on } = live.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (on) {
        // scrollTop only holds whole pixels on some screens, so the remainder is kept here.
        drift += PX_PER_SECOND * dt;
        const step = Math.floor(drift);
        if (step) { el.scrollTop += step; drift -= step; }
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) setAuto(false);
      }
      const y = el.scrollTop;
      // Ease towards where the page is. A mouse wheel moves in jumps; this is what makes it a walk.
      shown = shown < 0 || Math.abs(y - shown) > h * 6 ? y : shown + (y - shown) * (1 - Math.exp(-dt * (on ? 30 : 7)));
      let i = rows.findIndex((r) => shown < r.from + r.run);
      if (i < 0) i = rows.length - 1;
      const row = rows[i]!;
      const v = videos.current[i];
      const len = list[i]!.length;
      if (v && len && v.readyState >= 1) {
        const pad = h * HOLD;
        const t = clamp((shown - row.from - pad) / Math.max(1, row.run - pad * 2), 0, 1) * Math.max(0, len - 0.05);
        // Asking again while it is still finding the last one only queues up stale moments.
        if (!v.seeking && Math.abs(v.currentTime - t) > 0.012) v.currentTime = t;
      }
      if (bar.current) bar.current.style.transform = `scaleX(${clamp(shown / Math.max(1, all), 0, 1)})`;
      const next = { at: i, begun: y > 40, done: shown > all - h * 0.15 };
      if (next.at !== state.at) setAt(next.at);
      if (next.begun !== state.begun) setBegun(next.begun);
      if (next.done !== state.done) setDone(next.done);
      state = next;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // The edges of the screen take their colour from the moment on show.
  const paint = useCallback((v: HTMLVideoElement) => {
    const ctx = glow.current?.getContext('2d');
    if (ctx) try { ctx.drawImage(v, 0, 0, 32, 18); } catch { /* Not decoded yet. */ }
  }, []);

  // Taking over by hand stops the automatic walk.
  useEffect(() => {
    const el = page.current;
    if (!auto || !el) return undefined;
    const stop = () => setAuto(false);
    el.addEventListener('wheel', stop, { passive: true });
    el.addEventListener('touchstart', stop, { passive: true });
    return () => { el.removeEventListener('wheel', stop); el.removeEventListener('touchstart', stop); };
  }, [auto]);

  const go = (i: number) => page.current?.scrollTo({ top: plan[i]!.from + (i ? height * HOLD * 0.9 : 0), behavior: 'smooth' });
  const now = parts[at]!;
  const name = (f: CinematicScene) => (f.label === 'Property overview' ? tour.name : f.label);

  return (
    <>
      <div ref={page} data-lenis-prevent tabIndex={0} role="region" aria-label={`Scroll to walk through ${tour.name}`} className="absolute inset-0 overflow-y-scroll overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div style={{ height: total + height }}>
          <div className="sticky top-0 overflow-hidden bg-black" style={{ height }}>
            <canvas ref={glow} width={32} height={18} aria-hidden className={cn('absolute inset-0 h-full w-full scale-125 blur-3xl transition-opacity duration-700', now.tall ? 'opacity-60' : 'opacity-0')} />
            {films.map((f, i) => Math.abs(i - at) <= 1 && (
              <div key={f.id} className={cn('absolute inset-0 transition-opacity duration-500', i === at ? 'opacity-100' : 'opacity-0')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {!parts[i]!.length && filmCover(f) && <img src={filmCover(f)} alt="" className="absolute inset-0 h-full w-full object-contain" />}
                {parts[i]!.src && (
                  <video ref={(el) => { videos.current[i] = el; }} src={parts[i]!.src!} muted playsInline preload="auto" aria-label={name(f)}
                    onLoadedMetadata={(e) => { const v = e.currentTarget; part(i, { length: v.duration, tall: v.videoHeight > v.videoWidth }); }}
                    onLoadedData={(e) => {
                      const v = e.currentTarget;
                      // iPhones show nothing of a film that has never been played.
                      void v.play().then(() => v.pause(), () => undefined);
                      if (i === at) paint(v);
                    }}
                    onSeeked={(e) => { if (i === at) paint(e.currentTarget); }}
                    onError={() => part(i, { failed: true })}
                    className={cn('absolute inset-0 h-full w-full', parts[i]!.tall ? 'object-contain' : 'object-cover')} />
                )}
              </div>
            ))}

            {now.failed && (
              <div role="alert" className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/70 px-6 text-center text-white">
                <p className="text-[22px] font-bold">This part didn’t load</p>
                <button type="button" onClick={() => window.location.reload()} className="mt-4 h-12 rounded-full bg-white px-6 text-[16px] font-bold text-black">Try again</button>
              </div>
            )}

            {/* The way in. */}
            <div className={cn('pointer-events-none absolute inset-0 z-10 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/15 to-black/30 px-5 pb-32 text-white transition-opacity duration-700 sm:px-10', begun ? 'opacity-0' : 'opacity-100')}>
              {tour.area && <p className="text-[16px] font-semibold text-white/85">{tour.area}</p>}
              <h1 className="max-w-[14ch] text-[44px] font-bold leading-[1.02] tracking-[-0.02em] sm:text-[84px]">{tour.name}</h1>
              <p className="mt-4 flex items-center gap-2 text-[18px] font-semibold"><ChevronDown size={24} className="animate-bounce motion-reduce:animate-none" aria-hidden /> Scroll to walk through</p>
            </div>

            {/* What is being walked through, once on the way. */}
            <p aria-live="polite" className={cn('pointer-events-none absolute bottom-[88px] left-5 z-10 text-[24px] font-bold text-white [text-shadow:0_1px_12px_rgb(0_0_0/0.6)] transition-opacity duration-500 sm:left-10 sm:text-[34px]', begun && !done && films.length > 1 ? 'opacity-100' : 'opacity-0')}>{name(films[at]!)}</p>

            {/* The way out. */}
            <div className={cn('absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/65 px-6 text-center text-white transition-opacity duration-500', done ? 'opacity-100' : 'pointer-events-none opacity-0')} inert={!done}>
              <p className="text-[34px] font-bold sm:text-[52px]">{tour.name}</p>
              <p className="mt-2 text-[17px] text-white/85">Come and see it in person, or walk around it yourself.</p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link href={`/${tour.slug}#booking`} className="flex h-12 items-center rounded-full bg-[#fe2c55] px-6 text-[16px] font-bold text-white hover:bg-[#e9274d]">Book a viewing</Link>
                {tour.kinds.includes('3d') && <Link href={`/${tour.slug}/tour/3d`} className="flex h-12 items-center rounded-full bg-white px-6 text-[16px] font-bold text-black">Walk around in 3D</Link>}
                <button type="button" onClick={() => page.current?.scrollTo({ top: 0 })} className="flex h-12 items-center gap-2 rounded-full bg-white/15 px-6 text-[16px] font-bold hover:bg-white/25"><RotateCcw size={18} aria-hidden /> From the start</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-[max(14px,env(safe-area-inset-bottom))] sm:px-6">
        <div className="flex items-center gap-2 [&>*]:pointer-events-auto">
          {!done && <FloatButton label={auto ? 'Stop' : 'Walk for me'} onClick={() => setAuto((a) => !a)}>{auto ? <Pause size={19} className="fill-black" /> : <Play size={19} className="ml-0.5 fill-black" />}</FloatButton>}
          {films.length > 1 && (
            <nav aria-label="Rooms" className="flex min-w-0 gap-2 overflow-x-auto [scrollbar-width:none]">
              {films.map((f, i) => <button key={f.id} type="button" onClick={() => go(i)} aria-current={i === at ? 'true' : undefined} className={cn('h-11 shrink-0 rounded-full px-4 text-[15px] font-bold transition-colors', i === at ? 'bg-white text-black' : 'bg-black/55 text-white hover:bg-black/75')}>{name(f)}</button>)}
            </nav>
          )}
          {!now.ready && !now.failed && <p role="status" className="ml-auto whitespace-nowrap rounded-full bg-black/60 px-3.5 py-2 text-[13.5px] font-semibold text-white">Loading {Math.round(now.loaded * 100)}%</p>}
        </div>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/25"><div ref={bar} className="h-full origin-left rounded-full bg-white" style={{ transform: 'scaleX(0)' }} /></div>
      </div>
    </>
  );
}
