'use client';

import './studio.css';
import { usePathname } from 'next/navigation';
import { DashboardTopnav } from '../dashboard/DashboardTopnav';
import { cn } from '../../lib/utils';

/** Pages already on the studio look; the rest keep the white ground until they move over. */
const STUDIO = new Set(['/agent', '/agent/analytics', '/dashboard', '/dashboard/analytics']);

/** Top bar, side menu and ground of the agent and developer portals. */
export function PortalFrame({ rail, children }: { rail: React.ReactNode; children: React.ReactNode }) {
  const studio = STUDIO.has(usePathname() ?? '');
  return (
    <div className={cn('dash-root flex min-h-screen flex-col font-google text-[#202124]', studio ? 'studio bg-[var(--s-ground)]' : 'bg-white')}>
      <div className={cn('sticky top-0 z-40', studio ? 'bg-[var(--s-ground)]' : 'border-b border-gray-100 bg-white/90 backdrop-blur')}>
        <DashboardTopnav />
      </div>
      <div className="flex flex-1">
        {rail}
        <main className={cn('mx-auto w-full min-w-0 max-w-[1280px] flex-1 pb-24 sm:px-6', studio ? 'px-3 pt-1' : 'px-4 py-5 md:py-6')}>
          {children}
        </main>
      </div>
    </div>
  );
}
