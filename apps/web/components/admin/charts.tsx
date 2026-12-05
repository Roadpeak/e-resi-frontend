'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

/**
 * Charts for the admin console. Thin marks, quiet grid, a hover read-out on
 * every chart, and a legend whenever there is more than one series. Colours
 * come from studio.css (--c1..--c4), stepped for light and dark.
 */

export const SERIES = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : `${Math.round(n)}`);
const niceMax = (m: number) => {
  if (m <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(m / 4));
  return ([1, 2, 2.5, 5, 10].map((x) => x * step).find((u) => u * 4 >= m) ?? step * 10) * 4;
};
/** A day ("5 Dec"), or an hour when the point carries a time ("14:00"). */
const dayLabel = (iso: string, long = false) => {
  if (iso.includes('T')) {
    const d = new Date(iso);
    const t = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return long ? `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}, ${t}` : t;
  }
  return new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });
};

export interface Series { key: string; label: string; values: number[]; format?: (n: number) => string }

/** Several numbers by day on one scale. Point, touch or use the arrow keys to read a day. */
export function TrendChart({ dates, series, height = 220, area = true, label }: { dates: string[]; series: Series[]; height?: number; area?: boolean; label: string }) {
  const [box, w] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const pad = { t: 10, r: 8, b: 26, l: 40 };
  const H = height;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const n = dates.length;
  const iw = Math.max(1, w - pad.l - pad.r);
  const ih = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / max) * ih;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => max * f);
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 80))));
  const fmt = series[0]?.format ?? ((v: number) => v.toLocaleString());

  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || n === 0) return;
    const i = Math.round(((clientX - r.left - pad.l) / iw) * (n - 1));
    setAt(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-[var(--s-muted)]">
          {series.map((s, i) => <li key={s.key} className="flex items-center gap-1.5"><span className="h-[3px] w-4 rounded-full" style={{ background: SERIES[i] }} />{s.label}</li>)}
        </ul>
      )}
      <div ref={box} className="relative select-none outline-none" style={{ height: H }} tabIndex={0} role="img" aria-label={label}
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') setAt((a) => Math.max(0, (a ?? n) - 1)); if (e.key === 'ArrowRight') setAt((a) => Math.min(n - 1, (a ?? -1) + 1)); }}
        onBlur={() => setAt(null)}>
        {w > 0 && (
          <svg width={w} height={H} className="block overflow-visible">
            {ticks.map((t) => (
              <g key={t}>
                <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke="var(--c-grid)" strokeWidth={1} />
                <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--c-axis)">{short(t)}</text>
              </g>
            ))}
            {dates.map((d, i) => (i % every === 0 || i === n - 1) && (n - 1 - i >= every / 2 || i === n - 1) ? (
              <text key={d} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} fontSize={11} fill="var(--c-axis)">{dayLabel(d)}</text>
            ) : null)}
            {series.map((s, si) => {
              const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' L');
              return (
                <g key={s.key}>
                  {area && series.length === 1 && n > 1 && <path d={`M${x(0)},${y(0)} L${pts} L${x(n - 1)},${y(0)} Z`} fill={SERIES[si]} opacity={0.1} />}
                  {n > 1 ? <path d={`M${pts}`} fill="none" stroke={SERIES[si]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                    : <circle cx={x(0)} cy={y(s.values[0] ?? 0)} r={4} fill={SERIES[si]} />}
                </g>
              );
            })}
            {at !== null && (
              <g>
                <line x1={x(at)} x2={x(at)} y1={pad.t} y2={pad.t + ih} stroke="var(--c-axis)" strokeWidth={1} strokeDasharray="3 3" />
                {series.map((s, si) => <circle key={s.key} cx={x(at)} cy={y(s.values[at] ?? 0)} r={4.5} fill={SERIES[si]} stroke="var(--s-card)" strokeWidth={2} />)}
              </g>
            )}
          </svg>
        )}
        {at !== null && w > 0 && (
          <div className="pointer-events-none absolute top-0 z-10 min-w-[140px] rounded-xl bg-[var(--s-ink)] px-3 py-2 text-[12.5px] text-[var(--s-card)] shadow-lg"
            style={{ left: Math.min(Math.max(0, x(at) - 70), w - 150) }}>
            <p className="font-semibold">{dayLabel(dates[at], true)}</p>
            {series.map((s, si) => (
              <p key={s.key} className="mt-0.5 flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: SERIES[si] }} />{s.label}</span>
                <b className="tabular-nums">{(s.format ?? fmt)(s.values[at] ?? 0)}</b>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** A ranked list with a bar under each value. */
export function BarList({ rows, format = (n) => n.toLocaleString(), empty = 'Nothing yet.', tone = 'var(--c1)', limit = 8 }: {
  rows: { label: string; value: number; href?: string; sub?: string }[]; format?: (n: number) => string; empty?: string; tone?: string; limit?: number;
}) {
  if (!rows.length) return <p className="py-6 text-center text-[14px] text-[var(--s-faint)]">{empty}</p>;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2.5">
      {rows.slice(0, limit).map((r) => {
        const inner = (
          <>
            <span className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="min-w-0 truncate font-medium text-[var(--s-ink)]">{r.label}{r.sub && <span className="ml-1.5 font-normal text-[var(--s-faint)]">{r.sub}</span>}</span>
              <span className="shrink-0 tabular-nums text-[var(--s-muted)]">{format(r.value)}</span>
            </span>
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[var(--s-fill)]"><span className="block h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: tone }} /></span>
          </>
        );
        return <li key={r.label}>{r.href ? <a href={r.href} className="block rounded-lg hover:opacity-80">{inner}</a> : inner}</li>;
      })}
    </ul>
  );
}

/** Parts of a whole as one bar, with a key under it. */
export function SplitBar({ rows, format = (n) => n.toLocaleString() }: { rows: { label: string; value: number }[]; format?: (n: number) => string }) {
  const total = rows.reduce((n, r) => n + r.value, 0);
  if (!total) return <p className="py-6 text-center text-[14px] text-[var(--s-faint)]">Nothing yet.</p>;
  const shown = rows.slice(0, 3);
  const other = rows.slice(3).reduce((n, r) => n + r.value, 0);
  const parts = other ? [...shown, { label: 'Other', value: other }] : shown;
  const colour = (i: number, label: string) => (label === 'Other' ? 'var(--s-line)' : SERIES[i]);
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
        {parts.map((p, i) => <span key={p.label} title={`${p.label}: ${format(p.value)}`} style={{ width: `${(p.value / total) * 100}%`, background: colour(i, p.label) }} />)}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13.5px]">
        {parts.map((p, i) => (
          <li key={p.label} className="flex items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colour(i, p.label) }} />
            <span className="min-w-0 flex-1 truncate text-[var(--s-text)]">{p.label}</span><span className="tabular-nums text-[var(--s-muted)]">{Math.round((p.value / total) * 100)}%</span></li>
        ))}
      </ul>
    </div>
  );
}

/** Each step of a journey as a bar the width of how many reached it, with the share that carried on. */
export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => {
        const prev = steps[i - 1]?.value;
        const rate = i && prev ? (s.value / prev) * 100 : null;
        return (
          <li key={s.label}>
            <div className="flex items-baseline justify-between gap-3 text-[14px]">
              <span className="font-semibold text-[var(--s-ink)]">{s.label}</span>
              <span className="tabular-nums text-[var(--s-muted)]"><b className="text-[var(--s-ink)]">{s.value.toLocaleString()}</b>{rate !== null && <span className="ml-2">{rate < 1 && rate > 0 ? rate.toFixed(1) : Math.round(rate)}% of the step before</span>}</span>
            </div>
            <div className="mt-1.5 h-8 overflow-hidden rounded-lg bg-[var(--s-fill)]">
              <div className="h-full rounded-lg" style={{ width: `${Math.max(s.value ? 1.5 : 0, (s.value / top) * 100)}%`, background: 'var(--c1)', opacity: 1 - i * 0.18 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A tiny line for a stat card. */
export function Spark({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${30 - (v / max) * 28}`).join(' ');
  return <svg viewBox="0 0 100 32" preserveAspectRatio="none" className={cn('h-8 w-full', className)} aria-hidden><polyline points={pts} fill="none" stroke="var(--c1)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>;
}

/** "+12%" against the period before, in words when there was nothing before. */
export function Change({ now, before }: { now: number; before: number }) {
  if (!before && !now) return <span className="text-[12.5px] text-[var(--s-faint)]">No change</span>;
  if (!before) return <span className="text-[12.5px] font-semibold text-[var(--c1)]">New</span>;
  const pct = Math.round(((now - before) / before) * 100);
  return <span className={cn('text-[12.5px] font-semibold tabular-nums', pct >= 0 ? 'text-[#0f7b3a]' : 'text-[var(--s-red-text)]')}>{pct >= 0 ? '▲' : '▼'} {Math.abs(pct)}%<span className="ml-1 font-normal text-[var(--s-faint)]">vs before</span></span>;
}
