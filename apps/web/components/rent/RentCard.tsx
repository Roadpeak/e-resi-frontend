'use client';

import { VerifiedBadge } from '../social/VerifiedBadge';
import Link from 'next/link';
import { useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { PhoneGate, revealedContact } from '../agents/PhoneGate';
import { PosterAvatar, SaveButton, ShareButton, WhatsAppGlyph, postedAgo } from '../social/actions';
import { PhotoSwipe } from '../social/PhotoSwipe';
import { track } from '../../lib/analytics/track';
import { avatarImage } from '../../lib/media/cdn';
import type { RentListing } from '../../lib/types';
import { cn } from '../../lib/utils';
import { EnquiryModal } from '../social/EnquiryModal';
import { useSavedRentals } from './RentShell';
import { FURNISHING, countOf, formatRent, rangeOf } from './rent-filter';

/**
 * A home as a post: who it is from, photos to swipe, save, message and share,
 * then the rent and where it is. On phones the photos run edge to edge.
 */
export function RentCard({ listing: l, priority = false }: { listing: RentListing; /** The first one on the page: its photo is what paints first. */ priority?: boolean }) {
  const { has, toggle } = useSavedRentals();
  const [ask, setAsk] = useState(false);
  const [gate, setGate] = useState(false);
  const href = `/rent/${l.slug}`;
  const units = l.units ?? [];
  const left = units.reduce((s, u) => s + (u.available ?? 0), 0);
  const letOut = l.status === 'fully_let';
  const photos = [l.heroImageUrl, ...(l.galleryImages ?? [])].filter((u, i, a): u is string => !!u && a.indexOf(u) === i).slice(0, 8);
  const facts = [
    countOf(rangeOf(units.map((u) => u.bedrooms), true), 'bed'),
    countOf(rangeOf(units.map((u) => u.bathrooms)), 'bath'),
    (() => { const s = rangeOf(units.map((u) => u.sqm)); return s && `${s} m²`; })(),
  ].filter(Boolean);
  const badge = letOut ? 'Fully let' : left > 0 && left <= 3 ? (left === 1 ? 'Last one' : `${left} left`) : null;

  const agentId = l.contact?.agentId ?? null;
  const phone = l.contact?.phone?.replace(/\s/g, '') || null;
  const wa = l.contact?.whatsapp ? l.contact.whatsapp.replace(/[^\d]/g, '').replace(/^0/, '254') : null;
  function contact(channel: 'phone' | 'whatsapp') {
    track({ type: 'CONTACT_CLICK', rentListingId: l.id, metadata: { channel } });
    // An agent's number is shown only to someone who has left theirs.
    if (agentId && !revealedContact(agentId)) { setGate(true); return; }
    if (channel === 'whatsapp' && wa) window.open(`https://wa.me/${wa}?text=${encodeURIComponent(`Hi, I'm interested in ${l.name} on e-resi: https://e-resi.com${href}`)}`, '_blank', 'noopener,noreferrer');
    if (channel === 'phone' && phone) window.location.href = `tel:${phone}`;
  }

  const poster = l.postedBy ?? { name: 'e-resi', role: 'Homes to rent', imageUrl: null, href: null };
  const who = (
    <>
      <PosterAvatar name={poster.name} imageUrl={avatarImage(poster.imageUrl, 42)} />
      <span className="min-w-0">
        <span className="flex items-center gap-1 text-[15px] font-bold leading-5"><span className="truncate">{poster.name}</span>{'verified' in poster && poster.verified && <VerifiedBadge size={15} />}</span>
        <span className="block truncate text-[13px] leading-[18px] text-[var(--s-faint)]" suppressHydrationWarning>{poster.role} · {postedAgo(l.createdAt)}</span>
      </span>
    </>
  );

  return (
    <article aria-label={l.name} className="min-w-0">
      <div className="mb-2.5">
        {poster.href ? <Link href={poster.href} className="flex w-fit max-w-full items-center gap-2.5">{who}</Link> : <span className="flex items-center gap-2.5">{who}</span>}
      </div>

      <PhotoSwipe photos={photos} alt={l.name} priority={priority} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
        className="-mx-4 aspect-[4/5] sm:mx-0 sm:rounded-2xl"
        wrap={(photo, i) => <Link href={href} tabIndex={i ? -1 : undefined} aria-label={i ? undefined : l.name} className={cn('absolute inset-0', letOut && 'grayscale')}>{photo}</Link>}>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {badge && <span className={cn('rounded-full px-3 py-1.5 text-[13px] font-bold', letOut ? 'bg-black text-white' : 'bg-[var(--s-red)] text-white')}>{badge}</span>}
          {l.landlord && <span className="rounded-full bg-[#0b1220] px-3 py-1.5 text-[13px] font-bold text-white">Landlord listing</span>}
          <span className="rounded-full bg-white px-3 py-1.5 text-[13px] font-bold text-black">{FURNISHING[l.furnishing] ?? 'To rent'}</span>
          {(l.show3DTour || l.showCinematicTour) && <span className="rounded-full bg-[#fbeb4f] px-3 py-1.5 text-[13px] font-bold text-black">{l.show3DTour ? '3D tour' : 'Video tour'}</span>}
        </div>
      </PhotoSwipe>

      <div className="-ml-2.5 mt-1 flex items-center">
        <SaveButton saved={has(l.id)} onToggle={() => toggle(l.id)} />
        <button type="button" onClick={() => setAsk(true)} aria-label={`Ask about ${l.name}`} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full"><MessageCircle size={26} /></button>
        <ShareButton title={l.name} path={href} />
        <span className="ml-auto flex gap-2">
          {phone && <button type="button" onClick={() => contact('phone')} aria-label="Call" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><Phone size={18} strokeWidth={2.2} /></button>}
          {wa && <button type="button" onClick={() => contact('whatsapp')} aria-label="WhatsApp" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#25d366] text-white hover:bg-[#1ebe5b]"><WhatsAppGlyph /></button>}
        </span>
      </div>

      <Link href={href} className="mt-0.5 block">
        <p className="text-[18px] font-bold leading-6">
          {l.priceFrom ? <>{l.priceTo > l.priceFrom && <span className="text-[15px] font-semibold">From </span>}{formatRent(l.priceFrom, l.currency)}<span className="text-[15px] font-normal text-[var(--s-muted)]"> a month</span></> : 'Rent on request'}
        </p>
        <h3 className="mt-0.5 line-clamp-1 text-[15.5px] font-semibold leading-[22px]">{l.name}</h3>
        <p className="mt-0.5 truncate text-[14.5px] text-[var(--s-muted)]">{[l.address.neighborhood || l.address.city, ...facts].join(' · ')}</p>
      </Link>

      {agentId && <PhoneGate open={gate} onClose={() => setGate(false)} agentId={agentId} context={{ rentListingId: l.id, label: l.name }} />}
      {ask && <EnquiryModal mode="ENQUIRY" listingId={l.id} listingName={l.name} propertySlug={l.propertySlug || undefined} onClose={() => setAsk(false)} />}
    </article>
  );
}

/** The space a post will take, while it loads. */
export function RentCardSkeleton() {
  return (
    <div aria-hidden className="animate-pulse">
      <div className="mb-2.5 flex items-center gap-2.5"><span className="h-[42px] w-[42px] rounded-full bg-[var(--s-fill)]" /><span className="h-4 w-32 rounded bg-[var(--s-fill)]" /></div>
      <div className="-mx-4 aspect-[4/5] bg-[var(--s-fill)] sm:mx-0 sm:rounded-2xl" />
      <div className="mt-4 h-5 w-40 rounded bg-[var(--s-fill)]" /><div className="mt-2 h-4 w-56 rounded bg-[var(--s-fill)]" />
    </div>
  );
}
