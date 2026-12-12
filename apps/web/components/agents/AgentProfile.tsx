'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, Building2, KeyRound, MapPin, SquarePlay, Star, Tag, UserRound } from 'lucide-react';
import { agentsApi, SPECIALTY_LABELS, type Agent, type AgentProperty, type AgentRentListing } from '../../lib/api/agents';
import { compactCount, reelsApi } from '../../lib/api/reels';
import { formatPrice } from '../../lib/utils';
import { AgentReviews } from '../directory/AgentReviews';
import { PartnersStrip } from '../directory/PartnersStrip';
import { countOf, formatRent, rangeOf } from '../rent/rent-filter';
import { ShareButton } from '../social/actions';
import { Profile, ProfileSkeleton, ReelGrid, mainAction, tag, type ProfileTab } from '../social/profile';
import { ChatWithAgentButton } from './ChatWithAgentButton';
import { AgentContact, roleOf } from './agent-contact';

/** An agent's own page: their homes, reels, areas and reviews. */
export function AgentProfile({ agentId }: { agentId: string }) {
  const { data: a, isLoading, isError } = useQuery({ queryKey: ['agent', agentId], queryFn: () => agentsApi.get(agentId), retry: false });
  const { data: properties } = useQuery({ queryKey: ['agent', agentId, 'properties'], queryFn: () => agentsApi.properties(agentId), retry: false });
  const { data: rentals } = useQuery({ queryKey: ['agent', agentId, 'rentals'], queryFn: () => agentsApi.rentals(agentId), retry: false });
  // The same list the reels strips use, so it is asked for once.
  const { data: feed } = useQuery({ queryKey: ['reels-strip', '', agentId], queryFn: () => reelsApi.feed({ agentId, limit: 12 }), staleTime: 2 * 60_000, refetchOnWindowFocus: false });

  if (isLoading) return <ProfileSkeleton />;
  // A delisted or unverified agent 404s too, without saying which it is.
  if (isError || !a) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><UserRound size={34} aria-hidden /></span>
        <h1 className="text-[22px] font-bold">This agent isn&apos;t on e-resi right now</h1>
        <Link href="/agents" className="mt-6 flex h-12 items-center rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]">See all agents</Link>
      </div>
    );
  }

  const tiles = (properties ?? []).map((p) => saleTile(p, a.id));
  const forSale = tiles.filter((t) => !t.rent);
  const toRent = [...(rentals ?? []).map((r) => rentTile(r, a.id)), ...tiles.filter((t) => t.rent)];
  const reels = feed?.items ?? [];
  const total = feed?.total ?? 0;
  const tabs: ProfileTab[] = [
    ...(toRent.length ? [{ key: 'rent', label: 'To rent', n: toRent.length, icon: KeyRound, content: <Homes tiles={toRent} /> }] : []),
    ...(forSale.length ? [{ key: 'sale', label: 'For sale', n: forSale.length, icon: Tag, content: <Homes tiles={forSale} /> }] : []),
    ...(reels.length ? [{ key: 'reels', label: 'Reels', n: total, icon: SquarePlay, content: <ReelGrid reels={reels} total={total} query={`agent=${a.id}`} /> }] : []),
    { key: 'about', label: 'About', icon: UserRound, content: <About agent={a} /> },
    { key: 'reviews', label: 'Reviews', n: a.ratingCount || undefined, icon: Star, content: <div className="mx-auto max-w-[640px] [&>section]:py-0"><AgentReviews agentId={a.id} /></div> },
  ];

  return (
    <Profile name={a.displayName} image={a.logoUrl ?? a.photoUrl} verified={!a.badgeRemovedAt} bio={a.bio} site={a.siteUrl} website={a.website} socials={a.socials as Partial<Record<string, string>> | null}
      meta={[roleOf(a), a.location, a.yearsExperience && `${a.yearsExperience} year${a.yearsExperience === 1 ? '' : 's'} in property`].filter(Boolean).join(' · ')}
      reelsHref={total > 0 ? `/reels?agent=${a.id}` : undefined} tabs={tabs}
      stats={[
        ...(toRent.length ? [{ n: String(toRent.length), label: 'to rent', to: 'rent' }] : []),
        ...(forSale.length ? [{ n: String(forSale.length), label: 'for sale', to: 'sale' }] : []),
        ...(total ? [{ n: compactCount(total), label: total === 1 ? 'reel' : 'reels', to: 'reels' }] : []),
        ...(a.ratingCount ? [{ n: a.ratingAverage.toFixed(1), label: a.ratingCount === 1 ? '1 review' : `${a.ratingCount} reviews`, to: 'reviews' }] : []),
        ...(a.dealsCompleted ? [{ n: String(a.dealsCompleted), label: 'closed' }] : []),
      ]}
      actions={<>
        <div className="min-w-0 flex-1 sm:max-w-[220px]"><ChatWithAgentButton agentId={a.id} label="Message" className={mainAction} /></div>
        <AgentContact agent={a} wide />
        <ShareButton title={a.displayName} path={`/agents/${a.id}`} size={21} className="!h-12 !w-12 shrink-0 bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]" />
      </>} />
  );
}

// ── What they have posted ─────────────────────────────────────────────────

interface Tile { key: string; href: string; name: string; image?: string | null; price: string; note?: string; where: string; badge?: string; rent: boolean }

/** The link names this agent, so the visit and any booking count as theirs. */
function saleTile(p: AgentProperty, agentId: string): Tile {
  const range = p.priceTo && p.priceFrom && p.priceTo > p.priceFrom;
  return {
    key: `${p.id}:${p.kind}`, href: `/${p.slug}?ref=${agentId}`, name: p.name, image: p.heroImageUrl, rent: p.kind === 'RENT',
    price: p.priceFrom ? `${range ? 'From ' : ''}${formatPrice(p.priceFrom, p.currency)}` : 'Price on request',
    where: [p.neighborhood || p.city, p._count.units > 0 && `${p._count.units} unit${p._count.units === 1 ? '' : 's'}`].filter(Boolean).join(' · '),
    badge: p.has3DTour ? '3D tour' : p.hasCinematicTour ? 'Video tour' : p.status === 'OFF_PLAN' ? 'Off plan' : undefined,
  };
}

function rentTile(r: AgentRentListing, agentId: string): Tile {
  return {
    key: r.id, href: `/rent/${r.slug}?ref=${agentId}`, name: r.name, image: r.heroImageUrl, rent: true,
    price: r.priceFrom ? `${r.priceTo && r.priceTo > r.priceFrom ? 'From ' : ''}${formatRent(r.priceFrom, r.currency)}` : 'Rent on request',
    note: r.priceFrom ? 'a month' : undefined,
    where: [r.neighborhood ?? r.property?.neighborhood ?? r.city ?? r.property?.city, countOf(rangeOf(r.rentUnits.map((u) => u.bedrooms), true), 'bed')].filter(Boolean).join(' · '),
  };
}

function Homes({ tiles }: { tiles: Tile[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
      {tiles.map((t) => (
        <li key={t.key} className="min-w-0">
          <Link href={t.href} className="group block">
            <span className="relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[var(--s-fill)]">
              {t.image ? <Image src={t.image} alt={t.name} fill sizes="(max-width: 1024px) 50vw, 320px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                : <span className="flex h-full items-center justify-center text-[var(--s-faint)]"><Building2 size={34} strokeWidth={1.5} aria-hidden /></span>}
              {t.badge && <span className="absolute left-2.5 top-2.5 rounded-full bg-white px-2.5 py-1 text-[12.5px] font-bold">{t.badge}</span>}
            </span>
            <span className="mt-2.5 block text-[16px] font-bold leading-[21px] sm:text-[18px] sm:leading-6">{t.price}{t.note && <> <span className="whitespace-nowrap text-[13.5px] font-normal text-[var(--s-muted)]">{t.note}</span></>}</span>
            <span className="mt-0.5 block truncate text-[14.5px] font-semibold sm:text-[15.5px]">{t.name}</span>
            <span className="block truncate text-[13.5px] text-[var(--s-muted)] sm:text-[14.5px]">{t.where}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function About({ agent: a }: { agent: Agent }) {
  return (
    <div className="mx-auto max-w-[640px] space-y-8">
      {a.specialties.length > 0 && (
        <section><h2 className="mb-3 text-[19px]">Can help you with</h2>
          <ul className="flex flex-wrap gap-2">{a.specialties.map((s) => <li key={s} className={tag}>{SPECIALTY_LABELS[s]}</li>)}</ul></section>
      )}
      {a.serviceAreas.length > 0 && (
        <section><h2 className="mb-3 text-[19px]">Knows these areas</h2>
          <ul className="flex flex-wrap gap-2">{a.serviceAreas.map((s) => <li key={s} className={tag}><MapPin size={16} aria-hidden /> {s}</li>)}</ul></section>
      )}
      <p className="flex items-start gap-3 rounded-2xl bg-[#e7f5fd] p-4 text-[15px] leading-[21px]"><BadgeCheck size={22} className="shrink-0 fill-[#20a7f4] text-white" aria-hidden /> e-resi has checked this {a.kind === 'COMPANY' ? 'agency’s' : 'agent’s'} documents.</p>
      <div className="[&>section]:py-0"><PartnersStrip side="agent" profileId={a.id} embedded /></div>
    </div>
  );
}
