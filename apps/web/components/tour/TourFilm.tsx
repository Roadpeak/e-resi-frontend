'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2, Pause, Play, RotateCcw, RotateCw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { TourFrame, TourMessage } from './TourFrame';
import type { TourData } from '../../lib/tour/data';
import type { CinematicScene } from '../../lib/types';
import { filmCover, filmUrl } from '../../lib/media/video';
import { cn } from '../../lib/utils';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Films in the order they were put in, so the first is the one the team wants seen first. */
export default function TourFilm({ tour }: { tour: TourData }) {
  return (
    <TourFrame tour={tour} kind="film" dark>
      {tour.films.length ? <Player tour={tour} films={tour.films} /> : <TourMessage title="No film yet">{tour.name} doesn’t have a film yet.</TourMessage>}
    </TourFrame>
  );
}

function Player({ tour, films }: { tour: TourData; films: CinematicScene[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const [at, setAt] = useState(0);
  const film = films[at]!;
  const [small, setSmall] = useState<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [time, setTime] = useState(0);
  const [length, setLength] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [waiting, setWaiting] = useState(true);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [tall, setTall] = useState(false);
  const [tries, setTries] = useState(0);
  /** The lighter copy did not exist or would not play: use the main one. */
  const [plain, setPlain] = useState(false);
  const left = useRef(0);

  useEffect(() => {
    const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    setSmall(window.matchMedia('(max-width: 767px)').matches || !!line?.saveData || /2g|3g/.test(line?.effectiveType ?? ''));
  }, []);
  const src = useMemo(() => (small === null ? undefined : filmUrl(film.videoUrl, small && !plain)), [film, small, plain]);

  const play = useCallback(() => {
    const el = video.current;
    if (!el) return;
    // Sound only starts after a tap, so a film that opens by itself opens silent.
    el.play().catch(() => { el.muted = true; setMuted(true); el.play().catch(() => setPlaying(false)); });
  }, []);

  const open = useCallback((i: number) => {
    setAt(i);
    setTime(0);
    setLength(0);
    setLoaded(0);
    setFailed(false);
    setEnded(false);
    setPlain(false);
    setWaiting(true);
    left.current = 0;
  }, []);

  useEffect(() => { if (src) play(); }, [src, play, tries]);

  const toggle = useCallback(() => {
    const el = video.current;
    if (!el) return;
    if (ended) { el.currentTime = 0; setEnded(false); }
    if (el.paused) play(); else el.pause();
  }, [ended, play]);
  const skip = useCallback((by: number) => { const el = video.current; if (el && Number.isFinite(el.duration)) el.currentTime = Math.max(0, Math.min(el.duration - 0.1, el.currentTime + by)); }, []);
  const sound = useCallback(() => { const el = video.current; if (el) { el.muted = !el.muted; setMuted(el.muted); } }, []);

  // The buttons get out of the way while it plays.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stir = useCallback(() => {
    setQuiet(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setQuiet(true), 3200);
  }, []);
  useEffect(() => { stir(); return () => clearTimeout(timer.current); }, [stir, at]);
  const hidden = quiet && playing && !waiting;

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName) && e.key !== ' ') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === ' ' && (e.target as HTMLElement).tagName === 'BUTTON') return;
      const act: Record<string, () => void> = { ' ': toggle, k: toggle, ArrowRight: () => skip(5), ArrowLeft: () => skip(-5), m: sound };
      const fn = act[e.key];
      if (!fn) return;
      e.preventDefault();
      fn();
      stir();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [toggle, skip, sound, stir]);

  const next = films[at + 1];
  function onError() {
    if (small && !plain) return setPlain(true);
    setWaiting(false);
    return setFailed(true);
  }

  const button = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/15';
  return (
    <div className={cn('absolute inset-0', hidden && 'cursor-none')} onPointerMove={stir} onPointerDown={stir}>
      {/* Its own cover, blurred, where an upright film leaves the sides empty. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {filmCover(film) && <img src={filmCover(film)!} alt="" aria-hidden className={cn('absolute inset-0 h-full w-full scale-110 object-cover blur-2xl transition-opacity', tall ? 'opacity-50' : 'opacity-0')} />}
      <video key={`${film.id}-${tries}`} ref={video} src={src} poster={filmCover(film) ?? undefined} muted={muted} playsInline preload="auto" onClick={toggle} aria-label={film.label}
        onPlay={() => { setPlaying(true); setEnded(false); }} onPause={() => setPlaying(false)} onWaiting={() => setWaiting(true)} onPlaying={() => setWaiting(false)} onCanPlay={() => setWaiting(false)}
        onLoadedMetadata={(e) => { const v = e.currentTarget; setLength(v.duration); setTall(v.videoHeight > v.videoWidth); if (left.current) v.currentTime = left.current; }}
        onTimeUpdate={(e) => { const v = e.currentTarget; setTime(v.currentTime); if (v.currentTime) left.current = v.currentTime; }}
        onProgress={(e) => { const v = e.currentTarget; if (v.buffered.length) setLoaded(v.buffered.end(v.buffered.length - 1)); }}
        onEnded={() => { if (next) open(at + 1); else { setEnded(true); setQuiet(false); } }} onError={onError}
        className="absolute inset-0 h-full w-full object-contain" />

      {waiting && !failed && <Loader2 size={44} aria-label="Loading" className="pointer-events-none absolute left-1/2 top-1/2 -ml-[22px] -mt-[22px] animate-spin text-white" />}
      {!playing && !waiting && !failed && !ended && (
        <button type="button" onClick={toggle} aria-label="Play" className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-black shadow-xl"><Play size={34} className="ml-1 fill-black" /></button>
      )}
      {failed && (
        <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 px-6 text-center text-white">
          <p className="text-[22px] font-bold">The film didn’t load</p>
          <p className="mt-1 text-[16px] text-white/80">Check your connection, then try again.</p>
          <button type="button" onClick={() => { setFailed(false); setPlain(false); setWaiting(true); setTries((n) => n + 1); }} className="mt-5 h-12 rounded-full bg-white px-6 text-[16px] font-bold text-black">Try again</button>
        </div>
      )}
      {ended && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 px-6 text-center text-white">
          <p className="text-[26px] font-bold sm:text-[34px]">{tour.name}</p>
          {tour.area && <p className="mt-1 text-[16px] text-white/80">{tour.area}</p>}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/${tour.slug}#booking`} className="flex h-12 items-center rounded-full bg-[#fe2c55] px-6 text-[16px] font-bold text-white hover:bg-[#e9274d]">Book a viewing</Link>
            {tour.kinds.includes('3d') && <Link href={`/${tour.slug}/tour/3d`} className="flex h-12 items-center rounded-full bg-white px-6 text-[16px] font-bold text-black">Walk through it in 3D</Link>}
            <button type="button" onClick={() => (films.length > 1 ? open(0) : toggle())} className="flex h-12 items-center gap-2 rounded-full bg-white/15 px-6 text-[16px] font-bold hover:bg-white/25"><RotateCcw size={18} aria-hidden /> Watch again</button>
          </div>
        </div>
      )}

      <div className={cn('absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-20 transition-opacity duration-300 sm:px-5', hidden && 'pointer-events-none opacity-0')}>
        {!ended && <p className="text-[22px] font-bold text-white sm:text-[28px]">{film.label === 'Property overview' ? tour.name : film.label}</p>}
        {films.length > 1 && (
          <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
            {films.map((f, i) => (
              <button key={f.id} type="button" onClick={() => open(i)} aria-current={i === at ? 'true' : undefined} className={cn('relative h-[68px] w-[112px] shrink-0 overflow-hidden rounded-xl border-2 bg-white/15 text-left', i === at ? 'border-white' : 'border-transparent opacity-75 hover:opacity-100')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {filmCover(f) && <img src={filmCover(f)!} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/85 to-transparent px-2 pb-1 pt-4 text-[12.5px] font-bold text-white">{f.label}</span>
              </button>
            ))}
          </div>
        )}
        <div className="relative mt-3 h-6">
          <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
            <div className="absolute inset-y-0 left-0 bg-white/35" style={{ width: length ? `${(loaded / length) * 100}%` : 0 }} />
            <div className="absolute inset-y-0 left-0 bg-[#fe2c55]" style={{ width: length ? `${(time / length) * 100}%` : 0 }} />
          </div>
          <input type="range" min={0} max={length || 1} step={0.05} value={time} aria-label="Where in the film" aria-valuetext={clock(time)} onChange={(e) => { const t = Number(e.target.value); setTime(t); setEnded(false); if (video.current) video.current.currentTime = t; }}
            className="film-bar absolute inset-0 w-full cursor-pointer" />
        </div>
        <div className="mt-1 flex items-center gap-1">
          <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className={button}>{playing ? <Pause size={24} className="fill-white" /> : <Play size={24} className="fill-white" />}</button>
          <button type="button" onClick={() => skip(-10)} aria-label="Back 10 seconds" className={cn(button, 'max-[429px]:hidden')}><RotateCcw size={21} /></button>
          <button type="button" onClick={() => skip(10)} aria-label="Forward 10 seconds" className={cn(button, 'max-[429px]:hidden')}><RotateCw size={21} /></button>
          {next && <button type="button" onClick={() => open(at + 1)} aria-label={`Next: ${next.label}`} className={button}><SkipForward size={21} className="fill-white" /></button>}
          <span className="ml-1 whitespace-nowrap text-[14px] font-semibold tabular-nums text-white">{clock(time)} / {clock(length)}</span>
          <button type="button" onClick={sound} aria-pressed={!muted} className="ml-auto flex h-11 items-center gap-2 rounded-full px-3 text-[15px] font-bold text-white hover:bg-white/15">{muted ? <><VolumeX size={22} aria-hidden /><span className="whitespace-nowrap"><span className="hidden sm:inline">Turn s</span><span className="sm:hidden">S</span>ound on</span></> : <><Volume2 size={22} aria-hidden /><span className="sr-only">Turn sound off</span></>}</button>
        </div>
      </div>
    </div>
  );
}
