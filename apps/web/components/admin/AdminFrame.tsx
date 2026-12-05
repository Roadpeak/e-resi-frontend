'use client';

import '../studio/studio.css';
import '../studio/studio-skin.css';
import { useEffect, useLayoutEffect } from 'react';
import { AdminRail } from './AdminRail';
import { AdminTopnav } from './AdminTopnav';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The admin console in the same studio look as the agent and developer portals. */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  useIsoLayoutEffect(() => {
    document.documentElement.classList.add('studio');
    return () => document.documentElement.classList.remove('studio');
  }, []);
  return (
    <div className="dash-root studio-type flex min-h-screen flex-col bg-[var(--s-ground)]">
      <div className="sticky top-0 z-40 bg-[var(--s-ground)]"><AdminTopnav /></div>
      <div className="flex flex-1">
        <AdminRail />
        <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 pb-24 pt-1 sm:px-6 md:pb-12">{children}</main>
      </div>
    </div>
  );
}
