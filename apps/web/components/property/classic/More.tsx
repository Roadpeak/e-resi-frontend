'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Expand } from 'lucide-react';
import { cdnImage } from '../../../lib/media/cdn';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { ConstructionUpdate, FloorPlan, RentListing } from '../../../lib/types';
import { cn, formatPrice } from '../../../lib/utils';
import { PropertyMediaLightbox } from '../PropertyMediaLightbox';
import { heading, Heading, outline } from './ui';

const planFacts = (f: FloorPlan) => [
  typeof f.bedrooms === 'number' && (f.bedrooms === 0 ? 'Studio' : `${f.bedrooms} bed`), typeof f.bathrooms === 'number' && f.bathrooms > 0 && `${f.bathrooms} bath`, f.sqm && `${f.sqm} m²`,
].filter(Boolean).join(' · ');

/** The drawing large, the choice of drawings beside it. */
export function Plans({ plans, name, copy }: { plans: FloorPlan[]; name: string; copy?: SectionCopy }) {
  const list = plans.filter((p) => p.imageUrl);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  const plan = list[at] ?? list[0];
  if (!plan) return null;
  return (
    <div>
      <Heading text="Floor plans" copy={copy} />
      <div className={cn('grid grid-cols-[minmax(0,1fr)] gap-5 lg:gap-12', list.length > 1 && 'lg:grid-cols-[320px_minmax(0,1fr)]')}>
        {list.length > 1 && (
          <div className="scrollbar-hide -mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-10 sm:px-10 lg:mx-0 lg:max-h-[640px] lg:flex-col lg:gap-0 lg:overflow-y-auto lg:px-0">
            {list.map((f, i) => (
              <button key={f.id} type="button" aria-pressed={i === at} onClick={() => setAt(i)}
                className={cn('shrink-0 cursor-pointer rounded-full px-5 py-3 text-left transition-colors lg:rounded-[18px] lg:px-5 lg:py-4', i === at ? 'bg-[#141414] text-white lg:bg-[#f3f3f1] lg:text-[#141414]' : 'bg-[#f3f3f1] lg:bg-transparent lg:hover:bg-[#fafaf9]')}>
                <span className="block whitespace-nowrap text-[15px] font-medium lg:whitespace-normal lg:text-[18px] lg:font-semibold">{f.name}</span>
                {planFacts(f) && <span className="mt-0.5 hidden text-[15px] text-[#63635f] lg:block">{planFacts(f)}</span>}
              </button>
            ))}
          </div>
        )}
        <button type="button" onClick={() => setOpen(true)} aria-label={`Enlarge ${plan.name}`} className="relative h-[380px] w-full cursor-zoom-in overflow-hidden rounded-[24px] bg-[#f3f3f1] p-5 sm:h-[640px] sm:rounded-[28px] sm:p-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={plan.id} src={cdnImage(plan.imageUrl, 1000, 700, 'fit')} alt={`${plan.name} floor plan`} loading="lazy" className="h-full w-full object-contain mix-blend-multiply" />
          <span className="absolute bottom-4 right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-[0_2px_14px_rgb(0_0_0/0.14)]"><Expand size={18} aria-hidden /></span>
        </button>
        {planFacts(plan) && <p className={cn('text-[16px] text-[#63635f]', list.length > 1 && 'lg:hidden')}>{planFacts(plan)}</p>}
      </div>
      <PropertyMediaLightbox open={open} onClose={() => setOpen(false)} startAt={at} propertyName={name} photosLabel="Floor plans" photos={list.map((f) => ({ id: f.id, url: f.imageUrl, title: f.name }))} areaPhotos={[]} />
    </div>
  );
}

/** How far the building has got, newest first. */
export function Progress({ updates, name, copy }: { updates: ConstructionUpdate[]; name: string; copy?: SectionCopy }) {
  const list = [...updates].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const [photos, setPhotos] = useState<{ at: number; of: ConstructionUpdate } | null>(null);
  const now = list[0];
  if (!now) return null;
  const done = Math.max(0, Math.min(100, Math.round(now.percentComplete ?? 0)));
  return (
    <div>
      <Heading text="How the building is going" copy={copy} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-20">
        <div className="self-start lg:sticky lg:top-[110px]">
          <p className="text-[84px] font-semibold leading-none tracking-[-0.05em] sm:text-[112px]" style={heading}>{done}%</p>
          <div className="mt-6 h-2 overflow-hidden rounded-full bg-[#ececea]"><div className="h-full rounded-full bg-[var(--brand)]" style={{ width: `${done}%` }} /></div>
          <p className="mt-3 text-[16px] text-[#63635f]">{done >= 100 ? 'Finished' : 'Built so far'}</p>
        </div>
        <ol className="border-t border-[#e4e4e1]">
          {list.map((u) => (
            <li key={u.id} className="border-b border-[#e4e4e1] py-7">
              <p className="text-[15px] text-[#63635f]">{new Date(u.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} · {u.percentComplete}%</p>
              <p className="mt-1.5 text-[22px] font-semibold tracking-[-0.015em]" style={heading}>{u.title}</p>
              {u.description && <p className="mt-2 max-w-[62ch] whitespace-pre-line text-[17px] leading-relaxed text-[#4b4b48]">{u.description}</p>}
              {u.images?.length > 0 && (
                <div className="scrollbar-hide mt-5 flex gap-2.5 overflow-x-auto">
                  {u.images.map((img, i) => (
                    <button key={img} type="button" onClick={() => setPhotos({ at: i, of: u })} aria-label={`Open photo ${i + 1} of ${u.title}`} className="h-[150px] w-[220px] shrink-0 cursor-pointer overflow-hidden rounded-[16px] bg-[#f3f3f1]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cdnImage(img, 220, 150)} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
      <PropertyMediaLightbox open={!!photos} onClose={() => setPhotos(null)} startAt={photos?.at ?? 0} propertyName={name} photos={(photos?.of.images ?? []).map((url) => ({ id: url, url }))} areaPhotos={[]} />
    </div>
  );
}

const FURNISHED: Record<string, string> = { furnished: 'Furnished', semi_furnished: 'Part furnished', unfurnished: 'Unfurnished' };

/** Homes here that can be rented instead. */
export function Rentals({ listings, photo, copy }: { listings: RentListing[]; photo?: string; copy?: SectionCopy }) {
  const homes = listings.flatMap((l) => (l.units ?? []).map((u) => ({ l, u })));
  if (!homes.length) return null;
  return (
    <div>
      <Heading text="Homes to rent here" copy={copy}><Link href="/rent" className={outline}>All rentals</Link></Heading>
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {homes.slice(0, 6).map(({ l, u }) => {
          const image = l.heroImageUrl || l.galleryImages?.[0] || photo;
          return (
            <Link key={`${l.id}-${u.id}`} href={`/rent/${l.slug}#${u.id}`} className="group block">
              <span className={cn('relative block aspect-[4/3] overflow-hidden rounded-[24px] bg-[#f3f3f1]', !u.available && 'opacity-55')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {image && <img src={cdnImage(image, 480, 360)} alt={u.label} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
              </span>
              <span className="mt-5 block text-[22px] font-semibold leading-tight tracking-[-0.02em]" style={heading}>{u.label}</span>
              <span className="mt-1.5 block text-[16px] text-[#63635f]">{[u.bedrooms === 0 ? 'Studio' : `${u.bedrooms} bed`, u.sqm && `${u.sqm} m²`, FURNISHED[String(u.furnishing ?? l.furnishing).toLowerCase()]].filter(Boolean).join(' · ')}</span>
              <span className="mt-3 flex items-baseline justify-between gap-4 text-[16px]"><span><b className="text-[19px] font-semibold">{formatPrice(u.pricePerMonth, u.currency || l.currency)}</b> a month</span><span className="text-[#63635f]">{u.available ? `${u.available} free` : 'Let'}</span></span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
