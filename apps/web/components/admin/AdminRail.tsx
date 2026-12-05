'use client';

import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../lib/api/admin';
import { adminSupportApi } from '../../lib/api/support';
import type { CreateItem } from '../dashboard/CreateMenu';
import { SideRail } from '../dashboard/SideRail';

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

const CREATE: CreateItem[] = [
  { label: 'Invite someone', desc: 'An agent or developer, with a personal link', href: '/admin/invites', icon: 'forward_to_inbox' },
  { label: 'List a development', desc: 'For an owner, run by e-resi', href: '/admin/listings/developments/new', icon: 'apartment' },
  { label: 'List a rental', desc: 'For an owner, run by e-resi', href: '/admin/listings/rentals/new', icon: 'key' },
  { label: 'Send a notice', desc: 'To everyone, or one group', href: '/admin/notifications', icon: 'campaign' },
];

const BOTTOM = [{ label: 'Visit Site', href: '/', icon: 'public' }];

export function AdminRail() {
  const { data: support } = useQuery({ queryKey: ['admin-support', 'unread'], queryFn: () => adminSupportApi.unread(), refetchInterval: 60_000 });
  const { data: overview } = useQuery({ queryKey: ['admin-overview'], queryFn: adminApi.overview, staleTime: 60_000 });
  const q = overview?.queues;
  return (
    <SideRail
      items={ADMIN_NAV}
      bottom={BOTTOM}
      badges={{
        '/admin/support': support?.count,
        '/admin/developers': q?.kybPending,
        '/admin/agents': q?.agentKycPending,
        '/admin/properties': q?.pendingReview,
      }}
      home="/admin"
      storageKey="eresi-admin-rail"
      label="Admin menu"
      tabs={['/admin/users', '/admin/properties', '/admin/support']}
      create={CREATE}
    />
  );
}
