'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Building2, WifiOff } from 'lucide-react';
import { developersApi } from '../../lib/api/developers';
import { cn } from '../../lib/utils';
import { AgentPostSkeleton } from '../agents/AgentPost';
import { ReelsStrip } from '../reels/ReelsStrip';
import { DeveloperPost } from './DeveloperPost';
import { SearchBox } from '../social/SearchBox';
import { Bright, Empty, pill, quiet, solid, white } from '../social/feed';

const PAGE_SIZE = 12;

/** Developers as companies to follow: what each is building, and how to reach them. */
export function DevelopersPage() {
  const [q, setQ] = useState<string>();
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [q]);
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['developers-directory', page, q ?? ''],
    queryFn: () => developersApi.list({ page, limit: PAGE_SIZE, q }),
    placeholderData: (prev) => prev,
  });
  const list = data?.data ?? [];
  const meta = data?.meta;
  const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 min-[1500px]:grid-cols-4 lg:gap-6';
  const turn = (to: number) => { setPage(to); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <>
      <div className="mb-5 flex flex-col gap-4 pt-5 lg:mb-7 lg:flex-row lg:items-end lg:justify-between lg:gap-10 lg:pt-9">
        <div>
          <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]">Property developers in Kenya</h1>
          <p className="mt-1 text-[15.5px] text-[var(--s-muted)] lg:text-[17px]">See who is building, where, and talk to them directly.</p>
        </div>
        <div className="w-full lg:max-w-[360px]"><SearchBox query={q} onQuery={setQ} live onGo={() => undefined} label="Search developers" placeholder="Name, building or area" /></div>
      </div>

      {meta && (
        <p className="mb-3 min-h-7 text-[15px] text-[var(--s-muted)]" aria-live="polite"><b className="text-black">{meta.total}</b> developer{meta.total === 1 ? '' : 's'}
          {q && <button type="button" onClick={() => setQ(undefined)} className="ml-3 cursor-pointer py-1 font-bold text-[var(--s-red-text)]">Clear</button>}</p>
      )}

      {isLoading ? <div className={grid}>{[0, 1, 2].map((i) => <AgentPostSkeleton key={i} />)}</div>
        : isError && !data ? <Empty icon={WifiOff} title="Developers did not load" body="Check your connection and try again." action={<button type="button" onClick={() => void refetch()} className={solid}>Try again</button>} />
          : list.length === 0 ? <Empty icon={Building2} title={q ? 'No developers match' : 'No developers yet'} body={q ? 'Try another name or area.' : 'They show up here with their first development.'}
            action={q ? <button type="button" onClick={() => setQ(undefined)} className={solid}>See everyone</button> : <Link href="/properties" className={solid}>See homes for sale</Link>} />
            : <div className={cn(grid, 'transition-opacity', isFetching && 'opacity-60')}>{list.map((d, i) => <DeveloperPost key={d.id} developer={d} index={i} />)}</div>}

      {meta && meta.totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-4 text-[15px]">
          <button type="button" disabled={!meta.hasPrev || isFetching} onClick={() => turn(page - 1)} className={cn(pill, quiet, 'disabled:cursor-default disabled:opacity-40')}>Previous</button>
          <span className="text-[var(--s-muted)]">{meta.page} of {meta.totalPages}</span>
          <button type="button" disabled={!meta.hasNext || isFetching} onClick={() => turn(page + 1)} className={cn(pill, 'bg-black text-white disabled:cursor-default disabled:opacity-40')}>Next</button>
        </div>
      )}

      <ReelsStrip deal="SALE" title="Fresh reels" tone="plain" className="mt-12" />
      <div className="mt-12">
        <Bright tint="#82e0e5" icon={Building2} title="Building something?" body="List your development with photos, tours and reels, and get a page like these.">
          <Link href="/list-development" className={white}>List your development <ArrowRight size={17} strokeWidth={2.4} /></Link>
        </Bright>
      </div>
    </>
  );
}
