'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  UserSearch,
  BadgeCheck, BarChart3, Building2, CalendarDays, DoorOpen, FileText,
  Home, LayoutDashboard, MessageSquare, MessagesSquare, Plus, Receipt, Search, Settings, Globe,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useMyProperties } from '../../lib/api/queries';
import { tr } from '../../lib/i18n';

const PAGES = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Properties', href: '/dashboard/properties', icon: Building2 },
  { label: 'Units', href: '/dashboard/units', icon: DoorOpen },
  { label: 'Rentals', href: '/dashboard/rentals', icon: Home },
  { label: 'Messages', href: '/dashboard/messages', icon: MessagesSquare },
  { label: 'Leads', href: '/dashboard/leads', icon: UserSearch },
  { label: 'Inquiries', href: '/dashboard/inquiries', icon: MessageSquare },
  { label: 'Bookings', href: '/dashboard/bookings', icon: CalendarDays },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Documents', href: '/dashboard/documents', icon: FileText },
  { label: 'Billing', href: '/dashboard/billing', icon: Receipt },
  { label: 'Company Profile', href: '/dashboard/profile', icon: BadgeCheck },
  { label: 'Your website', href: '/dashboard/website', icon: Globe },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
  { label: 'Add Development', href: '/dashboard/developments/new', icon: Plus },
];

/** The agent portal's pages, for the same palette on /agent. */
const AGENT_PAGES = [
  { label: 'Overview', href: '/agent', icon: LayoutDashboard },
  { label: 'Reels', href: '/agent/reels', icon: LayoutDashboard },
  { label: 'My Listings', href: '/agent/listings', icon: Building2 },
  { label: 'Partner Listings', href: '/agent/properties', icon: Building2 },
  { label: 'Rentals', href: '/agent/rentals', icon: Home },
  { label: 'Messages', href: '/agent/messages', icon: MessagesSquare },
  { label: 'Leads', href: '/agent/leads', icon: UserSearch },
  { label: 'Inquiries', href: '/agent/inquiries', icon: MessageSquare },
  { label: 'Viewings', href: '/agent/bookings', icon: CalendarDays },
  { label: 'Analytics', href: '/agent/analytics', icon: BarChart3 },
  { label: 'Website', href: '/agent/website', icon: Home },
  { label: 'Site content', href: '/agent/website/content', icon: FileText },
  { label: 'Billing', href: '/agent/billing', icon: Receipt },
  { label: 'My Profile', href: '/agent/profile', icon: BadgeCheck },
  { label: 'Settings', href: '/agent/settings', icon: Settings },
  { label: 'Add listing', href: '/agent/listings/new', icon: Plus },
  { label: 'List a rental', href: '/agent/rentals/new', icon: Plus },
];

/** ⌘K palette — jump to pages or your own properties. */
export function CommandPalette({ open, onClose, agent = false }: { open: boolean; onClose: () => void; agent?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const { data: propertiesData } = useMyProperties({ limit: 50 });

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = (agent ? AGENT_PAGES : PAGES)
      .filter((p) => !q || p.label.toLowerCase().includes(q) || tr(p.label).toLowerCase().includes(q))
      .map((p) => ({ kind: 'page' as const, label: p.label, sub: tr('Page'), href: p.href, icon: p.icon }));
    const props = (agent ? [] : propertiesData?.items ?? [])
      .filter((p) => q && p.name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((p) => ({
        kind: 'property' as const,
        label: p.name,
        sub: tr('Your property · {status}', { status: p.status?.replace('_', ' ') ?? '' }),
        href: `/dashboard/properties/${p.slug}`,
        icon: Building2,
      }));
    return [...props, ...pages].slice(0, 9);
  }, [query, propertiesData, agent]);

  useEffect(() => setActive(0), [results.length]);

  if (!open) return null;

  function go(href: string) {
    onClose();
    router.push(href);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-gray-900/30 px-4 pt-[15vh] backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-gray-100 px-4">
          <Search size={16} className="shrink-0 text-gray-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === 'Enter' && results[active]) go(results[active].href);
            }}
            placeholder={tr('Search pages and properties…')}
            className="h-12 w-full bg-transparent text-[15px] text-[#202124] placeholder-[#80868b] outline-none focus:outline-none focus-visible:!ring-0 focus-visible:!ring-offset-0"
          />
          <kbd className="rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[10px] font-medium text-gray-400">{tr('esc')}</kbd>
        </div>
        <ul className="max-h-72 overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-gray-400">{tr('No matches')}</li>
          )}
          {results.map((r, i) => (
            <li key={`${r.kind}-${r.href}`}>
              <button
                onMouseEnter={() => setActive(i)}
                onClick={() => go(r.href)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer',
                  i === active ? 'bg-gray-100' : '',
                )}
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                  <r.icon size={14} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-gray-900">{r.kind === 'page' ? tr(r.label) : r.label}</span>
                  <span className="block text-xs text-gray-400">{tr(r.sub)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
