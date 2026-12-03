'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { SocialShell } from '../social/SocialShell';
import { RentSearch } from './RentSearch';

const LINKS = { home: '/rent', search: '/rent?view=search', saved: '/rent?view=saved', reels: '/reels?deal=RENT' };

/** The rent pages' frame: the shared social one, with rent's links and search. */
export function RentShell({ bottomBar, children }: { bottomBar?: boolean; children: React.ReactNode }) {
  const pathname = usePathname();
  const view = useSearchParams().get('view');
  const { ids } = useSavedRentals();
  const tab = view === 'saved' ? 'saved' : view === 'search' ? 'search' : pathname.split('/').length <= 3 ? 'home' : undefined;
  return (
    <SocialShell section="rent" links={LINKS} tab={tab} saved={ids.length} bottomBar={bottomBar} search={<RentSearch />}>
      {children}
    </SocialShell>
  );
}

// ── Saved rentals (this browser only) ─────────────────────────────────────

const KEY = 'eresi:saved-rentals';
const EVT = 'eresi:saved-rentals';

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function useSavedRentals() {
  const [ids, setIds] = useState<string[]>([]);
  /** False until the browser's list has been read: nothing is known yet. */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setIds(read());
    setReady(true);
    const sync = () => setIds(read());
    window.addEventListener(EVT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const toggle = useCallback((id: string) => {
    const cur = read();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
    setIds(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return { ids, ready, toggle, has: (id: string) => ids.includes(id) };
}
