'use client';

import { useState } from 'react';
import {
  AppWindow, ArrowUpDown, Baby, Bath, BookOpen, Car, Cctv, Check, Clapperboard, Coffee, ConciergeBell, CookingPot, DoorOpen, Droplets, Dumbbell, Fence, Flame, Flower2,
  Gamepad2, KeyRound, Laptop, Phone, Plug, ShieldCheck, ShoppingBasket, Smartphone, Sofa, Store, Sun, Sunset, Trees, Utensils, WashingMachine, Waves, Wifi, Zap, type LucideIcon,
} from 'lucide-react';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { skinFor } from './skins';
import { Band, Head, Inner } from './parts';

type Group = 'Unwind' | 'Every day' | 'Safe and secure' | 'Power and water' | 'In your home';

/** First match wins, so the particular comes before the general. */
const KNOWN: [RegExp, LucideIcon, Group][] = [
  [/parking|garage|\bcar\b|ev charg/i, Car, 'Every day'], [/solar/i, Sun, 'Power and water'], [/generator|backup/i, Zap, 'Power and water'], [/borehole|water|sewer/i, Droplets, 'Power and water'],
  [/underground power|electric(?!.*fence)|power/i, Plug, 'Power and water'], [/fib(re|er)|internet|wi-?fi/i, Wifi, 'Power and water'],
  [/pool|jacuzzi|sauna|steam|spa\b/i, Waves, 'Unwind'], [/gym|fitness|squash|tennis|basketball|track/i, Dumbbell, 'Unwind'], [/yoga|meditat|pilates/i, Flower2, 'Unwind'],
  [/play ?ground|kids|children|cr[eè]che|nursery/i, Baby, 'Unwind'], [/rooftop|terrace|sky ?(deck|garden)/i, Sunset, 'Unwind'], [/garden|park|landscap|green/i, Trees, 'Unwind'],
  [/cinema|theat|screening/i, Clapperboard, 'Unwind'], [/games?/i, Gamepad2, 'Unwind'], [/librar|reading/i, BookOpen, 'Unwind'], [/barbec|bbq|grill|fire ?pit/i, Flame, 'Unwind'], [/club|lounge/i, Sofa, 'Unwind'],
  [/co-? ?work|business|office|meeting|conference/i, Laptop, 'Every day'], [/caf[eé]|coffee/i, Coffee, 'Every day'], [/restaurant|dining|\bbar\b/i, Utensils, 'Every day'], [/supermarket|grocer/i, ShoppingBasket, 'Every day'],
  [/shop|retail|mall/i, Store, 'Every day'], [/concierge|reception/i, ConciergeBell, 'Every day'], [/elevator|lift/i, ArrowUpDown, 'Every day'], [/laundry|washing|dobi/i, WashingMachine, 'Every day'],
  [/cctv|camera/i, Cctv, 'Safe and secure'], [/fence/i, Fence, 'Safe and secure'], [/door lock|access|key ?card|biometric/i, KeyRound, 'Safe and secure'], [/intercom/i, Phone, 'Safe and secure'], [/gate/i, DoorOpen, 'Safe and secure'], [/guard|secur|alarm|fire/i, ShieldCheck, 'Safe and secure'],
  [/kitchen|cooker|oven|hob/i, CookingPot, 'In your home'], [/balcon/i, DoorOpen, 'In your home'], [/suite|bath/i, Bath, 'In your home'], [/smart/i, Smartphone, 'In your home'], [/window|glaz/i, AppWindow, 'In your home'],
];

interface Item { name: string; Icon: LucideIcon; group: Group }
const tidy = (s: string) => { const t = s.replace(/[-_]/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

function itemsOf(p: Property): Item[] {
  const seen = new Set<string>();
  const of = (list: string[] | undefined, home: boolean) => (list ?? []).map(tidy).filter((n) => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).map((name): Item => {
    const k = KNOWN.find(([re]) => re.test(name));
    return { name, Icon: k?.[1] ?? Check, group: home ? 'In your home' : k?.[2] === 'In your home' || !k ? 'Every day' : k[2] };
  });
  return [...of(p.features, false), ...of(p.unitFeatures, true)];
}

const ORDER: Group[] = ['Unwind', 'In your home', 'Every day', 'Safe and secure', 'Power and water'];
const font = { fontFamily: 'var(--tpl-font-heading)' } as const;

function Policies({ property }: { property: Property }) {
  const pets = property.petPolicy?.trim() || (property.petsAllowed === true ? 'Pets are welcome.' : property.petsAllowed === false ? 'Pets are not permitted.' : '');
  const lease = property.leaseTerms?.trim();
  if (!pets && !lease) return null;
  return (
    <dl className="mt-10 grid gap-x-12 gap-y-4 border-t border-[var(--l)] pt-6 text-[16px] sm:grid-cols-2">
      {pets && <div><dt className="font-medium">Pets</dt><dd className="mt-1 text-[var(--m)]">{pets}</dd></div>}
      {lease && <div><dt className="font-medium">Lease terms</dt><dd className="mt-1 text-[var(--m)]">{lease}</dd></div>}
    </dl>
  );
}

export function AmenitiesSection({ property, template, copy }: { property: Property; template?: string | null; copy?: SectionCopy }) {
  const skin = skinFor(template);
  const items = itemsOf(property);
  const groups = ORDER.map((g) => ({ name: g, items: items.filter((i) => i.group === g) })).filter((g) => g.items.length);
  const [at, setAt] = useState(0);
  const [more, setMore] = useState(false);
  if (!items.length) return null;
  const pics = [...new Set([...(property.galleryImages ?? []), property.heroImageUrl].filter(Boolean))] as string[];
  const how = skin.layouts.amenities;
  const head = <Head skin={skin} of="amenities" copy={copy} />;

  let body: React.ReactNode;
  if (how === 'tiles') {
    const shown = more ? items : items.slice(0, 12);
    body = (
      <>
        {head}
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {shown.map((i) => <li key={i.name} className="flex min-h-[124px] flex-col justify-between rounded-[var(--r)] bg-[var(--p)] p-4 sm:min-h-[150px] sm:p-5"><i.Icon size={28} strokeWidth={1.5} aria-hidden className="text-[var(--k)]" /><span className="text-[16.5px] leading-tight sm:text-[18px]">{i.name}</span></li>)}
        </ul>
        {items.length > 12 && <button type="button" aria-expanded={more} onClick={() => setMore((m) => !m)} className="mt-5 h-12 rounded-[var(--b)] border border-[var(--l)] px-6 text-[16px] font-medium hover:border-[var(--i)]">{more ? 'Show fewer' : `Show all ${items.length}`}</button>}
      </>
    );
  } else if (how === 'prose') {
    body = (
      <>
        {head}
        <div className="space-y-12 sm:space-y-16">
          {groups.map((g) => (
            <div key={g.name} className="grid gap-3 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-10">
              <p className="pt-2 text-[16px] text-[var(--m)]">{g.name}</p>
              <p className="text-[26px] leading-[1.35] sm:text-[38px] sm:leading-[1.3]" style={{ ...font, fontWeight: skin.heading.weight }}>
                {g.items.map((i, n) => <span key={i.name}><span className="transition-colors hover:text-[var(--k)]">{n ? i.name.charAt(0).toLowerCase() + i.name.slice(1) : i.name}</span>{n < g.items.length - 1 ? <span className="text-[var(--m)]">, </span> : '.'}</span>)}
              </p>
            </div>
          ))}
        </div>
      </>
    );
  } else if (how === 'cloud') {
    body = (
      <>
        {head}
        <ul className={cn('flex flex-wrap gap-2 sm:gap-3', skin.heading.center && 'justify-center')}>
          {items.map((i, n) => <li key={i.name} className={cn('flex h-12 items-center gap-2.5 rounded-full px-5 text-[16px] sm:h-[60px] sm:px-7 sm:text-[20px]', n % 7 === 2 ? 'bg-[var(--a)] text-[var(--ao)]' : 'border border-[var(--l)] bg-[var(--p)]')}><i.Icon size={21} strokeWidth={1.6} aria-hidden />{i.name}</li>)}
        </ul>
      </>
    );
  } else if (how === 'photo') {
    const now = groups[Math.min(at, groups.length - 1)]!;
    body = (
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--r)] lg:aspect-auto lg:min-h-[620px]">
          {groups.map((g, i) => pics.length > 0 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={g.name} src={pics[(i + 1) % pics.length]} alt="" loading="lazy" className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', i === at ? 'opacity-100' : 'opacity-0')} />
          ))}
        </div>
        <div>
          <Head skin={skin} of="amenities" copy={copy} center={false} className="!mb-7" />
          {groups.map((g, i) => (
            <div key={g.name} className="border-t border-[var(--l)] last:border-b">
              <button type="button" aria-expanded={i === at} onClick={() => setAt(i)} className="flex w-full items-center justify-between py-4 text-left text-[21px]" style={font}>{g.name}<span className="text-[16px] tabular-nums text-[var(--m)]">{g.items.length}</span></button>
              {g === now && <ul className="grid gap-x-6 gap-y-3 pb-6 sm:grid-cols-2">{g.items.map((x) => <li key={x.name} className="flex items-center gap-3 text-[16.5px]"><x.Icon size={20} strokeWidth={1.6} aria-hidden className="shrink-0 text-[var(--k)]" />{x.name}</li>)}</ul>}
            </div>
          ))}
        </div>
      </div>
    );
  } else if (how === 'table') {
    body = (
      <>
        {head}
        <ol className="border-t border-[var(--i)] sm:columns-2 sm:gap-x-12 lg:columns-3">
          {items.map((i, n) => <li key={i.name} className="flex break-inside-avoid items-baseline gap-4 border-b border-[var(--l)] py-3.5 text-[17px]"><span className="w-7 text-[14px] tabular-nums text-[var(--m)]">{String(n + 1).padStart(2, '0')}</span>{i.name}</li>)}
        </ol>
      </>
    );
  } else {
    body = (
      <>
        {head}
        <div className={cn('grid gap-4 md:grid-cols-2', groups.length >= 4 ? 'lg:grid-cols-4' : groups.length === 3 ? 'lg:grid-cols-3' : '')}>
          {groups.map((g, i) => (
            <div key={g.name} className={cn('rounded-[var(--r)] p-6 sm:p-7', i === 0 ? 'bg-[var(--i)] text-[var(--g)]' : 'bg-[var(--p)]', groups.length === 5 && i === 0 && 'md:col-span-2 lg:col-span-4')}>
              <p className="text-[22px] leading-tight" style={font}>{g.name}</p>
              <ul className={cn('mt-5 gap-3', groups.length === 5 && i === 0 ? 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4' : 'grid')}>
                {g.items.map((x) => <li key={x.name} className="flex items-center gap-3 text-[16px]"><x.Icon size={19} strokeWidth={1.6} aria-hidden className="shrink-0 opacity-70" />{x.name}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </>
    );
  }
  return <Band skin={skin}><Inner skin={skin}>{body}<Policies property={property} /></Inner></Band>;
}
