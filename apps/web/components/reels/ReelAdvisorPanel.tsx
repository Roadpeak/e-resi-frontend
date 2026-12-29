'use client';

import Link from 'next/link';
import { ArrowUpRight, Compass, Play, X } from 'lucide-react';
import { AdvisorChat } from '../advisor/AdvisorChat';
import { AdvisorOrb } from '../advisor/AdvisorOrb';
import { REEL_TAGS, type Reel } from '../../lib/api/reels';
import { useSavedHomes } from '../sale/saved';
import { cn, formatPrice } from '../../lib/utils';

/** The light palette the advisor chat is drawn with; the reels page is dark and doesn't set it. */
const LIGHT = {
  '--s-ink': '#000000', '--s-text': '#2b2c31', '--s-muted': '#5c5d63', '--s-faint': '#6f7076', '--s-fill': '#f2f2f2', '--s-fill-hover': '#e9e9ea',
  '--s-tile': '#f8f8f8', '--s-line': '#d8d8da', '--s-hair': '#ebebec', '--s-red': '#fe2c55',
} as React.CSSProperties;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * The advisor for one reel. Everything lives behind one button on the reel,
 * so the video itself stays clear: why it's in the feed, the moments to jump
 * to, quick questions about the home, comparing it with saved homes, and a
 * chat that already knows which home this is.
 *
 * Phones: a sheet from the bottom, like comments. Computers: a panel beside
 * the reel, which keeps playing.
 */
export function ReelAdvisorPanel({ reel, side = false, onClose, onSeek }: { reel: Reel; side?: boolean; onClose: () => void; onSeek: (sec: number) => void }) {
  const { slugs } = useSavedHomes();
  const link = reel.link;
  // The listing as a compare ref; the chat itself is about the whole reel.
  const ref = link ? `${link.deal === 'RENT' ? 'rental' : 'home'}:${link.slug}` : undefined;
  const area = reel.neighborhood ?? reel.city;
  const others = slugs.filter((s) => s !== link?.slug).slice(0, 3);
  const price = link?.priceFrom ? `${link.deal === 'RENT' ? '' : 'from '}${formatPrice(link.priceFrom, link.currency)}${link.deal === 'RENT' ? ' a month' : ''}` : null;

  const by = reel.owner && reel.owner.kind !== 'LANDLORD' ? reel.owner : null;
  const starters = [
    { label: 'What’s in this reel?', ask: 'What does this reel show, and what should I know about it?' },
    ...(link ? [{ label: 'Price and units', ask: `Tell me about ${link.name}: prices, unit types and what’s included.` }] : []),
    ...(by ? [{ label: `About ${by.name}`, ask: `Who is ${by.name}? Are they verified, what do reviews say, and what else do they have listed?` }] : []),
    ...(area ? [{ label: `What’s ${area} like?`, ask: `What is ${area} like to live in?` }] : []),
    ...(link && area ? [{ label: 'Similar homes', ask: `Find homes ${link.deal === 'RENT' ? 'to rent' : 'for sale'} in ${area}${link.priceFrom ? ` around ${formatPrice(link.priceFrom, link.currency)}` : ''}` }] : []),
    ...(link && link.deal === 'SALE' && others.length ? [{ label: `Compare with ${others.length === 1 ? 'my saved home' : 'my saved homes'}`, ask: `Compare ${link.name} with my saved homes`, compare: [ref!, ...others.map((s) => `home:${s}`)] }] : []),
    ...(area ? [{ label: 'Is this area right for me?', ask: `I’m looking at homes in ${area}. Help me choose where to live.` }] : []),
  ];
  const tags = (reel.tags ?? []).filter((t) => REEL_TAGS[t]);
  const moments = reel.moments ?? [];

  const intro = (
    <div className="space-y-3">
      {reel.reason && (
        <p className="flex items-start gap-2 rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[13px] leading-5 text-[#2b2c31]">
          <Compass size={15} className="mt-0.5 shrink-0 text-[var(--s-muted)]" aria-hidden />
          <span><span className="font-semibold text-black">Why you’re seeing this:</span> {reel.reason}</span>
        </p>
      )}
      {(moments.length > 0 || tags.length > 0) && (
        <div>
          <p className="text-[12px] font-semibold text-[var(--s-muted)]">{moments.length ? 'In this reel, tap to jump' : 'This reel shows'}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {moments.length
              ? moments.map((m) => (
                <button key={`${m.tag}-${m.sec}`} type="button" onClick={() => onSeek(m.sec)}
                  className="flex cursor-pointer items-center gap-1.5 rounded-full bg-black px-3 py-1.5 text-[12.5px] font-semibold text-white hover:bg-black/80">
                  <Play size={11} className="fill-current" /> {REEL_TAGS[m.tag] ?? m.tag} <span className="font-normal tabular-nums text-white/65">{clock(m.sec)}</span>
                </button>
              ))
              : tags.map((t) => <span key={t} className="rounded-full bg-[var(--s-fill)] px-2.5 py-1 text-[12.5px] font-semibold text-black">{REEL_TAGS[t]}</span>)}
          </div>
        </div>
      )}
      <p className="text-[12px] font-semibold text-[var(--s-muted)]">Ask me</p>
    </div>
  );

  const body = (
    <>
      <header className="flex shrink-0 items-center gap-3 border-b border-[var(--s-hair)] px-4 py-3">
        <AdvisorOrb size={32} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-black">{link ? link.name : reel.title ?? 'Ask about this reel'}</p>
          <p className="truncate text-[12.5px] text-[var(--s-muted)]">{[price, area].filter(Boolean).join(' · ') || 'About this reel and homes like it'}</p>
        </div>
        {link && (
          <Link href={link.href} className="hidden shrink-0 items-center gap-1 rounded-full bg-black px-3 py-1.5 text-[12.5px] font-bold text-white min-[380px]:flex">
            View <ArrowUpRight size={13} />
          </Link>
        )}
        <button type="button" onClick={onClose} aria-label="Close" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--s-muted)] hover:bg-[var(--s-fill)] hover:text-black"><X size={19} /></button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col pt-3">
        <AdvisorChat key={reel.id} conversation={null} about={`reel:${reel.id}`} starters={starters} intro={intro} compact />
      </div>
    </>
  );

  if (side) {
    return (
      <aside aria-label="Ask the advisor" style={LIGHT} className="my-3 mr-3 flex h-[calc(100dvh-24px)] w-[380px] shrink-0 flex-col overflow-hidden rounded-2xl bg-white text-black">
        {body}
      </aside>
    );
  }
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label="Ask the advisor"
      onKeyDown={(e) => { e.nativeEvent.stopPropagation(); if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/40" />
      <div style={LIGHT} className={cn('advisor-sheet relative flex h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white text-black sm:h-[80vh] sm:rounded-3xl')}>
        <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-black/15 sm:hidden" />
        {body}
      </div>
    </div>
  );
}
