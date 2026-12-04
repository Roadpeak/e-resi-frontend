'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Clapperboard, Play, type LucideIcon } from 'lucide-react';
import { reelPoster, reelsApi } from '../../lib/api/reels';
import { cn } from '../../lib/utils';
import { ReelsStrip } from '../reels/ReelsStrip';

/** What the rent and sale feeds are built from. */

export const grid = 'grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 min-[1380px]:grid-cols-4 lg:gap-y-12';
export const pill = 'flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[14.5px] font-bold transition-colors';
export const quiet = 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]';
export const solid = 'flex h-12 cursor-pointer items-center rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]';
export const white = 'inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold text-black transition-opacity hover:opacity-85';

/** A round picture to tap, like a story. A link with `href`, otherwise a button. */
export function Story({ label, tone, strong, href, pressed, onClick, children, note }: {
  label: string; tone: 'red' | 'black' | 'grey'; strong?: boolean; href?: string; pressed?: boolean; onClick?: () => void;
  children: React.ReactNode; /** Read out, not shown. */ note?: string;
}) {
  const body = (
    <>
      <Ring tone={tone}>{children}</Ring>
      <span className={cn('mt-1.5 block w-full truncate text-center text-[13px] leading-4', strong ? 'font-bold' : 'font-medium text-[var(--s-text)]')}>{label}</span>
      {note && <span className="sr-only">{note}</span>}
    </>
  );
  const size = 'w-[76px] shrink-0 lg:w-[88px]';
  return href ? <Link href={href} className={size}>{body}</Link>
    : <button type="button" aria-pressed={pressed} onClick={onClick} className={cn(size, 'cursor-pointer')}>{body}</button>;
}

export const storyRow = 'scrollbar-hide relative -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2 pt-1 sm:-mx-6 sm:px-6 lg:mt-7 lg:gap-6';

/** Opens the reels, on a still from the first one. */
export function ReelsStory({ deal }: { deal: Deal }) {
  const { data } = useDealReels(deal);
  const reel = data?.items[0];
  if (!reel) return null;
  const poster = reelPoster(reel);
  return (
    <Story label="Reels" tone="red" strong href={`/reels?deal=${deal}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {poster && <img src={poster} alt="" className="h-full w-full object-cover" />}
      <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"><Play size={24} className="ml-0.5 fill-current" aria-hidden /></span>
    </Story>
  );
}

type Deal = 'RENT' | 'SALE';

function Ring({ tone, children }: { tone: 'red' | 'black' | 'grey'; children: React.ReactNode }) {
  return (
    <span className={cn('block aspect-square w-full rounded-full border-[3px] p-[3px] transition-colors', tone === 'red' ? 'border-[var(--s-red)]' : tone === 'black' ? 'border-black' : 'border-[var(--s-line)]')}>
      <span className="relative block h-full w-full overflow-hidden rounded-full bg-[var(--s-fill)]">{children}</span>
    </span>
  );
}

/** Same query as the reels strip, so it is asked for once. */
export function useDealReels(deal: Deal) {
  return useQuery({ queryKey: ['reels-strip', deal, ''], queryFn: () => reelsApi.feed({ deal, limit: 12 }), staleTime: 2 * 60_000, refetchOnWindowFocus: false });
}

/** Reels to swipe sideways, between two posts. */
export function PhoneReels({ deal }: { deal: Deal }) {
  const { data } = useDealReels(deal);
  return data?.items.length ? <div className="sm:hidden"><ReelsStrip deal={deal} title="Reels" tone="plain" /></div> : null;
}

/** A reel standing in the feed beside the homes. Phones get the swipeable row instead. */
export function ReelsTile({ deal }: { deal: Deal }) {
  const { data } = useDealReels(deal);
  const reel = data?.items[0];
  const poster = reel && reelPoster(reel);
  if (!poster) return null;
  return (
    <Link href={`/reels?start=${reel.id}&deal=${deal}`} className="group relative hidden min-h-[420px] overflow-hidden rounded-2xl bg-black text-white sm:flex">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-[1.03]" />
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
      <span className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-[var(--s-red)] px-3.5 py-2 text-[14px] font-bold"><Clapperboard size={17} aria-hidden /> Reels</span>
      <span className="relative mt-auto block p-6">
        <span className="block text-[24px] font-extrabold leading-7">Watch homes like stories</span>
        <span className="mt-1.5 block text-[15px] text-white/85">Short videos from agents and developers.</span>
        <span className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold text-black"><Play size={16} className="fill-current" aria-hidden /> Watch now</span>
      </span>
    </Link>
  );
}

export function Bright({ tint, icon: Icon, title, body, children }: { tint: string; icon: LucideIcon; title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-3xl p-6 lg:p-8" style={{ background: tint }}>
      <Icon size={190} strokeWidth={2.3} aria-hidden className="pointer-events-none absolute -bottom-8 -right-10 opacity-[0.07]" />
      <h2 className="text-[22px] leading-7 lg:text-[26px] lg:leading-8">{title}</h2>
      <p className="mb-5 mt-1.5 max-w-[34ch] text-[15.5px] leading-[22px]">{body}</p>
      <div className="relative">{children}</div>
    </section>
  );
}

export function Empty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><Icon size={34} aria-hidden /></span>
      <p className="text-[20px] font-bold">{title}</p>
      <p className="mb-6 mt-1 text-[15.5px] text-[var(--s-muted)]">{body}</p>
      {action}
    </div>
  );
}
