'use client';

import Link from 'next/link';
import { Bell } from 'lucide-react';
import { useUnreadNotificationCount } from '../../lib/api/queries';
import { useAuthStore } from '../../lib/stores/auth.store';
import { tr } from '../../lib/i18n';
import type { UserRole } from '../../lib/types';
import { cn } from '../../lib/utils';

/** Where each kind of account reads its notifications: inside its own portal if it has one. */
export function notificationsPath(role?: UserRole | null): string {
  if (role === 'DEVELOPER') return '/dashboard/notifications';
  if (role === 'AGENT') return '/agent/notifications';
  if (role === 'ADMIN') return '/admin/notifications';
  return '/notifications';
}

/** The bell, with how many are unread. It opens the notifications page, which also explains itself to visitors. */
export function NotificationBell({ size = 40, plain = false }: { size?: number; /** No ring around it. */ plain?: boolean }) {
  const role = useAuthStore((s) => s.user?.role);
  const { data } = useUnreadNotificationCount();
  const n = data?.count ?? 0;
  return (
    <Link href={notificationsPath(role)} aria-label={n > 0 ? tr('{unreadCount} unread notifications', { unreadCount: n }) : tr('Notifications')} style={{ width: size, height: size }}
      className={cn('relative flex shrink-0 items-center justify-center rounded-full transition-colors', plain ? 'hover:bg-[var(--s-fill)]' : 'border border-gray-200 bg-white text-gray-600 hover:text-gray-900')}>
      <Bell size={plain ? 23 : Math.round(size * 0.42)} aria-hidden />
      {n > 0 && <span aria-hidden style={{ background: '#fe2c55', color: '#fff' }} className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[11px] font-bold">{n > 99 ? '99+' : n}</span>}
    </Link>
  );
}
