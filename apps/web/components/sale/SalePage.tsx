'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Clapperboard, Heart, MapPin, SearchX, SlidersHorizontal, UserSearch, WifiOff } from 'lucide-react';
import { neighborhoodsApi } from '../../lib/api/neighborhoods';
import { useProperties } from '../../lib/api/queries';
import { weightedShuffle } from '../../lib/marketplace/shuffle';
import { cdnImage } from '../../lib/media/cdn';
import { BROWSE_PAGE_SIZE as PAGE_SIZE } from '../../lib/seo/paging';
import { useFiltersStore } from '../../lib/stores/filters.store';
import { useVisitorLocation } from '../../lib/stores/visitor-location.store';
import type { Property, PropertyCategory, PropertyFilters } from '../../lib/types';
import { cn } from '../../lib/utils';
import { NeedAgentHelp } from '../agents/NeedAgentHelp';
import { AdvisorTeaser } from '../advisor/AdvisorTeaser';
import { NearYouBar } from '../marketplace/NearYouBar';
import { BROWSE_RETURN_KEY } from '../property/BackToBrowse';
import { RentCardSkeleton as PostSkeleton } from '../rent/RentCard';
import { ReelsStrip } from '../reels/ReelsStrip';
import { areasOf, rentLabel } from '../rent/rent-filter';
import { Bright, Empty, PhoneReels, ReelsStory, Story, grid, pill, quiet, solid, storyRow, white } from '../social/feed';
import { Pagination } from '../ui/Pagination';
import { SaleCard } from './SaleCard';
import { DemoCard } from '../demo/DemoCard';
import { GridFillers } from './GridFillers';
import { SaleFilterSheet } from './SaleFilterSheet';
import { SaleMap } from './SaleMap';
import { MapButton } from './MapButton';
import { SaleSearch } from './SaleShell';
import { activeCount, places, saleQuery } from './sale-filter';
import { useSavedHomes } from './saved';
import { AdvisorOrb } from '../advisor/AdvisorOrb';

const KINDS = [
  { href: '/', label: 'All', category: undefined },
  { href: '/apartments', label: 'Apartments', category: 'APARTMENT' },
  { href: '/villas', label: 'Villas', category: 'VILLA' },
  { href: '/commercial', label: 'Commercial', category: 'COMMERCIAL' },
];
const title = 'text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]';
const on = 'bg-black text-white';

interface Props {
  /** /apartments, /villas and /commercial fix the type in the route. */
  lockedCategory?: PropertyCategory;
  heading: string;
  /** The page in the URL, so a crawled or shared ?page=N opens where it says. */
  initialPage: number;
  basePath: string;
  /** Filters preselected by the link that opened the page (?status=off_plan, ?has3DTour=true). */
  initialFilters?: Partial<PropertyFilters>;
  /** Drawn on the server for each visit, so the order varies but the page arrives already in it. */
  seed: number;
}

/**
 * Homes for sale as a feed, the twin of the rent one. ?view=search opens ready
 * to type; ?view=saved is what this person has saved.
 */
export function SalePage(props: Props) {
  const view = useSearchParams().get('view');
  // "Back to all properties" on a development returns here.
  useEffect(() => {
    try { sessionStorage.setItem(BROWSE_RETURN_KEY, window.location.pathname + window.location.search); } catch { /* private browsing */ }
  }, [view]);
  return view === 'saved' ? <Saved /> : <Feed {...props} searching={view === 'search'} />;
}

function Feed({ lockedCategory, heading, initialPage, basePath, initialFilters, seed, searching }: Props & { searching: boolean }) {
  const router = useRouter();
  const store = useFiltersStore();
  const { setFilter, setFilters, resetFilters } = store;
  // What the link asked for counts from the first paint, then lives in the store with the rest.
  const asked = JSON.stringify(initialFilters ?? {});
  const [taken, setTaken] = useState('{}');
  const filters = taken === asked ? store.filters : { ...store.filters, ...initialFilters };
  useEffect(() => { if (taken !== asked) { setFilters(JSON.parse(asked)); setTaken(asked); } }, [asked, taken, setFilters]);

  const [sheet, setSheet] = useState(false);
  const [map, setMap] = useState<{ focus: string | null } | null>(null);
  const [page, setPage] = useState(initialPage);
  useEffect(() => { setPage(initialPage); }, [initialPage]);
  const top = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  // The kind being viewed may sit past the edge of a phone's filter row.
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[aria-current]');
    if (el && strip.current && el.offsetLeft + el.offsetWidth > strip.current.clientWidth) strip.current.scrollLeft = el.offsetLeft - 80;
  }, [lockedCategory]);

  // Homes near the visitor lead, until they pick an order of their own.
  const { position, start } = useVisitorLocation();
  useEffect(() => { start(true); }, [start]);
  const sorted = !!filters.sortBy && filters.sortBy !== 'featured';
  const place = position && !sorted ? { near: `${position.lat},${position.lng}`, ...(position.exact ? {} : { nearApprox: true }) } : {};

  const query = saleQuery(filters, lockedCategory);
  const { data, isLoading, isError, isPlaceholderData, refetch } = useProperties({ ...query, ...place, page, limit: PAGE_SIZE }, { keep: true });
  const { data: everything } = useProperties({ limit: 100 });
  const all = useMemo(() => ((everything?.items ?? []) as unknown as Property[]).filter((p) => !lockedCategory || p.category === lockedCategory), [everything, lockedCategory]);
  // The map shows every match, not just this page of them.
  const { data: mapped } = useProperties({ ...query, limit: 100 }, { enabled: !!map });

  const near = data?.near ?? null;
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Vary who leads, within the page only so nothing shows twice or not at all.
  // Real distance, or an order someone chose, is left exactly as it came.
  const shown = useMemo(() => {
    const items = (data?.items ?? []) as unknown as Property[];
    if (sorted || near?.exact) return items;
    const mixed = weightedShuffle(items, seed + page);
    return near ? mixed.sort((a, b) => (a.distanceRing ?? 999) - (b.distanceRing ?? 999)) : mixed;
  }, [data, sorted, near, seed, page]);

  // The demo card takes the first place, so a strip after the demo and five homes (or seven) closes complete rows.
  const row = shown.length > 6;

  const active = activeCount(filters, lockedCategory);
  const narrowed = active > 0 || !!filters.query;
  const key = JSON.stringify(query);
  const before = useRef(key);
  useEffect(() => {
    // Not on arrival: that would throw away the page the URL asked for.
    if (before.current === key) return;
    before.current = key;
    setPage(1);
    if (initialPage > 1) router.replace(basePath, { scroll: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const toggleStatus = (s: 'OFF_PLAN' | 'ACTIVE') => setFilter('status', filters.status === s ? undefined : s);

  return (
    <>
      <div className="flex flex-col gap-4 pt-5 lg:pt-9">
        <div className="lg:flex lg:items-center lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <h1 className={title}>{heading} in Kenya</h1>
            <p className="mt-1 text-[15.5px] text-[var(--s-muted)] lg:text-[17px]">Swipe through, save the ones you like and book a visit.{basePath === '/' && <> <Link href="/why-e-resi" className="font-semibold text-black underline-offset-2 hover:underline">Why e-resi?</Link></>}</p>
            <Link href="/advisor" className="mt-1.5 inline-flex items-center gap-1.5 text-[15px] font-bold text-[#2f6bff] lg:hidden">
              <AdvisorOrb size={24} /> Smart property consultant <ArrowRight size={16} aria-hidden />
            </Link>
          </div>
          <AdvisorTeaser className="hidden shrink-0 lg:flex" />
        </div>
        <div className="lg:hidden"><SaleSearch focus={searching} /></div>
      </div>

      <Stories all={all} chosen={filters.neighborhood} onPick={(a) => setFilter('neighborhood', a)} />

      {/* Filters, always in reach */}
      <div ref={top} className="sticky top-[var(--bar-top,3.5rem)] z-30 transition-[top] duration-300 ease-out -mx-4 scroll-mt-14 bg-white sm:-mx-6 lg:top-[72px] lg:scroll-mt-[72px]">
        <div ref={strip} className="scrollbar-hide relative flex items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(pill, active > 0 ? on : quiet)}>
            <SlidersHorizontal size={17} strokeWidth={2.4} aria-hidden /> Filters{active > 0 && <span className="tabular-nums">· {active}</span>}
          </button>
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--s-line)]" />
          {KINDS.map((k) => (
            <Link key={k.href} href={k.href} scroll={false} aria-current={k.category === lockedCategory ? 'page' : undefined} className={cn(pill, k.category === lockedCategory ? on : quiet)}>{k.label}</Link>
          ))}
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--s-line)]" />
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(pill, filters.priceMin || filters.priceMax ? on : quiet)}>{rentLabel(filters.priceMin, filters.priceMax)}</button>
          <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" className={cn(pill, filters.bedrooms ? on : quiet)}>{filters.bedrooms ? `${filters.bedrooms}+ beds` : 'Bedrooms'}</button>
          <button type="button" aria-pressed={filters.status === 'ACTIVE'} onClick={() => toggleStatus('ACTIVE')} className={cn(pill, filters.status === 'ACTIVE' ? on : quiet)}>Ready now</button>
          <button type="button" aria-pressed={filters.status === 'OFF_PLAN'} onClick={() => toggleStatus('OFF_PLAN')} className={cn(pill, filters.status === 'OFF_PLAN' ? on : quiet)}>Off plan</button>
        </div>
      </div>

      <div className="mb-6 mt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-[var(--s-muted)]">
        {data && (
          <p aria-live="polite"><b className="text-black">{total}</b> {places(total).split(' ')[1]}{filters.query ? <> for “{filters.query}”</> : null}
            {narrowed && <button type="button" onClick={resetFilters} className="ml-3 cursor-pointer py-1 font-bold text-[var(--s-red-text)]">Clear</button>}</p>
        )}
        {total > 0 && <NearYouBar near={near} sorted={sorted} onShowNearest={() => setFilter('sortBy', 'featured')} />}
      </div>

      {isLoading ? (
        <div className={grid}>{[0, 1, 2].map((i) => <PostSkeleton key={i} />)}</div>
      ) : isError && !data ? (
        <Empty icon={WifiOff} title="Homes did not load" body="Check your connection and try again." action={<button type="button" onClick={() => void refetch()} className={solid}>Try again</button>} />
      ) : shown.length === 0 ? (
        <Empty icon={SearchX} title={narrowed ? 'No homes match yet' : 'No homes here yet'} body={narrowed ? 'Try another area or a wider budget.' : 'New ones show up here as soon as they are listed.'}
          action={narrowed ? <button type="button" onClick={resetFilters} className={solid}>Clear filters</button> : <Link href="/" className={solid}>See all homes</Link>} />
      ) : (
        <>
          <div className={cn(grid, 'transition-opacity', isPlaceholderData && 'opacity-60')}>
            {shown.map((p, i) => (
              <Fragment key={p.id}>
                {/* The first card is the property on autopilot: a guided demo of everything a listing can do. */}
                {i === 0 && <DemoCard />}
                <SaleCard property={p} priority={i === 0} onMap={() => setMap({ focus: p.id })} />
                {i === 0 && <PhoneReels deal="SALE" />}
                {/* A reel stands in the grid where that leaves no gap at the end; a full grid gets a row of them. */}
                {/* After full rows: the demo card and five homes in the 2- and 3-column grid (six places), the demo and seven in the 4-column one (eight). */}
                {row && i === 4 && <div className="col-span-full hidden sm:block min-[1380px]:hidden"><ReelsStrip deal="SALE" title="Reels" tone="plain" /></div>}
                {row && i === 6 && <div className="col-span-full hidden min-[1380px]:block"><ReelsStrip deal="SALE" title="Reels" tone="plain" /></div>}
              </Fragment>
            ))}
            {/* The demo card plus the homes rarely fill the last row; close it so the grid ends square. */}
            <GridFillers count={shown.length + 1} onMap={() => setMap({ focus: null })} />
          </div>
          {/* Unfiltered pages have their own addresses; filtered ones turn in place. */}
          <Pagination page={page} totalPages={pages} hrefBase={narrowed || sorted ? undefined : basePath}
            onChange={(n) => { setPage(n); top.current?.scrollIntoView({ behavior: 'smooth' }); }} />
        </>
      )}

      <AreaGuides />

      <div className="mt-14 grid gap-3 sm:grid-cols-2 lg:gap-5">
        <Bright tint="#82e0e5" icon={UserSearch} title="Let an agent find it" body="Say what you need and your budget. They send you homes that fit.">
          <NeedAgentHelp category={lockedCategory ?? filters.category} deal="BUY" label="Ask an agent" className={white} />
        </Bright>
        <Bright tint="#fbeb4f" icon={Clapperboard} title="Selling a development?" body="List it with photos, tours and reels, and hear from buyers looking now.">
          <Link href="/list-development" className={white}>List your development <ArrowRight size={17} strokeWidth={2.4} /></Link>
        </Bright>
      </div>

      {shown.length > 0 && <MapButton onOpen={() => setMap({ focus: null })} />}
      {map && <SaleMap properties={(mapped?.items ?? data?.items ?? []) as unknown as Property[]} focusId={map.focus} onClose={() => setMap(null)} />}
      {sheet && <SaleFilterSheet all={all} value={filters} locked={lockedCategory} nearest={!!position?.exact} onClose={() => setSheet(false)}
        onApply={(f) => { resetFilters(); setFilters(f); setSheet(false); }} />}
    </>
  );
}

/** Round pictures to tap: reels first, then each area with homes in it. */
function Stories({ all, chosen, onPick }: { all: Property[]; chosen?: string; onPick: (area?: string) => void }) {
  const areas = useMemo(() => areasOf(all), [all]);
  return (
    <div role="group" aria-label="Reels and areas" className={cn(storyRow, 'min-h-[108px] lg:min-h-[120px]')}>
      <ReelsStory deal="SALE" />
      {areas.map((a) => {
        const picked = chosen === a.name;
        return (
          <Story key={a.name} label={a.name} tone={picked ? 'black' : 'grey'} strong={picked} pressed={picked} onClick={() => onPick(picked ? undefined : a.name)} note={`${a.count} home${a.count === 1 ? '' : 's'}`}>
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

/** What each area is like to live in. */
function AreaGuides() {
  const { data } = useQuery({ queryKey: ['neighborhoods'], queryFn: () => neighborhoodsApi.list(), staleTime: 5 * 60_000 });
  if (!data?.length) return null;
  return (
    <section className="mt-14">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-[22px] leading-7 lg:text-[26px]">Get to know the area</h2>
        <Link href="/neighbourhoods" className="shrink-0 py-1 text-[15px] font-bold hover:opacity-70">See all</Link>
      </div>
      <div className="scrollbar-hide -mx-4 flex gap-3 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:gap-5">
        {data.map((n) => (
          <Link key={n.id} href={`/neighbourhoods/${n.slug}`} className="group relative flex h-[210px] w-[160px] shrink-0 items-end overflow-hidden rounded-2xl bg-black text-white lg:h-[260px] lg:w-[292px]">
            {n.heroImageUrl && <Image src={n.heroImageUrl} alt="" fill sizes="(max-width: 1024px) 160px, 292px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
            <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/75 to-transparent" />
            <span className="relative p-4"><span className="block text-[18px] font-bold leading-6 lg:text-[20px]">{n.name}</span><span className="text-[14px]">{n.propertyCount} for sale</span></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Saved() {
  const { slugs, ready } = useSavedHomes();
  const { data, isLoading } = useProperties({ limit: 100 });
  const saved = ((data?.items ?? []) as unknown as Property[]).filter((p) => slugs.includes(p.slug));
  return (
    <div className="pt-5 lg:pt-9">
      <h1 className={title}>Saved homes</h1>
      <p className="mb-7 mt-1 text-[15.5px] text-[var(--s-muted)]">For sale. <Link href="/rent?view=saved" className="font-bold text-black">See saved rentals</Link></p>
      {isLoading || !ready ? <div className={grid}>{[0, 1, 2].map((i) => <PostSkeleton key={i} />)}</div>
        : saved.length === 0 ? <Empty icon={Heart} title="Nothing saved yet" body="Tap the heart on a home and it waits for you here." action={<Link href="/" className={solid}>Find homes</Link>} />
          : <div className={grid}>{saved.map((p) => <SaleCard key={p.id} property={p} />)}</div>}
    </div>
  );
}
