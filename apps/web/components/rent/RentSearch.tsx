'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useRentFiltersStore } from '../../lib/stores/rent-filters.store';

const BROWSE = /^\/rent(\/(apartments|villas|commercial))?\/?$/;

/** Search by area, building or name. On the browse pages it narrows the feed as you type. */
export function RentSearch({ focus = false }: { focus?: boolean }) {
  const router = useRouter();
  const live = BROWSE.test(usePathname());
  const query = useRentFiltersStore((s) => s.filters.query);
  const setFilter = useRentFiltersStore((s) => s.setFilter);
  const [q, setQ] = useState(query ?? '');
  const input = useRef<HTMLInputElement>(null);
  // Cleared from elsewhere, or typed in the other box.
  useEffect(() => { setQ((own) => (own.trim() === (query ?? '') ? own : query ?? '')); }, [query]);
  useEffect(() => { if (focus) input.current?.focus({ preventScroll: true }); }, [focus]);
  useEffect(() => {
    const next = q.trim() || undefined;
    if (!live || next === query) return;
    const t = setTimeout(() => setFilter('query', next), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, live]);

  return (
    <form role="search" className="relative w-full" onSubmit={(e) => {
      e.preventDefault();
      setFilter('query', q.trim() || undefined);
      if (live) input.current?.blur(); else router.push('/rent?view=search');
    }}>
      <Search size={19} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--s-faint)]" />
      <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" placeholder="Search an area or building" aria-label="Search homes to rent"
        className="h-12 w-full rounded-full border-2 border-transparent bg-[var(--s-fill)] pl-11 pr-11 text-[16px] font-medium text-black outline-none placeholder:font-normal placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white lg:h-11 lg:text-[15px]" />
      {q && (
        <button type="button" aria-label="Clear search" onClick={() => { setQ(''); setFilter('query', undefined); input.current?.focus(); }}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--s-muted)] hover:bg-[var(--s-fill-hover)]"><X size={17} /></button>
      )}
    </form>
  );
}
