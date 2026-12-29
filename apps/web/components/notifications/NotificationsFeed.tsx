'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import {
  BadgeCheck, Bell, CalendarDays, CheckCheck, Eye, FileText, Handshake, Heart, House, KeyRound, Loader2, Megaphone, MessageCircle, Play, ReceiptText, X, type LucideIcon,
} from 'lucide-react';
import { notificationsApi, type AppNotification } from '../../lib/api/notifications';
import { currentLanguage, tr } from '../../lib/i18n';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';

const PAGE = 20;

/** Icon and colour by what it is about. The colours are the same in dark mode. */
function look(type: string): [LucideIcon, string] {
  if (type.startsWith('INQUIRY')) return [MessageCircle, '#ffc2cf'];
  if (type.startsWith('BOOKING')) return [CalendarDays, '#82e0e5'];
  if (type.startsWith('RESERVATION')) return [KeyRound, '#fbeb4f'];
  if (type === 'DOCUMENT_SHARED') return [FileText, '#fbeb4f'];
  if (/^(INVOICE|RECEIPT|PAYMENT)/.test(type)) return [ReceiptText, '#c9e8b4'];
  if (type.startsWith('KYB')) return [BadgeCheck, '#bfe3fb'];
  if (type === 'PROPERTY_PUBLISHED' || type === 'UNIT_OWNERSHIP_GRANTED') return [House, '#c9e8b4'];
  if (type === 'DEAL_UPDATED' || type === 'MANDATE_UPDATED') return [Handshake, '#82e0e5'];
  if (type === 'SYSTEM_ANNOUNCEMENT') return [Megaphone, '#fbeb4f'];
  return [Bell, '#e3e3e6'];
}

/** Reel notifications: views, likes or a comment, told apart by their title. */
function reelLook(title: string): [LucideIcon, string] {
  if (/views?\b/i.test(title)) return [Eye, '#bfe3fb'];
  if (/lik(ed|es?)\b/i.test(title)) return [Heart, '#ffc2cf'];
  return [MessageCircle, '#82e0e5'];
}

function ago(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return tr('just now');
  if (mins < 60) return tr('{mins}m ago', { mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return tr('{hrs}h ago', { hrs });
  if (hrs < 24 * 7) return tr('{hrs}d ago', { hrs: Math.floor(hrs / 24) });
  return new Date(iso).toLocaleDateString(currentLanguage() === 'zh' ? 'zh-CN' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Today, Yesterday, This week, Earlier: by the calendar, not by hours. */
function groupOf(iso: string): string {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((day(new Date()) - day(new Date(iso))) / 86_400_000);
  return days <= 0 ? tr('Today') : days === 1 ? tr('Yesterday') : days < 7 ? tr('This week') : tr('Earlier');
}

/**
 * Everything that has happened, newest first. The same list serves customers
 * and both portals; each notification opens the page that can act on it.
 */
export function NotificationsFeed() {
  const qc = useQueryClient();
  const { isAuthenticated, accessToken } = useAuthStore();
  // The sign-in kept in this browser can only be read once the page is running.
  const [running, setRunning] = useState(false);
  useEffect(() => setRunning(true), []);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: ['notifications', 'feed', unreadOnly],
    queryFn: ({ pageParam }) => notificationsApi.list(PAGE, { page: pageParam, unreadOnly }),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (all.length < (last.meta.totalPages ?? 1) ? all.length + 1 : undefined),
    enabled: isAuthenticated,
    refetchInterval: 60_000,
  });
  // A new one arriving pushes others onto the next page, so the same one can come twice.
  const list = [...new Map((data?.pages.flatMap((p) => p.data) ?? []).map((n) => [n.id, n])).values()];
  const unread = data?.pages[0]?.unreadCount ?? 0;
  const refresh = () => qc.invalidateQueries({ queryKey: ['notifications'] });
  const waiting = !running || (!isAuthenticated && !!accessToken) || (isAuthenticated && isLoading);

  if (!waiting && !isAuthenticated) return <SignedOut />;

  const groups: { title: string; items: AppNotification[] }[] = [];
  for (const n of list) {
    const title = groupOf(n.createdAt);
    const last = groups[groups.length - 1];
    if (last?.title === title) last.items.push(n); else groups.push({ title, items: [n] });
  }
  const chip = (on: boolean) => cn('flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14.5px] font-bold transition-colors', on ? 'bg-[var(--s-ink)] text-[var(--s-card,#fff)]' : 'bg-[var(--s-fill)] text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]');

  return (
    <div className="mx-auto w-full max-w-[720px] text-[var(--s-ink)]">
      <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[34px] lg:leading-10">{tr('Notifications')}</h1>
      <div className="mb-2 mt-4 flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={!unreadOnly} onClick={() => setUnreadOnly(false)} className={chip(!unreadOnly)}>{tr('All')}</button>
        <button type="button" aria-pressed={unreadOnly} onClick={() => setUnreadOnly(true)} className={chip(unreadOnly)}>{tr('Unread')}{unread > 0 && <span className="tabular-nums">{unread}</span>}</button>
        {unread > 0 && (
          <button type="button" onClick={() => void notificationsApi.markAllRead().finally(refresh)} className="ml-auto flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-2 text-[14.5px] font-bold text-[var(--s-ink)] hover:opacity-70"><CheckCheck size={18} aria-hidden /> {tr('Mark all read')}</button>
        )}
      </div>

      {waiting ? (
        <div aria-hidden className="animate-pulse">{[0, 1, 2, 3].map((i) => <div key={i} className="flex gap-3.5 py-4"><span className="h-12 w-12 shrink-0 rounded-full bg-[var(--s-fill)]" /><span className="flex-1 space-y-2.5 pt-1"><span className="block h-4 w-2/5 rounded bg-[var(--s-fill)]" /><span className="block h-4 w-4/5 rounded bg-[var(--s-fill)]" /></span></div>)}</div>
      ) : isError && !data ? (
        <Message title={tr('Notifications did not load')} body={tr('Check your connection and try again.')}><button type="button" onClick={() => void refetch()} className={chip(true)}>{tr('Try again')}</button></Message>
      ) : list.length === 0 ? (
        <Message title={unreadOnly ? tr("You're all caught up.") : tr('Nothing yet')} body={unreadOnly ? tr('New ones show up here first.') : tr('Replies, visits and updates show up here.')} />
      ) : (
        <>
          {groups.map((g, i) => (
            <section key={`${g.title}${i}`} className="pt-4">
              <h2 className="mb-1 text-[17px] font-bold">{g.title}</h2>
              <ul>{g.items.map((n) => <Row key={n.id} n={n} onChange={refresh} />)}</ul>
            </section>
          ))}
          {hasNextPage && (
            <div className="flex justify-center pt-6"><button type="button" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()} className={chip(false)}>{isFetchingNextPage && <Loader2 size={17} className="animate-spin" />}{tr('Show more')}</button></div>
          )}
        </>
      )}
    </div>
  );
}

function Row({ n, onChange }: { n: AppNotification; onChange: () => void }) {
  const [gone, setGone] = useState(false);
  const [read, setRead] = useState(n.read);
  useEffect(() => setRead(n.read), [n.read]);
  const [Icon, tint] = n.reel ? reelLook(n.title) : look(n.type);
  // Some point back at the list they are already on. The owner's reel ones open that reel in their reels grid.
  const own = n.reel && n.link?.match(/^\/(agent|dashboard)\/reels\/?$/);
  const to = own ? `/${own[1]}/reels/grid?open=${n.reel!.id}` : n.link && !/\/notifications\/?$/.test(n.link) ? n.link : null;
  function seen() {
    if (read) return;
    setRead(true);
    void notificationsApi.markRead(n.id).catch(() => undefined).finally(onChange);
  }
  function remove() {
    setGone(true);
    void notificationsApi.remove(n.id).catch(() => setGone(false)).finally(onChange);
  }
  if (gone) return null;
  const body = (
    <>
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full" style={{ background: tint, color: '#000' }}><Icon size={22} strokeWidth={2.1} aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[15.5px] leading-[21px]', read ? 'font-semibold' : 'font-bold')}>{tr(n.title)}{!read && <span className="sr-only"> ({tr('Unread')})</span>}</span>
        <span className="mt-0.5 block text-[15px] leading-[21px] text-[var(--s-muted)] [overflow-wrap:anywhere]">{tr(n.body)}</span>
        <span className="mt-1 block text-[13.5px] text-[var(--s-faint)]">{ago(n.createdAt)}</span>
      </span>
      {n.reel && (
        <span className="relative h-[60px] w-[45px] shrink-0 self-center overflow-hidden rounded-md bg-[var(--s-fill)]">
          {n.reel.thumbnailUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={n.reel.thumbnailUrl} alt="" loading="lazy" className={cn('h-full w-full object-cover', !n.reel.live && 'opacity-50')} />
            : <Play size={16} className="absolute inset-0 m-auto text-[var(--s-faint)]" aria-hidden />}
          <span className="absolute inset-x-0 bottom-0 flex items-center gap-0.5 bg-gradient-to-t from-black/70 to-transparent px-1 pb-0.5 pt-2 text-[10.5px] font-semibold leading-none text-white">
            <Play size={9} className="fill-current" aria-hidden />{n.reel.views >= 1000 ? `${Number((n.reel.views / 1000).toFixed(1))}K` : n.reel.views}
          </span>
        </span>
      )}
    </>
  );
  const row = '-mx-3 flex min-w-0 flex-1 gap-3.5 rounded-2xl p-3 pr-14 text-left transition-colors hover:bg-[var(--s-fill)]';
  return (
    <li className="group relative flex">
      {to ? <Link href={to} onClick={seen} className={row}>{body}</Link> : <button type="button" onClick={seen} className={cn(row, 'cursor-pointer')}>{body}</button>}
      {!read && <span aria-hidden className="pointer-events-none absolute right-1 top-5 h-2.5 w-2.5 rounded-full" style={{ background: '#fe2c55' }} />}
      <button type="button" onClick={remove} aria-label={tr('Remove notification')} className="absolute -right-2 bottom-1.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[var(--s-faint)] hover:text-[var(--s-ink)] focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"><X size={17} /></button>
    </li>
  );
}

function Message({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-20 text-center">
      <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><Bell size={34} aria-hidden /></span>
      <p className="text-[20px] font-bold">{title}</p>
      <p className="mb-6 mt-1 max-w-[36ch] text-[15.5px] text-[var(--s-muted)]">{body}</p>
      {children}
    </div>
  );
}

function SignedOut() {
  return (
    <Message title={tr('Sign in to get notified')} body={tr('Replies to your enquiries, viewing confirmations and price changes on homes you save land here.')}>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/login?redirect=%2Fnotifications" className="flex h-12 items-center rounded-full px-7 text-[16px] font-bold" style={{ background: '#fe2c55', color: '#fff' }}>{tr('Log in')}</Link>
        <Link href="/register" className="flex h-12 items-center rounded-full bg-[var(--s-fill)] px-6 text-[16px] font-bold hover:bg-[var(--s-fill-hover)]">{tr('Create account')}</Link>
      </div>
    </Message>
  );
}
