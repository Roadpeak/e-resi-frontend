import Link from 'next/link';
import { BadgeCheck, Star } from 'lucide-react';
import { avatarImage } from '../../lib/media/cdn';
import { cn } from '../../lib/utils';
import { PosterAvatar } from './actions';

/**
 * An agent or developer in a list: who they are and what they have, in a few
 * quiet lines. The whole card opens their page, which is where the ways to
 * contact them are.
 */
export function PersonCard({ href, name, image, verified, meta, about, facts, rating, reels = false }: {
  href: string; name: string; image?: string | null; verified: boolean; meta: string; about?: string | null;
  facts: [number, string][];
  rating?: { average: number; count: number };
  /** Rings the picture, as on their page. */
  reels?: boolean;
}) {
  const rated = !!rating?.count;
  return (
    <Link href={href} className="flex min-w-0 flex-col rounded-3xl border border-[var(--s-hair)] bg-white p-5 transition-colors hover:border-[var(--s-line)] hover:bg-[#fafafa]">
      <span className="flex items-center gap-3.5">
        <span className={cn('shrink-0 rounded-full border-2 p-0.5', reels ? 'border-[var(--s-red)]' : 'border-transparent')}><PosterAvatar name={name} imageUrl={avatarImage(image, 60)} size={60} /></span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[17px] font-bold leading-[22px] [overflow-wrap:anywhere]">
            {name}{verified && <BadgeCheck size={18} className="ml-1 inline-block -translate-y-px fill-[#20a7f4] align-middle text-white" aria-label="Verified" />}
          </span>
          <span className="mt-0.5 line-clamp-2 text-[14.5px] leading-[19px] text-[var(--s-muted)]">{meta}</span>
        </span>
      </span>
      {about && <span className="mt-3.5 line-clamp-2 text-[14.5px] leading-[21px] text-[var(--s-text)]">{about}</span>}
      {(rated || facts.length > 0) && (
        <span className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-3.5 text-[14.5px] text-[var(--s-muted)]">
          {rated && <span className="flex items-center gap-1"><Star size={15} className="fill-black text-black" aria-hidden /><b className="text-black">{rating.average.toFixed(1)}</b> ({rating.count})</span>}
          {facts.map(([n, label]) => <span key={label}><b className="text-black">{n}</b> {label}</span>)}
        </span>
      )}
    </Link>
  );
}

export function PersonCardSkeleton() {
  return (
    <div aria-hidden className="animate-pulse rounded-3xl border border-[var(--s-hair)] p-5">
      <div className="flex items-center gap-3.5"><span className="h-[68px] w-[68px] shrink-0 rounded-full bg-[var(--s-fill)]" /><span className="flex-1"><span className="block h-5 w-4/5 rounded bg-[var(--s-fill)]" /><span className="mt-2 block h-4 w-3/5 rounded bg-[var(--s-fill)]" /></span></div>
      <div className="mt-4 h-4 rounded bg-[var(--s-fill)]" /><div className="mt-2 h-4 w-2/3 rounded bg-[var(--s-fill)]" /><div className="mt-4 h-4 w-1/2 rounded bg-[var(--s-fill)]" />
    </div>
  );
}
