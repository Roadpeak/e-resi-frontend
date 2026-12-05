'use client';

import '../studio/studio.css';
import '../studio/studio-skin.css';
import { useEffect, useLayoutEffect, useState } from 'react';
import { cn } from '../../lib/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AdminTabs, useAdminAccess } from './AdminNav';
import { AdminTopnav } from './AdminTopnav';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The admin console in the studio look of the portals, with its pages along the top. */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  useIsoLayoutEffect(() => {
    document.documentElement.classList.add('studio');
    return () => document.documentElement.classList.remove('studio');
  }, []);
  const pathname = usePathname();
  const { can, pageOf } = useAdminAccess();
  const allowed = can(pageOf(pathname));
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
      <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 pb-16 pt-2 sm:px-6">{allowed ? children : (
        <div className="mx-auto mt-16 max-w-md rounded-2xl bg-[var(--s-card)] p-8 text-center">
          <p className="text-[19px] font-bold text-[var(--s-ink)]">This page isn’t part of your role</p>
          <p className="mt-1.5 text-[14.5px] text-[var(--s-muted)]">Ask an owner to add it to your access if you need it.</p>
          <Link href="/admin" className="mt-5 inline-flex h-10 items-center rounded-lg bg-[var(--s-red)] px-4 text-[14px] font-semibold text-white">Back to the overview</Link>
        </div>
      )}</main>
    </div>
  );
}
