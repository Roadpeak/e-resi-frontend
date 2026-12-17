'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Compass, Loader2, Search, X } from 'lucide-react';
import { advisorApi } from '../../lib/api/advisor';
import { REEL_TAGS } from '../../lib/api/reels';
import { cn } from '../../lib/utils';
import { priceLabel, type ReelFilterState } from './ReelFilters';

const EXAMPLES = ['2 bed in Kilimani under 15M with a pool', 'Furnished rentals in Westlands below 120K', 'Homes with a city view and a gym'];
/** The features most people look for first; the rest sit behind "More". */
const FIRST = ['pool', 'gym', 'view', 'balcony', 'garden', 'furnished', 'security', 'parking'];

type Parsed = Awaited<ReturnType<typeof advisorApi.parse>>;

/**
 * Search reels in plain words. What's typed is read into filters (buy or
 * rent, areas, budget, features) as you go, shown back as chips, and applied
 * in one tap. Same dark sheet as the location and price panel.
 */
export function ReelSearch({ value, onClose, onApply }: { value: ReelFilterState; onClose: () => void; onApply: (next: ReelFilterState) => void }) {
  const [q, setQ] = useState('');
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [busy, setBusy] = useState(false);
  const [features, setFeatures] = useState<string[]>(value.features ?? []);
  const [more, setMore] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);

  // Read the words a moment after typing stops.
  useEffect(() => {
    const text = q.trim();
    if (text.length < 3) { setParsed(null); return; }
    setBusy(true);
    const t = setTimeout(() => {
      advisorApi.parse(text).then((p) => {
        setParsed(p);
        if (p.features.length) setFeatures((f) => [...new Set([...f, ...p.features])]);
      }).catch(() => setParsed(null)).finally(() => setBusy(false));
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const next: ReelFilterState = parsed
    ? {
      only: parsed.deal === 'rent' ? 'RENT' : parsed.deal === 'buy' ? 'SALE' : value.only,
      areas: parsed.areas.length ? parsed.areas : value.areas,
      min: parsed.min ?? undefined, max: parsed.max ?? undefined, features,
    }
    : { ...value, features };
  const chips = parsed ? [
    parsed.deal && (parsed.deal === 'rent' ? 'To rent' : 'For sale'),
    ...parsed.areas,
    (parsed.min !== null || parsed.max !== null) && priceLabel(parsed.min ?? undefined, parsed.max ?? undefined),
    parsed.bedrooms !== null && (parsed.bedrooms ? `${parsed.bedrooms}+ bedrooms` : 'Studio'),
  ].filter(Boolean) as string[] : [];
  const toggle = (t: string) => setFeatures((f) => (f.includes(t) ? f.filter((x) => x !== t) : [...f, t]));
  const shown = more ? Object.keys(REEL_TAGS) : FIRST;
  const chip = (on: boolean) => cn('flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors', on ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/[0.18]');

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center font-google text-white lg:items-center" onKeyDown={(e) => { e.nativeEvent.stopPropagation(); if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/55" />
      <div role="dialog" aria-modal="true" aria-labelledby="reel-search-title"
        className="relative flex max-h-[90dvh] w-full flex-col rounded-t-2xl bg-[#1c1c1e] lg:max-h-[min(720px,86dvh)] lg:max-w-[560px] lg:rounded-2xl">
        <header className="flex items-center justify-between px-5 pb-1 pt-4">
          <h2 id="reel-search-title" className="text-[18px] font-bold">Search reels</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-white/10"><X size={19} /></button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 pb-5 pt-3" data-lenis-prevent>
          <form onSubmit={(e) => { e.preventDefault(); onApply(next); }}>
            <label className="flex h-13 items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 focus-within:ring-2 focus-within:ring-white/60">
              {busy ? <Loader2 size={19} className="shrink-0 animate-spin text-white/60" /> : <Search size={19} className="shrink-0 text-white/60" aria-hidden />}
              <input ref={input} value={q} onChange={(e) => setQ(e.target.value.slice(0, 200))} placeholder="Describe the home you want" aria-label="Describe the home you want"
                enterKeyHint="search" className="min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-white/45 focus-visible:!shadow-none focus-visible:!outline-none focus-visible:!ring-0" />
              {q && <button type="button" onClick={() => setQ('')} aria-label="Clear" className="cursor-pointer text-white/60 hover:text-white"><X size={17} /></button>}
            </label>
          </form>

          {chips.length ? (
            <div aria-live="polite">
              <p className="text-[13px] text-white/55">Looking for</p>
              <div className="mt-2 flex flex-wrap gap-2">{chips.map((c) => <span key={c} className="rounded-full bg-[#f9ab00]/15 px-3 py-1.5 text-[13.5px] font-semibold text-[#ffd27a]">{c}</span>)}</div>
            </div>
          ) : !q && (
            <div>
              <p className="text-[13px] text-white/55">Try</p>
              <div className="mt-2 space-y-1.5">
                {EXAMPLES.map((x) => (
                  <button key={x} type="button" onClick={() => setQ(x)} className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 py-2 text-left text-[14.5px] text-white/85 hover:bg-white/[0.07]">
                    <Search size={15} className="shrink-0 text-white/40" /> {x}
                  </button>
                ))}
              </div>
            </div>
          )}

          <section>
            <h3 className="text-[15.5px] font-bold">Must show</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {shown.map((t) => (
                <button key={t} type="button" aria-pressed={features.includes(t)} onClick={() => toggle(t)} className={chip(features.includes(t))}>
                  {features.includes(t) && <Check size={15} strokeWidth={3} aria-hidden />}{REEL_TAGS[t]}
                </button>
              ))}
              {!more && <button type="button" onClick={() => setMore(true)} className="min-h-10 cursor-pointer rounded-full px-3 text-[14px] font-semibold text-white/70 underline-offset-4 hover:underline">More</button>}
            </div>
          </section>

          <Link href={`/advisor?q=${encodeURIComponent(q.trim() ? `Help me choose where to live: ${q.trim()}` : 'Help me choose where to live')}`}
            className="flex items-center gap-3 rounded-2xl bg-white/[0.06] p-4 hover:bg-white/10">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10"><Compass size={19} /></span>
            <span className="min-w-0">
              <span className="block text-[14.5px] font-semibold">Not sure where to look?</span>
              <span className="block text-[13px] text-white/60">The advisor picks the best areas for your work, budget and life, then tunes your reels.</span>
            </span>
          </Link>
        </div>

        <footer className="flex items-center gap-3 border-t border-white/10 px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3.5">
          <button type="button" onClick={() => { setQ(''); setParsed(null); setFeatures([]); }} className="h-12 cursor-pointer rounded-full px-4 text-[15px] font-semibold text-white hover:bg-white/10">Clear</button>
          <button type="button" onClick={() => onApply(next)} className="h-12 flex-1 cursor-pointer rounded-full bg-[#f9ab00] text-[15.5px] font-bold text-[#18181b] hover:bg-[#ffbf2e]">Show reels</button>
        </footer>
      </div>
    </div>
  );
}
