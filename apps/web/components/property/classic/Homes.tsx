'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cdnImage } from '../../../lib/media/cdn';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn, formatPrice } from '../../../lib/utils';
import { priceDisplayFor, unitCurrency } from '../../../lib/units/unit-types';
import { unitStatus } from '../templates/hooks';
import { homeTypes, type HomeType } from './data';
import { chip, heading, Heading, outline } from './ui';

const bedWord = (n: number) => (n === 0 ? 'Studio' : `${n} bed`);

/** A tall picture is nearly always a drawing or a brochure page: shown whole, not cut. */
function Picture({ home }: { home: HomeType }) {
  const [tall, setTall] = useState(false);
  if (!home.image) return <span aria-hidden className="absolute inset-0 flex items-center justify-center text-[88px] font-semibold tracking-[-0.05em] text-[#cfcfca]" style={heading}>{home.bedrooms || 'S'}</span>;
  const measure = (el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth) setTall(el.naturalWidth / el.naturalHeight < 0.95); };
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={measure} onLoad={(e) => measure(e.currentTarget)} src={cdnImage(home.image, 800, 900, 'fit')} alt={home.name} loading="lazy"
      className={cn('absolute inset-0 h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03]', tall ? 'object-contain p-4 mix-blend-multiply' : 'object-cover')} />
  );
}

function Left({ home }: { home: HomeType }) {
  if (!home.total) return null;
  if (!home.left) return <span className="text-[#63635f]">Sold out</span>;
  return <span className="text-[#63635f]">{home.left === home.total ? `${home.left} for sale` : `${home.left} of ${home.total} left`}</span>;
}

function Card({ home, wide, onUnits }: { home: HomeType; /** The only kind there is: the picture beside the words. */ wide: boolean; onUnits: () => void }) {
  const sold = home.total > 0 && !home.left;
  const body = (
    <>
      <span className={cn('relative block overflow-hidden rounded-[24px] bg-[#f3f3f1]', wide ? 'aspect-[4/3] lg:aspect-[16/10]' : 'aspect-[4/3]', sold && 'opacity-55')}><Picture home={home} /></span>
      <span className={cn('block', wide ? 'lg:py-4' : 'pt-5')}>
        <span className={cn('block font-semibold tracking-[-0.02em]', wide ? 'text-[28px] sm:text-[36px]' : 'text-[22px] leading-tight')} style={heading}>{home.name}</span>
        <span className={cn('mt-1.5 block text-[#63635f]', wide ? 'text-[17px]' : 'text-[16px]')}>{[bedWord(home.bedrooms), home.bathrooms !== undefined && `${home.bathrooms} bath`, home.size].filter(Boolean).join(' · ')}</span>
        {wide && home.about?.trim() && <span className="mt-5 line-clamp-5 whitespace-pre-line text-[17px] leading-relaxed text-[#4b4b48]">{home.about.trim()}</span>}
        {wide && home.features.length > 0 && <span className="mt-5 flex flex-wrap gap-2">{home.features.slice(0, 8).map((f) => <span key={f} className="rounded-full bg-[#f3f3f1] px-3.5 py-1.5 text-[15px]">{f}</span>)}</span>}
        <span className={cn('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[16px]', wide ? 'mt-7 border-t border-[#e4e4e1] pt-6' : 'mt-3')}>
          <span className={cn('font-semibold', wide ? 'text-[26px] tracking-[-0.02em]' : 'text-[19px]')}>{home.price ?? 'Price on request'}</span><Left home={home} />
        </span>
        {wide && <span className={cn(outline, 'mt-6 group-hover:border-[#141414]')}>{home.href ? 'See this home' : 'See the homes'} <ArrowRight size={17} aria-hidden /></span>}
      </span>
    </>
  );
  const look = cn('group block w-full cursor-pointer text-left', wide && 'lg:grid lg:grid-cols-[1.35fr_1fr] lg:items-center lg:gap-14');
  return home.href ? <Link href={home.href} className={look}>{body}</Link> : <button type="button" onClick={onUnits} className={look}>{body}</button>;
}

/** The same in a line, for when there are hardly any pictures to show. */
function Row({ home, onUnits }: { home: HomeType; onUnits: () => void }) {
  const look = cn('group grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1.5 border-b border-[#e4e4e1] py-5 text-left transition-colors hover:bg-[#fafaf9] sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_110px_170px_24px] sm:gap-x-8 sm:py-7', home.total > 0 && !home.left && 'opacity-55');
  const body = (
    <>
      <span className="text-[19px] font-semibold leading-tight tracking-[-0.015em] sm:text-[24px]" style={heading}>{home.name}</span>
      <span className="col-start-1 text-[15.5px] text-[#63635f] sm:col-start-auto sm:text-[16.5px]">{[bedWord(home.bedrooms), home.bathrooms !== undefined && `${home.bathrooms} bath`, home.size].filter(Boolean).join(' · ')}</span>
      <span className="col-start-2 row-start-2 text-right text-[15.5px] sm:col-start-auto sm:row-start-auto sm:text-left sm:text-[16.5px]"><Left home={home} /></span>
      <span className="col-start-2 row-start-1 text-right text-[17px] font-semibold sm:col-start-auto sm:row-start-auto sm:text-[20px]">{home.price ?? 'On request'}</span>
      <ArrowRight size={20} aria-hidden className="hidden text-[#85857f] transition-transform group-hover:translate-x-0.5 sm:block" />
    </>
  );
  return home.href ? <Link href={home.href} className={look}>{body}</Link> : <button type="button" onClick={onUnits} className={look}>{body}</button>;
}

const FEW = 8;

/** Each home by itself: name, floor, size, price, and whether it is still free. */
function Units({ property, homes, only, setOnly, prices }: { property: Property; homes: HomeType[]; only: string; setOnly: (k: string) => void; prices?: Record<string, string> | null }) {
  const [free, setFree] = useState(false);
  const [all, setAll] = useState(false);
  const units = property.units ?? [];
  const kind = (id: string) => homes.find((h) => h.unitIds.includes(id));
  const list = units.filter((u) => (only === 'all' || kind(u.id)?.key === only) && (!free || unitStatus(u).actionable))
    .sort((a, b) => Number(unitStatus(b).actionable) - Number(unitStatus(a).actionable) || (a.price ?? 0) - (b.price ?? 0));
  const some = units.some((u) => unitStatus(u).actionable) && units.some((u) => !unitStatus(u).actionable);
  const kinds = homes.filter((h) => h.unitIds.length);
  return (
    <div id="unit-list" className="mt-14 scroll-mt-28 sm:mt-20">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-[24px] font-semibold tracking-[-0.02em] sm:text-[28px]" style={heading}>Every home, one by one</h3>
        {some && <label className="flex cursor-pointer items-center gap-2.5 text-[16px]"><input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} className="h-[18px] w-[18px] cursor-pointer accent-[#141414]" />Only those for sale</label>}
      </div>
      {kinds.length > 1 && <div className="scrollbar-hide -mx-5 mb-4 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">{[{ key: 'all', name: 'All' }, ...kinds].map((h) => <button key={h.key} type="button" aria-pressed={only === h.key} onClick={() => setOnly(h.key)} className={chip(only === h.key)}>{h.name}</button>)}</div>}
      <ul className="border-t border-[#e4e4e1]">
        {(all ? list : list.slice(0, FEW)).map((u) => {
          const s = unitStatus(u);
          const k = kind(u.id);
          const hidden = !(u.price > 0) || priceDisplayFor(k?.key ?? '', prices) === 'hidden';
          return (
            <li key={u.id}>
              <Link href={`/${property.slug}/units/${u.id}`} className={cn('group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-1 border-b border-[#e4e4e1] py-4 text-[16px] transition-colors hover:bg-[#fafaf9] sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1.6fr)_110px_150px_24px] sm:py-5', !s.actionable && 'text-[#85857f]')}>
                <span className="truncate text-[17px] font-semibold">{u.name}</span>
                <span className="col-start-1 truncate text-[15px] text-[#63635f] sm:col-start-auto sm:text-[16px]">{[u.floor !== undefined && u.floor !== null && (u.floor === 0 ? 'Ground floor' : `Floor ${u.floor}`), bedWord(u.bedrooms), u.sqm && `${u.sqm} m²`].filter(Boolean).join(' · ')}</span>
                <span className="col-start-2 row-start-2 text-right text-[15px] sm:col-start-auto sm:row-start-auto sm:text-left sm:text-[16px]">{s.actionable ? 'For sale' : s.label}</span>
                <span className="col-start-2 row-start-1 text-right font-semibold tabular-nums sm:col-start-auto sm:row-start-auto">{hidden ? 'On request' : formatPrice(u.price, unitCurrency(u, property.currency) || property.currency)}</span>
                <ArrowRight size={18} aria-hidden className="hidden text-[#85857f] transition-transform group-hover:translate-x-0.5 sm:block" />
              </Link>
            </li>
          );
        })}
        {!list.length && <li className="border-b border-[#e4e4e1] py-8 text-[16px] text-[#63635f]">None of these are for sale at the moment.</li>}
      </ul>
      {list.length > FEW && <button type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className={cn(outline, 'mt-6')}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
    </div>
  );
}

export function Homes({ property, copy, prices }: { property: Property; copy?: SectionCopy; prices?: Record<string, string> | null }) {
  const homes = homeTypes(property, prices);
  const [beds, setBeds] = useState<number | null>(null);
  const [only, setOnly] = useState('all');
  if (!homes.length) return null;
  const counts = [...new Set(homes.map((h) => h.bedrooms))].sort((a, b) => a - b);
  // Choosing is only a help once there is more than a glance's worth.
  const filter = homes.length > 4 && counts.length > 1;
  const shown = filter && beds !== null ? homes.filter((h) => h.bedrooms === beds) : homes;
  const pictured = homes.filter((h) => h.image).length * 2 >= homes.length;
  const one = homes.length === 1 && pictured;
  const openUnits = (key: string) => { setOnly(key); requestAnimationFrame(() => document.getElementById('unit-list')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };

  return (
    <div>
      <Heading text={homes.length === 1 ? 'The home' : 'Find your home here'} copy={copy}>
        {filter && (
          <div className="scrollbar-hide -mx-5 flex max-w-[100vw] gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            <button type="button" aria-pressed={beds === null} onClick={() => setBeds(null)} className={chip(beds === null)}>All {homes.length}</button>
            {counts.map((n) => <button key={n} type="button" aria-pressed={beds === n} onClick={() => setBeds(n)} className={chip(beds === n)}>{bedWord(n)}</button>)}
          </div>
        )}
      </Heading>
      {pictured ? (
        <div className={one ? '' : cn('grid gap-x-6 gap-y-10 sm:grid-cols-2 sm:gap-y-12', homes.length !== 2 && homes.length !== 4 && 'lg:grid-cols-3')}>
          {shown.map((h) => <Card key={h.key} home={h} wide={one} onUnits={() => openUnits(h.key)} />)}
        </div>
      ) : <div className="border-t border-[#e4e4e1]">{shown.map((h) => <Row key={h.key} home={h} onUnits={() => openUnits(h.key)} />)}</div>}
      {(property.units?.length ?? 0) > 0 && <Units property={property} homes={homes} only={only} setOnly={setOnly} prices={prices} />}
    </div>
  );
}
