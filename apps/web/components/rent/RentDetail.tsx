'use client';

import { VerifiedBadge } from '../social/VerifiedBadge';
import { useEffect, useState } from 'react';
import { PropertyMiniMap } from '../property/PropertyMiniMap';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft, ArrowRight, Baby, Bath, BedDouble, Box, CalendarClock, Car, Check, ChevronRight, DoorOpen, Droplets, Dumbbell, Film,
  Images, Loader2, MapPin, Maximize2, MessageCircle, MoveVertical, PawPrint, Phone, Play, ScrollText, SearchX, ShieldCheck, Snowflake, Sofa, Sun,
  TreePine, Tv, Utensils, View, WashingMachine, Waves, Wifi, X, Zap,
} from 'lucide-react';
import { PhoneGate, revealedContact } from '../agents/PhoneGate';
import { ChatWithDeveloper } from '../chat/ChatWithDeveloper';
import { PosterAvatar, SaveButton, ShareButton, WhatsAppGlyph, postedAgo } from '../social/actions';
import { PhotoSwipe } from '../social/PhotoSwipe';
import { apiClient, ApiError } from '../../lib/api/client';
import { floorPlansApi } from '../../lib/api/floor-plans';
import { useRentListings } from '../../lib/api/queries';
import { rentListingsApi, toRentListing } from '../../lib/api/rent-listings';
import { referralPayload } from '../../lib/analytics/referral';
import { track } from '../../lib/analytics/track';
import { useAuthStore } from '../../lib/stores/auth.store';
import { avatarImage } from '../../lib/media/cdn';
import type { RentListing, RentUnit } from '../../lib/types';
import { cn } from '../../lib/utils';
import { RentCard } from './RentCard';
import { EnquiryModal } from '../social/EnquiryModal';
import { useSavedRentals } from './RentShell';
import { FURNISHING, countOf, formatRent, rangeOf } from './rent-filter';

function ordinalFloor(n: number): string {
  if (n === 0) return 'Ground floor';
  const r = n % 100;
  const s = r >= 11 && r <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${s} floor`;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Raw = any;
type Media = { url: string; title?: string; type?: string };
const isPhoto = (m: Media) => !!m?.url && m.title !== '__logo__' && (!m.type || m.type === 'PHOTO' || m.type === 'DRONE_PHOTO');

/** A line icon for an amenity, matched on its wording; a tick when nothing fits. */
const AMENITY_ICONS: [RegExp, typeof Check][] = [
  [/park|garage|carport/i, Car],
  [/pool|swim/i, Waves],
  [/gym|fitness/i, Dumbbell],
  [/secur|cctv|guard|gate|alarm|intercom/i, ShieldCheck],
  [/generator|backup|power|electric/i, Zap],
  [/borehole|water|tank/i, Droplets],
  [/lift|elevator/i, MoveVertical],
  [/wifi|internet|fibre|fiber|broadband/i, Wifi],
  [/garden|lawn|green|tree/i, TreePine],
  [/balcon|terrace|rooftop|solar|sun/i, Sun],
  [/pet|dog|cat/i, PawPrint],
  [/kid|child|play/i, Baby],
  [/dsq|servant|staff|store|study/i, DoorOpen],
  [/laundr|wash/i, WashingMachine],
  [/kitchen|cook|oven|fridge/i, Utensils],
  [/air ?con|ac\b|cool/i, Snowflake],
  [/tv|dstv|cable|satellite/i, Tv],
  [/furnish|wardrobe|sofa|closet/i, Sofa],
  [/bath|shower|ensuite|en-suite/i, Bath],
];
function amenityIcon(name: string) {
  return AMENITY_ICONS.find(([re]) => re.test(name))?.[1] ?? Check;
}

const btn = 'flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full text-[16px] font-bold transition-colors';
const red = 'bg-[var(--s-red)] text-white hover:bg-[var(--s-red-hover)]';
const grey = 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]';

/** Loads the home (already in the page from the server) and shows it. */
export function RentDetail({ slug }: { slug: string }) {
  const { data: raw, isLoading } = useQuery({ queryKey: ['rent-listing', slug], queryFn: () => rentListingsApi.get(slug), enabled: !!slug });
  if (isLoading) return <div className="flex h-[60vh] items-center justify-center" role="status" aria-label="Loading"><Loader2 size={30} className="animate-spin text-[var(--s-faint)]" /></div>;
  if (!raw) {
    return (
      <div className="flex flex-col items-center py-28 text-center">
        <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><SearchX size={34} aria-hidden /></span>
        <h1 className="text-[22px] font-bold">This home could not be found</h1>
        <p className="mb-6 mt-1 text-[15.5px] text-[var(--s-muted)]">It may have been let or taken down.</p>
        <Link href="/rent" className={cn(btn, red, 'px-7')}>See homes to rent</Link>
      </div>
    );
  }
  return <Home key={slug} raw={raw as Raw} listing={toRentListing(raw)} />;
}

/**
 * One home. Photos lead, edge to edge on a phone; who it is from, the rent and
 * the ways to get in touch stay beside them on a computer and in a bar at the
 * bottom of a phone; the rest reads down the page.
 */
function Home({ raw: r, listing }: { raw: Raw; listing: RentListing }) {
  const router = useRouter();
  const { has, toggle } = useSavedRentals();
  const signedIn = useAuthStore((st) => st.isAuthenticated);
  const [at, setAt] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [modal, setModal] = useState<'VIEWING' | 'ENQUIRY' | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  // An agent's number is behind the contact gate until the visitor leaves theirs.
  const [gate, setGate] = useState(false);
  const [revealed, setRevealed] = useState(false);
  /** A landlord's number, once the visitor has left theirs. */
  const [landlordContact, setLandlordContact] = useState<{ phone: string | null; whatsapp: string | null } | null>(null);

  const { data: plans = [] } = useQuery({
    queryKey: ['floor-plans', listing.propertySlug], queryFn: () => floorPlansApi.list(listing.propertySlug), enabled: !!listing.propertySlug,
  });

  // One visit per page load; the rental's own numbers, not the building's.
  useEffect(() => { track({ type: 'PAGE_VIEW', rentListingId: listing.id }); }, [listing.id]);
  const agent = r.managerKind === 'AGENT' ? r.managingAgent : null;
  const agentId: string | null = agent?.id ?? null;
  const landlord = !!listing.landlord;
  useEffect(() => { if (agentId) setRevealed(!!revealedContact(agentId)); }, [agentId]);
  // A landlord's number is remembered per listing for the session, like an agent's.
  useEffect(() => {
    if (!landlord) return;
    const c = revealedContact(listing.id);
    if (c) { setLandlordContact(c); setRevealed(true); }
  }, [landlord, listing.id]);

  const property = r.property ?? {};
  const own: Media[] = r.media ?? [];
  // The listing's own photos, then the building's.
  const photos = [listing.heroImageUrl, ...own.filter(isPhoto).map((m) => m.url), ...(property.media ?? []).filter(isPhoto).map((m: Media) => m.url)]
    .filter((u, i, a): u is string => !!u && a.indexOf(u) === i);
  const videos: { url: string; poster?: string; label?: string }[] = [
    ...own.filter((m) => m.type === 'VIDEO').map((m) => ({ url: m.url, label: m.title })),
    ...(listing.showCinematicTour ? (property.cinematicScenes ?? []).filter((s: Raw) => s.videoUrl).map((s: Raw) => ({ url: s.videoUrl, poster: s.thumbnailUrl, label: s.label })) : []),
  ];
  const tours = property.slug ? [
    property.hasCinematicTour && { href: `/${property.slug}/tour/cinematic`, label: 'Video tour', icon: Film },
    property.has3DTour && { href: `/${property.slug}/tour/3d`, label: '3D tour', icon: Box },
    property.hasVRTour && { href: `/${property.slug}/tour/vr`, label: 'VR / 360°', icon: View },
  ].filter(Boolean) as { href: string; label: string; icon: typeof Film }[] : [];

  const units = listing.units ?? [];
  const left = units.reduce((n, u) => n + (u.available ?? 0), 0);
  const total = units.reduce((n, u) => n + (u.total ?? 0), 0);
  const beds = rangeOf(units.map((u) => u.bedrooms), true);
  const baths = rangeOf(units.map((u) => u.bathrooms ?? 0));
  const size = rangeOf(units.map((u) => u.sqm ?? 0));
  const letOut = listing.status === 'fully_let';
  const where = [listing.address.neighborhood, listing.address.city].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
  const later = !!listing.availableFrom && new Date(listing.availableFrom) > new Date();
  const moveIn = later ? new Date(listing.availableFrom).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' }) : 'Now';
  const facts = [
    beds && { icon: BedDouble, value: beds, label: beds === 'Studio' ? 'Layout' : beds === '1' ? 'Bedroom' : 'Bedrooms' },
    baths && { icon: Bath, value: baths, label: baths === '1' ? 'Bathroom' : 'Bathrooms' },
    size && { icon: Maximize2, value: `${size} m²`, label: 'Size' },
    { icon: CalendarClock, value: `${listing.minLeaseTerm} months`, label: 'Shortest lease' },
  ].filter(Boolean) as { icon: typeof Bath; value: string; label: string }[];
  const features = [...new Set([...units.flatMap((u) => u.features ?? []), ...(property.unitFeatures ?? []), ...(property.features ?? []), ...(r.features ?? [])])] as string[];
  const nearby: { id?: string; name: string; distance?: string }[] = property.amenities ?? [];
  const lat = r.latitude ?? property.latitude;
  const lng = r.longitude ?? property.longitude;
  const about = listing.description || listing.tagline;

  const poster = listing.postedBy;
  const phone: string | null = landlord ? landlordContact?.phone ?? null : listing.contact?.phone ?? null;
  const digits = (landlord ? landlordContact?.whatsapp : listing.contact?.whatsapp)?.replace(/[^\d]/g, '').replace(/^0/, '254');
  const path = `/rent/${listing.slug}`;
  const waHref = digits ? `https://wa.me/${digits}?text=${encodeURIComponent(`Hi, I'm interested in ${listing.name} on e-resi: https://e-resi.com${path}`)}` : null;
  const gated = (!!agentId || landlord) && !revealed;
  const click = (channel: string) => track({ type: 'CONTACT_CLICK', rentListingId: listing.id, metadata: { channel } });
  const rent = listing.priceFrom ? formatRent(listing.priceFrom, listing.currency) : null;
  const status = letOut ? 'Fully let' : total > 1 ? `${left} of ${total} available` : 'Available';

  const round = 'bg-white/95 shadow-sm hover:bg-white';
  return (
    <div className="lg:pt-6">
      <button type="button" onClick={() => (history.length > 1 ? router.back() : router.push('/rent'))} className="mb-4 hidden h-10 cursor-pointer items-center gap-2 rounded-full pr-4 text-[15px] font-bold hover:text-[var(--s-muted)] lg:inline-flex">
        <ArrowLeft size={19} aria-hidden /> Homes to rent
      </button>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-10">
        {/* ── Photos ── */}
        <div className="min-w-0">
          <PhotoSwipe photos={photos} alt={listing.name} priority onIndex={setAt} sizes="(max-width: 1024px) 100vw, 1100px"
            className="-mx-4 aspect-[4/5] max-h-[72dvh] w-[calc(100%+2rem)] sm:-mx-6 sm:aspect-[4/3] sm:w-[calc(100%+3rem)] lg:mx-0 lg:aspect-[16/11] lg:max-h-none lg:w-full lg:rounded-3xl"
            wrap={(photo, i) => <button type="button" onClick={() => photos.length && setLightbox(i)} aria-label={photos.length ? `Open photo ${i + 1}` : 'No photos yet'} className={cn('absolute inset-0 cursor-zoom-in', letOut && 'grayscale')}>{photo}</button>}>
            <div className="absolute inset-x-3 top-3 flex items-center justify-between lg:hidden">
              <button type="button" onClick={() => (history.length > 1 ? router.back() : router.push('/rent'))} aria-label="Back" className={cn('flex h-11 w-11 items-center justify-center rounded-full', round)}><ArrowLeft size={22} /></button>
              <span className="flex gap-2">
                <ShareButton title={listing.name} path={path} size={20} className={round} />
                <SaveButton saved={has(listing.id)} onToggle={() => toggle(listing.id)} size={22} className={round} />
              </span>
            </div>
            {photos.length > 1 && <span className="pointer-events-none absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 text-[13px] font-bold tabular-nums text-white"><Images size={15} aria-hidden /> {at + 1}/{photos.length}</span>}
          </PhotoSwipe>
        </div>

        {/* ── Who, how much, and how to get in touch ── */}
        <aside className="pt-5 lg:row-span-2 lg:pt-0">
          <div className="lg:sticky lg:top-[96px]">
            <p className="mb-2 flex flex-wrap gap-1.5 text-[13.5px] font-bold">
              <span className={cn('rounded-full px-3 py-1.5', letOut ? 'bg-black text-white' : 'bg-[#e3f9ec] text-[#0b7a3b]')}>{status}</span>
              <span className="rounded-full bg-[var(--s-fill)] px-3 py-1.5">{FURNISHING[listing.furnishing] ?? 'To rent'}</span>
              {!letOut && <span className="rounded-full bg-[var(--s-fill)] px-3 py-1.5">{later ? `From ${moveIn}` : 'Move in now'}</span>}
              {landlord && <span className="rounded-full bg-[#0b1220] px-3 py-1.5 text-white">Landlord listing</span>}
            </p>
            <h1 className="text-[26px] font-extrabold leading-[31px] tracking-[-0.02em] lg:text-[30px] lg:leading-9">{listing.name}</h1>
            {where && <p className="mt-1.5 flex items-center gap-1.5 text-[16px] text-[var(--s-muted)]"><MapPin size={17} aria-hidden /> {where}</p>}
            <p className="mt-3 text-[26px] font-extrabold leading-8 lg:text-[30px] lg:leading-9">
              {rent ? <>{listing.priceTo > listing.priceFrom && <span className="text-[17px] font-bold">From </span>}{rent}<span className="text-[16px] font-normal text-[var(--s-muted)]"> a month</span></> : 'Rent on request'}
            </p>

            {poster && (
              <div className="mt-5 flex items-center gap-3 border-y border-[var(--s-hair)] py-4">
                <PosterAvatar name={poster.name} imageUrl={avatarImage(poster.imageUrl, 52)} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[16.5px] font-bold"><span className="truncate">{poster.name}</span>{poster.verified && <VerifiedBadge size={17} />}</p>
                  <p className="truncate text-[14px] text-[var(--s-muted)]" suppressHydrationWarning>{poster.role} · {postedAgo(listing.createdAt)}</p>
                </div>
                {poster.href && <Link href={poster.href} className={cn(btn, grey, 'h-10 shrink-0 px-4 text-[14.5px]')}>Profile</Link>}
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              <button type="button" onClick={() => setModal('VIEWING')} className={cn(btn, red, 'hidden w-full lg:flex')}>Book a viewing</button>
              {/* Signed in, it opens the chat; otherwise a short form, with no account needed. */}
              {signedIn
                ? <ChatWithDeveloper rentListingSlug={listing.slug} label="Message" className="[&_button]:!h-12 [&_button]:!border-0 [&_button]:!bg-[var(--s-fill)] [&_button]:!text-[16px] [&_button]:!font-bold [&_button]:!text-black hover:[&_button]:!bg-[var(--s-fill-hover)]" />
                : <button type="button" onClick={() => setModal('ENQUIRY')} className={cn(btn, grey, 'w-full')}><MessageCircle size={20} aria-hidden /> Message</button>}
              {gated ? (
                <button type="button" onClick={() => { click('reveal'); setGate(true); }} className={cn(btn, 'w-full bg-[#25d366] text-white hover:bg-[#1ebe5b]')}><WhatsAppGlyph /> WhatsApp or call</button>
              ) : (
                <div className="flex gap-2.5">
                  {waHref && <a href={waHref} target="_blank" rel="noopener noreferrer" onClick={() => click('whatsapp')} className={cn(btn, 'flex-1 bg-[#25d366] text-white hover:bg-[#1ebe5b]')}><WhatsAppGlyph /> WhatsApp</a>}
                  {phone && <a href={`tel:${phone.replace(/\s/g, '')}`} onClick={() => click('phone')} className={cn(btn, grey, 'flex-1')}><Phone size={18} aria-hidden /> Call</a>}
                </div>
              )}
            </div>
            <div className="-ml-2.5 mt-3 hidden items-center lg:flex">
              <SaveButton saved={has(listing.id)} onToggle={() => toggle(listing.id)} />
              <ShareButton title={listing.name} path={path} />
            </div>

            {property.slug && (
              <Link href={`/${property.slug}`} className="mt-5 flex items-center gap-3.5 rounded-2xl bg-[var(--s-fill)] p-3 transition-colors hover:bg-[var(--s-fill-hover)]">
                <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white">{property.heroImageUrl && <Image src={property.heroImageUrl} alt="" fill className="object-cover" sizes="56px" />}</span>
                <span className="min-w-0 flex-1"><span className="block text-[13.5px] text-[var(--s-muted)]">In the building</span><span className="block truncate text-[15.5px] font-bold">{property.name}</span></span>
                <ChevronRight size={20} aria-hidden />
              </Link>
            )}
          </div>
        </aside>

        {/* ── Everything else ── */}
        <div className="min-w-0">
          <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {facts.map((f) => (
              <li key={f.label} className="rounded-2xl bg-[var(--s-fill)] p-4">
                <f.icon size={23} aria-hidden />
                <p className="mt-2.5 text-[18px] font-bold leading-6">{f.value}</p>
                <p className="text-[14px] text-[var(--s-muted)]">{f.label}</p>
              </li>
            ))}
          </ul>

          {about && <Section title="About this home"><More text={about} /></Section>}

          {tours.length > 0 && (
            <section className="mt-10 rounded-3xl bg-[#fbeb4f] p-6">
              <h2 className="text-[22px]">Look around from your phone</h2>
              <div className="mt-4 flex flex-wrap gap-2">{tours.map((t) => <Link key={t.href} href={t.href} className={cn(btn, 'h-11 bg-white px-5 text-[15px] hover:opacity-85')}><t.icon size={18} aria-hidden /> {t.label}</Link>)}</div>
            </section>
          )}

          {units.length > 0 && (
            <Section title={units.length > 1 ? 'Choose your home' : 'The home'}>
              <ul className="space-y-3">{units.map((u) => <UnitCard key={u.id} unit={u} propertySlug={listing.propertySlug} />)}</ul>
            </Section>
          )}

          {features.length > 0 && <Section title="What you get"><Features items={features} /></Section>}

          {videos.length > 0 && (
            <Section title="Video">
              <ul className={cn('scrollbar-hide -mx-4 flex snap-x gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0', videos.length === 1 && 'lg:block')}>
                {videos.map((v) => (
                  <li key={v.url} className={cn('shrink-0 snap-center', videos.length === 1 ? 'w-full' : 'w-[82%] sm:w-[60%]')}>
                    <button type="button" onClick={() => setPlaying(v.url)} aria-label={`Play ${v.label || 'video'}`} className="group relative block aspect-video w-full cursor-pointer overflow-hidden rounded-2xl bg-black">
                      {v.poster
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={v.poster} alt="" className="h-full w-full object-cover" />
                        : <video src={`${v.url}#t=1`} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
                      <span className="absolute inset-0 flex items-center justify-center"><span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-black transition-transform group-hover:scale-105"><Play size={26} className="ml-1 fill-current" /></span></span>
                    </button>
                    {v.label && <p className="mt-2 text-[15px] font-semibold">{v.label}</p>}
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {plans.length > 0 && <Section title="Floor plans"><Plans plans={plans} /></Section>}

          {(lat && lng) || r.hideExactLocation || nearby.length > 0 ? (
            <Section title="Where it is">
              {lat && lng ? (
                <div className="isolate h-[280px] overflow-hidden rounded-3xl lg:h-[340px]"><PropertyMiniMap latitude={lat} longitude={lng} label={listing.name} className="h-full w-full" /></div>
              ) : r.hideExactLocation ? (
                <div className="flex items-start gap-3.5 rounded-2xl bg-[var(--s-fill)] p-5">
                  <MapPin size={24} aria-hidden className="mt-0.5 shrink-0" />
                  <div><p className="text-[16.5px] font-bold">{where || listing.address.city}</p><p className="mt-0.5 text-[15px] text-[var(--s-muted)]">The {agent ? 'agent' : 'landlord'} shares the exact spot when you get in touch.</p></div>
                </div>
              ) : null}
              {nearby.length > 0 && <Nearby places={nearby} />}
            </Section>
          ) : null}

          {(property.petsAllowed != null || property.leaseTerms) && (
            <Section title="House rules">
              <ul className="space-y-3 text-[16px]">
                {property.petsAllowed != null && <li className="flex items-start gap-3"><PawPrint size={21} aria-hidden className="shrink-0" /> {property.petsAllowed ? 'Pets are welcome' : 'No pets'}{property.petPolicy ? `. ${property.petPolicy}` : ''}</li>}
                {property.leaseTerms && <li className="flex items-start gap-3"><ScrollText size={21} aria-hidden className="shrink-0" /> {property.leaseTerms}</li>}
              </ul>
            </Section>
          )}
        </div>
      </div>

      <MoreHomes listing={listing} />

      {/* ── Phone action bar ── */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--s-hair)] bg-white px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 lg:hidden">
        <div className="mx-auto flex max-w-2xl items-center gap-2.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-extrabold leading-5">{rent ?? 'On request'}</p>
            <p className="truncate text-[13px] text-[var(--s-muted)]">{rent ? (listing.priceTo > listing.priceFrom ? 'and up, a month' : 'a month') : 'Ask for the rent'}</p>
          </div>
          {(gated || waHref) && (
            <button type="button" aria-label="WhatsApp" onClick={() => { if (gated) { click('reveal'); setGate(true); } else if (waHref) { click('whatsapp'); window.open(waHref, '_blank', 'noopener,noreferrer'); } }}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white"><WhatsAppGlyph size={23} /></button>
          )}
          <button type="button" onClick={() => setModal('VIEWING')} className={cn(btn, red, 'shrink-0 px-6')}>Book a viewing</button>
        </div>
      </div>

      {agentId && <PhoneGate open={gate} onClose={() => setGate(false)} agentId={agentId} agentName={agent?.displayName} context={{ rentListingId: listing.id, label: listing.name }} onRevealed={() => setRevealed(true)} />}
      {landlord && !agentId && (
        <PhoneGate open={gate} onClose={() => setGate(false)} agentName={listing.postedBy?.name ? `${listing.postedBy.name} (landlord)` : 'the landlord'} context={{ rentListingId: listing.id, label: listing.name }}
          onRevealed={(c) => { setLandlordContact(c); setRevealed(true); }} />
      )}
      {lightbox !== null && <Lightbox photos={photos} start={lightbox} alt={listing.name} onClose={() => setLightbox(null)} />}
      {playing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black p-4" role="dialog" aria-modal="true" aria-label="Video" onClick={() => setPlaying(null)}>
          <button type="button" autoFocus onClick={() => setPlaying(null)} aria-label="Close video" className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"><X size={23} /></button>
          <video src={playing} controls autoPlay playsInline className="max-h-full w-full max-w-5xl rounded-2xl" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
      {modal && <EnquiryModal mode={modal} listingId={listing.id} listingName={listing.name} propertySlug={listing.propertySlug || undefined} onClose={() => setModal(null)} />}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-10"><h2 className="mb-4 text-[22px] leading-7">{title}</h2>{children}</section>;
}

/** Long words start folded, like a caption. */
function More({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 320 || text.split('\n').length > 5;
  return (
    <>
      <p className={cn('whitespace-pre-line text-[16.5px] leading-[26px] text-[var(--s-text)]', long && !open && 'line-clamp-5')}>{text}</p>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-1 h-10 cursor-pointer text-[16px] font-bold">{open ? 'Show less' : 'Read more'}</button>}
    </>
  );
}

function Features({ items }: { items: string[] }) {
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, 12);
  return (
    <>
      <ul className="flex flex-wrap gap-2">
        {shown.map((f) => {
          const Icon = amenityIcon(f);
          return <li key={f} className="flex h-11 items-center gap-2 rounded-full bg-[var(--s-fill)] pl-3.5 pr-4 text-[15px] font-semibold first-letter:uppercase"><Icon size={19} strokeWidth={2.1} aria-hidden className="shrink-0" /><span className="first-letter:uppercase">{f.replace(/-/g, ' ')}</span></li>;
        })}
      </ul>
      {items.length > 12 && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-3 h-10 cursor-pointer text-[16px] font-bold">{open ? 'Show fewer' : `Show all ${items.length}`}</button>}
    </>
  );
}

function Nearby({ places }: { places: { id?: string; name: string; distance?: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h3 className="mb-1 mt-6 text-[17px] font-bold">Close by</h3>
      <ul className="grid gap-x-10 sm:grid-cols-2">
        {(open ? places : places.slice(0, 6)).map((p) => (
          <li key={p.id ?? p.name} className="flex items-center gap-3 border-b border-[var(--s-hair)] py-3 text-[15.5px]"><span className="min-w-0 flex-1 truncate first-letter:uppercase">{p.name}</span>{p.distance && <span className="shrink-0 font-bold">{p.distance}</span>}</li>
        ))}
      </ul>
      {places.length > 6 && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-2 h-10 cursor-pointer text-[16px] font-bold">{open ? 'Show fewer' : `Show all ${places.length}`}</button>}
    </>
  );
}

function Plans({ plans }: { plans: { id: string; name: string; imageUrl: string; bedrooms?: number | null; bathrooms?: number | null; sqm?: number | null }[] }) {
  const [pick, setPick] = useState(0);
  const p = plans[pick] ?? plans[0];
  return (
    <>
      {plans.length > 1 && (
        <div role="group" aria-label="Floor plans" className="scrollbar-hide -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
          {plans.map((x, i) => <button key={x.id} type="button" aria-pressed={i === pick} onClick={() => setPick(i)} className={cn('h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-4 text-[14.5px] font-bold', i === pick ? 'bg-black text-white' : grey)}>{x.name}</button>)}
        </div>
      )}
      <a href={p.imageUrl} target="_blank" rel="noopener noreferrer" className="block rounded-3xl border border-[var(--s-hair)] bg-white p-4 sm:p-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.imageUrl} alt={`Floor plan: ${p.name}`} loading="lazy" className="mx-auto max-h-[460px] w-auto object-contain" />
      </a>
      <p className="mt-2.5 text-[15px] text-[var(--s-muted)]">{[p.name, p.bedrooms == null ? null : p.bedrooms === 0 ? 'Studio' : countOf(String(p.bedrooms), 'bed'), p.bathrooms == null ? null : countOf(String(p.bathrooms), 'bath'), p.sqm == null ? null : `${p.sqm} m²`].filter(Boolean).join(' · ')}</p>
    </>
  );
}

/** One kind of home you can take: what it is, what is left, the rent, and Reserve. */
function UnitCard({ unit: u, propertySlug }: { unit: RentUnit; propertySlug?: string }) {
  const gone = u.available < 1;
  const name = u.unitType || u.label;
  const detail = [
    u.unitType && u.label.toLowerCase() !== u.unitType.toLowerCase() ? u.label : null,
    u.bedrooms === 0 ? 'Studio' : countOf(String(u.bedrooms), 'bed'), u.bathrooms ? countOf(String(u.bathrooms), 'bath') : null,
    u.sqm > 0 ? `${u.sqm} m²` : null, u.floor != null ? ordinalFloor(u.floor) : null, FURNISHING[u.furnishing],
  ].filter(Boolean).join(' · ');
  const tours = propertySlug ? [
    u.showCinematicTour && { href: `/${propertySlug}/tour/cinematic`, label: 'Video tour' },
    u.show3DTour && { href: `/${propertySlug}/tour/3d`, label: '3D tour' },
    u.showVRTour && { href: `/${propertySlug}/tour/vr`, label: 'VR tour' },
  ].filter(Boolean) as { href: string; label: string }[] : [];
  return (
    <li className={cn('rounded-3xl border-2 border-[var(--s-hair)] p-5', gone && 'opacity-60')}>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
        <div className="min-w-[60%] flex-1 sm:min-w-0">
          <p className="text-[18px] font-bold">{name}</p>
          <p className="mt-0.5 text-[15px] text-[var(--s-muted)]">{detail}</p>
          <p className="mt-2 text-[18px] font-extrabold">{u.pricePerMonth > 0 ? <>{formatRent(u.pricePerMonth, u.currency)}<span className="text-[14.5px] font-normal text-[var(--s-muted)]"> a month</span></> : 'Rent on request'}</p>
        </div>
        <div className="flex flex-col gap-1.5 max-sm:w-full max-sm:flex-row max-sm:items-center max-sm:justify-between sm:items-end">
          <p className={cn('text-[14px] font-bold', gone ? 'text-[var(--s-muted)]' : u.available <= 3 ? 'text-[var(--s-red-text)]' : 'text-[#0b7a3b]')}>{gone ? 'Fully let' : u.available === 1 ? 'Last one' : `${u.available} left`}</p>
          <Reserve unit={u} />
        </div>
      </div>
      {tours.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{tours.map((t) => <Link key={t.label} href={t.href} className={cn(btn, grey, 'h-9 px-4 text-[14px]')}>{t.label}</Link>)}</div>}
    </li>
  );
}

function Reserve({ unit }: { unit: RentUnit }) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const router = useRouter();
  const soldOut = unit.available < 1;

  async function reserve() {
    if (!isAuthenticated) { router.push(`/login?redirect=${encodeURIComponent(location.pathname)}`); return; }
    setError('');
    setBusy(true);
    try {
      // A reservation is the most valuable thing to credit back to the agent
      // who introduced the tenant.
      await apiClient.post(`/reservations/rent-units/${unit.id}`, referralPayload());
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reserve.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return <span role="status" className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#e3f9ec] px-5 text-[15px] font-bold text-[#0b7a3b]"><Check size={17} strokeWidth={3} /> Reserved</span>;
  }
  return (
    <>
      <button onClick={reserve} disabled={busy || soldOut}
        className="h-11 cursor-pointer rounded-full bg-black px-6 text-[15px] font-bold text-white hover:bg-[#2b2c31] disabled:cursor-default disabled:bg-[var(--s-fill)] disabled:text-[var(--s-muted)]">
        {busy ? 'Reserving…' : soldOut ? 'Fully let' : 'Reserve'}
      </button>
      {error && <span role="alert" className="text-[13.5px] font-medium text-[#b3122f]">{error}</span>}
    </>
  );
}

/** Other homes, the same area first. */
function MoreHomes({ listing }: { listing: RentListing }) {
  const { data } = useRentListings({ limit: 100 });
  const others = (data?.items ?? []).filter((l) => l.id !== listing.id && l.status !== 'fully_let');
  if (!others.length) return null;
  const near = (l: RentListing) => (l.address.neighborhood === listing.address.neighborhood ? 0 : 1);
  const gap = (l: RentListing) => Math.abs((l.priceFrom || 0) - (listing.priceFrom || 0));
  return (
    <section className="mt-14 border-t border-[var(--s-hair)] pt-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h2 className="text-[22px] leading-7 lg:text-[26px]">More homes to rent</h2>
        <Link href="/rent" className="flex h-10 shrink-0 items-center gap-1 text-[15.5px] font-bold">See all <ChevronRight size={19} aria-hidden /></Link>
      </div>
      <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 min-[1380px]:grid-cols-4">
        {[...others].sort((a, b) => near(a) - near(b) || gap(a) - gap(b)).slice(0, 3).map((l) => <RentCard key={l.id} listing={l} />)}
      </div>
    </section>
  );
}

function Lightbox({ photos, start, alt, onClose }: { photos: string[]; start: number; alt: string; onClose: () => void }) {
  const [i, setI] = useState(start);
  const n = photos.length;
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((x) => (x + 1) % n);
      if (e.key === 'ArrowLeft') setI((x) => (x - 1 + n) % n);
    };
    document.addEventListener('keydown', key);
    return () => { document.body.style.overflow = overflow; document.removeEventListener('keydown', key); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  // A sideways drag moves on, as it does in the post.
  const [from, setFrom] = useState<number | null>(null);
  const round = 'flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25';
  return (
    <div className="fixed inset-0 z-[90] bg-black text-white" role="dialog" aria-modal="true" aria-label={`Photos of ${alt}`}
      onTouchStart={(e) => setFrom(e.touches[0].clientX)}
      onTouchEnd={(e) => { if (from === null) return; const d = e.changedTouches[0].clientX - from; setFrom(null); if (n > 1 && Math.abs(d) > 50) setI((x) => (x + (d < 0 ? 1 : n - 1)) % n); }}>
      <div className="absolute inset-x-4 top-4 z-10 flex items-center justify-between">
        <span className="rounded-full bg-white/15 px-4 py-2 text-[15px] font-bold tabular-nums" aria-live="polite">{i + 1} / {n}</span>
        <button type="button" autoFocus onClick={onClose} aria-label="Close photos" className={round}><X size={23} /></button>
      </div>
      <div className="flex h-full items-center justify-center p-2 sm:p-20" onClick={onClose}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photos[i]} alt={`${alt}, photo ${i + 1}`} className="max-h-full max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => setI((i - 1 + n) % n)} aria-label="Previous photo" className={cn(round, 'absolute left-5 top-1/2 hidden -translate-y-1/2 sm:flex')}><ArrowLeft size={22} /></button>
          <button type="button" onClick={() => setI((i + 1) % n)} aria-label="Next photo" className={cn(round, 'absolute right-5 top-1/2 hidden -translate-y-1/2 sm:flex')}><ArrowRight size={22} /></button>
        </>
      )}
    </div>
  );
}
