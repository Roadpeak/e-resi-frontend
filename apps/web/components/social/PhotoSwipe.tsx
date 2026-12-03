'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { Building2, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Photos to swipe through, as in a social post: the next one follows the
 * finger, dots and a count say where you are, and computers get arrows.
 * `wrap` puts each photo in a link or button.
 */
export function PhotoSwipe({
  photos, alt, sizes, priority = false, wrap, onIndex, className, children,
}: {
  photos: string[]; alt: string; sizes: string; priority?: boolean;
  wrap: (photo: React.ReactNode, index: number) => React.ReactNode;
  onIndex?: (index: number) => void;
  className?: string;
  /** Badges and buttons laid over the photos. */
  children?: React.ReactNode;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  // Only what is near the photo on screen is loaded.
  const [reached, setReached] = useState(1);
  const go = (i: number) => strip.current?.scrollTo({ left: i * strip.current.clientWidth, behavior: 'smooth' });
  const n = photos.length;

  return (
    <div className={cn('group/photos relative overflow-hidden bg-[var(--s-fill)]', className)}>
      {n === 0 ? (
        wrap(<span className="flex h-full w-full items-center justify-center text-[var(--s-faint)]"><Building2 size={40} strokeWidth={1.4} aria-hidden /></span>, 0)
      ) : (
        <div
          ref={strip}
          onScroll={(e) => {
            const el = e.currentTarget;
            const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth));
            if (i !== at) { setAt(i); onIndex?.(i); }
            setReached((r) => Math.max(r, i + 1));
          }}
          className="scrollbar-hide flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
        >
          {photos.map((src, i) => (
            <div key={src} className="relative h-full w-full shrink-0 snap-start snap-always" aria-hidden={i !== at || undefined} inert={i !== at || undefined}>
              {wrap(i <= reached ? (
                <Image src={src} alt={i === 0 ? alt : `${alt}, photo ${i + 1}`} fill priority={priority && i === 0} className="object-cover" sizes={sizes} />
              ) : null, i)}
            </div>
          ))}
        </div>
      )}

      {children}

      {n > 1 && (
        <>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous photo"
            className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/95 text-black opacity-0 shadow-sm transition-opacity focus-visible:opacity-100 disabled:!opacity-0 group-hover/photos:opacity-100 lg:flex">
            <ChevronLeft size={19} />
          </button>
          <button type="button" onClick={() => go(at + 1)} disabled={at === n - 1} aria-label="Next photo"
            className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/95 text-black opacity-0 shadow-sm transition-opacity focus-visible:opacity-100 disabled:!opacity-0 group-hover/photos:opacity-100 lg:flex">
            <ChevronRight size={19} />
          </button>
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {photos.slice(0, 8).map((src, i) => (
              <span key={src} className={cn('h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_3px_rgba(0,0,0,0.45)] transition-opacity', i === Math.min(at, 7) ? 'opacity-100' : 'opacity-50')} />
            ))}
          </span>
        </>
      )}
    </div>
  );
}
