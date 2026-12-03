'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Maximize, Minimize, RotateCw, Share, TriangleAlert } from 'lucide-react';
import type { TourData, TourKind } from '../../lib/tour/data';
import { FAILURE_TEXT, type ModelState } from '../../lib/tour/model';
import { cn } from '../../lib/utils';

export const TOUR_PATH: Record<TourKind, string> = { film: 'cinematic', '3d': '3d', vr: 'vr', street: 'street' };
const NAME: Record<TourKind, string> = { film: 'Film', '3d': '3D', vr: 'VR', street: 'Street' };

/** A round button that floats over a tour. */
export function FloatButton({ label, on, className, ...p }: { label: string; on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={on} {...p}
      className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-[0_2px_10px_rgb(0_0_0/0.16)] transition-colors disabled:opacity-40', on ? 'bg-black text-white' : 'bg-white text-black hover:bg-[#f2f2f2]', className)} />
  );
}

/**
 * The frame round every tour: back to the development, across to its other
 * tours, share and full screen. The same on all four, so going from the film to
 * the walk-through feels like one place.
 */
export function TourFrame({ tour, kind, dark, children }: { tour: TourData; kind: TourKind; dark?: boolean; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [canFill, setCanFill] = useState(false);
  const [full, setFull] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // iPhones cannot make a page fill the screen, so they are not offered it.
    setCanFill(!!document.fullscreenEnabled);
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title: `${tour.name}: ${NAME[kind]} tour`, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* They closed the share sheet. */ }
  }

  return (
    <div ref={root} className={cn('social fixed inset-0 z-50 overflow-hidden overscroll-none', dark ? '!bg-black' : '!bg-[#dfe6ec]')}>
      {children}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center gap-2 p-3 pt-[max(12px,env(safe-area-inset-top))] sm:p-4 [&>*]:pointer-events-auto">
        <Link href={`/${tour.slug}`} aria-label={`Back to ${tour.name}`} className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white text-black shadow-[0_2px_10px_rgb(0_0_0/0.16)] hover:bg-[#f2f2f2] md:pl-3.5 md:pr-5">
          <ArrowLeft size={20} aria-hidden /><span className="hidden max-w-[260px] truncate text-[15px] font-bold md:inline">{tour.name}</span>
        </Link>
        {tour.kinds.length > 1 && (
          <nav aria-label="Tours" className="mx-auto flex h-11 items-center rounded-full bg-white p-1 shadow-[0_2px_10px_rgb(0_0_0/0.16)] md:absolute md:left-1/2 md:-translate-x-1/2">
            {tour.kinds.map((k) => (
              <Link key={k} href={`/${tour.slug}/tour/${TOUR_PATH[k]}`} aria-current={k === kind ? 'page' : undefined}
                className={cn('flex h-9 items-center rounded-full px-3 text-[14px] font-bold transition-colors min-[400px]:px-3.5 sm:px-5 sm:text-[15px]', k === kind ? 'bg-black text-white' : 'text-black hover:bg-[#f2f2f2]')}>{NAME[k]}</Link>
            ))}
          </nav>
        )}
        <div className={cn('flex gap-2', tour.kinds.length > 1 ? 'md:ml-auto' : 'ml-auto')}>
          <FloatButton label={copied ? 'Link copied' : 'Share this tour'} onClick={() => void share()}>{copied ? <Check size={19} /> : <Share size={19} />}</FloatButton>
          {canFill && (
            <FloatButton label={full ? 'Leave full screen' : 'Full screen'} className="hidden sm:flex"
              onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current?.requestFullscreen())}>
              {full ? <Minimize size={19} /> : <Maximize size={19} />}
            </FloatButton>
          )}
        </div>
      </header>
    </div>
  );
}

const mb = (n: number) => (n / 1048576).toFixed(1);

/** What is shown while a building is on its way, and what to do when it does not come. */
export function ModelStatus({ state, cover, name, compact }: { state: ModelState; cover?: string | null; name: string; compact?: boolean }) {
  const { scene, full, progress, error, retry } = state;
  const part = progress.total ? progress.loaded / progress.total : 0;
  if (full && !error) return null;

  if (scene) {
    // The preview is up and can be used. Say quietly that a better one is coming.
    return (
      <p role="status" className="absolute left-1/2 top-[76px] z-20 flex -translate-x-1/2 items-center gap-2.5 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-black shadow-[0_2px_10px_rgb(0_0_0/0.16)]">
        {error ? <>Full detail didn’t load <button type="button" onClick={retry} className="font-bold text-[#d81e45] underline">Try again</button></> : `Adding detail ${Math.round(part * 100)}%`}
      </p>
    );
  }

  return (
    <div role="status" className="absolute inset-0 z-20 flex flex-col items-center justify-center overflow-hidden bg-[#111] px-6 text-center text-white">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cover && <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />}
      <div className="relative">
        {error ? (
          <>
            <TriangleAlert size={30} className="mx-auto" aria-hidden />
            <p className="mt-3 text-[20px] font-bold">{FAILURE_TEXT[error]}</p>
            <button type="button" onClick={retry} className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[16px] font-bold text-black hover:bg-[#f2f2f2]"><RotateCw size={18} aria-hidden /> Try again</button>
          </>
        ) : (
          <>
            <p className={cn('font-bold', compact ? 'text-[17px]' : 'text-[22px] sm:text-[26px]')}>{part >= 1 ? 'Opening' : 'Loading'} {name}</p>
            <div className="mx-auto mt-4 h-1.5 w-[min(300px,70vw)] overflow-hidden rounded-full bg-white/25">
              <div className={cn('h-full rounded-full bg-white transition-[width] duration-200', !progress.total && 'w-1/4 animate-pulse')} style={progress.total ? { width: `${part * 100}%` } : undefined} />
            </div>
            <p className="mt-2.5 text-[14px] text-white/80">{progress.total ? `${mb(progress.loaded)} of ${mb(progress.total)} MB` : 'Starting…'}</p>
          </>
        )}
      </div>
    </div>
  );
}

/** A plain message filling the tour, for when there is nothing to show. */
export function TourMessage({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white px-6 text-center">
      <p className="text-[22px] font-bold text-black">{title}</p>
      {children && <div className="mt-2 max-w-md text-[16px] text-[#5c5d63]">{children}</div>}
    </div>
  );
}
