'use client';

import { useEffect, useRef, useState } from 'react';
import { dateLocale, tr } from '../../lib/i18n';

const H = 190;
const PAD = { top: 12, right: 10, bottom: 24, left: 34 };

const day = (iso: string, long = false) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(dateLocale('en-KE'), long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });

/** The smallest round top that fits, in whole numbers: these are counts. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max / 4));
  const unit = [1, 2, 2.5, 5, 10].map((m) => m * step).find((u) => u * 4 >= max && Number.isInteger(u)) ?? step * 10;
  return unit * 4;
}

/** One metric by day. Pointer, touch or arrow keys read out a single day. */
export function StudioLineChart({ points, label }: { points: { date: string; value: number }[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => setAt(null), [points.length, label]);

  const n = points.length;
  const top = niceMax(Math.max(0, ...points.map((p) => p.value)));
  const iw = Math.max(0, w - PAD.left - PAD.right);
  const ih = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (n > 1 ? (i / (n - 1)) * iw : iw / 2);
  const y = (v: number) => PAD.top + ih - (v / top) * ih;
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
  const ticks = n > 1 ? [...new Set([0, 1, 2, 3].map((k) => Math.round((k * (n - 1)) / 3)))] : [0];
  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (r && iw > 0) setAt(Math.max(0, Math.min(n - 1, Math.round(((clientX - r.left - PAD.left) / iw) * (n - 1)))));
  };
  const p = at === null ? null : points[at];

  return (
    <div
      ref={box}
      tabIndex={0}
      role="group"
      aria-label={tr('{label} by day. Use the left and right arrow keys to read each day.', { label })}
      className="relative touch-pan-y rounded-lg outline-offset-4"
      style={{ height: H }}
      onPointerMove={(e) => pick(e.clientX)}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerLeave={() => setAt(null)}
      onBlur={() => setAt(null)}
      onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        setAt((v) => Math.max(0, Math.min(n - 1, v === null ? n - 1 : v + (e.key === 'ArrowLeft' ? -1 : 1))));
      }}
    >
      {w > 0 && n > 0 && (
        <svg width={w} height={H} aria-hidden className="block">
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.left} x2={w - PAD.right} y1={y(top * f)} y2={y(top * f)} stroke="var(--s-hair)" />
              <text x={PAD.left - 8} y={y(top * f) + 4} textAnchor="end" fontSize="11.5" fill="var(--s-faint)">{(top * f).toLocaleString()}</text>
            </g>
          ))}
          {ticks.map((i, k) => (
            <text key={i} x={x(i)} y={H - 5} textAnchor={k === 0 ? 'start' : k === ticks.length - 1 ? 'end' : 'middle'} fontSize="11.5" fill="var(--s-faint)">{day(points[i].date)}</text>
          ))}
          <path d={`${line}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill="var(--s-up)" opacity="0.08" />
          <path d={line} fill="none" stroke="var(--s-up)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {p && at !== null && (
            <>
              <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={y(0)} stroke="var(--s-line)" />
              <circle cx={x(at)} cy={y(p.value)} r="5" fill="var(--s-up)" stroke="var(--s-card)" strokeWidth="2" />
            </>
          )}
        </svg>
      )}
      {p && at !== null && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg bg-[var(--s-ink)] px-2.5 py-1.5 text-[12.5px] text-[var(--s-card)]"
          style={at > (n - 1) / 2 ? { right: w - x(at) + 10 } : { left: x(at) + 10 }}
        >
          <span className="font-bold tabular-nums">{p.value.toLocaleString()}</span> · {day(p.date, true)}
        </div>
      )}
      <table className="sr-only">
        <caption>{tr('{label} by day', { label })}</caption>
        <tbody>{points.map((q) => <tr key={q.date}><th scope="row">{day(q.date, true)}</th><td>{q.value}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
