'use client';

import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';

/** The search field of a feed. Where the feed is on screen (`live`) it narrows as you type; elsewhere Enter opens it. */
export function SearchBox({ query, onQuery, live, onGo, focus = false, label, placeholder = 'Search an area or building' }: {
  query?: string; onQuery: (q?: string) => void; live: boolean; onGo: () => void; focus?: boolean; label: string; placeholder?: string;
}) {
  const [q, setQ] = useState(query ?? '');
  const input = useRef<HTMLInputElement>(null);
  // Cleared from elsewhere, or typed in the other box.
  useEffect(() => { setQ((own) => (own.trim() === (query ?? '') ? own : query ?? '')); }, [query]);
  useEffect(() => { if (focus) input.current?.focus({ preventScroll: true }); }, [focus]);
  useEffect(() => {
    const next = q.trim() || undefined;
    if (!live || next === query) return;
    const t = setTimeout(() => onQuery(next), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, live]);

  return (
    <form role="search" className="relative w-full" onSubmit={(e) => {
      e.preventDefault();
      onQuery(q.trim() || undefined);
      if (live) input.current?.blur(); else onGo();
    }}>
      <Search size={19} aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--s-faint)]" />
      <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" placeholder={placeholder} aria-label={label}
        className="h-12 w-full rounded-full border-2 border-transparent bg-[var(--s-fill)] pl-11 pr-11 text-[16px] font-medium text-black outline-none text-ellipsis placeholder:font-normal placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white lg:h-11 lg:text-[15px]" />
      {q && (
        <button type="button" aria-label="Clear search" onClick={() => { setQ(''); onQuery(undefined); input.current?.focus(); }}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[var(--s-muted)] hover:bg-[var(--s-fill-hover)]"><X size={17} /></button>
      )}
    </form>
  );
}
