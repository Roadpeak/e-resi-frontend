'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, ChevronDown, ChevronRight, CircleHelp, Loader2, MessageCircle, ReceiptText, UserRound, X } from 'lucide-react';
import { advisorApi } from '../../lib/api/advisor';
import { AdvisorChat } from '../advisor/AdvisorChat';
import {
  categoryLabel, rememberVisitorToken, supportApi, visitorTokens, type SupportCategory, type SupportThread,
} from '../../lib/api/support';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { SupportConversation, timeOf } from './SupportConversation';
import { SupportForm } from './SupportForm';
import '../social/social.css';
import { AdvisorOrb } from '../advisor/AdvisorOrb';

/**
 * e-resi's own pages — the marketplace, marketing pages, sign-in and every
 * portal. Anything else at the top level is a development's mini-site, which
 * has its own "chat with the developer" button and may be on the developer's
 * own domain; the e-resi help button would be out of place there.
 */
const OWN_SECTIONS = new Set([
  '', 'agents', 'apartments', 'commercial', 'developers', 'list-agency', 'list-development',
  'map', 'neighbourhoods', 'notifications', 'properties', 'rent', 'villas', 'advisor',
  'about', 'careers', 'contact', 'faq', 'guides', 'services', 'for-agents', 'for-developers', 'for-investors', 'pricing', 'privacy', 'terms',
  'login', 'register', 'forgot-password', 'reset-password', 'verify-email', 'staff-invite', 'admin-invite', 'unsubscribe', 'google',
  'onboarding', 'dashboard', 'agent', 'account',
]);

/** Pages with the browsing bar along the bottom of a phone; the button sits above it. */
const SOCIAL = new Set(['account', 'map', 'rent', 'agents', 'developers', 'neighbourhoods', 'notifications', 'properties', 'apartments', 'villas', 'commercial',
  'about', 'careers', 'contact', 'faq', 'guides', 'services', 'for-agents', 'for-developers', 'for-investors', 'list-agency', 'list-development', 'pricing', 'privacy', 'terms']);

function isOwnHost(host: string) {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)
    || /^((www|app)\.)?e-resi\.com$/.test(host);
}

export function supportPathFor(role?: string | null) {
  if (role === 'DEVELOPER') return '/dashboard/support';
  if (role === 'AGENT') return '/agent/support';
  if (role === 'ADMIN') return '/admin/support';
  return '/account/support';
}

type View = { name: 'home' } | { name: 'new'; category?: SupportCategory } | { name: 'thread'; id: string; fresh?: boolean } | { name: 'advisor'; about?: string };

/** Floating "Help" button on every e-resi page — write to the team, signed in or not. */
export function SupportWidget() {
  const pathname = usePathname() ?? '/';
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const [host, setHost] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>({ name: 'home' });
  /**
   * Closed with its ×: only a small chat tab stays on the right edge, which
   * brings it back. Remembered per browser.
   */
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem('eresi-help-closed') === '1'); } catch { /* private mode */ }
  }, []);
  const setTucked = (v: boolean) => {
    setCollapsed(v);
    try { localStorage.setItem('eresi-help-closed', v ? '1' : '0'); } catch { /* private mode */ }
  };

  useEffect(() => setHost(window.location.host), []);

  // Reply emails to visitors link back here: /?support=<id>&t=<token>
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('support');
    if (!id) return;
    const token = params.get('t');
    if (token) rememberVisitorToken(id, token);
    setView({ name: 'thread', id });
    setOpen(true);
    params.delete('support');
    params.delete('t');
    const qs = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }, []);

  // "Ask the advisor" buttons open it on the Property Advisor, optionally about one listing.
  useEffect(() => {
    const onAdvisor = (e: Event) => { setView({ name: 'advisor', about: (e as CustomEvent<{ about?: string } | undefined>).detail?.about }); setOpen(true); };
    window.addEventListener('eresi:advisor', onAdvisor);
    return () => window.removeEventListener('eresi:advisor', onAdvisor);
  }, []);

  // "Chat to us" buttons on e-resi's own pages open it on a new message.
  useEffect(() => {
    const onAsk = (e: Event) => { setView({ name: 'new', category: (e as CustomEvent<SupportCategory | undefined>).detail }); setOpen(true); };
    window.addEventListener('eresi:help', onAsk);
    return () => window.removeEventListener('eresi:help', onAsk);
  }, []);

  const section = pathname.split('/')[1] ?? '';
  // Its own page, and the chats, whose Send button it would cover.
  const onSupportPage = pathname.endsWith('/support') || pathname === '/account/messages' || pathname === '/advisor' || pathname === '/help';
  const visible = host !== null && isOwnHost(host) && OWN_SECTIONS.has(section) && !onSupportPage;

  const { data: unread } = useQuery({
    queryKey: ['support', 'unread'],
    queryFn: () => supportApi.unread(),
    enabled: visible && !!user && user.role !== 'ADMIN',
    refetchInterval: 60_000,
  });

  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  // Admins see it too, so the team can check what customers get.
  if (!visible) return null;
  // On phones the portals' menu sheet has "Contact e-resi", so the button stays out of the way.
  const portal = section === 'agent' || section === 'dashboard';
  // A rental's own page has a taller bar there, with Book a viewing on it.
  const oneRental = /^\/rent\/(?!(apartments|villas|commercial|in)(\/|$))[^/]+/.test(pathname);
  const launcherAt = cn(
    'lg:bottom-6',
    oneRental ? 'bottom-[calc(90px+env(safe-area-inset-bottom))]'
      : SOCIAL.has(section) ? 'bottom-[calc(70px+env(safe-area-inset-bottom))]'
      : 'bottom-[calc(20px+env(safe-area-inset-bottom))]',
    portal && 'max-md:hidden',
  );
  const badge = unread?.count ?? 0;
  const count = badge > 9 ? '9+' : badge;
  const start = () => {
    setOpen(true);
    void qc.invalidateQueries({ queryKey: ['support'] });
  };

  return (
    <div className="social">
      <AnimatePresence>
        {open && (
          <motion.div key="shade" aria-hidden onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[70] bg-black/50 sm:hidden" />
        )}
        {open && (
          <motion.div
            key="panel"
            role="dialog"
            aria-label="Contact e-resi"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 bottom-0 z-[71] flex h-[min(620px,calc(100dvh-3rem))] flex-col overflow-hidden rounded-t-[28px] bg-white pb-[env(safe-area-inset-bottom)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:rounded-[28px] sm:pb-0 sm:shadow-[0_16px_56px_rgba(0,0,0,0.24)]"
          >
            <Panel view={view} setView={setView} onClose={close} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Under any sheet or menu a page opens, so it never covers their buttons. */}
      {!open && (collapsed ? (
        <button
          type="button"
          onClick={() => setTucked(false)}
          aria-label="Show the help button"
          title="Help"
          className={cn('fixed right-0 z-[39] flex h-12 w-9 cursor-pointer items-center justify-center rounded-l-2xl bg-black text-white transition-[width] hover:w-11', launcherAt)}
        >
          <MessageCircle size={18} strokeWidth={2.4} />
          {badge > 0 && <span className="absolute -left-1 -top-1 h-3.5 w-3.5 rounded-full bg-[var(--s-red)] ring-2 ring-white" />}
        </button>
      ) : (
        <div className={cn('fixed right-4 z-[39] sm:right-6', launcherAt)}>
          <button
            type="button"
            onClick={start}
            aria-label={badge ? `Help, ${badge} new ${badge === 1 ? 'reply' : 'replies'}` : 'Help'}
            className="flex h-14 w-14 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-black text-white shadow-[0_6px_20px_rgba(0,0,0,0.24)] transition-colors hover:bg-[#2b2c31] lg:w-auto lg:pl-5 lg:pr-6"
          >
            <MessageCircle size={24} strokeWidth={2.3} />
            <span className="text-[16px] font-bold max-lg:hidden">Help</span>
          </button>
          {badge > 0 && (
            <span aria-hidden className="pointer-events-none absolute -left-1 -top-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-[var(--s-red)] px-1.5 text-[12px] font-bold text-white ring-2 ring-white">{count}</span>
          )}
          <button
            type="button"
            onClick={() => setTucked(true)}
            aria-label="Close the help button"
            title="Close"
            className="absolute -right-2 -top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-[var(--s-line)] bg-white text-black before:absolute before:-right-2 before:-top-3 before:h-9 before:w-9 hover:bg-[var(--s-fill)]"
          >
            <X size={13} strokeWidth={3} />
          </button>
        </div>
      ))}
    </div>
  );
}

const round = 'flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]';

/**
 * The help panel on a page of its own, filling the screen: the phone app shows
 * it in its own sheet. Closing it asks the app to close (eresi://close), or
 * goes back on the web.
 */
export function HelpScreen() {
  const [view, setView] = useState<View>({ name: 'home' });
  const close = () => {
    if (document.documentElement.classList.contains('in-app')) window.location.href = 'eresi://close';
    else if (window.history.length > 1) window.history.back();
    else window.location.href = '/';
  };
  return (
    <div className="social fixed inset-0 flex flex-col overflow-hidden bg-white pb-[env(safe-area-inset-bottom)]">
      <Panel view={view} setView={setView} onClose={close} />
    </div>
  );
}

function Panel({ view, setView, onClose }: { view: View; setView: (v: View) => void; onClose: () => void }) {
  const firstName = useAuthStore((s) => s.user)?.firstName;
  const qc = useQueryClient();

  return (
    <>
      <header className="flex shrink-0 items-center gap-3 px-5 pb-3 pt-5">
        {view.name !== 'home' && (
          <button type="button" onClick={() => setView({ name: 'home' })} aria-label="Back" className={round}><ArrowLeft size={20} strokeWidth={2.4} /></button>
        )}
        <p className="min-w-0 flex-1 truncate text-[19px] font-extrabold tracking-[-0.01em]">
          {view.name === 'new' ? 'New message' : view.name === 'thread' ? 'e-resi team' : view.name === 'advisor' ? 'Property Advisor' : 'Help'}
        </p>
        <button type="button" onClick={onClose} aria-label="Close" className={round}><ChevronDown size={22} strokeWidth={2.4} /></button>
      </header>

      {view.name === 'home' && (
        <Home firstName={firstName} onNew={(category) => setView({ name: 'new', category })} onOpen={(id) => setView({ name: 'thread', id })} onAdvisor={() => setView({ name: 'advisor' })} />
      )}
      {view.name === 'new' && (
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-lenis-prevent>
          <SupportForm compact initialCategory={view.category} onCreated={(t) => {
            void qc.invalidateQueries({ queryKey: ['support', 'widget-list'] });
            qc.setQueryData(['support', 'thread', t.id], t);
            setView({ name: 'thread', id: t.id, fresh: true });
          }} />
        </div>
      )}
      {view.name === 'thread' && <ThreadView key={view.id} id={view.id} fresh={view.fresh} />}
      {view.name === 'advisor' && <AdvisorChat about={view.about} />}
    </>
  );
}

const TOPICS: { category: SupportCategory; label: string; icon: typeof X; tint: string }[] = [
  { category: 'ENQUIRY', label: 'Ask about a home', icon: CircleHelp, tint: 'bg-[#85e0e6]' },
  { category: 'ACCOUNT', label: 'Help with my account', icon: UserRound, tint: 'bg-[#ffc2d1]' },
  { category: 'BILLING', label: 'Payments', icon: ReceiptText, tint: 'bg-[#c9ecb4]' },
  { category: 'PARTNERSHIP', label: 'List homes with e-resi', icon: Building2, tint: 'bg-[#fdec4f]' },
];

/** Recent conversations — from the account, or from this browser for a visitor. */
function Home({ firstName, onNew, onOpen, onAdvisor }: { firstName?: string; onNew: (category?: SupportCategory) => void; onOpen: (id: string) => void; onAdvisor: () => void }) {
  const user = useAuthStore((s) => s.user);
  const { data: advisor } = useQuery({ queryKey: ['advisor', 'status'], queryFn: advisorApi.status, staleTime: 5 * 60_000 });
  const { data: threads, isLoading } = useQuery({
    queryKey: ['support', 'widget-list', user?.id ?? 'visitor'],
    refetchOnMount: 'always',
    queryFn: async (): Promise<SupportThread[]> => {
      if (user) return supportApi.mine();
      const ids = Object.keys(visitorTokens()).slice(-10);
      const found = await Promise.all(ids.map((id) => supportApi.get(id).catch(() => null)));
      return found
        .filter((t): t is SupportThread => !!t)
        .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
    },
  });

  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5" data-lenis-prevent>
        <p className="mt-1 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em]">{firstName ? `Hi ${firstName}, how` : 'How'} can we help?</p>
        <p className="mt-2 text-[15px] text-[var(--s-muted)]">We usually reply within a few hours.</p>

        {advisor?.available && (
          <button type="button" onClick={onAdvisor} className="mt-5 flex w-full cursor-pointer items-center gap-3.5 rounded-2xl bg-black p-4 text-left text-white hover:bg-[#2b2c31]">
            <AdvisorOrb size={44} />
            <span className="min-w-0 flex-1">
              <span className="block text-[16px] font-bold">Ask the Property Advisor</span>
              <span className="block text-[13.5px] text-white/75">Instant answers on buying, renting, mortgages and areas</span>
            </span>
            <ChevronRight size={20} strokeWidth={2.4} className="text-white/60" />
          </button>
        )}

        {isLoading && <div className="flex justify-center pt-6"><Loader2 size={20} className="animate-spin text-[var(--s-faint)]" /></div>}
        {!!threads?.length && (
          <section className="mt-6">
            <p className="text-[15px] font-bold">Your messages</p>
            <ul className="-mx-2 mt-1">
              {threads.slice(0, 8).map((t) => {
                const last = t.lastMessage ?? t.messages?.filter((m) => !m.automatic).at(-1);
                return (
                <li key={t.id}>
                  <button type="button" onClick={() => onOpen(t.id)} className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2 text-left hover:bg-[var(--s-fill)]">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white"><MessageCircle size={19} strokeWidth={2.4} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-bold">{t.subject}</span>
                        <span className="shrink-0 text-[12.5px] text-[var(--s-faint)]">{timeOf(t.lastMessageAt)}</span>
                      </span>
                      <span className={cn('block truncate text-[14px]', t.userUnread ? 'font-bold text-black' : 'text-[var(--s-muted)]')}>
                        {last ? `${last.fromAdmin ? 'e-resi: ' : 'You: '}${last.body}` : categoryLabel(t.category)}
                      </span>
                    </span>
                    {t.userUnread && <span role="img" aria-label="New reply" className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--s-red)]" />}
                  </button>
                </li>
                );
              })}
            </ul>
            {user && (
              <Link href={supportPathFor(user.role)} className="mt-1 inline-block py-1 text-[14px] font-bold underline underline-offset-4">See all messages</Link>
            )}
          </section>
        )}

        <ul className="mt-6 space-y-2.5">
          {TOPICS.map(({ category, label, icon: Icon, tint }) => (
            <li key={category}>
              <button type="button" onClick={() => onNew(category)} className="flex w-full cursor-pointer items-center gap-3.5 rounded-2xl bg-[var(--s-fill)] p-3 text-left hover:bg-[var(--s-fill-hover)]">
                <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-black', tint)}><Icon size={21} strokeWidth={2.2} /></span>
                <span className="min-w-0 flex-1 text-[16px] font-bold">{label}</span>
                <ChevronRight size={20} strokeWidth={2.4} className="text-[var(--s-faint)]" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="shrink-0 border-t border-[var(--s-hair)] p-4">
        <button type="button" onClick={() => onNew()} className="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[var(--s-red)] text-[16px] font-bold text-white hover:bg-[var(--s-red-hover)]">Send us a message</button>
      </div>
    </>
  );
}

function ThreadView({ id, fresh }: { id: string; fresh?: boolean }) {
  const qc = useQueryClient();
  const { data: thread, isLoading, error } = useQuery({
    queryKey: ['support', 'thread', id],
    queryFn: () => supportApi.get(id),
    // Someone waiting here should see the answer soon after it is sent.
    refetchInterval: 6_000,
  });

  if (isLoading) {
    return <div className="flex flex-1 items-center justify-center"><Loader2 size={20} className="animate-spin text-[var(--s-faint)]" /></div>;
  }
  if (error || !thread) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-[15px] text-[var(--s-muted)]">
        This conversation could not be opened here. If you started it while signed in, sign in to see it.
      </div>
    );
  }

  return (
    <SupportConversation
      side="person"
      bold
      fresh={fresh}
      messages={thread.messages ?? []}
      onSend={async (body) => {
        const updated = await supportApi.reply(id, body);
        qc.setQueryData(['support', 'thread', id], updated);
        void qc.invalidateQueries({ queryKey: ['support', 'widget-list'] });
      }}
      disabledNote={
        thread.status === 'RESOLVED' ? (
          <p className="bg-[var(--s-fill)] px-5 py-2.5 text-[13.5px] text-[var(--s-muted)]">
            Marked as resolved. Reply to reopen it.
          </p>
        ) : null
      }
    />
  );
}
