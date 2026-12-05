'use client';

import '../studio/studio.css';
import '../studio/studio-skin.css';
import { useEffect, useLayoutEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import { AdminTabs } from './AdminNav';
import { AdminTopnav } from './AdminTopnav';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The admin console in the studio look of the portals, with its pages along the top. */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  useIsoLayoutEffect(() => {
    document.documentElement.classList.add('studio');
    return () => document.documentElement.classList.remove('studio');
  }, []);
  // The row of pages tucks away while scrolling down and comes back on the way up.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) > 6) { setTucked(y > last && y > 120); last = y; }
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <div className="dash-root studio-type flex min-h-screen flex-col bg-[var(--s-ground)]">
      <div className="admin-bar sticky top-0 z-40 bg-[var(--s-ground)] text-[var(--s-ink)] shadow-[0_1px_0_rgba(0,0,0,0.25)]">
        <AdminTopnav />
        <div className={cn('grid transition-[grid-template-rows] duration-200', tucked ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}><div className="overflow-hidden"><AdminTabs /></div></div>
      </div>
      <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 pb-16 pt-2 sm:px-6">{children}</main>
    </div>
  );
}
