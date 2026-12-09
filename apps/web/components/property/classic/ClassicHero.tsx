'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Box, Clapperboard, Headset, Images } from 'lucide-react';
import { playbackVideoUrl } from '../../../lib/media/video';
import type { Property } from '../../../lib/types';
import { cn, formatPrice, getStatusLabel } from '../../../lib/utils';
import { ChatWithDeveloper } from '../../chat/ChatWithDeveloper';
import { PropertyMediaLightbox } from '../PropertyMediaLightbox';
import { factsOf, photosOf, placeOf } from './data';
import { heading, solid, toBooking, wrap } from './ui';
import { CallSeller } from '../CallSeller';

interface Props { property: Property; heroStyle: string; ctaLabel: string; overlay: boolean }

const pill = 'inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-[15px] font-medium text-[#141414] shadow-[0_2px_14px_rgb(0_0_0/0.16)] transition-transform hover:scale-[1.03]';

function Media({ property, src, priority, sizes }: { property: Property; src?: string; priority?: boolean; sizes: string }) {
  const image = src ?? property.heroImageUrl;
  if (!src && property.heroVideoUrl) return <video src={playbackVideoUrl(property.heroVideoUrl)} poster={property.heroImageUrl || undefined} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />;
  return image ? <Image src={image} alt={property.name} fill priority={priority} sizes={sizes} className="object-cover" /> : null;
}

/** A long name gets smaller letters, so it stays on two lines at most. */
const nameSize = (n: string) => (n.length <= 13 ? 'text-[clamp(44px,8vw,116px)]' : n.length <= 22 ? 'text-[clamp(40px,6vw,88px)]' : 'text-[clamp(34px,4.6vw,66px)]');

function Status({ property, onDark }: { property: Property; onDark?: boolean }) {
  const where = placeOf(property);
  return (
    <p className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[16px]', onDark ? 'text-white/85' : 'text-[#63635f]')}>
      <span className={cn('font-semibold', onDark ? 'text-white' : 'text-[#141414]')}>{getStatusLabel(property.status, property.completionDate)}</span>
      {where && <><span aria-hidden>·</span><a href="#location" className="hover:underline">{where}</a></>}
    </p>
  );
}

function Price({ property, onDark, className }: { property: Property; onDark?: boolean; className?: string }) {
  if (!(property.priceFrom > 0)) return null;
  return (
    <p className={className}>
      <span className={cn('block text-[15px]', onDark ? 'text-white/75' : 'text-[#63635f]')}>Homes from</span>
      <span className={cn('mt-1 block text-[30px] font-semibold leading-none tracking-[-0.025em] sm:text-[36px]', onDark ? 'text-white' : 'text-[#141414]')} style={heading}>{formatPrice(property.priceFrom, property.currency)}</span>
    </p>
  );
}

function Name({ property, className }: { property: Property; className?: string }) {
  return <h1 className={cn('text-balance font-semibold [overflow-wrap:anywhere]', className)} style={{ ...heading, lineHeight: 0.98, letterSpacing: '-0.045em', marginLeft: '-0.045em' }}>{property.name}</h1>;
}

function Actions({ property, ctaLabel, onDark }: { property: Property; ctaLabel: string; onDark?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={toBooking} className={solid}>{ctaLabel}</button>
      <ChatWithDeveloper propertySlug={property.slug} tone={onDark ? 'dark' : 'light'} variant="icon" label="Chat with the developer" />
      <CallSeller property={property} tone={onDark ? 'dark' : 'light'} />
    </div>
  );
}

/** Straight into the tours it has. */
function Tours({ property, className }: { property: Property; className?: string }) {
  const tours = [
    property.hasCinematicTour && { href: 'cinematic', label: 'Film', Icon: Clapperboard },
    property.has3DTour && { href: '3d', label: '3D', Icon: Box },
    property.hasVRTour && { href: 'vr', label: '360°', Icon: Headset },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof Box }[];
  if (!tours.length) return null;
  return <div className={cn('flex gap-2', className)}>{tours.map(({ href, label, Icon }) => <Link key={href} href={`/${property.slug}/tour/${href}`} className={pill}><Icon size={18} strokeWidth={1.8} aria-hidden />{label}</Link>)}</div>;
}

/**
 * Photos first: the name on clean white, then three pictures side by side. On a
 * phone the same pictures are swiped through, edge to edge. Nothing is written on
 * the photos, so it works with whatever a developer uploads.
 */
function PhotosHero({ property }: { property: Property }) {
  const photos = photosOf(property);
  const shown = photos.slice(0, 8);
  const [open, setOpen] = useState<number | null>(null);
  const [at, setAt] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const grid = shown.length >= 3 ? 'md:grid-cols-[2fr_1fr] md:grid-rows-2' : shown.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-1';

  return (
    <section className="flex flex-col bg-white pt-[68px] md:pt-[100px]">
      <div className={cn(wrap, 'order-2 pt-6 md:order-1 md:pt-0')}>
        <Status property={property} />
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 md:mt-4">
          <Name property={property} className={cn('min-w-0 max-w-[980px] text-[#141414]', nameSize(property.name))} />
          <Price property={property} className="md:pb-2 md:text-right" />
        </div>
      </div>

      {shown.length > 0 && (
        <div className="relative order-1 w-full md:order-2 md:mx-auto md:mt-8 md:max-w-[1440px] md:px-10">
          <div
            ref={row}
            onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
            className={cn('scrollbar-hide flex h-[min(58svh,480px)] snap-x snap-mandatory overflow-x-auto md:grid md:h-[clamp(400px,calc(100svh-310px),720px)] md:snap-none md:gap-2.5 md:overflow-hidden md:rounded-[28px]', grid)}
          >
            {shown.map((src, i) => (
              <button key={src} type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${photos.length}`}
                className={cn('group relative h-full w-full shrink-0 cursor-pointer snap-start overflow-hidden bg-[#f3f3f1] md:w-auto', i === 0 && shown.length >= 3 && 'md:row-span-2', i > 2 && 'md:hidden')}>
                <span className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                  <Media property={property} src={i === 0 ? undefined : src} priority={i === 0} sizes={i === 0 ? '(max-width: 768px) 100vw, 66vw' : '(max-width: 768px) 100vw, 34vw'} />
                </span>
              </button>
            ))}
          </div>
          <Tours property={property} className="absolute bottom-4 left-4 md:bottom-5 md:left-[60px]" />
          {photos.length > 1 && (
            <>
              <button type="button" onClick={() => setOpen(0)} className={cn(pill, 'absolute bottom-5 right-[60px] hidden md:inline-flex')}><Images size={18} strokeWidth={1.8} aria-hidden />All {photos.length} photos</button>
              <button type="button" onClick={() => setOpen(at)} aria-label={`See all ${photos.length} photos`} className="absolute bottom-4 right-4 h-9 rounded-full bg-black/60 px-3.5 text-[14px] font-medium tabular-nums text-white md:hidden">{at + 1} / {photos.length}</button>
            </>
          )}
        </div>
      )}
      <PropertyMediaLightbox open={open !== null} onClose={() => setOpen(null)} startAt={open ?? 0} propertyName={property.name} photos={photos.map((url) => ({ id: url, url }))}
        areaPhotos={property.areaPhotos ?? []} latitude={property.address?.coordinates?.lat} longitude={property.address?.coordinates?.lng} address={placeOf(property)} />
    </section>
  );
}

/** One picture or film across the whole screen, with the name on it. */
function CinematicHero({ property, ctaLabel, overlay }: Omit<Props, 'heroStyle'>) {
  return (
    <section className="relative flex min-h-[min(100svh,960px)] items-end overflow-hidden bg-[#1c1c1c]">
      <Media property={property} priority sizes="100vw" />
      {/* What keeps white words readable on any photo. `overlay` only governs the shade at the top. */}
      <div aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgb(0 0 0 / .82) 0%, rgb(0 0 0 / .62) 18%, rgb(0 0 0 / .3) 42%, rgb(0 0 0 / .06) 66%, transparent 82%)' }} />
      {overlay && <div aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/35 to-transparent" />}
      <div className={cn(wrap, 'relative pb-10 pt-32 sm:pb-14')}>
        <Status property={property} onDark />
        <Name property={property} className={cn('mt-4 max-w-[1100px] text-white', nameSize(property.name))} />
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6"><Price property={property} onDark /><Actions property={property} ctaLabel={ctaLabel} onDark /></div>
      </div>
    </section>
  );
}

/** The picture on one side, the facts on the other. */
function SplitHero({ property, ctaLabel }: { property: Property; ctaLabel: string }) {
  return (
    <section className="bg-white pt-[68px] lg:pt-[92px]">
      <div className="mx-auto grid max-w-[1440px] lg:min-h-[calc(100svh-120px)] lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:px-10">
        <div className="relative h-[min(56svh,460px)] overflow-hidden bg-[#f3f3f1] lg:h-auto lg:rounded-[28px]"><Media property={property} priority sizes="(max-width: 1024px) 100vw, 56vw" /></div>
        <div className="flex flex-col justify-center px-5 pt-8 sm:px-10 lg:px-0 lg:py-10">
          <Status property={property} />
          <Name property={property} className="mt-4 text-[clamp(40px,5vw,76px)] text-[#141414]" />
          <Price property={property} className="mt-8" />
          <dl className="my-8 border-t border-[#e4e4e1]">{factsOf(property).map((f) => <div key={f.label} className="flex justify-between gap-6 border-b border-[#e4e4e1] py-3.5 text-[16.5px]"><dt className="text-[#63635f]">{f.label}</dt><dd className="font-medium">{f.value}</dd></div>)}</dl>
          <Actions property={property} ctaLabel={ctaLabel} />
        </div>
      </div>
    </section>
  );
}

/** A short picture, so the homes and the tours start sooner. */
function MinimalHero({ property, ctaLabel }: { property: Property; ctaLabel: string }) {
  return (
    <section className="bg-white pt-[68px] md:pt-[92px]">
      <div className="md:mx-auto md:max-w-[1440px] md:px-10"><div className="relative h-[30svh] min-h-[200px] overflow-hidden bg-[#f3f3f1] md:rounded-[28px]"><Media property={property} priority sizes="100vw" /></div></div>
      <div className={cn(wrap, 'flex flex-wrap items-end justify-between gap-x-10 gap-y-6 pt-7')}>
        <div className="min-w-0"><Status property={property} /><Name property={property} className="mt-3 text-[clamp(38px,4.6vw,66px)] text-[#141414]" /></div>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-5"><Price property={property} />{/* On a computer the card just below has the same buttons. */}<div className="lg:hidden"><Actions property={property} ctaLabel={ctaLabel} /></div></div>
      </div>
    </section>
  );
}

export function ClassicHero(p: Props) {
  if (p.heroStyle === 'CINEMATIC') return <CinematicHero {...p} />;
  if (p.heroStyle === 'SPLIT') return <SplitHero {...p} />;
  if (p.heroStyle === 'MINIMAL') return <MinimalHero {...p} />;
  return <PhotosHero property={p.property} />;
}
