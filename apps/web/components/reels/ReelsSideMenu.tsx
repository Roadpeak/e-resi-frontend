'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2, CircleUserRound, Compass, Heart, House, KeyRound, PanelLeft, Search, SquarePlus, Tag, UsersRound, type LucideIcon,
} from 'lucide-react';
import { LogoMark, Wordmark } from '../brand/Logo';
import { useAuthStore } from '../../lib/stores/auth.store';
import { useFiltersStore } from '../../lib/stores/filters.store';
import { homeLabelFor, homePathFor } from '../../lib/auth/role-home';
import { cn } from '../../lib/utils';

const COLLAPSED_KEY = 'e-resi-reels-menu';

interface Item { href: string; label: string; icon: LucideIcon; active?: boolean }

/**
 * The reels page's desktop menu: the feeds first, then the rest of e-resi, so
 * the full-screen viewer is not a dead end. Phones keep the bare viewer.
 *
 * `tight` shrinks it to icons on narrower screens while comments are open,
 * which is when the video needs the room.
 */
export function ReelsSideMenu({ feed, tight }: { feed: 'all' | 'SALE' | 'RENT' | 'other'; tight: boolean }) {
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const setFilter = useFiltersStore((s) => s.setFilter);
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    try { setCollapsed(localStorage.getItem(COLLAPSED_KEY) === '1'); } catch { /* storage blocked */ }
  }, []);
  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem(COLLAPSED_KEY, next ? '1' : '0'); } catch { /* storage blocked */ }
  }

  const role = isAuthenticated ? user?.role : undefined;
  const upload = role === 'AGENT' ? '/agent/reels?new=1' : role === 'DEVELOPER' ? '/dashboard/reels' : null;
  const customer = isAuthenticated && role !== 'AGENT' && role !== 'DEVELOPER' && role !== 'ADMIN';
  const items: Item[] = [
    { href: '/reels', label: 'For you', icon: House, active: feed === 'all' },
    { href: '/reels?only=SALE', label: 'For sale', icon: Tag, active: feed === 'SALE' },
    { href: '/reels?only=RENT', label: 'To rent', icon: KeyRound, active: feed === 'RENT' },
    { href: '/properties', label: 'Explore homes', icon: Compass },
    { href: '/agents', label: 'Agents', icon: UsersRound },
    { href: '/developers', label: 'Developers', icon: Building2 },
    ...(upload ? [{ href: upload, label: 'Upload', icon: SquarePlus }] : []),
    ...(customer ? [{ href: '/account/saved', label: 'Saved homes', icon: Heart }] : []),
    ...(isAuthenticated ? [{ href: homePathFor(role), label: homeLabelFor(role), icon: CircleUserRound }] : []),
  ];

  // Hidden when collapsed, or on narrower screens while comments are open.
  const wide = collapsed ? 'hidden' : tight ? 'max-xl:hidden' : '';
  const narrow = collapsed ? '' : tight ? 'xl:hidden' : 'hidden';
  const row = cn('flex h-11 items-center gap-3.5 rounded-lg text-[16px] font-medium transition-colors hover:bg-white/10',
    collapsed ? 'justify-center' : tight ? 'px-3 max-xl:justify-center max-xl:px-0' : 'px-3');

  return (
    <aside
      data-lenis-prevent
      className={cn(
        'hidden h-full shrink-0 flex-col overflow-y-auto px-3 py-4 [scrollbar-width:none] lg:flex [&::-webkit-scrollbar]:hidden',
        collapsed ? 'w-[76px]' : tight ? 'w-[248px] max-xl:w-[76px]' : 'w-[248px]',
      )}
    >
      <div className={cn('mb-4 flex items-center', collapsed ? 'flex-col gap-3' : 'justify-between pl-2')}>
        <Link href="/" aria-label="e-resi home" className="flex items-center gap-2.5">
          <LogoMark size={30} />
          <Wordmark onDark className={cn('text-[1.45rem] text-white', wide)} />
        </Link>
        <button type="button" onClick={toggle} aria-label={collapsed ? 'Expand menu' : 'Collapse menu'} aria-expanded={!collapsed}
          className={cn('flex h-9 w-9 items-center justify-center rounded-lg text-white/55 hover:bg-white/10 hover:text-white', tight && !collapsed && 'max-xl:hidden')}>
          <PanelLeft size={19} />
        </button>
      </div>

      <form role="search" className={cn('mb-3', wide)}
        onSubmit={(e) => { e.preventDefault(); setFilter('query', query.trim() || undefined); router.push('/properties'); }}>
        <label className="flex h-11 items-center gap-2.5 rounded-full bg-white/[0.12] px-4 focus-within:bg-white/[0.18]">
          <Search size={18} className="shrink-0 text-white/60" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search homes" aria-label="Search homes"
            className="min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/55" />
        </label>
      </form>
      <Link href="/properties" aria-label="Search homes" title="Search homes" className={cn(row, 'mb-1 justify-center', narrow)}><Search size={23} /></Link>

      <nav aria-label="Reels menu" className="space-y-1">
        {items.map(({ href, label, icon: Icon, active }) => (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined} aria-label={label} title={label}
            className={cn(row, active ? 'text-[#f9ab00]' : 'text-white')}>
            <Icon size={23} strokeWidth={active ? 2.5 : 2} className="shrink-0" />
            <span className={cn('truncate', wide)}>{label}</span>
          </Link>
        ))}
      </nav>

      {!isAuthenticated && (
        <Link href="/login?redirect=%2Freels"
          className={cn('mt-4 flex h-11 shrink-0 items-center justify-center rounded-lg bg-[#f9ab00] text-[15.5px] font-semibold text-[#18181b] transition-colors hover:bg-[#ffbf2e]', wide)}>
          Log in
        </Link>
      )}
      {!isAuthenticated && (
        <Link href="/login?redirect=%2Freels" aria-label="Log in" title="Log in" className={cn(row, 'mt-1 justify-center', narrow)}><CircleUserRound size={23} /></Link>
      )}

      <div className={cn('mt-5 border-t border-white/10 px-3 pt-4 text-[13.5px] text-white/55', wide)}>
        {[['/about', 'About'], ['/for-agents', 'For agents'], ['/for-developers', 'For developers'], ['/terms', 'Terms'], ['/privacy', 'Privacy']].map(([href, label]) => (
          <Link key={href} href={href} className="block py-1 font-medium hover:text-white">{label}</Link>
        ))}
        <p className="mt-1.5 text-[12.5px]">© {new Date().getFullYear()} e-resi</p>
      </div>
    </aside>
  );
}
