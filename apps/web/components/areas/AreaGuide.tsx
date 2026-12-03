'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Banknote, Bus, ChevronRight, Church, Dumbbell, Fuel, GraduationCap, MapPin, MapPinned, Shield, ShoppingCart, Stethoscope, Utensils, type LucideIcon,
} from 'lucide-react';
import { agentsApi } from '../../lib/api/agents';
import { neighborhoodsApi } from '../../lib/api/neighborhoods';
import { useNeighborhoodProperties } from '../../lib/api/queries';
import { rentListingsApi, toRentListing } from '../../lib/api/rent-listings';
import type { Property } from '../../lib/types';
import { cn } from '../../lib/utils';
import { AgentPost } from '../agents/AgentPost';
import { RentCard } from '../rent/RentCard';
import { SaleCard } from '../sale/SaleCard';
import { ShareButton } from '../social/actions';
import { Empty, grid, pill, quiet, solid } from '../social/feed';
import { PhotoSwipe } from '../social/PhotoSwipe';
import { ProfileSkeleton } from '../social/profile';

/** How many homes are shown here before the area's own list takes over. */
const SHOW = 6;

/** A neighbourhood: pictures, what it is like, the homes there, what is nearby and who knows it. */
export function AreaGuide({ slug }: { slug: string }) {
  const { data: a, isLoading, isError } = useQuery({ queryKey: ['neighborhood', slug], queryFn: () => neighborhoodsApi.get(slug), retry: false });
  const { data: sale } = useNeighborhoodProperties(a ? slug : undefined, SHOW);
  const { data: rent } = useQuery({
    queryKey: ['rent-listings', 'area', slug], enabled: !!a,
    queryFn: async () => { const r = await rentListingsApi.list({ area: slug, limit: SHOW }); return { items: r.data.map(toRentListing), total: r.meta.total }; },
  });
  const { data: nearby } = useQuery({ queryKey: ['neighborhood', slug, 'amenities'], queryFn: () => neighborhoodsApi.amenities(slug), enabled: !!a, staleTime: 60 * 60_000 });
  const { data: agents } = useQuery({ queryKey: ['area-agents', a?.name], queryFn: () => agentsApi.list({ q: a!.name, limit: 3 }), enabled: !!a });

  if (isLoading) return <ProfileSkeleton />;
  if (isError || !a) {
    return <Empty icon={MapPinned} title="We have no guide for this area yet" body="See the areas we do cover." action={<Link href="/neighbourhoods" className={solid}>All neighbourhoods</Link>} />;
  }

  const photos = [a.heroImageUrl, ...a.photos].filter((u, i, all): u is string => !!u && all.indexOf(u) === i);
  const story = [['What it’s like', a.description], ['Living here', a.lifestyle], ['Schools', a.schools], ['Getting around', a.transport]].filter((x): x is [string, string] => !!x[1]?.trim());
  const homes = (sale?.items ?? []) as unknown as Property[];
  const rentals = rent?.items ?? [];
  const here = a.latitude != null && a.longitude != null ? `${a.latitude},${a.longitude}` : null;
  const sections = [
    ...(story.length ? [{ id: 'about', label: 'About' }] : []),
    ...(homes.length ? [{ id: 'sale', label: 'For sale', n: a.propertyCount }] : []),
    ...(rentals.length ? [{ id: 'rent', label: 'To rent', n: a.rentCount ?? rentals.length }] : []),
    ...(here || nearby?.categories.length ? [{ id: 'nearby', label: 'Nearby' }] : []),
    ...(agents?.data.length ? [{ id: 'agents', label: 'Agents' }] : []),
  ];

  return (
    <>
      <PhotoSwipe photos={photos} alt={`${a.name}, ${a.city}`} priority sizes="(max-width: 1280px) 100vw, 1232px"
        className="-mx-4 aspect-[4/3] sm:mx-0 sm:mt-5 sm:aspect-[21/9] sm:rounded-3xl" wrap={(photo) => <span className="absolute inset-0">{photo}</span>}>
        <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 pb-9 text-white sm:p-9">
          <h1 className="text-[34px] font-extrabold leading-10 tracking-[-0.02em] sm:text-[52px] sm:leading-[56px]">{a.name}</h1>
          <p className="text-[16px] sm:text-[18px]">{a.city}</p>
        </div>
      </PhotoSwipe>

      <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6">
        <Link href={`/properties/in/${slug}`} className="flex h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full bg-[var(--s-red)] px-5 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)] sm:flex-none">{a.propertyCount} for sale</Link>
        <Link href={`/rent/in/${slug}`} className="flex h-12 flex-1 items-center justify-center whitespace-nowrap rounded-full bg-black px-5 text-[15.5px] font-bold text-white hover:opacity-80 sm:flex-none">{a.rentCount ?? 0} to rent</Link>
        {here && <a href={`https://www.google.com/maps/search/?api=1&query=${here}`} target="_blank" rel="noopener noreferrer" aria-label={`Directions to ${a.name}`} className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><MapPinned size={21} strokeWidth={2.2} /></a>}
        <ShareButton title={a.name} path={`/neighbourhoods/${slug}`} size={21} className="!h-12 !w-12 bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]" />
      </div>

      <Jump sections={sections} />

      {story.length > 0 && (
        <section id="about" className="scroll-mt-32 pt-5">
          <div className={cn('grid gap-x-12 gap-y-8', story.length > 1 && 'md:grid-cols-2')}>
            {story.map(([title, text]) => <Story key={title} title={title} text={text.trim()} />)}
          </div>
        </section>
      )}

      {homes.length > 0 && (
        <section id="sale" className="scroll-mt-32 pt-12">
          <Heading title={`For sale in ${a.name}`} href={`/properties/in/${slug}`} more={a.propertyCount > homes.length ? `See all ${a.propertyCount}` : undefined} />
          <div className={grid}>{homes.map((p) => <SaleCard key={p.id} property={p} />)}</div>
        </section>
      )}
      {rentals.length > 0 && (
        <section id="rent" className="scroll-mt-32 pt-12">
          <Heading title={`To rent in ${a.name}`} href={`/rent/in/${slug}`} more={rent!.total > rentals.length ? `See all ${rent!.total}` : undefined} />
          <div className={grid}>{rentals.map((l) => <RentCard key={l.id} listing={l} />)}</div>
        </section>
      )}

      {(here || !!nearby?.categories.length) && (
        <section id="nearby" className="scroll-mt-32 pt-12">
          <Heading title="Nearby" />
          {!!nearby?.categories.length && (
            <ul className="mb-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {nearby.categories.map((c, i) => {
                const Icon = KINDS[c.key] ?? MapPin;
                return (
                  <li key={c.key} className="flex gap-3.5 rounded-2xl border border-[var(--s-hair)] p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ background: TINTS[i % TINTS.length] }}><Icon size={21} strokeWidth={2.2} aria-hidden /></span>
                    <span className="min-w-0">
                      <span className="block text-[16px] font-bold leading-6">{c.label}{!nearby.partial && <span className="ml-1.5 font-normal text-[var(--s-muted)]">{c.count}</span>}</span>
                      {c.names.length > 0 && <span className="mt-0.5 line-clamp-3 block text-[14px] leading-5 text-[var(--s-muted)]">{c.names.join(', ')}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {here && <MapBox here={here} name={a.name} />}
        </section>
      )}

      {!!agents?.data.length && (
        <section id="agents" className="scroll-mt-32 pt-12">
          <Heading title={`Agents who know ${a.name}`} href="/agents" more="All agents" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">{agents.data.map((g, i) => <AgentPost key={g.id} agent={g} index={i} />)}</div>
        </section>
      )}
    </>
  );
}

const TINTS = ['#fbeb4f', '#82e0e5', '#ffc2cf', '#c9e8b4'];
const KINDS: Record<string, LucideIcon> = {
  schools: GraduationCap, health: Stethoscope, dining: Utensils, shopping: ShoppingCart, banks: Banknote, parks: Dumbbell, fuel: Fuel, police: Shield, worship: Church, transport: Bus,
};

function Heading({ title, href, more }: { title: string; href?: string; more?: string }) {
  return (
    <div className="mb-5 flex items-baseline justify-between gap-4">
      <h2 className="text-[23px] leading-7 lg:text-[28px] lg:leading-9">{title}</h2>
      {href && more && <Link href={href} className="flex shrink-0 items-center py-1 text-[15px] font-bold hover:opacity-70">{more} <ChevronRight size={18} aria-hidden /></Link>}
    </div>
  );
}

/** Long guides open at eight lines. */
function Story({ title, text }: { title: string; text: string }) {
  const el = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => { if (el.current) setLong(el.current.scrollHeight > el.current.clientHeight + 2); }, [text]);
  return (
    <div className="max-w-[68ch]">
      <h2 className="text-[20px] lg:text-[22px]">{title}</h2>
      <p ref={el} className={cn('mt-2 whitespace-pre-line text-[16px] leading-[25px] text-[var(--s-text)]', !open && 'line-clamp-[8]')}>{text}</p>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer py-2 text-[15.5px] font-bold">{open ? 'Less' : 'Read more'}</button>}
    </div>
  );
}

/** The map, or standing in the street: one at a time, so neither is cramped. */
function MapBox({ here, name }: { here: string; name: string }) {
  const [street, setStreet] = useState(false);
  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button type="button" aria-pressed={!street} onClick={() => setStreet(false)} className={cn(pill, street ? quiet : 'bg-black text-white')}>Map</button>
        <button type="button" aria-pressed={street} onClick={() => setStreet(true)} className={cn(pill, street ? 'bg-black text-white' : quiet)}>Street view</button>
      </div>
      <iframe key={String(street)} title={street ? `Street view of ${name}` : `Map of ${name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade"
        src={street ? `https://www.google.com/maps?layer=c&cbll=${here}&cbp=11,0,0,0,0&output=svembed` : `https://maps.google.com/maps?q=${here}&z=14&output=embed`}
        className="h-[340px] w-full rounded-2xl border-0 bg-[var(--s-fill)] lg:h-[460px]" />
    </div>
  );
}

/** Sections to jump to; the one on screen is marked. */
function Jump({ sections }: { sections: { id: string; label: string; n?: number }[] }) {
  const ids = sections.map((s) => s.id).join();
  const [at, setAt] = useState<string>();
  useEffect(() => {
    // The last section whose heading has reached the upper part of the screen.
    const look = () => setAt(ids.split(',').filter((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 240).pop());
    look();
    window.addEventListener('scroll', look, { passive: true });
    return () => window.removeEventListener('scroll', look);
  }, [ids]);
  if (sections.length < 2) return null;
  const now = at && ids.split(',').includes(at) ? at : sections[0].id;
  return (
    <nav aria-label="On this page" className="sticky top-14 z-30 -mx-4 mt-3 bg-white sm:-mx-6 lg:top-[72px]">
      <div className="scrollbar-hide flex gap-2 overflow-x-auto px-4 py-3 sm:px-6">
        {sections.map((s) => <a key={s.id} href={`#${s.id}`} aria-current={now === s.id ? 'true' : undefined} className={cn(pill, now === s.id ? 'bg-black text-white' : quiet)}>{s.label}{s.n ? <span className="font-medium tabular-nums opacity-70">{s.n}</span> : null}</a>)}
      </div>
    </nav>
  );
}
