'use client';

import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../lib/api/admin';
import { adminSupportApi } from '../../lib/api/support';
import Link from 'next/link';
import { Fragment, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import type { CreateItem } from '../dashboard/CreateMenu';
import { MaterialIcon } from '../dashboard/MaterialIcon';
import { cn } from '../../lib/utils';

/** Every admin page, grouped by the job it does. */
export const ADMIN_NAV: { label: string; href: string; icon: string; group: string }[] = [
  { label: 'Overview', href: '/admin', icon: 'space_dashboard', group: '' },
  { label: 'Users', href: '/admin/users', icon: 'group', group: 'People' },
  { label: 'Developers', href: '/admin/developers', icon: 'apartment', group: 'People' },
  { label: 'Agents', href: '/admin/agents', icon: 'support_agent', group: 'People' },
  { label: 'Invites', href: '/admin/invites', icon: 'forward_to_inbox', group: 'People' },
  { label: 'Properties', href: '/admin/properties', icon: 'domain', group: 'Listings' },
  { label: 'Run for owners', href: '/admin/listings', icon: 'add_home_work', group: 'Listings' },
  { label: 'Leads & rentals', href: '/admin/rentals', icon: 'forum', group: 'Listings' },
  { label: 'Reels', href: '/admin/reels', icon: 'smart_display', group: 'Listings' },
  { label: 'Neighbourhoods', href: '/admin/neighbourhoods', icon: 'map', group: 'Listings' },
  { label: 'Billing', href: '/admin/billing', icon: 'payments', group: 'Money' },
  { label: 'Invoices', href: '/admin/billing/invoices', icon: 'receipt_long', group: 'Money' },
  { label: 'Listing fees', href: '/admin/billing/listing-fees', icon: 'request_page', group: 'Money' },
  { label: 'Agent fees', href: '/admin/billing/agent-fees', icon: 'badge', group: 'Money' },
  { label: 'Listing plans', href: '/admin/billing/listing-plans', icon: 'tune', group: 'Money' },
  { label: 'Pricing', href: '/admin/pricing', icon: 'sell', group: 'Money' },
  { label: 'Production', href: '/admin/production', icon: 'movie', group: 'Production' },
  { label: 'Service requests', href: '/admin/services', icon: 'request_quote', group: 'Production' },
  { label: 'Homepage 3D', href: '/admin/homepage', icon: 'view_in_ar', group: 'Site' },
  { label: 'Agent templates', href: '/admin/agent-templates', icon: 'web', group: 'Site' },
  { label: 'Analytics', href: '/admin/analytics', icon: 'monitoring', group: 'Insights' },
  { label: 'Traffic', href: '/admin/traffic', icon: 'travel_explore', group: 'Insights' },
  { label: 'Audit log', href: '/admin/audit', icon: 'history', group: 'Insights' },
  { label: 'Support', href: '/admin/support', icon: 'contact_support', group: 'Help' },
  { label: 'Notifications', href: '/admin/notifications', icon: 'campaign', group: 'Help' },
  { label: 'System', href: '/admin/system', icon: 'settings', group: 'Help' },
];

export const ADMIN_CREATE: CreateItem[] = [
  { label: 'Invite someone', desc: 'An agent or developer, with a personal link', href: '/admin/invites', icon: 'forward_to_inbox' },
  { label: 'List a development', desc: 'For an owner, run by e-resi', href: '/admin/listings/developments/new', icon: 'apartment' },
  { label: 'List a rental', desc: 'For an owner, run by e-resi', href: '/admin/listings/rentals/new', icon: 'key' },
  { label: 'Send a notice', desc: 'To everyone, or one group', href: '/admin/notifications', icon: 'campaign' },
];

/** Counts that need someone, keyed by page. */
function useBadges(): Record<string, number | undefined> {
  const { data: support } = useQuery({ queryKey: ['admin-support', 'unread'], queryFn: () => adminSupportApi.unread(), refetchInterval: 60_000 });
  const { data: overview } = useQuery({ queryKey: ['admin-overview'], queryFn: adminApi.overview, staleTime: 60_000 });
  const q = overview?.queues;
  return { '/admin/support': support?.count, '/admin/developers': q?.kybPending, '/admin/agents': q?.agentKycPending, '/admin/properties': q?.pendingReview };
}

/**
 * Every admin page in one row under the top bar, a quiet line between groups.
 * It scrolls sideways when the screen is narrow; the open page is black.
 */
export function AdminTabs() {
  const pathname = usePathname();
  const badges = useBadges();
  // The most specific match wins, so /admin/billing/invoices lights Invoices only.
  const active = ADMIN_NAV.filter((i) => (i.href === '/admin' ? pathname === '/admin' : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  // Bring the open page into view when it sits past the edge of the row.
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
    const box = row.current;
    if (!el || !box) return;
    const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2 });
  }, [active]);
  return (
    <nav ref={row} aria-label="Admin pages" className="scrollbar-hide flex items-center gap-1 overflow-x-auto px-4 pb-2.5 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {ADMIN_NAV.map((s, i) => {
        const on = s.href === active;
        const n = badges[s.href] ?? 0;
        return (
          <Fragment key={s.href}>
            {i > 0 && s.group !== ADMIN_NAV[i - 1].group && <span aria-hidden className="mx-1.5 h-5 w-px shrink-0 bg-[var(--s-line)]" />}
            <Link href={s.href} aria-current={on ? 'page' : undefined} title={s.group ? `${s.group}: ${s.label}` : s.label}
              className={cn('flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[14px] font-semibold transition-colors',
                on ? 'bg-[var(--s-ink)] text-[var(--s-card)]' : 'text-[var(--s-muted)] hover:bg-[var(--s-card)] hover:text-[var(--s-ink)]')}>
              <MaterialIcon name={s.icon} size={18} fill={on} />
              {s.label}
              {n > 0 && <span className="rounded-full bg-[var(--s-red)] px-1.5 text-[11px] font-bold leading-[18px] text-white">{n > 99 ? '99+' : n}</span>}
            </Link>
          </Fragment>
        );
      })}
    </nav>
  );
}
