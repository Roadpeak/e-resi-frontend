'use client';

import { useState } from 'react';
import { CloudRain, Sun } from 'lucide-react';
import { climateFor, type MonthlyClimate } from '../../../lib/property/climate';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { skinFor } from './skins';
import { Band, Head, Inner } from './parts';

const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const hours = (n: number) => { const m = Math.round(n * 60); return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
const font = { fontFamily: 'var(--tpl-font-heading)' } as const;

/** The year in a sentence, which is what most people want from a chart of it. */
function summary(m: MonthlyClimate[]) {
  const by = (f: (x: MonthlyClimate) => number, best: 'max' | 'min') => { const v = Math[best](...m.map(f)); return { v, i: m.findIndex((x) => f(x) === v) }; };
  const hot = by((x) => x.high, 'max');
  const cool = by((x) => x.high, 'min');
  const wet = by((x) => x.rain, 'max');
  return `Warmest in ${FULL[hot.i]}, around ${hot.v}°. Coolest in ${FULL[cool.i]}, around ${cool.v}°. Most of the rain falls in ${FULL[wet.i]}.`;
}

/**
 * The weather and the daylight, as long-run monthly averages for this part of
 * Kenya. Every month can be pointed at, or reached with the keyboard.
 */
export function ClimateSection({ property, template, copy }: { property: Property; template?: string | null; copy?: SectionCopy }) {
  const skin = skinFor(template);
  const c = climateFor(property.address?.coordinates?.lat, property.address?.coordinates?.lng);
  const [on, setOn] = useState<number | null>(null);
  if (!c || !property.address?.coordinates?.lat) return null;
  const { months } = c;
  const lo = Math.min(...months.map((m) => m.low));
  const hi = Math.max(...months.map((m) => m.high));
  const wet = Math.max(...months.map((m) => m.rain));
  const how = skin.layouts.climate;
  const pos = (t: number) => (t - lo + 1) / (hi - lo + 2);
  const name = (i: number) => `${FULL[i]}: ${months[i]!.high}° by day, ${months[i]!.low}° at night, ${months[i]!.rain} mm of rain`;
  const tell = { onMouseLeave: () => setOn(null), onBlur: () => setOn(null) };
  const month = (i: number) => ({ type: 'button' as const, 'aria-label': name(i), onMouseEnter: () => setOn(i), onFocus: () => setOn(i), onClick: () => setOn(i) });

  const said = (
    <p aria-live="polite" className="min-h-[58px] max-w-[60ch] text-[18px] leading-relaxed">
      {on === null ? summary(months) : <><span className="font-medium">{FULL[on]}.</span> {months[on]!.high}° by day, {months[on]!.low}° at night, {months[on]!.rain} mm of rain.</>}
    </p>
  );
  const sun = (
    <p className="flex items-start gap-3 text-[16px] leading-relaxed text-[var(--m)]"><Sun size={21} strokeWidth={1.6} aria-hidden className="mt-0.5 shrink-0 text-[var(--k)]" />
      <span>Daylight hardly changes: {hours(c.sun.shortest)} on the shortest day, {hours(c.sun.longest)} on the longest.</span></p>
  );
  const note = <p className="mt-8 text-[14px] text-[var(--m)]">Long-run monthly averages for this climate zone. Daylight worked out from where the building stands.</p>;

  let chart: React.ReactNode;
  if (how === 'capsules') {
    // Each month stands between its coolest night and its warmest day.
    chart = (
      <div {...tell} className="flex h-[300px] gap-1 sm:gap-2">
        {months.map((m, i) => (
          <button key={m.month} {...month(i)} className="group relative flex-1 rounded-[10px] outline-offset-2">
            <span className="absolute inset-x-0 bottom-8 top-2">
              <span className="absolute -translate-x-1/2 text-[13.5px] tabular-nums" style={{ left: '50%', bottom: `calc(${pos(m.high) * 86}% + 4px)` }}>{m.high}°</span>
              <span className={cn('absolute left-1/2 w-3 -translate-x-1/2 rounded-full transition-all sm:w-4', on === null || on === i ? 'bg-[var(--a)]' : 'bg-[var(--l)]')} style={{ bottom: `${pos(m.low) * 86 - 8}%`, height: `${(pos(m.high) - pos(m.low)) * 86 + 8}%` }} />
            </span>
            <span className={cn('absolute inset-x-0 bottom-0 text-center text-[13.5px] sm:text-[15px]', on === i ? 'font-medium' : 'text-[var(--m)]')}><span className="sm:hidden">{m.month[0]}</span><span className="hidden sm:inline">{m.month}</span></span>
          </button>
        ))}
      </div>
    );
  } else if (how === 'strip') {
    // Twelve squares: the fuller the colour, the warmer the day. Rain is the line beneath.
    chart = (
      <div {...tell} className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 sm:gap-2 lg:grid-cols-12">
        {months.map((m, i) => {
          const k = (m.high - Math.min(...months.map((x) => x.high))) / Math.max(1, hi - Math.min(...months.map((x) => x.high)));
          return (
            <button key={m.month} {...month(i)} className={cn('flex min-h-[132px] flex-col justify-between overflow-hidden rounded-[min(var(--r),14px)] border p-2.5 text-left transition-colors', on === i ? 'border-[var(--i)]' : 'border-transparent')} style={{ background: `color-mix(in srgb, var(--a) ${Math.round(8 + k * 26)}%, var(--p))` }}>
              <span className="text-[14px] text-[var(--m)]">{m.month}</span>
              <span><span className="block text-[26px] leading-none tabular-nums" style={font}>{m.high}°</span><span className="mt-1 block text-[14px] tabular-nums text-[var(--m)]">{m.low}°</span><span className="mt-2 block h-1 rounded-full bg-[var(--i)] opacity-70" style={{ width: `${Math.max(4, (m.rain / wet) * 100)}%` }} /></span>
            </button>
          );
        })}
        <p className="col-span-full mt-1 flex items-center gap-2 text-[14px] text-[var(--m)]"><span className="h-1 w-7 rounded-full bg-[var(--i)] opacity-70" /> Rain</p>
      </div>
    );
  } else if (how === 'line') {
    const X = (i: number) => 24 + (i * 952) / 11;
    const Y = (t: number) => 250 - pos(t) * 220;
    const path = (f: (m: MonthlyClimate) => number) => months.map((m, i) => {
      if (!i) return `M${X(0)},${Y(f(m))}`;
      const mid = (X(i - 1) + X(i)) / 2;
      return `C${mid},${Y(f(months[i - 1]!))} ${mid},${Y(f(m))} ${X(i)},${Y(f(m))}`;
    }).join('');
    const back = [...months].reverse();
    const area = `${path((m) => m.high)}L${X(11)},${Y(months[11]!.low)}${back.slice(1).map((m, n) => { const i = 10 - n; const mid = (X(i) + X(i + 1)) / 2; return `C${mid},${Y(months[i + 1]!.low)} ${mid},${Y(m.low)} ${X(i)},${Y(m.low)}`; }).join('')}Z`;
    chart = (
      <div {...tell} className="relative">
        <svg viewBox="0 0 1000 260" aria-hidden className="h-[230px] w-full sm:h-[300px]" preserveAspectRatio="none">
          <path d={area} fill="var(--a)" opacity={0.13} />
          <path d={path((m) => m.high)} fill="none" stroke="var(--a)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
          <path d={path((m) => m.low)} fill="none" stroke="var(--m)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          {on !== null && <line x1={X(on)} x2={X(on)} y1={0} y2={260} stroke="var(--i)" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
        </svg>
        <div className="absolute inset-0 grid grid-cols-12">{months.map((m, i) => <button key={m.month} {...month(i)} className="h-full" />)}</div>
        <div className="pointer-events-none mt-2 grid grid-cols-12 text-center text-[13.5px] text-[var(--m)] sm:text-[15px]">{months.map((m, i) => <span key={m.month} className={cn(on === i && 'font-medium text-[var(--i)]')}><span className="sm:hidden">{m.month[0]}</span><span className="hidden sm:inline">{m.month}</span></span>)}</div>
        <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-[14.5px] text-[var(--m)]"><span className="flex items-center gap-2"><span className="h-[3px] w-6 bg-[var(--a)]" /> Day</span><span className="flex items-center gap-2"><span className="h-[2px] w-6 bg-[var(--m)]" /> Night</span></p>
      </div>
    );
  } else {
    // The year as a wheel: how far out is how warm, the blue-black tip is rain.
    const R = (t: number) => 62 + pos(t) * 88;
    chart = (
      <div {...tell} className="relative mx-auto aspect-square w-full max-w-[460px]">
        <svg viewBox="-200 -200 400 400" className="h-full w-full">
          {[R(lo), R(hi)].map((r) => <circle key={r} r={r} fill="none" stroke="var(--l)" strokeWidth={1} />)}
          {months.map((m, i) => (
            <g key={m.month} transform={`rotate(${i * 30})`}>
              <line x1={0} x2={0} y1={-R(m.low)} y2={-R(m.high)} stroke="var(--a)" strokeWidth={on === i ? 17 : 12} strokeLinecap="round" opacity={on === null || on === i ? 1 : 0.35} style={{ transition: 'all .2s' }} />
              <circle cy={-166} r={2 + (m.rain / wet) * 8} fill="var(--i)" opacity={0.75} />
              <g transform={`translate(0 -190) rotate(${-i * 30})`}><text textAnchor="middle" dominantBaseline="middle" fontSize={13} fill="var(--m)">{m.month}</text></g>
            </g>
          ))}
        </svg>
        {/* Over the wheel, so each month can be reached by finger and by keyboard. */}
        {months.map((m, i) => { const t = (i * Math.PI) / 6; return <button key={m.month} {...month(i)} className="absolute h-[21%] w-[21%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${50 + Math.sin(t) * 33}%`, top: `${50 - Math.cos(t) * 33}%` }} />; })}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><p className="text-[34px] leading-none tabular-nums" style={font}>{on === null ? `${lo}–${hi}°` : `${months[on]!.high}°`}</p><p className="mt-1 text-[14px] text-[var(--m)]">{on === null ? 'all year' : months[on]!.month}</p></div>
      </div>
    );
  }

  const dial = how === 'dial';
  return (
    <Band skin={skin}>
      <Inner skin={skin}>
        {dial ? (
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-20">
            <div><Head skin={skin} of="climate" copy={copy} center={false} className="!mb-6" />{said}<div className="mt-6 space-y-3">{sun}<p className="flex items-start gap-3 text-[16px] text-[var(--m)]"><CloudRain size={21} strokeWidth={1.6} aria-hidden className="mt-0.5 shrink-0 text-[var(--k)]" /> The dots round the edge are rain: the bigger, the wetter.</p></div>{note}</div>
            {chart}
          </div>
        ) : (
          <>
            <div className="mb-10 grid gap-x-16 gap-y-5 lg:grid-cols-2 lg:items-end"><Head skin={skin} of="climate" copy={copy} center={false} className="!mb-0" /><div>{said}<div className="mt-3">{sun}</div></div></div>
            {chart}{note}
          </>
        )}
      </Inner>
    </Band>
  );
}
