'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, ChevronRight, Home, Play, Users } from 'lucide-react';
import { useDeveloperEngagement } from '../../lib/api/queries';
import { compactCount } from '../../lib/api/reels';
import { useAuthStore } from '../../lib/stores/auth.store';
import { tr } from '../../lib/i18n';
import { cn } from '../../lib/utils';

/** Building blocks of the studio look. Colours come from studio.css. */

export const studioCard = 'min-w-0 rounded-2xl bg-[var(--s-card)] p-4 sm:p-5';

/** Staff logins only see the pages their agency ticked. */
export function useCanOpen() {
  const user = useAuthStore((s) => s.user);
  return (page: string) => !user?.isStaff || (user.staffPages ?? []).includes(page);
}

/** Overview | Reels | Analytics, the parts of the home screen. */
/** Shortcuts to the public pages buyers see: homes for sale, agents, developers and reels. */
export function StudioExplore() {
  const links = [
    { href: '/properties', label: tr('Public listings'), icon: Home },
    { href: '/agents', label: tr('Agents'), icon: Users },
    { href: '/developers', label: tr('Developers'), icon: Building2 },
    { href: '/reels', label: tr('Reels'), icon: Play },
  ];
  return (
    <nav aria-label={tr('Public pages')} className="mt-3 grid grid-cols-4 gap-2">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-[var(--s-line)] bg-white px-1 py-3 text-center text-[13px] font-semibold leading-tight text-[var(--s-ink)] transition-colors hover:bg-[#f6f7f8]"
        >
          <Icon size={20} strokeWidth={1.75} aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function StudioTabs({ base }: { base: '/agent' | '/dashboard' }) {
  const pathname = usePathname();
  const can = useCanOpen();
  const tabs = [
    { href: base, label: tr('Overview') },
    ...(can('reels') ? [{ href: `${base}/reels/grid`, label: tr('My reels') }] : []),
    ...(can('analytics') ? [{ href: `${base}/analytics`, label: tr('Analytics') }] : []),
  ];
  if (tabs.length < 2) return null;
  return (
    <nav aria-label={tr('Overview, reels and analytics')} className="-mx-3 flex border-b border-[var(--s-line)] px-2 sm:mx-0 sm:px-0">
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              '-mb-px flex h-12 flex-1 items-center justify-center border-b-2 text-[17px] font-semibold transition-colors sm:flex-none sm:px-10',
              active ? 'border-[var(--s-ink)] text-[var(--s-ink)]' : 'border-transparent text-[var(--s-faint)] hover:text-[var(--s-ink)]',
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** A card's title; with `href` the whole row opens the full page. */
export function StudioHeading({ title, href }: { title: string; href?: string }) {
  const text = <h2 className="text-[17px] font-bold leading-6 text-[var(--s-ink)]">{title}</h2>;
  if (!href) return text;
  return (
    <Link href={href} className="flex items-center justify-between gap-3 text-[var(--s-ink)]">
      {text}
      <ChevronRight size={20} strokeWidth={2.25} aria-hidden />
    </Link>
  );
}

export function StudioPills<T extends string>({ options, value, onChange, label, onGround = false }: {
  options: { key: T; label: string }[]; value: T; onChange: (v: T) => void; label: string;
  /** Sitting on the grey page rather than inside a card. */
  onGround?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={o.key === value}
          onClick={() => onChange(o.key)}
          className={cn(
            'h-8 shrink-0 cursor-pointer rounded-full px-3 text-[14px] font-semibold transition-colors',
            o.key === value ? 'bg-[var(--s-ink)] text-[var(--s-card)]' : cn(onGround ? 'bg-[var(--s-card)]' : 'bg-[var(--s-fill)]', 'text-[var(--s-muted)] hover:bg-[var(--s-fill-hover)]'),
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** The wide grey button that closes a card. */
export function StudioMore({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="mt-4 flex h-10 items-center justify-center rounded-md bg-[var(--s-fill)] px-4 text-[15px] font-semibold text-[var(--s-ink)] transition-colors hover:bg-[var(--s-fill-hover)]">
      {children}
    </Link>
  );
}

// ─── Numbers ────────────────────────────────────────────────────────────────

export const METRICS = [
  { key: 'views', label: 'Listing views' },
  { key: 'inquiries', label: 'Inquiries' },
  { key: 'bookings', label: 'Viewings' },
] as const;
export type MetricKey = (typeof METRICS)[number]['key'];

/** The last `days` days, with each total beside the same stretch before it. */
export function useStudioNumbers(days: number) {
  const { data, isLoading, isError } = useDeveloperEngagement(days * 2);
  const all = data?.daily ?? [];
  const now = all.slice(-days);
  const before = all.slice(0, -days);
  const total = (rows: typeof all, k: MetricKey) => rows.reduce((n, d) => n + d[k], 0);
  return {
    isLoading,
    isError,
    daily: now,
    totals: Object.fromEntries(METRICS.map(({ key }) => [key, { now: total(now, key), before: total(before, key) }])) as Record<MetricKey, { now: number; before: number }>,
  };
}

export function StudioMetric({ label, now, before, days, ready }: { label: string; now: number; before: number; days: number; ready: boolean }) {
  const up = now >= before;
  // Growth from nothing has no percentage, so it is said in words.
  const change = before === 0 ? (now === 0 ? '0%' : tr('New')) : `${Math.round((Math.abs(now - before) / before) * 100)}%`;
  return (
    <span className="block min-w-0">
      <span className="block truncate text-[13.5px] font-medium text-[var(--s-ink)]">{label}</span>
      <span className="mt-0.5 block text-[24px] font-bold leading-8 tabular-nums text-[var(--s-ink)]">{ready ? compactCount(now) : '–'}</span>
      <span className={cn('mt-1 flex items-center gap-1.5 text-[13px] font-semibold tabular-nums', !ready && 'invisible')}>
        <svg width="8" height="6" viewBox="0 0 8 6" aria-hidden className={up ? 'text-[var(--s-up)]' : 'rotate-180 text-[var(--s-faint)]'}><path d="M4 0l4 6H0z" fill="currentColor" /></svg>
        <span className={up ? 'text-[var(--s-up)]' : 'text-[var(--s-faint)]'}><span className="sr-only">{up ? tr('Up') : tr('Down')} </span>{change}</span>
        <span className="font-normal text-[var(--s-faint)]">{tr('{days}d', { days })}</span>
      </span>
    </span>
  );
}
