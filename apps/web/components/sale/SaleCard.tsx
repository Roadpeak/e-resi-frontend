'use client';

import { VerifiedBadge, agentVerified, developerVerified } from '../social/VerifiedBadge';
import Link from 'next/link';
import { useState } from 'react';
import { MapPin, MessageCircle } from 'lucide-react';
import { avatarImage } from '../../lib/media/cdn';
import type { Property } from '../../lib/types';
import { cn } from '../../lib/utils';
import { countOf, rangeOf } from '../rent/rent-filter';
import { PosterAvatar, SaveButton, ShareButton, postedAgo } from '../social/actions';
import { EnquiryModal } from '../social/EnquiryModal';
import { PhotoSwipe } from '../social/PhotoSwipe';
import { away, handover, homesOf, salePrice } from './sale-filter';
import { useSavedHomes } from './saved';

/**
 * A development as a post: who it is from, photos to swipe, save, message and
 * share, then the price and what is in it. On phones the photos run edge to edge.
 */
export function SaleCard({ property: p, priority = false, onMap }: {
  property: Property; /** The first one on the page: its photo is what paints first. */ priority?: boolean;
  /** Opens the map at this home. */
  onMap?: () => void;
}) {
  const { has, toggle } = useSavedHomes();
  const [modal, setModal] = useState<'VIEWING' | 'ENQUIRY' | null>(null);
  const href = `/${p.slug}`;
  const sold = p.status === 'SOLD_OUT';
  const photos = [p.heroImageUrl, ...p.galleryImages].filter((u, i, a): u is string => !!u && a.indexOf(u) === i).slice(0, 8);
  const homes = homesOf(p);
  const size = rangeOf(homes.map((h) => Math.round(h.sqm ?? 0)));
  const facts = [countOf(rangeOf(homes.map((h) => h.bedrooms), true), 'bed'), size && `${size} m²`, away(p.distanceKm)].filter(Boolean);
  const when = handover(p);
  const tour = p.has3DTour ? '3D tour' : p.hasVRTour ? 'VR tour' : p.hasCinematicTour ? 'Video tour' : null;

  const agent = p.listedByAgent;
  const poster = agent
    ? { name: agent.displayName, role: 'Property agent', image: agent.logoUrl ?? agent.photoUrl, href: `/agents/${agent.id}`, verified: agentVerified(agent) }
    : { name: p.developer?.name || 'e-resi', role: 'Developer', image: p.developer?.logoUrl, href: p.developer?.id ? `/developers/${p.developer.id}` : null, verified: developerVerified(p.developer) };
  const who = (
    <>
      <PosterAvatar name={poster.name} imageUrl={avatarImage(poster.image, 42)} />
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-[15px] font-bold leading-5"><span className="truncate">{poster.name}</span>{poster.verified && <VerifiedBadge size={15} />}</span>
        <span className="block truncate text-[13px] leading-[18px] text-[var(--s-faint)]" suppressHydrationWarning>{poster.role} · {postedAgo(p.createdAt)}</span>
      </span>
    </>
  );
  const icon = 'flex h-11 w-11 cursor-pointer items-center justify-center rounded-full';

  return (
    <article aria-label={p.name} className="min-w-0">
      <div className="mb-2.5">
        {poster.href ? <Link href={poster.href} className="flex w-fit max-w-full items-center gap-2.5">{who}</Link> : <span className="flex items-center gap-2.5">{who}</span>}
      </div>

      <PhotoSwipe photos={photos} alt={p.name} priority={priority} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
        className="-mx-4 aspect-[4/5] sm:mx-0 sm:rounded-2xl"
        wrap={(photo, i) => <Link href={href} tabIndex={i ? -1 : undefined} aria-label={i ? undefined : p.name} className={cn('absolute inset-0', sold && 'grayscale')}>{photo}</Link>}>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5 text-[13px] font-bold text-black [&>span]:rounded-full [&>span]:px-3 [&>span]:py-1.5">
          {sold && <span className="bg-black text-white">Sold out</span>}
          {p.isFeatured && <span className="bg-[#82e0e5]">Featured</span>}
          {when && !sold && <span className="bg-white">{when}</span>}
          {tour && <span className="bg-[#fbeb4f]">{tour}</span>}
        </div>
      </PhotoSwipe>

      <div className="-ml-2.5 mt-1 flex items-center">
        <SaveButton saved={has(p.slug)} onToggle={() => void toggle(p.slug, p.id)} />
        <button type="button" onClick={() => setModal('ENQUIRY')} aria-label={`Ask about ${p.name}`} className={icon}><MessageCircle size={26} /></button>
        <ShareButton title={p.name} path={href} />
        {onMap && <button type="button" onClick={onMap} aria-label={`See ${p.name} on the map`} className={icon}><MapPin size={25} /></button>}
        {!sold && <button type="button" onClick={() => setModal('VIEWING')} className="ml-auto flex h-10 cursor-pointer items-center whitespace-nowrap rounded-full bg-[var(--s-fill)] px-4 text-[14.5px] font-bold hover:bg-[var(--s-fill-hover)]">Book a visit</button>}
      </div>

      <Link href={href} className="mt-0.5 block">
        <p className="text-[18px] font-bold leading-6">
          {p.priceFrom ? <><span className="text-[15px] font-semibold">From </span>{salePrice(p.priceFrom, p.currency)}</> : 'Price on request'}
        </p>
        <h3 className="mt-0.5 line-clamp-1 text-[15.5px] font-semibold leading-[22px]">{p.name}</h3>
        <p className="mt-0.5 truncate text-[14.5px] text-[var(--s-muted)]">{[p.address.neighborhood || p.address.city, ...facts].join(' · ')}</p>
      </Link>

      {modal && <EnquiryModal mode={modal} listingName={p.name} propertySlug={p.slug} propertyId={p.id} onClose={() => setModal(null)} />}
    </article>
  );
}
