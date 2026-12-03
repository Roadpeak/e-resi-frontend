'use client';

import Link from 'next/link';
import { BadgeCheck, Play, Star } from 'lucide-react';
import { SPECIALTY_LABELS, type Agent } from '../../lib/api/agents';
import { reelPoster } from '../../lib/api/reels';
import { avatarImage, cdnImage } from '../../lib/media/cdn';
import { PosterAvatar } from '../social/actions';
import { ChatWithAgentButton } from './ChatWithAgentButton';
import { AgentContact, roleOf } from './agent-contact';

const TINTS = ['#fbeb4f', '#82e0e5', '#ffc2cf', '#c9e8b4'];

/** "Rent · Buy · Land": what an agent handles, short enough to be a headline. */
export function dealsOf(a: Pick<Agent, 'specialties'>): string[] {
  const s = a.specialties;
  return [s.some((x) => x.endsWith('_RENTAL')) && 'Rent', s.some((x) => x.endsWith('_PURCHASE')) && 'Buy', s.includes('LAND_SALE') && 'Land'].filter((x): x is string => !!x);
}

/**
 * An agent as someone to meet: pictures of what they have up, their face or
 * logo, and one tap to message. With nothing up yet, the cover says what they do.
 */
export function AgentPost({ agent: a, index = 0 }: { agent: Agent; index?: number }) {
  const show = a.showcase;
  const clips = (show?.clips ?? []).map((c) => ({ src: reelPoster(c), clip: true }));
  const photos = (show?.photos ?? []).map((p) => ({ src: cdnImage(p, 240, 200), clip: false }));
  const cover = [...photos, ...clips].filter((c): c is { src: string; clip: boolean } => !!c.src).slice(0, 3);
  const facts = [
    [show?.forSale, 'for sale'], [show?.forRent, 'to rent'], [show?.reels, show?.reels === 1 ? 'reel' : 'reels'],
    [a.dealsCompleted, a.dealsCompleted === 1 ? 'home closed' : 'homes closed'],
  ].filter(([n]) => !!n).slice(0, 3) as [number, string][];
  const about = a.bio?.trim() || a.specialties.map((s) => SPECIALTY_LABELS[s]).join(', ');

  return (
    <article aria-label={a.displayName} className="group relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[var(--s-hair)] bg-white">
      <div aria-hidden className="flex h-[132px] gap-0.5 overflow-hidden lg:h-[148px]" style={cover.length ? undefined : { background: TINTS[index % TINTS.length] }}>
        {cover.length ? cover.map((c) => (
          <span key={c.src} className="relative min-w-0 flex-1 bg-[var(--s-fill)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={c.src} alt="" loading={index > 2 ? 'lazy' : undefined} className="h-full w-full object-cover" />
            {c.clip && <Play size={17} className="absolute right-2.5 top-2.5 fill-white text-white drop-shadow" />}
          </span>
        )) : <span className="px-5 pt-5 text-[27px] font-extrabold leading-8 tracking-[-0.02em]">{dealsOf(a).join(' · ') || 'Homes'}</span>}
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5">
        <span className="relative -mt-11 w-fit rounded-full border-4 border-white bg-white">
          <PosterAvatar name={a.displayName} imageUrl={avatarImage(a.logoUrl ?? a.photoUrl, 84)} size={84} />
        </span>
        <h2 className="mt-2 text-[19px] leading-6">
          {/* The whole card opens the profile; the buttons sit above this. */}
          <Link href={`/agents/${a.id}`} className="flex items-center gap-1.5 after:absolute after:inset-0 after:rounded-3xl">
            <span className="truncate">{a.displayName}</span><BadgeCheck size={19} className="shrink-0 fill-[#20a7f4] text-white" aria-label="Verified" />
          </Link>
        </h2>
        <p className="mt-0.5 truncate text-[14.5px] text-[var(--s-muted)]">
          {[roleOf(a), a.serviceAreas.slice(0, 2).join(', ') || a.location].filter(Boolean).join(' · ')}
        </p>
        {(facts.length > 0 || a.ratingCount > 0) && (
          <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[14.5px] text-[var(--s-muted)]">
            {a.ratingCount > 0 && <span className="flex items-center gap-1"><Star size={15} className="fill-black text-black" aria-hidden /><b className="text-black">{a.ratingAverage.toFixed(1)}</b> ({a.ratingCount})</span>}
            {facts.map(([n, label]) => <span key={label}><b className="text-black">{n}</b> {label}</span>)}
          </p>
        )}
        {about && <p className="mt-2.5 line-clamp-2 text-[14.5px] leading-[21px] text-[var(--s-text)]">{about}</p>}
        <div className="relative z-10 mt-auto flex items-start gap-2 pt-4">
          <div className="min-w-0 flex-1">
            <ChatWithAgentButton agentId={a.id} label="Message" className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-black text-[15.5px] font-bold text-white transition-opacity hover:opacity-80 disabled:opacity-50" />
          </div>
          <AgentContact agent={a} />
        </div>
      </div>
    </article>
  );
}

export function AgentPostSkeleton() {
  return (
    <div aria-hidden className="animate-pulse overflow-hidden rounded-3xl border border-[var(--s-hair)]">
      <div className="h-[132px] bg-[var(--s-fill)] lg:h-[148px]" />
      <div className="px-5 pb-5">
        <div className="-mt-11 h-[92px] w-[92px] rounded-full border-4 border-white bg-[var(--s-fill)]" />
        <div className="mt-3 h-5 w-40 rounded bg-[var(--s-fill)]" /><div className="mt-2.5 h-4 w-52 rounded bg-[var(--s-fill)]" />
        <div className="mt-12 h-12 rounded-full bg-[var(--s-fill)]" />
      </div>
    </div>
  );
}
