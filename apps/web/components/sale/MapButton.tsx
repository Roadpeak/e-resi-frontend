'use client';

import { useEffect, useState } from 'react';
import { ChevronUp, MapPinned, X } from 'lucide-react';
import { cn } from '../../lib/utils';

const KEY = 'eresi-map-tucked';

/**
 * The floating Map button. On phones it can be closed with its ×, like the
 * help button: it then tucks down into the bottom bar, leaving a small tab
 * that brings it back. Remembered per browser.
 */
export function MapButton({ onOpen }: { onOpen: () => void }) {
  const [tucked, setTucked] = useState(false);
  useEffect(() => { try { setTucked(localStorage.getItem(KEY) === '1'); } catch { /* private mode */ } }, []);
  const tuck = (v: boolean) => { setTucked(v); try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* private mode */ } };

  return (
    <>
      <div className={cn('fixed bottom-[calc(70px+env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 transition-[transform,opacity] duration-300 ease-out lg:bottom-7 lg:translate-y-0 lg:opacity-100',
        tucked ? 'max-lg:pointer-events-none max-lg:translate-y-[calc(100%+70px)] max-lg:opacity-0' : 'translate-y-0 opacity-100')}>
        <button type="button" onClick={onOpen} aria-haspopup="dialog"
          className="flex h-12 cursor-pointer items-center gap-2 rounded-full bg-black px-5 text-[15.5px] font-bold text-white shadow-[0_6px_20px_rgba(0,0,0,0.28)] transition-transform hover:scale-105">
          <MapPinned size={19} strokeWidth={2.3} aria-hidden /> Map
        </button>
        <button type="button" onClick={() => tuck(true)} aria-label="Hide the map button" title="Hide"
          className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--s-line)] bg-white text-black before:absolute before:-right-2 before:-top-3 before:h-9 before:w-9 lg:hidden">
          <X size={13} strokeWidth={3} />
        </button>
      </div>
      {/* Tucked: a small tab resting on the bottom bar. */}
      <button type="button" onClick={() => tuck(false)} aria-label="Show the map button"
        className={cn('fixed bottom-[calc(56px+env(safe-area-inset-bottom))] left-1/2 z-30 flex h-7 -translate-x-1/2 cursor-pointer items-center gap-1 rounded-t-xl bg-black px-3 text-[12px] font-bold text-white transition-[transform,opacity] duration-300 ease-out lg:hidden',
          tucked ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0')}>
        <ChevronUp size={14} strokeWidth={2.6} aria-hidden /><MapPinned size={13} aria-hidden /> Map
      </button>
    </>
  );
}
