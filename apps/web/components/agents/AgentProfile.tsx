'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, Building2, Globe, KeyRound, MapPin, Play, SquarePlay, Star, Tag, UserRound } from 'lucide-react';
import { agentsApi, SPECIALTY_LABELS, type Agent, type AgentProperty, type AgentRentListing } from '../../lib/api/agents';
import { compactCount, reelPoster, reelsApi, type Reel } from '../../lib/api/reels';
import { avatarImage } from '../../lib/media/cdn';
import { cn, formatPrice } from '../../lib/utils';
import { AgentReviews } from '../directory/AgentReviews';
import { PartnersStrip } from '../directory/PartnersStrip';
import { FacebookIcon, InstagramIcon, LinkedinIcon, TwitterIcon } from '../directory/SocialIcons';
import { countOf, formatRent, rangeOf } from '../rent/rent-filter';
import { PosterAvatar, ShareButton } from '../social/actions';
import { ChatWithAgentButton } from './ChatWithAgentButton';
import { AgentContact, roleOf } from './agent-contact';

type TabKey = 'rent' | 'sale' | 'reels' | 'about' | 'reviews';

/**
 * An agent's page, the way a profile works on a social app: who they are and
 * how to reach them, then tabs of what they have posted. Every tab is in the
 * page from the start, so search engines read all of it.
 */
export function AgentProfile({ agentId }: { agentId: string }) {
  const { data: agent, isLoading, isError } = useQuery({ queryKey: ['agent', agentId], queryFn: () => agentsApi.get(agentId), retry: false });
  const { data: properties } = useQuery({ queryKey: ['agent', agentId, 'properties'], queryFn: () => agentsApi.properties(agentId), retry: false });
  const { data: rentals } = useQuery({ queryKey: ['agent', agentId, 'rentals'], queryFn: () => agentsApi.rentals(agentId), retry: false });
  // The same list the reels strips use, so it is asked for once.
  const { data: feed } = useQuery({ queryKey: ['reels-strip', '', agentId], queryFn: () => reelsApi.feed({ agentId, limit: 12 }), staleTime: 2 * 60_000, refetchOnWindowFocus: false });
  const [picked, setPicked] = useState<TabKey>();
  const tabsTop = useRef<HTMLDivElement>(null);

  if (isLoading) return <ProfileSkeleton />;
  // A delisted or unverified agent 404s too, without saying which it is.
  if (isError || !agent) {
    return (
      <div className="flex flex-col items-center py-24 text-center">
        <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><UserRound size={34} aria-hidden /></span>
        <h1 className="text-[22px] font-bold">This agent isn&apos;t on e-resi right now</h1>
        <Link href="/agents" className="mt-6 flex h-12 items-center rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]">See all agents</Link>
      </div>
    );
  }

  const tiles = (properties ?? []).map((p) => saleTile(p, agent.id));
  const forSale = tiles.filter((t) => !t.rent);
  const toRent = [...(rentals ?? []).map((r) => rentTile(r, agent.id)), ...tiles.filter((t) => t.rent)];
  const reels = feed?.items ?? [];
  const reelTotal = feed?.total ?? 0;

  const tabs: { key: TabKey; label: string; n?: number; icon: typeof Tag }[] = [
    ...(toRent.length ? [{ key: 'rent' as const, label: 'To rent', n: toRent.length, icon: KeyRound }] : []),
    ...(forSale.length ? [{ key: 'sale' as const, label: 'For sale', n: forSale.length, icon: Tag }] : []),
    ...(reels.length ? [{ key: 'reels' as const, label: 'Reels', n: reelTotal, icon: SquarePlay }] : []),
    { key: 'about', label: 'About', icon: UserRound },
    { key: 'reviews', label: 'Reviews', n: agent.ratingCount || undefined, icon: Star },
  ];
  const tab = tabs.some((t) => t.key === picked) ? picked! : tabs[0].key;
  function pick(key: TabKey) {
    setPicked(key);
    // Deep in a long list, start the next one from its top.
    const el = tabsTop.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView();
  }

  return (
    <div className="mx-auto max-w-[980px]">
      <Header agent={agent} toRent={toRent.length} forSale={forSale.length} reels={reelTotal} onPick={pick} />

      <div ref={tabsTop} className="scroll-mt-14 lg:scroll-mt-[72px]" />
      <div role="tablist" aria-label={agent.displayName} className="sticky top-14 z-30 -mx-4 flex border-b border-[var(--s-hair)] bg-white px-1 sm:mx-0 sm:px-0 lg:top-[72px]"
        onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          const next = tabs[(tabs.findIndex((t) => t.key === tab) + step + tabs.length) % tabs.length].key;
          pick(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}>
        {tabs.map((t) => (
          <button key={t.key} id={`tab-${t.key}`} type="button" role="tab" aria-selected={tab === t.key} aria-controls={`panel-${t.key}`} tabIndex={tab === t.key ? 0 : -1} onClick={() => pick(t.key)}
            className={cn('-mb-px flex h-[60px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-b-[3px] text-[12.5px] font-bold sm:h-14 sm:flex-row sm:gap-2 sm:text-[15.5px]',
              tab === t.key ? 'border-black text-black' : 'border-transparent text-[var(--s-faint)] hover:text-black')}>
            <t.icon size={20} strokeWidth={2.2} aria-hidden /><span className="whitespace-nowrap">{t.label}{t.n ? <span className="ml-1 font-medium tabular-nums">{t.n}</span> : null}</span>
          </button>
        ))}
      </div>

      <div className="min-h-[40vh] pt-5 sm:pt-7">
        {toRent.length > 0 && <Panel id="rent" on={tab}><Homes tiles={toRent} /></Panel>}
        {forSale.length > 0 && <Panel id="sale" on={tab}><Homes tiles={forSale} /></Panel>}
        {reels.length > 0 && <Panel id="reels" on={tab}><Reels reels={reels} total={reelTotal} agentId={agent.id} /></Panel>}
        <Panel id="about" on={tab}><About agent={agent} /></Panel>
        <Panel id="reviews" on={tab}><div className="mx-auto max-w-[640px] [&>section]:py-0"><AgentReviews agentId={agent.id} /></div></Panel>
      </div>
    </div>
  );
}

function Panel({ id, on, children }: { id: TabKey; on: TabKey; children: React.ReactNode }) {
  return <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={on !== id}>{children}</div>;
}

// ── Who they are ──────────────────────────────────────────────────────────

function Header({ agent: a, toRent, forSale, reels, onPick }: { agent: Agent; toRent: number; forSale: number; reels: number; onPick: (t: TabKey) => void }) {
  const avatar = <PosterAvatar name={a.displayName} imageUrl={avatarImage(a.logoUrl ?? a.photoUrl, 150)} size={150} />;
  const ring = 'block w-fit shrink-0 rounded-full border-[3px] p-1 [&>span]:!h-[104px] [&>span]:!w-[104px] sm:[&>span]:!h-[150px] sm:[&>span]:!w-[150px]';
  const stats: { n: string; label: string; to?: TabKey }[] = [
    ...(toRent ? [{ n: String(toRent), label: 'to rent', to: 'rent' as const }] : []),
    ...(forSale ? [{ n: String(forSale), label: 'for sale', to: 'sale' as const }] : []),
    ...(reels ? [{ n: compactCount(reels), label: reels === 1 ? 'reel' : 'reels', to: 'reels' as const }] : []),
    ...(a.ratingCount ? [{ n: a.ratingAverage.toFixed(1), label: a.ratingCount === 1 ? '1 review' : `${a.ratingCount} reviews`, to: 'reviews' as const }] : []),
    ...(a.dealsCompleted ? [{ n: String(a.dealsCompleted), label: 'closed' }] : []),
  ].slice(0, 4);

  return (
    <header className="flex flex-col items-center pb-5 pt-6 text-center sm:flex-row sm:items-start sm:gap-10 sm:pb-9 sm:pt-10 sm:text-left lg:pt-12">
      {reels > 0
        ? <Link href={`/reels?agent=${a.id}`} aria-label={`Watch reels by ${a.displayName}`} className={cn(ring, 'border-[var(--s-red)]')}>{avatar}</Link>
        : <span className={cn(ring, 'border-[var(--s-hair)]')}>{avatar}</span>}

      <div className="w-full min-w-0 flex-1">
        <h1 className="mt-3 flex items-center justify-center gap-2 text-[25px] font-extrabold leading-8 tracking-[-0.01em] sm:mt-1 sm:justify-start sm:text-[34px] sm:leading-10">
          <span className="min-w-0 [overflow-wrap:anywhere]">{a.displayName}</span><BadgeCheck className="h-6 w-6 shrink-0 fill-[#20a7f4] text-white sm:h-7 sm:w-7" aria-label="Verified" />
        </h1>
        <p className="mt-0.5 text-[15.5px] text-[var(--s-muted)] sm:text-[16.5px]">{[roleOf(a), a.location, a.yearsExperience && `${a.yearsExperience} year${a.yearsExperience === 1 ? '' : 's'} in property`].filter(Boolean).join(' · ')}</p>

        {stats.length > 0 && (
          <ul className="mt-4 flex justify-center gap-7 sm:justify-start sm:gap-8">
            {stats.map((s) => {
              const body = <><b className="block text-[20px] leading-6 tabular-nums sm:inline sm:text-[18px]">{s.n}</b> <span className="text-[14px] text-[var(--s-muted)] sm:text-[16px]">{s.label}</span></>;
              return <li key={s.label}>{s.to ? <button type="button" onClick={() => onPick(s.to!)} className="cursor-pointer text-center hover:opacity-70">{body}</button> : body}</li>;
            })}
          </ul>
        )}

        <div className="mt-5 flex items-start justify-center gap-2 sm:justify-start">
          <div className="min-w-0 flex-1 sm:max-w-[220px]">
            <ChatWithAgentButton agentId={a.id} label="Message" className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-red)] px-3 text-[16px] font-bold text-white transition-colors hover:bg-[var(--s-red-hover)] disabled:opacity-50" />
          </div>
          <AgentContact agent={a} wide />
          <ShareButton title={a.displayName} path={`/agents/${a.id}`} size={21} className="!h-12 !w-12 shrink-0 bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]" />
        </div>

        {a.bio && <Bio text={a.bio.trim()} />}
        <Links agent={a} />
      </div>
    </header>
  );
}

/** Three lines, then the rest on a tap. */
function Bio({ text }: { text: string }) {
  const el = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => { if (el.current) setLong(el.current.scrollHeight > el.current.clientHeight + 2); }, [text]);
  return (
    <div className="mt-4 text-[15.5px] leading-[23px] text-[var(--s-text)]">
      <p ref={el} className={cn('whitespace-pre-line', !open && 'line-clamp-3')}>{text}</p>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer py-1 font-bold text-black">{open ? 'Less' : 'More'}</button>}
    </div>
  );
}

const NETWORKS = [
  { key: 'instagram', label: 'Instagram', host: 'instagram.com/', icon: InstagramIcon },
  { key: 'tiktok', label: 'TikTok', host: 'tiktok.com/@', icon: SquarePlay },
  { key: 'facebook', label: 'Facebook', host: 'facebook.com/', icon: FacebookIcon },
  { key: 'twitter', label: 'X', host: 'x.com/', icon: TwitterIcon },
  { key: 'linkedin', label: 'LinkedIn', host: 'linkedin.com/in/', icon: LinkedinIcon },
] as const;

/** Agents type a full address, one without https, or just their handle. Only web addresses become links. */
function webAddress(value: string | null | undefined, host?: string): URL | null {
  const v = value?.trim();
  if (!v) return null;
  const full = /^https?:\/\//i.test(v) ? v : host && !v.includes('/') && !/\.(com|co|ke|net|org)\b/i.test(v) ? `https://${host}${v.replace(/^@/, '')}` : `https://${v}`;
  try {
    const u = new URL(full);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u : null;
  } catch { return null; }
}

function Links({ agent: a }: { agent: Agent }) {
  const site = webAddress(a.website);
  const socials = NETWORKS.flatMap((n) => { const u = webAddress(a.socials?.[n.key], n.host); return u ? [{ ...n, href: u.href }] : []; });
  if (!site && socials.length === 0) return null;
  const item = 'flex min-h-9 items-center gap-1.5 text-[15px] font-bold hover:opacity-70';
  return (
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-5 sm:justify-start">
      {site && <a href={site.href} target="_blank" rel="nofollow noopener noreferrer" className={item}><Globe size={17} aria-hidden /> {site.hostname.replace(/^www\./, '')}</a>}
      {socials.map((s) => <a key={s.key} href={s.href} target="_blank" rel="nofollow noopener noreferrer" className={item}><s.icon size={17} /> {s.label}</a>)}
    </p>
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
    <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3">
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

function Reels({ reels, total, agentId }: { reels: Reel[]; total: number; agentId: string }) {
  return (
    <>
      <ul className="-mx-4 grid grid-cols-3 gap-0.5 sm:mx-0 sm:gap-3 lg:grid-cols-4">
        {reels.map((r) => {
          const poster = reelPoster(r);
          return (
            <li key={r.id}>
              <Link href={`/reels?start=${r.id}&agent=${agentId}`} aria-label={`Watch: ${r.caption || r.link?.name || 'property reel'}`} className="group relative block aspect-[9/16] overflow-hidden bg-black sm:rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {poster && <img src={poster} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
                <span className="absolute bottom-2 left-2 flex items-center gap-1 text-[13.5px] font-bold text-white"><Play size={14} className="fill-white" aria-hidden /> {compactCount(r.viewCount)}<span className="sr-only"> views</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
      {total > reels.length && <Link href={`/reels?agent=${agentId}`} className="mx-auto mt-6 flex h-12 w-fit items-center rounded-full bg-[var(--s-fill)] px-6 text-[15.5px] font-bold hover:bg-[var(--s-fill-hover)]">Watch all {total}</Link>}
    </>
  );
}

function About({ agent: a }: { agent: Agent }) {
  const chip = 'flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--s-fill)] px-4 text-[14.5px] font-semibold';
  return (
    <div className="mx-auto max-w-[640px] space-y-8">
      {a.specialties.length > 0 && (
        <section><h2 className="mb-3 text-[19px]">Can help you with</h2>
          <ul className="flex flex-wrap gap-2">{a.specialties.map((s) => <li key={s} className={chip}>{SPECIALTY_LABELS[s]}</li>)}</ul></section>
      )}
      {a.serviceAreas.length > 0 && (
        <section><h2 className="mb-3 text-[19px]">Knows these areas</h2>
          <ul className="flex flex-wrap gap-2">{a.serviceAreas.map((s) => <li key={s} className={chip}><MapPin size={16} aria-hidden /> {s}</li>)}</ul></section>
      )}
      <p className="flex items-start gap-3 rounded-2xl bg-[#e7f5fd] p-4 text-[15px] leading-[21px]"><BadgeCheck size={22} className="shrink-0 fill-[#20a7f4] text-white" aria-hidden /> e-resi has checked this {a.kind === 'COMPANY' ? 'agency’s' : 'agent’s'} documents.</p>
      <div className="[&>section]:py-0"><PartnersStrip side="agent" profileId={a.id} embedded /></div>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div aria-hidden className="mx-auto flex max-w-[980px] animate-pulse flex-col items-center pt-6 sm:flex-row sm:gap-10 sm:pt-12">
      <span className="h-[118px] w-[118px] shrink-0 rounded-full bg-[var(--s-fill)] sm:h-[164px] sm:w-[164px]" />
      <span className="mt-4 flex w-full flex-col items-center gap-3 sm:items-start"><span className="h-8 w-56 rounded bg-[var(--s-fill)]" /><span className="h-4 w-40 rounded bg-[var(--s-fill)]" /><span className="h-12 w-full max-w-[360px] rounded-full bg-[var(--s-fill)]" /></span>
    </div>
  );
}
