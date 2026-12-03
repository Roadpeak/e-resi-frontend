'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { FurnishingType, RentFilters, RentListing } from '../../lib/types';
import { cn } from '../../lib/utils';
import { FURNISHING, activeCount, areasOf, filterRentals, rentLabel } from './rent-filter';

const BANDS: [number | undefined, number | undefined][] = [[undefined, 50e3], [50e3, 100e3], [100e3, 200e3], [200e3, 400e3], [400e3, undefined]];

/** Every filter in one sheet: from the bottom on phones, centred on a computer. */
export function RentFilterSheet({ all, value, onClose, onApply }: {
  all: RentListing[]; value: RentFilters; onClose: () => void; onApply: (f: RentFilters) => void;
}) {
  const [draft, setDraft] = useState(value);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    return () => { document.body.style.overflow = overflow; back?.focus?.({ preventScroll: true }); };
  }, []);

  const cities = useMemo(() => [...new Set(all.map((l) => l.address.city).filter(Boolean))], [all]);
  const areas = useMemo(() => areasOf(all.filter((l) => !draft.city || l.address.city === draft.city)), [all, draft.city]);
  // A range typed the wrong way round still means something.
  const flipped = !!draft.priceMin && !!draft.priceMax && draft.priceMin > draft.priceMax;
  const ready = flipped ? { ...draft, priceMin: draft.priceMax, priceMax: draft.priceMin } : draft;
  const n = filterRentals(all, ready).length;
  const set = (patch: Partial<RentFilters>) => setDraft((d) => ({ ...d, ...patch }));

  const chip = (key: string, label: React.ReactNode, on: boolean, pick: () => void) => (
    <button key={key} type="button" aria-pressed={on} onClick={pick}
      className={cn('flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-colors', on ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]')}>{label}</button>
  );
  const group = (title: string, children: React.ReactNode) => (
    <section><h3 className="mb-3 text-[16px] font-bold">{title}</h3><div className="flex flex-wrap gap-2">{children}</div></section>
  );
  const money = (which: 'priceMin' | 'priceMax', label: string) => (
    <label className="min-w-0 flex-1 text-[13.5px] font-medium text-[var(--s-muted)]">{label}
      <span className="mt-1.5 flex h-12 items-center gap-2 rounded-xl border-2 border-transparent bg-[var(--s-fill)] px-3.5 focus-within:border-black focus-within:bg-white">
        <span className="text-[14px]">KES</span>
        <input inputMode="numeric" placeholder="Any" value={draft[which]?.toLocaleString('en-KE') ?? ''}
          onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 9); set({ [which]: d ? Number(d) : undefined }); }}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-bold tabular-nums text-black !shadow-none !outline-none !ring-0 placeholder:font-normal placeholder:text-[var(--s-faint)]" />
      </span>
    </label>
  );

  return createPortal(
    <div className="social fixed inset-0 z-[80] flex items-end justify-center !bg-transparent lg:items-center" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/50" />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="rent-filters-title"
        className="relative flex max-h-[90dvh] w-full flex-col rounded-t-3xl bg-white outline-none lg:max-h-[min(760px,88dvh)] lg:max-w-[560px] lg:rounded-3xl">
        <header className="flex items-center justify-between px-5 pb-3 pt-5 lg:px-7">
          <h2 id="rent-filters-title" className="text-[20px]">Filters</h2>
          <button type="button" onClick={onClose} aria-label="Close filters" className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full hover:bg-[var(--s-fill)]"><X size={22} /></button>
        </header>
        <div data-lenis-prevent className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 pb-7 lg:px-7">
          {cities.length > 1 && group('City', cities.map((c) => chip(c, c, draft.city === c, () => set({ city: draft.city === c ? undefined : c, neighborhood: undefined }))))}
          {areas.length > 0 && group('Area', areas.slice(0, 24).map((a) => chip(a.name, <>{a.name} <span className="font-normal opacity-60">{a.count}</span></>, draft.neighborhood === a.name, () => set({ neighborhood: draft.neighborhood === a.name ? undefined : a.name }))))}
          <section>
            <h3 className="mb-3 text-[16px] font-bold">Rent per month</h3>
            <div className="flex flex-wrap gap-2">
              {BANDS.map(([min, max]) => {
                const on = draft.priceMin === min && draft.priceMax === max;
                return chip(rentLabel(min, max), rentLabel(min, max), on, () => set({ priceMin: on ? undefined : min, priceMax: on ? undefined : max }));
              })}
            </div>
            <div className="mt-4 flex gap-3">{money('priceMin', 'From')}{money('priceMax', 'To')}</div>
          </section>
          {group('Bedrooms', [0, 1, 2, 3, 4].map((b) => chip(String(b), b === 0 ? 'Studio' : b === 4 ? '4+' : String(b), draft.bedrooms === b, () => set({ bedrooms: draft.bedrooms === b ? undefined : b }))))}
          {group('Furnishing', (Object.keys(FURNISHING) as FurnishingType[]).map((f) => chip(f, FURNISHING[f], draft.furnishing === f, () => set({ furnishing: draft.furnishing === f ? undefined : f }))))}
          {group('Tour it from your phone', [
            chip('cinematic', 'Video tour', !!draft.showCinematicTour, () => set({ showCinematicTour: draft.showCinematicTour ? undefined : true })),
            chip('3d', '3D tour', !!draft.show3DTour, () => set({ show3DTour: draft.show3DTour ? undefined : true })),
          ])}
          {group('Show first', ([['newest', 'Newest'], ['price_asc', 'Lowest rent'], ['price_desc', 'Highest rent']] as const).map(([k, label]) => chip(k, label, (draft.sortBy ?? 'newest') === k, () => set({ sortBy: k }))))}
        </div>
        <footer className="flex items-center gap-3 border-t border-[var(--s-hair)] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4 lg:px-7">
          <button type="button" onClick={() => setDraft({ query: draft.query, sortBy: 'newest' })} disabled={!activeCount(draft)} className="h-12 cursor-pointer rounded-full px-4 text-[15.5px] font-bold hover:bg-[var(--s-fill)] disabled:cursor-default disabled:opacity-35">Clear all</button>
          <button type="button" onClick={() => onApply(ready)} disabled={n === 0}
            className="h-12 flex-1 cursor-pointer rounded-full bg-[var(--s-red)] text-[16px] font-bold text-white hover:bg-[var(--s-red-hover)] disabled:cursor-default disabled:bg-[var(--s-fill)] disabled:text-[var(--s-muted)]">
            <span aria-live="polite">{n === 0 ? 'No homes match' : `Show ${n} home${n === 1 ? '' : 's'}`}</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
