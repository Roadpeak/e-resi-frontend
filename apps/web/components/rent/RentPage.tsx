'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Clapperboard, Heart, MapPin, SearchX, SlidersHorizontal, UserSearch } from 'lucide-react';
import { NeedAgentHelp } from '../agents/NeedAgentHelp';
import { Pagination } from '../ui/Pagination';
import { useRentListings } from '../../lib/api/queries';
import { cdnImage } from '../../lib/media/cdn';
import { BROWSE_PAGE_SIZE as PAGE_SIZE } from '../../lib/seo/paging';
import { useRentFiltersStore } from '../../lib/stores/rent-filters.store';
import type { RentListing } from '../../lib/types';
import { cn } from '../../lib/utils';
import { Bright, Empty, PhoneReels, ReelsStory, ReelsTile, Story, grid, pill, quiet, solid, storyRow, useDealReels, white } from '../social/feed';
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
      <div ref={top} className="sticky top-[var(--bar-top,3.5rem)] z-30 transition-[top] duration-300 ease-out -mx-4 scroll-mt-14 bg-white sm:-mx-6 lg:top-[72px] lg:scroll-mt-[72px]">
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
                {i === 0 && <PhoneReels deal="RENT" />}
                {i === Math.min(1, shown.length - 1) && <ReelsTile deal="RENT" />}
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

/** Round pictures to tap: reels first, then each area with homes in it. */
function Stories({ all, chosen, onPick }: { all: RentListing[]; chosen?: string; onPick: (area?: string) => void }) {
  const { data: reels } = useDealReels('RENT');
  const areas = useMemo(() => areasOf(all), [all]);
  if (!reels?.items.length && areas.length === 0) return null;
  return (
    <div role="group" aria-label="Reels and areas" className={storyRow}>
      <ReelsStory deal="RENT" />
      {areas.map((a) => {
        const on = chosen === a.name;
        return (
          <Story key={a.name} label={a.name} tone={on ? 'black' : 'grey'} strong={on} pressed={on} onClick={() => onPick(on ? undefined : a.name)} note={`${a.count} home${a.count === 1 ? '' : 's'}`}>
            {a.image
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={cdnImage(a.image, 88)} alt="" className="h-full w-full object-cover" />
              : <span className="flex h-full w-full items-center justify-center"><MapPin size={24} aria-hidden /></span>}
          </Story>
        );
      })}
    </div>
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
