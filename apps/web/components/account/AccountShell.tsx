'use client';

import '../social/social.css';
import '../studio/studio.css';
import '../studio/studio-skin.css';
import { useEffect, useLayoutEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft } from 'lucide-react';
import { chatApi } from '../../lib/api/chat';
import { supportApi } from '../../lib/api/support';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { useMoveSavedToAccount, useSavedHomes } from '../sale/saved';
import { SocialShell } from '../social/SocialShell';
import { menuFor, ROLE_LABEL } from './menu';
import { UserAvatar } from './UserAvatar';

const LINKS = { home: '/properties', search: '/properties?view=search', saved: '/account/saved', reels: '/reels' };
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** New replies, by menu item. */
export function useAccountBadges(): Record<string, number> {
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const chat = useQuery({ queryKey: ['chat', 'unread'], queryFn: () => chatApi.unreadCount(), enabled: signedIn, refetchInterval: 30_000 });
  const help = useQuery({ queryKey: ['support', 'unread'], queryFn: () => supportApi.unread(), enabled: signedIn, refetchInterval: 60_000 });
  return { messages: chat.data?.count ?? 0, help: help.data?.count ?? 0 };
}

export function Badge({ n, className }: { n: number; className?: string }) {
  if (!n) return null;
  return <span className={cn('flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[var(--s-red)] px-1.5 text-[12px] font-bold text-white', className)}>{n > 99 ? '99+' : n}<span className="sr-only"> new</span></span>;
}

/**
 * The frame of a buyer's, tenant's or investor's own pages: the same bar as
 * the pages they browse, a side menu on computers, and on phones the profile
 * page is the menu and every other page has a way back to it.
 */
export function AccountShell({ children }: { children: React.ReactNode }) {
  // The chat, help, paperwork and orders inside are shared with the portals,
  // which restyle them through a class on <html>. So do these pages.
  useIsoLayoutEffect(() => {
    document.documentElement.classList.add('studio');
    return () => document.documentElement.classList.remove('studio');
  }, []);
  useMoveSavedToAccount();
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const { slugs } = useSavedHomes();
  const badges = useAccountBadges();
  const onProfile = pathname === '/account';

  return (
    <div className="social">
      <SocialShell links={LINKS} tab="me" saved={slugs.length}>
        <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <aside className="hidden lg:block">
            <nav aria-label="My account" className="sticky top-[72px] py-9">
              {user && (
                <p className="mb-5 flex items-center gap-3 px-3">
                  <UserAvatar user={user} size={44} />
                  <span className="min-w-0">
                    <span className="block truncate text-[16px] font-bold">{user.firstName} {user.lastName}</span>
                    <span className="block text-[14px] text-[var(--s-muted)]">{ROLE_LABEL[user.role] ?? 'My account'}</span>
                  </span>
                </p>
              )}
              <ul className="space-y-0.5">
                {menuFor(user?.role).map((m) => {
                  const on = m.href === '/account' ? onProfile : pathname.startsWith(m.href);
                  return (
                    <li key={m.key}>
                      <Link href={m.href} aria-current={on ? 'page' : undefined} className={cn('flex h-12 items-center gap-3.5 rounded-xl px-3 text-[16px] transition-colors', on ? 'bg-[var(--s-fill)] font-bold text-black' : 'font-semibold text-[var(--s-text)] hover:bg-[var(--s-fill)]')}>
                        <m.icon size={22} strokeWidth={on ? 2.5 : 2} aria-hidden /><span className="min-w-0 flex-1 truncate">{m.label}</span><Badge n={badges[m.key] ?? 0} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
          <div className="min-w-0 bg-white pb-6 pt-3 lg:pt-9">
            {!onProfile && (
              <Link href="/account" className="-ml-2 mb-1 inline-flex h-11 items-center gap-0.5 pr-3 text-[15px] font-bold lg:hidden"><ChevronLeft size={24} aria-hidden /> My account</Link>
            )}
            {children}
          </div>
        </div>
      </SocialShell>
    </div>
  );
}
