'use client';

import './studio.css';
import './studio-skin.css';
import { useEffect, useLayoutEffect } from 'react';
import { DashboardTopnav } from '../dashboard/DashboardTopnav';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Top bar, side menu and ground of the agent and developer portals. The look
 * hangs on a class on <html>, so dialogs rendered at the end of the page get
 * it too, and it goes when the portal is left.
 */
export function PortalFrame({ rail, children }: { rail: React.ReactNode; children: React.ReactNode }) {
  useIsoLayoutEffect(() => {
    document.documentElement.classList.add('studio');
    return () => document.documentElement.classList.remove('studio');
  }, []);
  return (
    <div className="dash-root studio-type flex min-h-screen flex-col bg-[var(--s-ground)]">
      <div className="sticky top-0 z-40 bg-[var(--s-ground)]">
        <DashboardTopnav />
      </div>
      <div className="flex flex-1">
        {rail}
        <main className="mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-3 pb-24 pt-1 sm:px-6 md:pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
