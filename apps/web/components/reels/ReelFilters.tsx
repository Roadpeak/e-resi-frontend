'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Check, ChevronDown, MapPin, Search, Wallet, X } from 'lucide-react';
import { ReelSearch } from './ReelSearch';
import { reelsApi } from '../../lib/api/reels';
import { cn } from '../../lib/utils';

export type Deal = 'SALE' | 'RENT';
export interface ReelFilterState { only?: Deal; areas: string[]; min?: number; max?: number; /** Things the reel must show: pool, gym… */ features?: string[] }

export const isFiltered = (f: ReelFilterState) => f.areas.length > 0 || f.min !== undefined || f.max !== undefined || !!f.features?.length;

const short = (n: number) =>
  n >= 1_000_000 ? `${Number((n / 1_000_000).toFixed(1))}M` : n >= 1_000 ? `${Number((n / 1_000).toFixed(0))}K` : String(n);

export function priceLabel(min?: number, max?: number) {
  if (min === undefined && max === undefined) return 'Price';
  if (min === undefined) return `Up to ${short(max!)}`;
  if (max === undefined) return `${short(min)}+`;
  return `${short(min)} – ${short(max)}`;
}

/** Usual budgets, in shillings: whole price to buy, per month to rent. */
const BANDS: Record<Deal, [number | undefined, number | undefined][]> = {
  SALE: [[undefined, 5e6], [5e6, 10e6], [10e6, 20e6], [20e6, 50e6], [50e6, undefined]],
  RENT: [[undefined, 50e3], [50e3, 100e3], [100e3, 200e3], [200e3, 400e3], [400e3, undefined]],
};

/** The Location and Price buttons over the video, and the panel they open. */
export function ReelFilters({ value, agentId, onChange, className }: {
  value: ReelFilterState; agentId?: string; onChange: (next: ReelFilterState) => void; className?: string;
}) {
  const [open, setOpen] = useState<'area' | 'price' | 'search' | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const show = (which: 'area' | 'price' | 'search') => (e: React.MouseEvent<HTMLElement>) => { opener.current = e.currentTarget; setOpen(which); };
  const close = () => { setOpen(null); opener.current?.focus(); };

  const pill = (on: boolean) => cn(
    'flex h-9 max-w-[33vw] min-[360px]:max-w-[37vw] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13.5px] min-[360px]:px-3.5 font-semibold transition-colors lg:max-w-[220px]',
    on ? 'bg-white text-black' : 'bg-black/45 text-white ring-1 ring-inset ring-white/25 hover:bg-black/65',
  );
  const priced = value.min !== undefined || value.max !== undefined;
  return (
    <>
      <div role="group" aria-label="Narrow down reels" className={cn('flex items-center gap-2', className)}>
        {/* Search in plain words. Features chosen there light it up instead of adding another pill. */}
        <button type="button" onClick={show('search')} aria-haspopup="dialog" aria-label={value.features?.length ? `Search reels, ${value.features.length} features chosen` : 'Search reels'}
          className={cn('relative flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full transition-colors lg:px-3.5',
            value.features?.length ? 'w-9 bg-white text-black lg:w-auto' : 'w-9 bg-black/45 text-white ring-1 ring-inset ring-white/25 hover:bg-black/65 lg:w-auto')}>
          <Search size={16} aria-hidden /><span className="hidden text-[13.5px] font-semibold lg:inline">Search</span>
          {!!value.features?.length && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f9ab00] px-1 text-[10px] font-bold text-black lg:static lg:ml-0.5">{value.features.length}</span>}
        </button>
        <button type="button" onClick={show('area')} aria-haspopup="dialog" className={pill(value.areas.length > 0)}>
          <MapPin size={15} className="shrink-0" aria-hidden />
          <span className="truncate">{value.areas.length === 0 ? 'Location' : value.areas.length === 1 ? value.areas[0] : `${value.areas.length} areas`}</span>
          <ChevronDown size={15} className="shrink-0 opacity-70" aria-hidden />
        </button>
        <button type="button" onClick={show('price')} aria-haspopup="dialog" className={pill(priced)}>
          <Wallet size={15} className="shrink-0" aria-hidden />
          <span className="truncate">{priceLabel(value.min, value.max)}</span>
          <ChevronDown size={15} className="shrink-0 opacity-70" aria-hidden />
        </button>
        {isFiltered(value) && (
          <button type="button" onClick={() => onChange({ only: value.only, areas: [] })} aria-label="Clear location and price"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-inset ring-white/25 hover:bg-black/65">
            <X size={16} />
          </button>
        )}
      </div>
      {open === 'search' && createPortal(<ReelSearch value={value} onClose={close} onApply={(next) => { close(); onChange(next); }} />, document.body)}
      {(open === 'area' || open === 'price') && createPortal(
        <Panel focus={open} value={value} agentId={agentId} onClose={close} onApply={(next) => { close(); onChange(next); }} />,
        document.body,
      )}
    </>
  );
}

function Panel({ focus, value, agentId, onClose, onApply }: {
  focus: 'area' | 'price'; value: ReelFilterState; agentId?: string; onClose: () => void; onApply: (next: ReelFilterState) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [search, setSearch] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const priceSection = useRef<HTMLElement>(null);
  useEffect(() => {
    box.current?.focus();
    if (focus === 'price') priceSection.current?.scrollIntoView({ block: 'start' });
  }, [focus]);

  const { data: options } = useQuery({ queryKey: ['reel-filters', agentId ?? ''], queryFn: () => reelsApi.filters(agentId), staleTime: 60_000 });
  const scope = options?.[draft.only ?? 'all'];
  // A range typed the wrong way round still means something.
  const flipped = draft.min !== undefined && draft.max !== undefined && draft.min > draft.max;
  const range = flipped ? { min: draft.max, max: draft.min } : { min: draft.min, max: draft.max };
  const query = { agentId, only: draft.only, areas: draft.areas.join('|') || undefined, minPrice: range.min, maxPrice: range.max };
  const { data: found, isFetching } = useQuery({
    queryKey: ['reel-filter-count', query], queryFn: () => reelsApi.feed({ ...query, limit: 1 }),
    placeholderData: keepPreviousData, staleTime: 60_000,
  });
  const n = found?.total;

  // Ticked areas stay listed even when the kind chosen has none, so they can be unticked.
  const areas = [
    ...draft.areas.filter((a) => !scope?.areas.some((x) => x.name === a)).map((name) => ({ name, count: 0 })),
    ...(scope?.areas ?? []),
  ];
  const listed = areas.filter((a) => a.name.toLowerCase().includes(search.trim().toLowerCase()));
  const toggle = (name: string) => setDraft((d) => ({ ...d, areas: d.areas.includes(name) ? d.areas.filter((a) => a !== name) : [...d.areas, name] }));
  // Prices to buy and to rent are worlds apart, so a range never carries over.
  const setDeal = (only?: Deal) => setDraft((d) => (d.only === only ? d : { only, areas: d.areas }));

  const chip = (on: boolean) => cn('flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors', on ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/[0.18]');
  const field = (which: 'min' | 'max', label: string, hint: string) => (
    <label className="min-w-0 flex-1 text-[13px] text-white/65">
      {label}
      <span className="mt-1.5 flex h-12 items-center gap-2 rounded-xl bg-white/10 px-3.5 focus-within:ring-2 focus-within:ring-white/60">
        <span className="text-[14px] text-white/55">KES</span>
        <input
          inputMode="numeric" placeholder={hint}
          value={draft[which]?.toLocaleString('en-KE') ?? ''}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '').slice(0, 11);
            setDraft((d) => ({ ...d, [which]: digits ? Number(digits) : undefined }));
          }}
          className="min-w-0 flex-1 bg-transparent focus-visible:!shadow-none focus-visible:!outline-none focus-visible:!ring-0 text-[16px] font-semibold tabular-nums text-white outline-none placeholder:font-normal placeholder:text-white/40"
        />
      </span>
    </label>
  );

  return (
    // Keys pressed here must not move or pause the reel behind.
    <div className="fixed inset-0 z-[80] flex items-end justify-center font-google text-white lg:items-center" onKeyDown={(e) => { e.nativeEvent.stopPropagation(); if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/55" />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="reel-filters-title"
        className="relative flex max-h-[86dvh] w-full flex-col rounded-t-2xl bg-[#1c1c1e] outline-none lg:max-h-[min(720px,86dvh)] lg:max-w-[520px] lg:rounded-2xl">
        <header className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 id="reel-filters-title" className="text-[18px] font-bold">Narrow down reels</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"><X size={20} /></button>
        </header>

        <div data-lenis-prevent className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 pb-5 pt-1">
          <div role="group" aria-label="Kind of home" className="flex gap-2">
            {([[undefined, 'All'], ['SALE', 'For sale'], ['RENT', 'To rent']] as const).map(([key, label]) => (
              <button key={label} type="button" aria-pressed={draft.only === key} onClick={() => setDeal(key)} className={cn(chip(draft.only === key), 'flex-1 justify-center')}>{label}</button>
            ))}
          </div>

          <section>
            <h3 className="text-[15.5px] font-bold">Location</h3>
            {areas.length > 10 && (
              <label className="mt-3 flex h-11 items-center gap-2.5 rounded-full bg-white/10 px-4 focus-within:ring-2 focus-within:ring-white/60">
                <Search size={17} className="text-white/55" aria-hidden />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find an area" aria-label="Find an area" className="min-w-0 flex-1 bg-transparent focus-visible:!shadow-none focus-visible:!outline-none focus-visible:!ring-0 text-[16px] outline-none placeholder:text-white/45" />
              </label>
            )}
            {listed.length === 0 ? (
              <p className="mt-2 text-[14px] text-white/60">{!options ? 'Loading…' : areas.length ? 'No area by that name has reels.' : 'No areas to choose from yet.'}</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {listed.map((a) => {
                  const on = draft.areas.includes(a.name);
                  return (
                    <button key={a.name} type="button" aria-pressed={on} onClick={() => toggle(a.name)} className={chip(on)}>
                      {on && <Check size={15} strokeWidth={3} aria-hidden />}{a.name}<span className="font-normal tabular-nums opacity-60">{a.count}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section ref={priceSection}>
            <h3 className="text-[15.5px] font-bold">{draft.only === 'RENT' ? 'Rent per month' : 'Price'}</h3>
            {!draft.only ? (
              <p className="mt-2 text-[14px] text-white/60">Choose For sale or To rent above to set a price.</p>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  {BANDS[draft.only].map(([min, max]) => {
                    const on = draft.min === min && draft.max === max;
                    return (
                      <button key={priceLabel(min, max)} type="button" aria-pressed={on} onClick={() => setDraft((d) => ({ ...d, min: on ? undefined : min, max: on ? undefined : max }))} className={chip(on)}>
                        {priceLabel(min, max)}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex gap-3">{field('min', 'From', 'Any')}{field('max', 'To', 'Any')}</div>
                <p className="mt-2.5 text-[13px] text-white/55">Homes priced in dollars are compared at today’s rate. Reels without a price are left out.</p>
              </>
            )}
          </section>
        </div>

        <footer className="flex items-center gap-3 border-t border-white/10 px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3.5">
          <button type="button" onClick={() => setDraft({ only: draft.only, areas: [] })} disabled={!isFiltered(draft)} className="h-12 cursor-pointer rounded-full px-4 text-[15px] font-semibold text-white hover:bg-white/10 disabled:cursor-default disabled:opacity-40">Clear</button>
          <button type="button" onClick={() => onApply({ only: draft.only, areas: draft.areas, ...range, features: draft.features })} disabled={n === 0 && !isFetching}
            className="h-12 flex-1 cursor-pointer rounded-full bg-[#f9ab00] text-[15.5px] font-bold text-[#18181b] hover:bg-[#ffbf2e] disabled:cursor-default disabled:bg-white/15 disabled:text-white/60">
            <span aria-live="polite">{n === undefined ? 'Show reels' : n === 0 ? 'No reels match' : `Show ${n} reel${n === 1 ? '' : 's'}`}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
