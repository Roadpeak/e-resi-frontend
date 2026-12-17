'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { BadgeCheck, Box, Car, Clapperboard as ReelIcon, Check, ChevronDown, ChevronLeft, ChevronRight, Clapperboard, Home, Images, Play, Sparkles, X } from 'lucide-react';
import type { AdvisorFactor, AdvisorStage, AdvisorView } from '../../lib/api/advisor';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from './AdvisorOrb';

// ─── Thinking ────────────────────────────────────────────────────────────────

const STEPS: Record<AdvisorStage, string[]> = {
  journey: ['Reading your brief', 'Mapping commutes', 'Scoring every neighbourhood on ten factors', 'Checking live homes in your budget', 'Finding the right agent'],
  area: ['Opening the area profile', 'Weighing security, roads and amenities', 'Counting live homes'],
  partner: ['Checking verification', 'Comparing experience and reviews', 'Matching listings to your area'],
  listing: ['Finding the residence', 'Gathering photos and reels', 'Reading units, prices and features'],
};

/**
 * What the advisor shows while it works: its face, and for the bigger jobs
 * the steps it is taking, ticking off one by one over a field of moving bars.
 */
export function AdvisorThinking({ status, stage }: { status: string | null; stage: AdvisorStage | null }) {
  const steps = stage ? STEPS[stage] : null;
  const [at, setAt] = useState(0);
  useEffect(() => {
    setAt(0);
    if (!steps) return;
    const t = setInterval(() => setAt((i) => Math.min(i + 1, steps.length - 1)), 650);
    return () => clearInterval(t);
  }, [steps]);

  if (!steps) {
    return (
      <div className="flex items-center gap-3">
        <AdvisorOrb size={34} thinking />
        <p className="advisor-shimmer text-[14px] font-semibold">{status ?? 'Thinking…'}</p>
      </div>
    );
  }
  return (
    <div className="advisor-panel advisor-rise relative overflow-hidden rounded-[22px] p-4 text-white">
      <div aria-hidden className="advisor-scan absolute inset-x-0 top-0 h-full" />
      <div className="relative flex items-center gap-3">
        <AdvisorOrb size={42} thinking />
        <div className="min-w-0">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8fb0f7]">{stage === 'journey' ? 'Smart journey' : stage === 'area' ? 'Neighbourhood' : stage === 'listing' ? 'Residence' : 'Matching'}</p>
          <p className="advisor-shimmer-light truncate text-[15px] font-semibold">{status ?? steps[at]}</p>
        </div>
      </div>
      <ol className="relative mt-4 space-y-2">
        {steps.map((s, i) => (
          <li key={s} className={cn('flex items-center gap-2.5 text-[13.5px] transition-opacity duration-300', i > at ? 'opacity-35' : 'opacity-100')}>
            <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-300',
              i < at ? 'border-[#4ade80] bg-[#4ade80] text-[#0b1220]' : i === at ? 'border-[#8fb0f7]' : 'border-white/25')}>
              {i < at ? <Check size={12} strokeWidth={3.4} /> : i === at ? <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#8fb0f7]" /> : null}
            </span>
            {s}
          </li>
        ))}
      </ol>
      <div aria-hidden className="relative mt-4 flex h-8 items-end gap-[3px]">
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} className="advisor-eq flex-1 rounded-sm bg-gradient-to-t from-[#3f72e8] to-[#8fb0f7]" style={{ animationDelay: `${(i * 97) % 900}ms` }} />
        ))}
      </div>
    </div>
  );
}

// ─── Pieces ──────────────────────────────────────────────────────────────────

/** A ring that fills to the fit percentage. */
function FitRing({ value, size = 58 }: { value: number; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  const hue = value >= 85 ? '#4ade80' : value >= 70 ? '#8fb0f7' : '#fbbf24';
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={5} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={hue} strokeWidth={5} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} className="advisor-ring" style={{ ['--ring-from' as string]: `${c}` }} />
      </svg>
      <span className="absolute text-[14px] font-extrabold tabular-nums">{value}<span className="text-[10px] font-bold">%</span></span>
    </span>
  );
}

function Bars({ factors, scores, delay = 0 }: { factors: { key: AdvisorFactor; label: string }[]; scores: Partial<Record<AdvisorFactor, number>>; delay?: number }) {
  return (
    <div className="grid gap-x-5 gap-y-2 sm:grid-cols-2">
      {factors.filter((f) => scores[f.key] !== undefined).map((f, i) => (
        <div key={f.key} className="min-w-0">
          <div className="flex justify-between text-[12px] text-white/70"><span className="truncate">{f.label}</span><span className="tabular-nums">{scores[f.key]!.toFixed(1).replace('.0', '')}/5</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="advisor-bar h-full rounded-full bg-gradient-to-r from-[#3f72e8] to-[#8fb0f7]"
              style={{ width: `${(scores[f.key]! / 5) * 100}%`, animationDelay: `${delay + i * 60}ms` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ─── Smart journey ───────────────────────────────────────────────────────────

function JourneyView({ v, hrefOf }: { v: Extract<AdvisorView, { kind: 'journey' }>; hrefOf: (ref: string) => string | undefined }) {
  const [open, setOpen] = useState(0);
  const b = v.brief;
  const chips = [b.work && `Works in ${b.work}`, b.deal && (b.deal === 'rent' ? 'Renting' : 'Buying'), b.budget && `Up to ${b.budget}`,
    b.bedrooms !== null && b.bedrooms !== undefined && (b.bedrooms ? `${b.bedrooms}+ bedrooms` : 'Studio'), b.household && sentence(b.household), ...b.priorities].filter(Boolean) as string[];
  return (
    <div className="advisor-panel advisor-rise mt-3 overflow-hidden rounded-[24px] p-4 text-white sm:p-5">
      <div className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8fb0f7]"><Sparkles size={14} /> Your best fits</div>
      {!!chips.length && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {chips.map((c) => <span key={c} className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[12px] font-semibold">{c}</span>)}
        </div>
      )}
      <div className="mt-4 space-y-2.5">
        {v.areas.map((a, i) => (
          <div key={a.name} className="advisor-rise rounded-[18px] border border-white/10 bg-white/[0.04]" style={{ animationDelay: `${120 + i * 120}ms` }}>
            <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i} className="flex w-full cursor-pointer items-center gap-3 p-3 text-left">
              <FitRing value={a.fit} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2"><span className="text-[11px] font-bold text-white/45">#{i + 1}</span><span className="truncate text-[17px] font-extrabold">{a.name}</span></span>
                {a.commute && <span className="mt-0.5 flex items-center gap-1 text-[12.5px] text-white/70"><Car size={13} /> {a.commute.replace(' at rush hour', '')}</span>}
                <span className="mt-0.5 flex items-center gap-1 text-[12.5px] text-white/70"><Home size={13} /> {a.homes ? `${a.homes} in budget on e-resi${a.from ? ` · from ${a.from}` : ''}` : 'No live homes in budget yet'}</span>
              </span>
              <ChevronDown size={18} className={cn('shrink-0 text-white/50 transition-transform', open === i && 'rotate-180')} />
            </button>
            {open === i && (
              <div className="border-t border-white/10 px-3 pb-3.5 pt-3">
                <p className="text-[13px] leading-5 text-white/80">{a.summary}</p>
                {!!a.why.length && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {a.why.map((w) => <span key={w} className="rounded-full bg-[#3f72e8]/25 px-2.5 py-1 text-[11.5px] font-semibold text-[#cfe0ff]">{sentence(w)}</span>)}
                  </div>
                )}
                <div className="mt-3.5"><Bars factors={v.factors} scores={a.scores} /></div>
                {!!a.refs.length && (
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {a.refs.map((r) => { const h = hrefOf(r); return h ? <Link key={r} href={h} className="rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#0b1220] hover:bg-white/90">See home ›</Link> : null; })}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      {v.partner && (
        <div className="advisor-rise mt-3 flex items-center gap-3 rounded-[18px] bg-gradient-to-r from-[#3f72e8]/35 to-transparent p-3" style={{ animationDelay: `${180 + v.areas.length * 120}ms` }}>
          <AdvisorOrb size={34} />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8fb0f7]">Best {v.partner.kind} to help{v.partner.area ? ` in ${v.partner.area}` : ''}</p>
            <p className="flex items-center gap-1 truncate text-[15px] font-extrabold">{v.partner.title}{v.partner.verified && <BadgeCheck size={16} className="shrink-0 fill-[#20d5ec] text-[#0b1220]" aria-label="Verified" />}</p>
            <p className="truncate text-[12px] text-white/70">{v.partner.reasons.slice(0, 3).join(' · ')}</p>
          </div>
          {hrefOf(v.partner.ref) && <Link href={hrefOf(v.partner.ref)!} className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#0b1220]">Profile</Link>}
        </div>
      )}
      <Link href="/reels" className="advisor-rise mt-3 flex items-center justify-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-[13.5px] font-bold text-white hover:bg-white/15" style={{ animationDelay: `${260 + v.areas.length * 120}ms` }}>
        <ReelIcon size={15} /> Watch reels from these areas
      </Link>
      <p className="mt-3 text-[11px] leading-4 text-white/45">Area scores are e-resi’s general guide; commutes are rough rush-hour estimates; homes are live on e-resi.</p>
    </div>
  );
}

// ─── Area profile ────────────────────────────────────────────────────────────

/** A radar of the area's scores, drawn in from the centre. */
function Radar({ factors, scores }: { factors: { key: AdvisorFactor; label: string }[]; scores: Partial<Record<AdvisorFactor, number>> }) {
  const S = 220; const c = S / 2; const R = 78;
  const pts = factors.map((f, i) => {
    const a = (Math.PI * 2 * i) / factors.length - Math.PI / 2;
    return { f, a, x: (r: number) => c + Math.cos(a) * r, y: (r: number) => c + Math.sin(a) * r };
  });
  const poly = (r: (p: (typeof pts)[number]) => number) => pts.map((p) => `${p.x(r(p))},${p.y(r(p))}`).join(' ');
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto block w-full max-w-[260px]" role="img" aria-label={factors.map((f) => `${f.label} ${scores[f.key]} of 5`).join(', ')}>
      {[1, 2, 3, 4, 5].map((k) => <polygon key={k} points={poly(() => (R * k) / 5)} fill="none" stroke="rgba(255,255,255,0.1)" />)}
      {pts.map((p) => <line key={p.f.key} x1={c} y1={c} x2={p.x(R)} y2={p.y(R)} stroke="rgba(255,255,255,0.08)" />)}
      <g className="advisor-radar" style={{ transformOrigin: `${c}px ${c}px` }}>
        <polygon points={poly((p) => (R * (scores[p.f.key] ?? 0)) / 5)} fill="rgba(63,114,232,0.35)" stroke="#8fb0f7" strokeWidth={2} strokeLinejoin="round" />
        {pts.map((p) => <circle key={p.f.key} cx={p.x((R * (scores[p.f.key] ?? 0)) / 5)} cy={p.y((R * (scores[p.f.key] ?? 0)) / 5)} r={3} fill="#cfe0ff" />)}
      </g>
      {pts.map((p) => (
        <text key={p.f.key} x={p.x(R + 18)} y={p.y(R + 18)} fill="rgba(255,255,255,0.75)" fontSize={9.5} fontWeight={600} textAnchor="middle" dominantBaseline="middle">
          {p.f.label.replace('Roads and lighting', 'Roads').replace('Green and quiet', 'Quiet').replace('House quality', 'Quality')}
        </text>
      ))}
    </svg>
  );
}

function AreaView({ v }: { v: Extract<AdvisorView, { kind: 'area' }> }) {
  return (
    <div className="advisor-panel advisor-rise mt-3 overflow-hidden rounded-[24px] p-4 text-white sm:p-5">
      <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8fb0f7]">Neighbourhood</p>
      <p className="mt-1 text-[22px] font-extrabold leading-7">{v.name}</p>
      <div className="mt-2 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Radar factors={v.factors} scores={v.scores} />
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/[0.06] p-3"><p className="text-[22px] font-extrabold tabular-nums">{v.live.sale}</p><p className="text-[12px] text-white/65">for sale{v.live.saleFrom ? ` · from ${v.live.saleFrom}` : ''}</p></div>
          <div className="rounded-2xl bg-white/[0.06] p-3"><p className="text-[22px] font-extrabold tabular-nums">{v.live.rent}</p><p className="text-[12px] text-white/65">to rent{v.live.rentFrom ? ` · from ${v.live.rentFrom}` : ''}</p></div>
          <div className="col-span-2 rounded-2xl bg-white/[0.06] p-3 text-[12.5px] leading-5 text-white/80"><span className="font-bold text-white">Weather.</span> {v.climate}</div>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <p className="rounded-2xl bg-[#4ade80]/12 p-3 text-[12.5px] leading-5 text-white/85"><span className="font-bold text-[#86efac]">Best for.</span> {v.bestFor}</p>
        <p className="rounded-2xl bg-[#fbbf24]/12 p-3 text-[12.5px] leading-5 text-white/85"><span className="font-bold text-[#fcd34d]">Watch out for.</span> {v.watch}</p>
      </div>
      <p className="mt-3 text-[11px] text-white/45">Scores are e-resi’s general guide, not official statistics.</p>
    </div>
  );
}

// ─── A residence: photos and reels to preview ────────────────────────────────

const same = (url: string) => { try { const u = new URL(url, 'https://e-resi.com'); return /(^|\.)e-resi\.com$/.test(u.hostname) || u.hostname === 'localhost' ? `${u.pathname}${u.search}` : url; } catch { return url; } };

/** Full-screen preview over everything: photos with arrows and keys, or a reel playing. */
function Lightbox({ items, start, onClose }: { items: { kind: 'photo' | 'reel'; src: string; poster?: string | null; caption?: string | null; begin?: number | null; open?: string }[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const go = useCallback((d: number) => setI((x) => (x + d + items.length) % items.length), [items.length]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
    window.addEventListener('keydown', key);
    const o = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = o; };
  }, [go, onClose]);
  const it = items[i];
  let touchX = 0;
  return createPortal(
    <div role="dialog" aria-modal aria-label="Preview" className="fixed inset-0 z-[300] flex items-center justify-center bg-black/92 backdrop-blur-sm" onClick={onClose}
      onTouchStart={(e) => { touchX = e.touches[0].clientX; }} onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touchX; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1); }}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute right-4 top-4 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/20"><X size={22} /></button>
      <p className="absolute left-5 top-6 text-[13px] font-semibold text-white/70">{i + 1} / {items.length}</p>
      <div className="advisor-rise relative flex max-h-[86vh] max-w-[92vw] items-center justify-center" onClick={(e) => e.stopPropagation()}>
        {it.kind === 'photo'
          // eslint-disable-next-line @next/next/no-img-element
          ? <img key={it.src} src={it.src} alt="" className="max-h-[86vh] max-w-[92vw] rounded-2xl object-contain" />
          : (
            <div className="flex flex-col items-center gap-3">
              <video key={it.src} src={it.src} poster={it.poster ?? undefined} autoPlay controls playsInline className="max-h-[78vh] w-auto max-w-[92vw] rounded-2xl bg-black"
                onLoadedMetadata={(e) => { if (it.begin) e.currentTarget.currentTime = it.begin; }} />
              <div className="flex items-center gap-3">
                {it.caption && <p className="max-w-[60vw] truncate text-[13.5px] text-white/80">{it.caption}</p>}
                {it.open && <Link href={it.open} className="rounded-full bg-white px-3.5 py-1.5 text-[13px] font-bold text-black">Open in reels</Link>}
              </div>
            </div>
          )}
      </div>
      {items.length > 1 && (
        <>
          <button type="button" aria-label="Previous" onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/20"><ChevronLeft size={24} /></button>
          <button type="button" aria-label="Next" onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white hover:bg-white/20"><ChevronRight size={24} /></button>
        </>
      )}
    </div>,
    document.body,
  );
}

function ListingView({ v }: { v: Extract<AdvisorView, { kind: 'listing' }> }) {
  const [open, setOpen] = useState<{ list: 'photos' | 'reels'; at: number } | null>(null);
  const photos = v.images.map((m) => ({ kind: 'photo' as const, src: m.url }));
  const reels = v.reels.map((r) => ({ kind: 'reel' as const, src: r.video, poster: r.poster, caption: r.caption, begin: r.start, open: `/reels?start=${r.id}` }));
  const shown = v.images.slice(0, 5);
  const more = v.images.length - shown.length;
  return (
    <div className="advisor-rise mt-3 overflow-hidden rounded-[24px] border border-[var(--s-line)] bg-white">
      {!!shown.length && (
        <div className={cn('grid gap-1', shown.length === 1 ? 'grid-cols-1' : 'grid-cols-4 grid-rows-2')} style={{ height: shown.length === 1 ? 240 : 260 }}>
          {shown.map((m, i) => (
            <button key={m.url} type="button" onClick={() => setOpen({ list: 'photos', at: i })} aria-label={`Preview photo ${i + 1}`}
              className={cn('group relative cursor-zoom-in overflow-hidden bg-[var(--s-fill)]', shown.length > 1 && i === 0 && 'col-span-2 row-span-2', shown.length > 1 && i > 0 && shown.length < 5 && i === shown.length - 1 && 'col-span-2')}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.thumb ?? m.url} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
              {i === shown.length - 1 && more > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-[15px] font-bold text-white">+{more} more</span>}
            </button>
          ))}
        </div>
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[18px] font-extrabold text-black">{v.name}</p>
            <p className="truncate text-[13.5px] text-[var(--s-muted)]">{[v.area, v.by && `by ${v.by}`].filter(Boolean).join(' · ')}</p>
          </div>
          {v.price && <p className="shrink-0 rounded-full bg-[var(--s-fill)] px-3 py-1.5 text-[13px] font-bold text-black">{v.price}</p>}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {v.stage && v.stage.length < 20 && <span className="rounded-full bg-[#eef3ff] px-2.5 py-1 text-[12px] font-semibold text-[#2c5bc9]">{v.stage === 'off-plan' ? 'Off-plan' : 'Ready'}{v.completion ? ` · ${v.completion}` : ''}</span>}
          {v.tours.map((t) => <span key={t} className="flex items-center gap-1 rounded-full bg-[#f2f2f2] px-2.5 py-1 text-[12px] font-semibold text-black"><Box size={12} /> {t}</span>)}
          {!!v.images.length && <button type="button" onClick={() => setOpen({ list: 'photos', at: 0 })} className="flex cursor-pointer items-center gap-1 rounded-full bg-[#f2f2f2] px-2.5 py-1 text-[12px] font-semibold text-black hover:bg-[#e9e9ea]"><Images size={12} /> {v.images.length} photos</button>}
        </div>
        {!!v.units.length && (
          <div className="mt-3 divide-y divide-[var(--s-hair)] rounded-2xl bg-[var(--s-tile)] px-3">
            {v.units.map((u) => <div key={u.name} className="flex justify-between gap-3 py-2 text-[13.5px]"><span className="truncate text-black">{u.name}</span><span className="shrink-0 font-semibold text-black">{u.price ?? '–'}</span></div>)}
          </div>
        )}
        {!!v.reels.length && (
          <>
            <p className="mt-4 flex items-center gap-1.5 text-[13px] font-bold text-black"><Clapperboard size={15} /> Reels</p>
            <div className="scrollbar-hide -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
              {v.reels.map((r, i) => (
                <button key={r.id} type="button" onClick={() => setOpen({ list: 'reels', at: i })} aria-label={`Play reel ${i + 1}`}
                  className="group relative h-[168px] w-[96px] shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-black">
                  {r.poster
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={r.poster} alt="" loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.06]" />
                    : <video src={`${r.video}#t=${(r.start ?? 0) + 0.5}`} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
                  <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm"><Play size={18} className="ml-0.5 fill-current" /></span></span>
                </button>
              ))}
            </div>
          </>
        )}
        <Link href={same(v.url)} className="mt-4 flex items-center justify-center rounded-full bg-black px-4 py-2.5 text-[14px] font-bold text-white hover:bg-black/85">
          {v.tours.length ? 'Take the tour and book a viewing' : v.rent ? 'See the rental and book a viewing' : 'See the residence and book a viewing'}
        </Link>
      </div>
      {open && <Lightbox items={open.list === 'photos' ? photos : reels} start={open.at} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ─── Side by side ────────────────────────────────────────────────────────────

function CompareView({ v }: { v: Extract<AdvisorView, { kind: 'compare' }> }) {
  const rows: { label: string; cell: (i: (typeof v.items)[number]) => React.ReactNode }[] = [
    { label: 'Price', cell: (i) => <span className="font-bold text-black">{i.price ?? '–'}</span> },
    { label: 'Where', cell: (i) => i.area?.split(',')[0] ?? '–' },
    { label: 'Bedrooms', cell: (i) => i.bedrooms ?? '–' },
    { label: 'Stage', cell: (i) => i.stage ?? '–' },
    { label: 'Tours', cell: (i) => (i.tours.length ? i.tours.join(', ') : '–') },
    { label: 'Features', cell: (i) => (i.features ? `${i.features} listed` : '–') },
    { label: 'Verified', cell: (i) => (i.verified === null ? '–' : i.verified ? <BadgeCheck size={16} className="fill-[#20d5ec] text-white" aria-label="Verified" /> : 'Not yet') },
    ...v.factors.map((f) => ({
      label: f.label,
      cell: (i: (typeof v.items)[number]) => (i.scores[f.key] === undefined ? '–' : (
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-12 overflow-hidden rounded-full bg-black/10"><span className="advisor-bar block h-full rounded-full bg-[#3f72e8]" style={{ width: `${(i.scores[f.key]! / 5) * 100}%` }} /></span><span className="tabular-nums">{i.scores[f.key]}</span></span>
      )),
    })),
  ];
  return (
    <div className="advisor-rise mt-3 overflow-hidden rounded-[22px] border border-[var(--s-line)] bg-white">
      <div className="scrollbar-hide overflow-x-auto" data-lenis-prevent>
        <table className="w-full min-w-[420px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="sticky left-0 z-[1] w-[96px] bg-white" />
              {v.items.map((i) => (
                <th key={i.ref} className="p-2 text-left align-top font-normal">
                  <Link href={same(i.url)} className="block">
                    <span className="block h-[70px] w-full min-w-[110px] overflow-hidden rounded-xl bg-[var(--s-fill)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                    </span>
                    <span className="mt-1.5 line-clamp-2 text-[13px] font-bold leading-4 text-black">{i.name}</span>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-[var(--s-hair)]">
                <th scope="row" className="sticky left-0 z-[1] bg-white px-3 py-2 text-left text-[12px] font-semibold text-[var(--s-muted)]">{r.label}</th>
                {v.items.map((i) => <td key={i.ref} className="px-2 py-2 text-[#2b2c31]">{r.cell(i)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdvisorViewCard({ view, hrefOf }: { view: AdvisorView; hrefOf: (ref: string) => string | undefined }) {
  return view.kind === 'journey' ? <JourneyView v={view} hrefOf={hrefOf} />
    : view.kind === 'listing' ? <ListingView v={view} />
      : view.kind === 'compare' ? <CompareView v={view} /> : <AreaView v={view} />;
}
