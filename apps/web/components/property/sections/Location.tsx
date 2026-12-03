'use client';

import { useState } from 'react';
import { ArrowUpRight, Building2, BedDouble, Dumbbell, GraduationCap, HeartPulse, Landmark, MapPin, Plane, ShoppingBag, ShoppingCart, TrainFront, Trees, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { googleMapsUrl } from '../../../lib/maps/google';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { skinFor, type Skin } from './skins';
import { Band, Head, Inner, Label, quiet, Title, useNear } from './parts';

const ICON: Record<string, LucideIcon> = {
  MALL: ShoppingBag, HOSPITAL: HeartPulse, TRANSPORT: TrainFront, AIRPORT: Plane, PARK: Trees, BANK: Landmark, SCHOOL: GraduationCap,
  RESTAURANT: UtensilsCrossed, GYM: Dumbbell, SUPERMARKET: ShoppingCart, HOTEL: BedDouble,
};

interface Place { name: string; type: string; far: string; km: number | null; Icon: LucideIcon; lat?: number; lng?: number }

function placesOf(p: Property): Place[] {
  return (p.amenities ?? []).map((a) => {
    const m = /([\d.]+)\s*(km|m)\b/i.exec(a.distance ?? '');
    const at = a as typeof a & { latitude?: number; longitude?: number };
    return { name: a.name, type: a.type, far: a.distance ?? '', km: m ? Number(m[1]) / (m[2]!.toLowerCase() === 'm' ? 1000 : 1) : null, Icon: ICON[a.type] ?? Building2, lat: at.latitude, lng: at.longitude };
  }).sort((a, b) => (a.km ?? 99) - (b.km ?? 99));
}

const VIEWS = [['map', 'Map'], ['street', 'Street view'], ['above', 'From above']] as const;

/** The map, the road outside or the view from above, in the page's own colours. */
function AreaMap({ property, skin, className, bar = 'top' }: { property: Property; skin: Skin; className?: string; bar?: 'top' | 'bottom' }) {
  const [view, setView] = useState<(typeof VIEWS)[number][0]>('map');
  const [box, near] = useNear<HTMLDivElement>();
  const at = property.address?.coordinates;
  const q = at?.lat && at?.lng ? `${at.lat},${at.lng}` : '';
  const address = [property.address?.street, property.address?.neighborhood, property.address?.city].filter(Boolean).join(', ');
  const src = view === 'street' ? `https://www.google.com/maps?layer=c&cbll=${q}&cbp=11,0,0,0,0&output=svembed`
    : `https://maps.google.com/maps?q=${q || encodeURIComponent(`${address}, Kenya`)}&z=${view === 'above' ? 18 : 15}${view === 'above' ? '&t=k' : ''}&output=embed`;
  return (
    <div ref={box} className={cn('relative overflow-hidden bg-[var(--p)]', className)}>
      {near && <iframe key={view} title={`${VIEWS.find((v) => v[0] === view)![1]} of ${property.name}`} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen className="absolute inset-0 h-full w-full border-0" style={{ filter: view === 'map' ? skin.map : undefined }} />}
      {q && (
        <div role="tablist" aria-label="What to show" className={cn('absolute right-3 z-10 flex rounded-[max(var(--b),4px)] bg-[var(--g)] p-1 shadow-[0_2px_12px_rgb(0_0_0/0.18)]', bar === 'top' ? 'top-3' : 'bottom-8')}>
          {VIEWS.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} onClick={() => setView(k)} className={cn('h-9 rounded-[max(calc(var(--b)-4px),2px)] px-3 text-[14px] font-medium transition-colors', view === k ? 'bg-[var(--i)] text-[var(--g)]' : 'text-[var(--i)] hover:bg-[var(--p)]')}>{l}</button>)}
        </div>
      )}
    </div>
  );
}

const Go = ({ property, className }: { property: Property; className?: string }) => (
  <a href={googleMapsUrl(property.address)} target="_blank" rel="noreferrer noopener" className={cn(quiet, className)}>Get directions <ArrowUpRight size={17} aria-hidden /></a>
);

/** Nearest first: icon, name, distance. */
function Nearby({ places, max = 7, rule = true }: { places: Place[]; max?: number; rule?: boolean }) {
  return (
    <ul>
      {places.slice(0, max).map((a) => (
        <li key={a.name} className={cn('flex items-center gap-3.5 py-3 text-[16px]', rule && 'border-b border-[var(--l)] last:border-0')}>
          <a.Icon size={20} strokeWidth={1.6} aria-hidden className="shrink-0 text-[var(--k)]" /><span className="min-w-0 flex-1">{a.name}</span>{a.far && <span className="shrink-0 tabular-nums text-[var(--m)]">{a.far}</span>}
        </li>
      ))}
    </ul>
  );
}

const About = ({ property, className }: { property: Property; className?: string }) => (property.areaDescription?.trim()
  ? <p className={cn('max-w-[60ch] whitespace-pre-line text-[17px] leading-relaxed text-[var(--m)]', className)}>{property.areaDescription.trim()}</p> : null);

export function LocationSection({ property, template, copy }: { property: Property; template?: string | null; copy?: SectionCopy }) {
  const skin = skinFor(template);
  const places = placesOf(property);
  const a = property.address;
  const where = [a?.street, a?.neighborhood, a?.city].filter(Boolean).join(', ');
  const how = skin.layouts.location;
  const map = (className: string, bar?: 'top' | 'bottom') => <AreaMap property={property} skin={skin} className={className} bar={bar} />;

  // The whole width is the map, with a sheet of facts lying on it.
  if (how === 'sheet') return (
    <Band skin={skin} flush>
      <div className="relative">
        {map('h-[440px] lg:!absolute lg:inset-0 lg:h-full')}
        <Inner skin={skin} className="pointer-events-none relative lg:flex lg:min-h-[740px] lg:items-center lg:py-16">
          <div className="pointer-events-auto relative z-10 -mt-14 mb-16 bg-[var(--g)] p-6 shadow-[0_20px_60px_rgb(0_0_0/0.18)] sm:p-9 lg:m-0 lg:w-[440px]" style={{ borderRadius: 'var(--r)' }}>
            <Head skin={skin} of="location" copy={copy} center={false} className="!mb-4" />
            <p className="text-[17px]">{where}</p>
            <About property={property} className="mt-3 !text-[16px]" />
            {places.length > 0 && <div className="mt-5 border-t border-[var(--l)]"><Nearby places={places} max={5} /></div>}
            <Go property={property} className="mt-5 w-full" />
          </div>
        </Inner>
      </div>
    </Band>
  );

  // The neighbourhood's name does the talking, the map lies wide beneath it.
  if (how === 'headline') return (
    <Band skin={skin}>
      <Inner skin={skin}>
        <Label skin={skin} of="location" />
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div><p className="mb-2 text-[18px] text-[var(--m)]">{copy?.heading?.trim() || skin.words.location}</p><Title skin={skin} text={(a?.neighborhood || a?.city || property.name).replace(/ ward$/i, '')} className="!text-[clamp(52px,11vw,168px)] !leading-[0.9]" /></div>
          <Go property={property} />
        </div>
        <p className="mt-6 text-[17px]">{where}</p>
        <About property={property} className="mt-2" />
        {map('mt-10 h-[380px] rounded-[var(--r)] sm:h-[520px]')}
        {places.length > 0 && (
          <ul className="mt-10 grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-4">
            {places.slice(0, 8).map((p) => <li key={p.name}><p className="text-[30px] leading-none tabular-nums" style={{ fontFamily: 'var(--tpl-font-heading)' }}>{p.far || <p.Icon size={28} strokeWidth={1.4} />}</p><p className="mt-2.5 text-[16px] leading-snug text-[var(--m)]">{p.name}</p></li>)}
          </ul>
        )}
      </Inner>
    </Band>
  );

  // Everything nearby, set out along one road at its true distance.
  if (how === 'ruler') {
    const on = places.filter((p) => p.km !== null).slice(0, 8);
    const end = Math.max(1, Math.ceil(Math.max(...on.map((p) => p.km!), 0.5) * 1.12 * 2) / 2);
    return (
      <Band skin={skin}>
        <Inner skin={skin}>
          <Head skin={skin} of="location" copy={copy}>{where}</Head>
          {on.length > 2 && (
            <>
              <div className="relative mb-14 hidden h-[400px] lg:block">
                <div className="absolute inset-x-0 top-1/2 h-px bg-[var(--i)]" />
                <span className="absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[var(--a)]" />
                {on.map((p, i) => {
                  const up = i % 2 === 0;
                  const tall = [166, 166, 68, 68][i % 4]!;
                  return (
                    <div key={p.name} className="absolute top-1/2" style={{ left: `${(p.km! / end) * 92 + 2}%` }}>
                      <span className={cn('absolute left-0 w-px bg-[var(--l)]', up ? 'bottom-0' : 'top-0')} style={{ height: tall }} />
                      <span className="absolute -left-[4px] -top-[4px] h-[9px] w-[9px] rounded-full bg-[var(--i)]" />
                      <div className="absolute left-3 w-[176px] text-[15px] leading-tight" style={up ? { bottom: tall - 40 } : { top: tall - 40 }}><p className="text-[18px] font-medium tabular-nums">{p.far}</p><p className="mt-0.5 text-[var(--m)]">{p.name}</p></div>
                    </div>
                  );
                })}
                <p className="absolute left-0 top-[calc(50%+16px)] text-[15px] text-[var(--m)]">Home</p>
              </div>
              <div className="mb-10 lg:hidden"><Nearby places={places} /></div>
            </>
          )}
          {on.length <= 2 && places.length > 0 && <div className="mb-10"><Nearby places={places} /></div>}
          {map('h-[360px] rounded-[var(--r)] sm:h-[480px]')}
          <div className="mt-6 flex flex-wrap items-start justify-between gap-5"><About property={property} /><Go property={property} /></div>
        </Inner>
      </Band>
    );
  }

  // A plain, ruled register beside a tall map.
  if (how === 'ledger') return (
    <Band skin={skin}>
      <Inner skin={skin} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <div>
          <Head skin={skin} of="location" copy={copy} center={false} />
          <dl className="border-t border-[var(--i)] text-[16px]">
            <div className="grid grid-cols-[110px_1fr] gap-4 border-b border-[var(--l)] py-4"><dt className="text-[var(--m)]">Address</dt><dd>{where}</dd></div>
            {Object.entries(places.reduce<Record<string, Place[]>>((g, p) => { (g[p.type] ??= []).push(p); return g; }, {})).map(([type, list]) => (
              <div key={type} className="grid grid-cols-[110px_1fr] gap-4 border-b border-[var(--l)] py-4">
                <dt className="text-[var(--m)]">{type.charAt(0) + type.slice(1).toLowerCase()}{list.length > 1 ? 's' : ''}</dt>
                <dd className="space-y-1.5">{list.map((p) => <p key={p.name} className="flex justify-between gap-4"><span>{p.name}</span><span className="shrink-0 tabular-nums text-[var(--m)]">{p.far}</span></p>)}</dd>
              </div>
            ))}
          </dl>
          <About property={property} className="mt-7" />
          <Go property={property} className="mt-7" />
        </div>
        {map('h-[420px] rounded-[var(--r)] lg:h-auto lg:min-h-[640px]')}
      </Inner>
    </Band>
  );

  // Home in the middle, the neighbourhood round it at its real distance and direction.
  if (how === 'orbit') {
    const home = a?.coordinates;
    const on = places.filter((p) => p.km !== null).slice(0, 7);
    const far = Math.max(...on.map((p) => p.km!), 0.1);
    if (on.length > 2) return (
      <Band skin={skin}>
        <Inner skin={skin} className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16">
          <div>
            <Head skin={skin} of="location" copy={copy} center={false} className="!mb-5">{where}</Head>
            <About property={property} />
            <div className="mt-6"><Nearby places={on} /></div>
            <Go property={property} className="mt-6" />
          </div>
          <div className="relative mx-auto aspect-square w-full max-w-[600px]">
            {[1, 0.68, 0.36].map((k) => <span key={k} aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--l)]" style={{ width: `${k * 100}%`, height: `${k * 100}%` }}><span className="absolute -top-[11px] left-1/2 -translate-x-1/2 bg-[var(--g)] px-2 text-[14px] tabular-nums text-[var(--m)]">{(far * k * 1.08).toFixed(1)} km</span></span>)}
            <span className="absolute left-1/2 top-1/2 flex h-[88px] w-[88px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--a)] text-[var(--ao)]"><MapPin size={30} strokeWidth={1.7} aria-hidden /></span>
            {on.map((p, i) => {
              const turn = p.lat && p.lng && home?.lat ? Math.atan2((p.lng - home.lng) * Math.cos((home.lat * Math.PI) / 180), p.lat - home.lat) : (i / on.length) * Math.PI * 2 + 0.5;
              const out = 13 + (p.km! / (far * 1.08)) * 37;
              return (
                <span key={p.name} title={`${p.name}, ${p.far}`} className="group absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--l)] bg-[var(--p)] shadow-sm transition-transform hover:z-10 hover:scale-110" style={{ left: `${50 + Math.sin(turn) * out}%`, top: `${50 - Math.cos(turn) * out}%` }}>
                  <p.Icon size={20} strokeWidth={1.7} aria-hidden />
                  <span className="pointer-events-none absolute top-full mt-1.5 hidden whitespace-nowrap rounded-[6px] bg-[var(--i)] px-2 py-1 text-[13.5px] text-[var(--g)] lg:group-hover:block">{p.name}</span>
                </span>
              );
            })}
          </div>
        </Inner>
        <Inner skin={skin}>{map('mt-12 h-[340px] rounded-[var(--r)] sm:h-[420px]')}</Inner>
      </Band>
    );
  }

  // Map and facts, side by side.
  return (
    <Band skin={skin}>
      <Inner skin={skin}>
        <Head skin={skin} of="location" copy={copy} className="!mb-7">{where}</Head>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-10">
          {map('h-[380px] rounded-[var(--r)] lg:h-auto lg:min-h-[540px]')}
          <div className="flex flex-col">
            <About property={property} className="mb-5" />
            {places.length > 0 ? <Nearby places={places} /> : !property.areaDescription && (
              <div className="relative min-h-[240px] flex-1 overflow-hidden rounded-[var(--r)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={property.areaPhotos?.[0]?.url ?? property.galleryImages?.[1] ?? property.heroImageUrl} alt={`${property.name}, ${a?.neighborhood ?? ''}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
              </div>
            )}
            <Go property={property} className="mt-5 self-start" />
          </div>
        </div>
      </Inner>
    </Band>
  );
}
