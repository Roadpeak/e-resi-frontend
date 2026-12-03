'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clapperboard, Heart, MapPin, Play, SearchX, SlidersHorizontal, UserSearch } from 'lucide-react';
import { NeedAgentHelp } from '../agents/NeedAgentHelp';
import { ReelsStrip } from '../reels/ReelsStrip';
import { Pagination } from '../ui/Pagination';
import { reelPoster, reelsApi } from '../../lib/api/reels';
import { useRentListings } from '../../lib/api/queries';
import { cdnImage } from '../../lib/media/cdn';
import { BROWSE_PAGE_SIZE as PAGE_SIZE } from '../../lib/seo/paging';
import { useRentFiltersStore } from '../../lib/stores/rent-filters.store';
import type { RentListing } from '../../lib/types';
import { cn } from '../../lib/utils';
import { RentCard, RentCardSkeleton } from './RentCard';
import { RentFilterSheet } from './RentFilterSheet';
import { RentSearch } from './RentSearch';
import { useSavedRentals } from './RentShell';
import { FURNISHING, activeCount, areasOf, filterRentals, rentLabel } from './rent-filter';

const KINDS = [
  { href: '/rent', label: 'All', category: undefined },
  { href: '/rent/apartments', label: 'Apartments', category: 'APARTMENT' },
  { href: '/rent/villas', label: 'Villas', category: 'VILLA' },
  { href: '/rent/commercial', label: 'Commercial', category: 'COMMERCIAL' },
];

const grid = 'grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12';

/**
 * Homes to rent as a feed: areas to tap along the top, filters that stay in
 * reach, then one post per home. ?view=search opens ready to type; ?view=saved
 * is what this browser has saved.
 */
export function RentPage({ lockedCategory, heading, initialPage = 1, basePath }: {
  lockedCategory?: string; heading?: string;
  /** The page in the URL, so a crawled or shared ?page=N opens where it says. */
  initialPage?: number;
  /** Set on category routes: unfiltered page buttons become real ?page=N links. */
  basePath?: string;
} = {}) {
  const view = useSearchParams().get('view');
  const { filters } = useRentFiltersStore();
  const { data, isLoading } = useRentListings({ limit: 100, q: filters.query, category: lockedCategory });
  const all = useMemo(() => data?.items ?? [], [data]);
  if (!lockedCategory && view === 'saved') return <Saved />;
  return <Feed all={all} loading={isLoading} searching={view === 'search'} heading={heading} category={lockedCategory} initialPage={initialPage} basePath={basePath} />;
}

function Feed({ all, loading, searching, heading, category, initialPage, basePath }: {
  all: RentListing[]; loading: boolean; searching: boolean; heading?: string; category?: string; initialPage: number; basePath?: string;
}) {
  const router = useRouter();
  const { filters, setFilter, setFilters, resetFilters } = useRentFiltersStore();
  const [sheet, setSheet] = useState(false);
  const [page, setPage] = useState(initialPage);
  useEffect(() => { setPage(initialPage); }, [initialPage]);
  const top = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  // The kind being viewed may sit past the edge of a phone's filter row.
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[aria-current]');
    if (el && strip.current && el.offsetLeft + el.offsetWidth > strip.current.clientWidth) strip.current.scrollLeft = el.offsetLeft - 80;
  }, [category]);
  const noun = category === 'COMMERCIAL' ? 'space' : 'home';

  const results = useMemo(() => filterRentals(all, filters), [all, filters]);
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const shown = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const on = activeCount(filters);
  const narrowed = on > 0 || !!filters.query;
  const pristine = !narrowed && (filters.sortBy ?? 'newest') === 'newest';

  const key = JSON.stringify(filters);
  const first = useRef(true);
  useEffect(() => {
    // Not on mount: that would throw away the page the URL asked for.
    if (first.current) { first.current = false; return; }
    setPage(1);
    if (basePath && initialPage > 1) router.replace(basePath, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <>
      <div className="flex flex-col gap-4 pt-5 lg:pt-9">
        <div>
          <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]">{heading ?? 'Homes to rent in Nairobi'}</h1>
          <p className="mt-1 text-[15.5px] text-[var(--s-muted)] lg:text-[17px]">Swipe through, save the ones you like and message the agent.</p>
        </div>
        <div className="lg:hidden"><RentSearch focus={searching} /></div>
      </div>

      <Stories all={all} chosen={filters.neighborhood} onPick={(a) => setFilter('neighborhood', a)} />

      {/* Filters, always in reach */}
      <div ref={top} className="sticky top-14 z-30 -mx-4 scroll-mt-14 bg-white sm:-mx-6 lg:top-[72px] lg:scroll-mt-[72px]">
        <div ref={strip} className="scrollbar-hide relative flex items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(pill, on > 0 ? 'bg-black text-white' : quiet)}>
            <SlidersHorizontal size={17} strokeWidth={2.4} aria-hidden /> Filters{on > 0 && <span className="tabular-nums">· {on}</span>}
          </button>
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--s-line)]" />
          {KINDS.map((k) => (
            <Link key={k.href} href={k.href} scroll={false} aria-current={k.category === category ? 'page' : undefined} className={cn(pill, k.category === category ? 'bg-black text-white' : quiet)}>{k.label}</Link>
          ))}
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--s-line)]" />
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(pill, filters.priceMin || filters.priceMax ? 'bg-black text-white' : quiet)}>{rentLabel(filters.priceMin, filters.priceMax)}</button>
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(pill, filters.bedrooms !== undefined ? 'bg-black text-white' : quiet)}>
            {filters.bedrooms === undefined ? 'Bedrooms' : filters.bedrooms === 0 ? 'Studio' : `${filters.bedrooms}${filters.bedrooms === 4 ? '+' : ''} bed${filters.bedrooms === 1 ? '' : 's'}`}
          </button>
          <button type="button" aria-pressed={filters.furnishing === 'furnished'} onClick={() => setFilter('furnishing', filters.furnishing === 'furnished' ? undefined : 'furnished')} className={cn(pill, filters.furnishing === 'furnished' ? 'bg-black text-white' : quiet)}>{FURNISHING.furnished}</button>
        </div>
      </div>

      {(narrowed || category) && !loading && (
        <p className="mb-5 flex flex-wrap items-center gap-x-3 text-[15px] text-[var(--s-muted)]" aria-live="polite">
          <span><b className="text-black">{results.length}</b> {noun}{results.length === 1 ? '' : 's'}{filters.query ? <> for “{filters.query}”</> : null}</span>
          {narrowed && <button type="button" onClick={resetFilters} className="cursor-pointer py-1 font-bold text-[var(--s-red-text)]">Clear</button>}
        </p>
      )}

      <div aria-hidden className="h-2" />
      {loading ? (
        <div className={grid}>{[0, 1, 2].map((i) => <RentCardSkeleton key={i} />)}</div>
      ) : results.length === 0 ? (
        <Empty icon={SearchX} title={`No ${noun}s ${narrowed ? 'match' : 'here'} yet`} body={narrowed ? 'Try another area or a wider budget.' : 'New ones show up here as soon as they are listed.'}
          action={narrowed ? <button type="button" onClick={resetFilters} className={solid}>Clear filters</button> : <Link href="/rent" className={solid}>See all homes</Link>} />
      ) : (
        <>
          <div className={grid}>
            {shown.map((l, i) => (
              <Fragment key={l.id}>
                <RentCard listing={l} priority={i === 0} />
                {i === 0 && <PhoneReels />}
                {i === Math.min(1, shown.length - 1) && <ReelsTile />}
              </Fragment>
            ))}
          </div>
          <Pagination page={page} totalPages={pages} hrefBase={basePath && pristine ? basePath : undefined}
            onChange={(p) => { setPage(p); top.current?.scrollIntoView({ behavior: 'smooth' }); }} />
        </>
      )}

      <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:gap-5">
        <Bright tint="#82e0e5" icon={UserSearch} title="Let an agent find it" body="Say what you need and your budget. They send you homes that fit.">
          <NeedAgentHelp category={category} deal="RENT" label="Ask an agent" className={white} />
        </Bright>
        <Bright tint="#fbeb4f" icon={Clapperboard} title="Have a home to rent out?" body="Post it with photos and reels, and hear from people looking now.">
          <Link href="/list-agency" className={white}>List your home <ArrowRight size={17} strokeWidth={2.4} /></Link>
        </Bright>
      </div>

      {sheet && <RentFilterSheet all={all} value={filters} onClose={() => setSheet(false)} onApply={(f) => { setFilters(f); setSheet(false); }} />}
    </>
  );
}

const pill = 'flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[14.5px] font-bold transition-colors';
const quiet = 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]';
const solid = 'flex h-12 cursor-pointer items-center rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]';
const white = 'inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[15px] font-bold text-black transition-opacity hover:opacity-85';

/** Round pictures to tap, like stories: reels first, then each area with homes in it. */
function Stories({ all, chosen, onPick }: { all: RentListing[]; chosen?: string; onPick: (area?: string) => void }) {
  const { data: reels } = useReels();
  const areas = useMemo(() => areasOf(all), [all]);
  const reel = reels?.items[0];
  const poster = reel && reelPoster(reel);
  if (!reel && areas.length === 0) return null;
  const label = 'mt-1.5 block w-full truncate text-center text-[13px] leading-4';
  return (
    <div role="group" aria-label="Reels and areas" className="scrollbar-hide relative -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2 pt-1 sm:-mx-6 sm:px-6 lg:mt-7 lg:gap-6">
      {reel && (
        <Link href="/reels?deal=RENT" className="w-[76px] shrink-0 lg:w-[88px]">
          <Ring tone="red">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {poster && <img src={poster} alt="" className="h-full w-full object-cover" />}
            <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"><Play size={24} className="ml-0.5 fill-current" aria-hidden /></span>
          </Ring>
          <span className={cn(label, 'font-bold')}>Reels</span>
        </Link>
      )}
      {areas.map((a) => {
        const on = chosen === a.name;
        return (
          <button key={a.name} type="button" aria-pressed={on} onClick={() => onPick(on ? undefined : a.name)} className="w-[76px] shrink-0 cursor-pointer lg:w-[88px]">
            <Ring tone={on ? 'black' : 'grey'}>
              {a.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={cdnImage(a.image, 88)} alt="" className="h-full w-full object-cover" />
                : <span className="flex h-full w-full items-center justify-center"><MapPin size={24} aria-hidden /></span>}
            </Ring>
            <span className={cn(label, on ? 'font-bold' : 'font-medium text-[var(--s-text)]')}>{a.name}</span>
            <span className="sr-only">{a.count} home{a.count === 1 ? '' : 's'}</span>
          </button>
        );
      })}
    </div>
  );
}

function Ring({ tone, children }: { tone: 'red' | 'black' | 'grey'; children: React.ReactNode }) {
  return (
    <span className={cn('block aspect-square w-full rounded-full border-[3px] p-[3px] transition-colors', tone === 'red' ? 'border-[var(--s-red)]' : tone === 'black' ? 'border-black' : 'border-[var(--s-line)]')}>
      <span className="relative block h-full w-full overflow-hidden rounded-full bg-[var(--s-fill)]">{children}</span>
    </span>
  );
}

/** Same query as the reels strip, so it is asked for once. */
function useReels() {
  return useQuery({ queryKey: ['reels-strip', 'RENT', ''], queryFn: () => reelsApi.feed({ deal: 'RENT', limit: 12 }), staleTime: 2 * 60_000, refetchOnWindowFocus: false });
}

/** Reels to swipe sideways, between two posts. */
function PhoneReels() {
  const { data } = useReels();
  return data?.items.length ? <div className="sm:hidden"><ReelsStrip deal="RENT" title="Reels" tone="plain" /></div> : null;
}

/** A reel standing in the feed beside the homes. Phones get the swipeable row instead. */
function ReelsTile() {
  const { data } = useReels();
  const reel = data?.items[0];
  const poster = reel && reelPoster(reel);
  if (!poster) return null;
  return (
    <Link href={`/reels?start=${reel.id}&deal=RENT`} className="group relative hidden min-h-[420px] overflow-hidden rounded-2xl bg-black text-white sm:flex">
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

function Bright({ tint, icon: Icon, title, body, children }: { tint: string; icon: typeof Clapperboard; title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-3xl p-6 lg:p-8" style={{ background: tint }}>
      <Icon size={190} strokeWidth={2.3} aria-hidden className="pointer-events-none absolute -bottom-8 -right-10 opacity-[0.07]" />
      <h2 className="text-[22px] leading-7 lg:text-[26px] lg:leading-8">{title}</h2>
      <p className="mb-5 mt-1.5 max-w-[34ch] text-[15.5px] leading-[22px]">{body}</p>
      <div className="relative">{children}</div>
    </section>
  );
}

function Saved() {
  const { ids, ready } = useSavedRentals();
  // Its own list: a search left in the box must not hide what was saved.
  const { data, isLoading } = useRentListings({ limit: 100 });
  const saved = (data?.items ?? []).filter((l) => ids.includes(l.id));
  return (
    <div className="pt-5 lg:pt-9">
      <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]">Saved homes</h1>
      <p className="mb-7 mt-1 text-[15.5px] text-[var(--s-muted)]">Kept on this device.</p>
      {isLoading || !ready ? <div className={grid}>{[0, 1, 2].map((i) => <RentCardSkeleton key={i} />)}</div>
        : saved.length === 0 ? <Empty icon={Heart} title="Nothing saved yet" body="Tap the heart on a home and it waits for you here." action={<Link href="/rent" className={solid}>Find homes</Link>} />
          : <div className={grid}>{saved.map((l) => <RentCard key={l.id} listing={l} />)}</div>}
    </div>
  );
}

function Empty({ icon: Icon, title, body, action }: { icon: typeof Heart; title: string; body: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><Icon size={34} aria-hidden /></span>
      <p className="text-[20px] font-bold">{title}</p>
      <p className="mb-6 mt-1 text-[15.5px] text-[var(--s-muted)]">{body}</p>
      {action}
    </div>
  );
}
