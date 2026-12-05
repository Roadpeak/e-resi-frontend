'use client';

import '../studio/studio.css';
import '../studio/studio-skin.css';
import { useEffect, useLayoutEffect } from 'react';
import { AdminTabs } from './AdminNav';
import { AdminTopnav } from './AdminTopnav';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The admin console in the studio look of the portals, with its pages along the top. */
export function AdminFrame({ children }: { children: React.ReactNode }) {
  useIsoLayoutEffect(() => {
    document.documentElement.classList.add('studio');
    return () => document.documentElement.classList.remove('studio');
  }, []);
  return (
    <div className="dash-root studio-type flex min-h-screen flex-col bg-[var(--s-ground)]">
      <div className="sticky top-0 z-40 border-b border-[var(--s-hair)] bg-[var(--s-ground)]"><AdminTopnav /><AdminTabs /></div>
      <main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-3 pb-16 pt-2 sm:px-6">{children}</main>
    </div>
  );
}
