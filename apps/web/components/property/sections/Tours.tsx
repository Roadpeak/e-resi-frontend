'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, Box, Clapperboard, Headset, PersonStanding, type LucideIcon } from 'lucide-react';
import { twinsApi } from '../../../lib/api/twins';
import { fileUrl } from '../../../lib/media/files';
import { filmCover, playbackVideoUrl } from '../../../lib/media/video';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property, TourScene } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { hasTours } from './has-tours';
import { skinFor, type Skin } from './skins';
import { Band, button, Head, Inner, useNear } from './parts';

type Kind = 'film' | '3d' | 'vr' | 'street';
interface Tour { kind: Kind; href: string; name: string; line: string; act: string; Icon: LucideIcon; image?: string; film?: string; pano?: string; place?: { lat: number; lng: number } }

/**
 * What each tour really is, shown by itself: the film moving, the model as it
 * opens, the room turning, the block from above. A picture of the thing does what
 * four drawings of a camera, a cube, a headset and an arrow could not.
 */
function useTours(p: Property): Tour[] {
  const { data: models = [] } = useQuery({ queryKey: ['twin', p.slug], queryFn: () => twinsApi.list(p.slug), enabled: !!p.has3DTour, staleTime: 300_000 });
  const pics = [...new Set([p.heroImageUrl, ...(p.galleryImages ?? [])].filter(Boolean))] as string[];
  const pic = (n: number) => pics[n % Math.max(1, pics.length)];
  const film = p.cinematicScenes?.[0];
  const photo = (p as Property & { tourScenesVR?: TourScene[] }).tourScenesVR?.find((s) => s.imageUrl)?.imageUrl;
  const at = p.address?.coordinates;
  const base = `/${p.slug}/tour`;
  return [
    ...(p.hasCinematicTour ? [{ kind: 'film' as const, href: `${base}/cinematic`, name: 'Scroll-through film', line: 'Scroll, and you walk through the homes at your own pace.', act: 'Start walking', Icon: Clapperboard, image: (film && filmCover(film)) ?? pic(0), film: film?.videoUrl }] : []),
    ...(p.has3DTour ? [{ kind: '3d' as const, href: `${base}/3d`, name: '3D walkthrough', line: 'Go from room to room, or lift the roof off and look in.', act: 'Walk around', Icon: Box, image: models.find((m) => m.posterUrl)?.posterUrl ?? pic(1) }] : []),
    ...(p.hasVRTour ? [{ kind: 'vr' as const, href: `${base}/vr`, name: '360° and VR', line: 'Stand in the room. Turn your phone, or put on a headset.', act: 'Look around', Icon: Headset, image: pic(2), pano: models.flatMap((m) => m.waypoints).find((w) => w.panoramaUrl)?.panoramaUrl ?? photo }] : []),
    ...(at?.lat && at?.lng ? [{ kind: 'street' as const, href: `${base}/street`, name: 'The street outside', line: 'See the road, the neighbours and the way in.', act: 'Go outside', Icon: PersonStanding, image: p.areaPhotos?.[0]?.url, place: { lat: at.lat, lng: at.lng } }] : []),
  ];
}

/** The tour itself, filling its box. Only runs while it can be seen. */
function Preview({ tour, className }: { tour: Tour; className?: string }) {
  const [box, near] = useNear<HTMLDivElement>();
  const video = useRef<HTMLVideoElement>(null);
  const [still, setStill] = useState(false);
  // The picture is drawn 1.35 times as tall as its box and twice as wide as that: one whole turn.
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || !tour.pano) return undefined;
    const ro = new ResizeObserver(() => setTurn(Math.round(el.clientHeight * 2.7)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [box, tour.pano]);
  useEffect(() => setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches), []);
  useEffect(() => {
    const el = video.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) void el.play().catch(() => undefined); else el.pause(); }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [near, still]);

  return (
    <div ref={box} aria-hidden className={cn('absolute inset-0 overflow-hidden bg-[#1a1c20]', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {tour.image && <img src={tour.image} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      {near && tour.film && !still && <video ref={video} src={fileUrl(playbackVideoUrl(tour.film.replace(/\.web\.mp4$/, '.web-720.mp4')))} poster={tour.image} muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />}
      {near && tour.pano && turn > 0 && <div className="tour-turn absolute inset-0" style={{ backgroundImage: `url("${fileUrl(tour.pano)}")`, '--turn': `${-turn}px` } as React.CSSProperties} />}
      {near && tour.place && !tour.image && (
        // Google's own buttons and card are round the edge, so the frame is drawn larger than its box and cropped.
        <iframe title="" tabIndex={-1} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://maps.google.com/maps?q=${tour.place.lat},${tour.place.lng}&z=18&t=k&output=embed`} className="pointer-events-none absolute -left-[20%] -top-[45%] h-[190%] w-[140%] border-0" />
      )}
    </div>
  );
}

const shade = 'absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent';

/** One big screen and a list that changes it. */
function Stage({ tours }: { tours: Tour[] }) {
  const [at, setAt] = useState(0);
  const now = tours[at] ?? tours[0]!;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
      <Link href={now.href} className="group relative block aspect-[4/5] overflow-hidden rounded-[var(--r)] sm:aspect-[16/10]">
        {tours.map((t, i) => <div key={t.kind} className={cn('absolute inset-0 transition-opacity duration-700', i === at ? 'opacity-100' : 'opacity-0')}><Preview tour={t} /></div>)}
        <span className={shade} />
        <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4 text-white sm:inset-x-8 sm:bottom-8">
          <span className="max-w-[34ch] text-[18px] leading-snug sm:text-[22px]">{now.line}</span>
          <span className={cn(button, 'hidden sm:inline-flex')}>{now.act} <ArrowRight size={18} aria-hidden /></span>
        </span>
      </Link>
      <ul className="border-t border-[var(--l)]">
        {tours.map((t, i) => (
          <li key={t.kind} className="border-b border-[var(--l)]">
            <Link href={t.href} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} className="flex items-center gap-4 py-5 lg:py-7">
              <t.Icon size={24} strokeWidth={1.6} aria-hidden className={i === at ? 'text-[var(--k)]' : 'text-[var(--m)]'} />
              <span className={cn('flex-1 text-[20px] transition-colors', i === at ? 'text-[var(--i)]' : 'text-[var(--m)]')} style={{ fontFamily: 'var(--tpl-font-heading)' }}>{t.name}</span>
              <ArrowRight size={19} aria-hidden className={cn('transition-transform', i === at ? 'translate-x-1' : 'text-[var(--m)]')} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tall doors side by side; the one you are at opens. */
function Columns({ tours }: { tours: Tour[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="flex flex-col gap-2 md:h-[640px] md:flex-row md:gap-3">
      {tours.map((t, i) => (
        <Link key={t.kind} href={t.href} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)}
          className={cn('group relative h-[230px] overflow-hidden rounded-[var(--r)] text-white transition-[flex-grow] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:h-auto md:basis-0', i === at ? 'md:grow-[3.4]' : 'md:grow')}>
          <Preview tour={t} />
          <span className={shade} />
          <span className="absolute inset-x-5 bottom-5 md:inset-x-6 md:bottom-7">
            <t.Icon size={26} strokeWidth={1.6} aria-hidden />
            <span className={cn('mt-3 block text-[24px] leading-tight', i === at ? 'md:text-[30px]' : 'md:text-[21px]')} style={{ fontFamily: 'var(--tpl-font-heading)' }}>{t.name}</span>
            <span className={cn('mt-1.5 block max-w-[36ch] text-[16px] text-white/85', i !== at && 'md:hidden')}>{t.line}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** The film large, the rest fitted round it. */
function Mosaic({ tours }: { tours: Tour[] }) {
  const n = tours.length;
  return (
    <div className={cn('grid gap-3 sm:gap-4', n > 1 && 'md:grid-cols-4 md:grid-rows-2', n > 1 ? 'md:h-[620px]' : '')}>
      {tours.map((t, i) => (
        <Link key={t.kind} href={t.href} className={cn('group relative min-h-[260px] overflow-hidden rounded-[var(--r)] text-white',
          i === 0 && (n > 1 ? 'min-h-[400px] md:col-span-2 md:row-span-2 md:min-h-0' : 'min-h-[520px]'),
          n === 2 && i === 1 && 'md:col-span-2 md:row-span-2', n === 3 && i > 0 && 'md:col-span-2', n === 4 && i === 1 && 'md:col-span-2', 'md:min-h-0')}>
          <div className="absolute inset-0 transition-transform duration-[1400ms] ease-out group-hover:scale-[1.05]"><Preview tour={t} /></div>
          <span className={shade} />
          <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3">
            <span className="min-w-0"><span className={cn('block leading-tight', i === 0 ? 'text-[28px] sm:text-[36px]' : 'text-[20px]')} style={{ fontFamily: 'var(--tpl-font-heading)' }}>{t.name}</span>{i === 0 && <span className="mt-1.5 block max-w-[36ch] text-[16px] text-white/85">{t.line}</span>}</span>
            <span className={cn('flex shrink-0 items-center justify-center rounded-full bg-white text-black transition-transform group-hover:scale-110', i === 0 ? 'h-14 w-14' : 'h-11 w-11')}><t.Icon size={i === 0 ? 24 : 19} strokeWidth={1.8} aria-hidden /></span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Very large names; the picture comes up beside the one you are on. */
function Index({ tours }: { tours: Tour[] }) {
  const [at, setAt] = useState(0);
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-center">
      <ul className="border-t border-[var(--l)]">
        {tours.map((t, i) => (
          <li key={t.kind} className="border-b border-[var(--l)]">
            <Link href={t.href} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} className="group block py-5 sm:py-7">
              <span className="relative mb-4 block aspect-[16/10] overflow-hidden rounded-[var(--r)] lg:hidden"><Preview tour={t} /></span>
              <span className="flex items-baseline justify-between gap-4">
                <span className={cn('text-[30px] leading-none transition-[color,transform] duration-500 sm:text-[46px]', i === at ? 'lg:translate-x-3' : 'lg:text-[var(--m)]')} style={{ fontFamily: 'var(--tpl-font-heading)', letterSpacing: 'var(--tpl-heading-tracking)' }}>{t.name}</span>
                <ArrowUpRight size={26} strokeWidth={1.4} aria-hidden className="shrink-0 self-center" />
              </span>
              <span className="mt-2.5 block text-[16px] text-[var(--m)]">{t.line}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="relative hidden aspect-[4/5] overflow-hidden rounded-[var(--r)] lg:block">
        {tours.map((t, i) => <div key={t.kind} className={cn('absolute inset-0 transition-opacity duration-500', i === at ? 'opacity-100' : 'opacity-0')}><Preview tour={t} /></div>)}
      </div>
    </div>
  );
}

/** A card each, picture over words. */
function Cards({ tours }: { tours: Tour[] }) {
  const n = tours.length;
  return (
    <div className={cn('grid gap-4 sm:grid-cols-2', n === 3 && 'lg:grid-cols-3', n === 4 && 'lg:grid-cols-4')}>
      {tours.map((t) => (
        <Link key={t.kind} href={t.href} className={cn('group flex flex-col overflow-hidden rounded-[var(--r)] bg-[var(--p)]', n === 1 && 'sm:col-span-2')}>
          <span className={cn('relative block overflow-hidden', n === 1 ? 'aspect-[16/8]' : 'aspect-[4/3] lg:aspect-[4/5]')}><Preview tour={t} className="transition-transform duration-[1200ms] group-hover:scale-105" /></span>
          <span className="flex flex-1 flex-col p-5 sm:p-6">
            <span className="text-[22px] leading-tight" style={{ fontFamily: 'var(--tpl-font-heading)' }}>{t.name}</span>
            <span className="mt-2 text-[16px] leading-snug text-[var(--m)]">{t.line}</span>
            <span className="mt-auto flex items-center gap-2 pt-5 text-[16px] font-medium text-[var(--k)]"><t.Icon size={19} aria-hidden /> {t.act}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Words on one side, a tall run of pictures on the other. */
function Split({ tours, skin, copy }: { tours: Tour[]; skin: Skin; copy?: SectionCopy }) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
      <div className="lg:sticky lg:top-32 lg:self-start">
        <Head skin={skin} of="tours" copy={copy} center={false} className="!mb-7">Explore from wherever you are, before you visit.</Head>
        <ul className="hidden lg:block">{tours.map((t) => <li key={t.kind}><Link href={t.href} className="flex items-center gap-3 py-2.5 text-[17px] text-[var(--m)] transition-colors hover:text-[var(--i)]"><t.Icon size={20} strokeWidth={1.6} aria-hidden /> {t.name}</Link></li>)}</ul>
      </div>
      <div className="space-y-4 sm:space-y-6">
        {tours.map((t, i) => (
          <Link key={t.kind} href={t.href} className={cn('group block', i % 2 && 'lg:ml-16')}>
            <span className="relative block aspect-[4/3] overflow-hidden rounded-[var(--r)] sm:aspect-[16/10]"><Preview tour={t} className="transition-transform duration-[1200ms] group-hover:scale-[1.04]" /></span>
            <span className="mt-4 flex items-start justify-between gap-5"><span><span className="block text-[24px] leading-tight" style={{ fontFamily: 'var(--tpl-font-heading)' }}>{t.name}</span><span className="mt-1 block text-[16px] text-[var(--m)]">{t.line}</span></span><ArrowUpRight size={24} strokeWidth={1.5} aria-hidden className="mt-1 shrink-0 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ToursSection({ property, template, copy }: { property: Property; template?: string | null; copy?: SectionCopy }) {
  const skin = skinFor(template);
  const tours = useTours(property);
  if (!hasTours(property)) return null;
  const how = skin.layouts.tours;
  return (
    <Band skin={skin}>
      <Inner skin={skin}>
        {how !== 'split' && <Head skin={skin} of="tours" copy={copy}>Explore {property.name} from wherever you are, before you visit.</Head>}
        {how === 'stage' ? <Stage tours={tours} /> : how === 'columns' ? <Columns tours={tours} /> : how === 'mosaic' ? <Mosaic tours={tours} />
          : how === 'index' ? <Index tours={tours} /> : how === 'cards' ? <Cards tours={tours} /> : <Split tours={tours} skin={skin} copy={copy} />}
      </Inner>
    </Band>
  );
}
