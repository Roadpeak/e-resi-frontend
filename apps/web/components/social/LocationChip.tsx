'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Loader2, LocateFixed, MapPin, MapPinOff } from 'lucide-react';
import { useVisitorLocation } from '../../lib/stores/visitor-location.store';
import { cn } from '../../lib/utils';

const PROBLEMS = {
  blocked: 'Location is blocked for this site. Allow it in your browser’s site settings, then try again.',
  declined: 'You said no to sharing your location, so this is a guess.',
  unavailable: 'We could not find your exact location. Check that location is on for this device.',
} as const;

/**
 * Where the visitor is, in the top bar. Opening a page never asks for
 * permission; tapping this does, if what we have is only a guess.
 */
export function LocationChip() {
  const { position, locating, problem, ready, off, start, locate, stop } = useVisitorLocation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { start(); }, [start]);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  const name = position?.name ?? position?.city ?? (position?.exact ? 'Near you' : null);
  const full = position?.name ? [position.name, position.city].filter(Boolean).join(', ') : name;
  const row = 'flex h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-[15.5px] font-bold hover:bg-[var(--s-fill)] disabled:cursor-default';

  return (
    <div ref={box} className="min-w-0 sm:relative lg:shrink-0">
      <button type="button" aria-haspopup="dialog" aria-expanded={open} aria-label={name ? `Your location: ${full}` : 'Set your location'}
        onClick={() => { setOpen(!open); if (!open && !position?.exact && !locating) locate(); }}
        className="flex h-11 min-w-0 max-w-full cursor-pointer items-center gap-1.5 rounded-full px-1 text-[14.5px] min-[380px]:px-2 font-bold hover:bg-[var(--s-fill)] lg:px-3 lg:text-[15.5px]">
        <MapPin size={21} strokeWidth={2.2} aria-hidden className="shrink-0 fill-[var(--s-red)] text-[var(--s-red)] [&>circle]:fill-white [&>circle]:stroke-white" />
        {name || ready ? <span className="min-w-0 max-w-[92px] truncate min-[420px]:max-w-[140px] lg:hidden min-[1180px]:block min-[1180px]:max-w-[110px] xl:max-w-[170px]">{name ?? 'Location'}</span>
          : <span aria-hidden className="h-4 w-14 animate-pulse rounded bg-[var(--s-fill)] lg:hidden min-[1180px]:block" />}
      </button>

      {open && (
        <div role="dialog" aria-label="Your location" className="absolute inset-x-3 top-[calc(100%+6px)] z-50 rounded-3xl border border-[var(--s-hair)] bg-white p-3 shadow-[0_12px_40px_rgba(0,0,0,0.16)] sm:inset-x-auto sm:right-0 sm:w-[320px]">
          <div className="px-3 pb-3 pt-2">
            <p className="text-[19px] font-extrabold leading-6">{locating && !position?.exact ? 'Finding you' : full ?? 'We don’t know where you are'}</p>
            <p role="status" className="mt-1 text-[14.5px] leading-5 text-[var(--s-muted)]">
              {problem ? PROBLEMS[problem] : locating && !position?.exact ? 'Say yes if your browser asks.'
                : position?.exact ? 'From this device. Homes for sale near you come first.'
                  : position ? 'A guess from your internet connection.' : 'Share your location to see homes near you first.'}
            </p>
          </div>
          <button type="button" onClick={locate} disabled={locating} className={row}>
            {locating ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <LocateFixed size={20} aria-hidden />} {position?.exact ? 'Update my location' : 'Use my exact location'}
          </button>
          <Link href="/properties" onClick={() => setOpen(false)} className={row}><MapPin size={20} aria-hidden /> Homes near me</Link>
          {!off && position && <button type="button" onClick={() => { stop(); setOpen(false); }} className={cn(row, 'text-[var(--s-muted)]')}><MapPinOff size={20} aria-hidden /> Stop using my location</button>}
        </div>
      )}
    </div>
  );
}
