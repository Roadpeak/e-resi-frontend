'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search, UsersRound, X } from 'lucide-react';
import { agentsApi, type AgentKind, type AgentSpecialty } from '../../lib/api/agents';
import { cn } from '../../lib/utils';
import { ReelsStrip } from '../reels/ReelsStrip';
import { PersonCardSkeleton } from '../social/PersonCard';
import { AgentPost } from './AgentPost';

const PAGE_SIZE = 12;

const KINDS: { key: AgentKind | 'ALL'; label: string }[] = [
  { key: 'ALL', label: 'Everyone' },
  { key: 'COMPANY', label: 'Agencies' },
  { key: 'INDIVIDUAL', label: 'Individuals' },
];

/** What someone wants done, rather than what an agent calls it. */
const WANTS: { key: AgentSpecialty; label: string }[] = [
  { key: 'APARTMENT_RENTAL', label: 'Rent an apartment' },
  { key: 'APARTMENT_PURCHASE', label: 'Buy an apartment' },
  { key: 'VILLA_RENTAL', label: 'Rent a villa' },
  { key: 'VILLA_PURCHASE', label: 'Buy a villa' },
  { key: 'LAND_SALE', label: 'Buy land' },
  { key: 'COMMERCIAL_RENTAL', label: 'Rent commercial' },
  { key: 'COMMERCIAL_PURCHASE', label: 'Buy commercial' },
];

const pill = 'flex h-10 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full px-4 text-[14.5px] font-bold transition-colors';
const tone = (on: boolean) => (on ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]');

/** Agents as people to meet: search, say what you need, message someone. */
export function AgentsPage() {
  const [kind, setKind] = useState<AgentKind | 'ALL'>('ALL');
  const [specialty, setSpecialty] = useState<AgentSpecialty>();
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => { setSearch(query.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, isLoading, isFetching, isError, refetch } = useQuery({
    queryKey: ['agents-directory', kind, specialty, search, page],
    queryFn: () => agentsApi.list({ page, limit: PAGE_SIZE, kind: kind === 'ALL' ? undefined : kind, specialty, q: search || undefined }),
    placeholderData: (prev) => prev,
  });
  const agents = data?.data ?? [];
  const meta = data?.meta;
  const narrowed = kind !== 'ALL' || !!specialty || !!search;
  const clear = () => { setKind('ALL'); setSpecialty(undefined); setQuery(''); setSearch(''); setPage(1); };
  const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 min-[1380px]:grid-cols-4 lg:gap-6';
  const solid = 'flex h-12 cursor-pointer items-center rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]';

  return (
    <>
      <div className="flex flex-col gap-4 pt-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:pt-9">
        <div>
          <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]">Property agents in Kenya</h1>
          <p className="mt-1 text-[15.5px] text-[var(--s-muted)] lg:text-[17px]">Every one is verified. See their homes and reels, then say hello.</p>
        </div>
        <label className="relative block w-full lg:max-w-[360px]">
          <Search size={20} strokeWidth={2.3} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name or area" aria-label="Search agents" enterKeyHint="search"
            className="h-12 w-full rounded-full border-2 border-transparent bg-[var(--s-fill)] pl-12 pr-12 text-[16px] font-medium outline-none placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-1.5 top-1.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full"><X size={18} strokeWidth={2.4} /></button>}
        </label>
      </div>

      <div className="sticky top-[var(--bar-top,3.5rem)] z-30 transition-[top] duration-300 ease-out -mx-4 mt-2 bg-white sm:-mx-6 lg:top-[72px] lg:mt-4">
        <div className="scrollbar-hide relative flex items-center gap-2 overflow-x-auto px-4 py-3 sm:px-6">
          {KINDS.map((k) => <button key={k.key} type="button" aria-pressed={kind === k.key} onClick={() => { setKind(k.key); setPage(1); }} className={cn(pill, tone(kind === k.key))}>{k.label}</button>)}
          <span aria-hidden className="mx-1 h-6 w-px shrink-0 bg-[var(--s-line)]" />
          {WANTS.map((w) => <button key={w.key} type="button" aria-pressed={specialty === w.key} onClick={() => { setSpecialty(specialty === w.key ? undefined : w.key); setPage(1); }} className={cn(pill, tone(specialty === w.key))}>{w.label}</button>)}
        </div>
      </div>

      <p className="mb-3 flex min-h-8 items-center gap-x-3 text-[15px] text-[var(--s-muted)]" aria-live="polite">
        {meta && <span><b className="text-black">{meta.total}</b> {meta.total === 1 ? 'agent' : 'agents'}</span>}
        {narrowed && <button type="button" onClick={clear} className="cursor-pointer py-1 font-bold text-[var(--s-red-text)]">Clear</button>}
      </p>

      {isLoading ? (
        <div className={grid}>{[0, 1, 2, 3].map((i) => <PersonCardSkeleton key={i} />)}</div>
      ) : agents.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-16 text-center">
          <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><UsersRound size={34} aria-hidden /></span>
          <p className="text-[20px] font-bold">{isError ? 'Agents did not load' : narrowed ? 'No agents match yet' : 'No agents yet'}</p>
          <p className="mb-6 mt-1 text-[15.5px] text-[var(--s-muted)]">{isError ? 'Check your connection and try again.' : narrowed ? 'Try another area, or see everyone.' : 'New ones show up here once verified.'}</p>
          {isError ? <button type="button" onClick={() => void refetch()} className={solid}>Try again</button> : narrowed && <button type="button" onClick={clear} className={solid}>See everyone</button>}
        </div>
      ) : (
        <div className={cn(grid, 'transition-opacity', isFetching && 'opacity-60')}>{agents.map((a) => <AgentPost key={a.id} agent={a} />)}</div>
      )}

      {meta && meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-[15px]">
          <button type="button" disabled={!meta.hasPrev || isFetching} onClick={() => { setPage(page - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cn(pill, tone(false), 'disabled:cursor-default disabled:opacity-40')}>Previous</button>
          <span className="text-[var(--s-muted)]">{meta.page} of {meta.totalPages}</span>
          <button type="button" disabled={!meta.hasNext || isFetching} onClick={() => { setPage(page + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cn(pill, tone(true), 'disabled:cursor-default disabled:opacity-40')}>Next</button>
        </div>
      )}

      <ReelsStrip title="Fresh reels" tone="plain" className="mt-12" />

      <section className="relative mt-12 overflow-hidden rounded-3xl bg-[#fbeb4f] p-6 lg:p-9">
        <UsersRound size={210} strokeWidth={2.2} aria-hidden className="pointer-events-none absolute -bottom-10 -right-8 opacity-[0.07]" />
        <h2 className="text-[22px] leading-7 lg:text-[28px] lg:leading-9">Are you an agent?</h2>
        <p className="mb-5 mt-1.5 max-w-[42ch] text-[15.5px] leading-[22px]">Get a page like these, post your homes and reels, and hear from people who are looking now.</p>
        <Link href="/list-agency" className="relative inline-flex h-12 items-center gap-2 rounded-full bg-black px-6 text-[15.5px] font-bold text-white transition-opacity hover:opacity-80">Create your page <ArrowRight size={18} strokeWidth={2.4} aria-hidden /></Link>
      </section>
    </>
  );
}
