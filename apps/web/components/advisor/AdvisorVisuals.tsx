'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BadgeCheck, Car, Check, ChevronDown, Home, Sparkles } from 'lucide-react';
import type { AdvisorFactor, AdvisorStage, AdvisorView } from '../../lib/api/advisor';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from './AdvisorOrb';

// ─── Thinking ────────────────────────────────────────────────────────────────

const STEPS: Record<AdvisorStage, string[]> = {
  journey: ['Reading your brief', 'Mapping commutes', 'Scoring every neighbourhood on ten factors', 'Checking live homes in your budget', 'Finding the right agent'],
  area: ['Opening the area profile', 'Weighing security, roads and amenities', 'Counting live homes'],
  partner: ['Checking verification', 'Comparing experience and reviews', 'Matching listings to your area'],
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
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#8fb0f7]">{stage === 'journey' ? 'Smart journey' : stage === 'area' ? 'Neighbourhood' : 'Matching'}</p>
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

export function AdvisorViewCard({ view, hrefOf }: { view: AdvisorView; hrefOf: (ref: string) => string | undefined }) {
  return view.kind === 'journey' ? <JourneyView v={view} hrefOf={hrefOf} /> : <AreaView v={view} />;
}
