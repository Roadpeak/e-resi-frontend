'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, History, MessageSquare, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pencil, Search, SquarePen, Trash2, X } from 'lucide-react';
import { AdvisorChat } from './AdvisorChat';
import { AdvisorOrb } from './AdvisorOrb';
import {
  advisorApi, chatHistory, dropChat, rememberConversation, saveChat, savedConversation, type AdvisorChatRef,
} from '../../lib/api/advisor';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';

const DAY = 86_400_000;
function groupOf(at: string) {
  const d = new Date(at); const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const t = d.getTime();
  if (t >= start) return 'Today';
  if (t >= start - DAY) return 'Yesterday';
  if (t >= start - 7 * DAY) return 'Previous 7 days';
  if (t >= start - 30 * DAY) return 'Previous 30 days';
  return 'Older';
}
const GROUPS = ['Today', 'Yesterday', 'Previous 7 days', 'Previous 30 days', 'Older'];

/** One chat in the list, with rename and delete behind its menu. */
function ChatRow({ c, active, onOpen, onRename, onDelete }: { c: AdvisorChatRef; active: boolean; onOpen: () => void; onRename: (t: string) => void; onDelete: () => void }) {
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [title, setTitle] = useState(c.title);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) { setMenu(false); setConfirm(false); } };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menu]);

  if (editing) {
    return (
      <form className="flex items-center gap-1 rounded-xl bg-white px-2 py-1.5 ring-2 ring-black/10" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onRename(title.trim()); setEditing(false); }}>
        <input autoFocus value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { setTitle(c.title); setEditing(false); } }}
          aria-label="Chat name" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
        <button type="submit" aria-label="Save name" className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg hover:bg-[var(--s-fill)]"><Check size={15} /></button>
      </form>
    );
  }
  return (
    <div ref={box} className={cn('group relative flex items-center rounded-xl', active ? 'bg-black/[0.07]' : 'hover:bg-black/[0.04]')}>
      <button type="button" onClick={onOpen} title={c.title} aria-current={active || undefined} className="min-w-0 flex-1 cursor-pointer truncate px-3 py-2 text-left text-[14px] text-[#2b2c31]">{c.title}</button>
      <button type="button" aria-label={`Options for ${c.title}`} onClick={() => setMenu((m) => !m)}
        className={cn('mr-1 flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--s-muted)] hover:bg-black/[0.06] hover:text-black', menu || active ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100')}>
        <MoreHorizontal size={16} />
      </button>
      {menu && (
        <div role="menu" className="absolute right-0 top-9 z-20 w-44 rounded-xl border border-[var(--s-line)] bg-white p-1 shadow-[0_12px_32px_rgba(0,0,0,0.12)]">
          <button type="button" role="menuitem" onClick={() => { setMenu(false); setEditing(true); }} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13.5px] hover:bg-[var(--s-fill)]"><Pencil size={14} /> Rename</button>
          {confirm
            ? <button type="button" role="menuitem" onClick={() => { setMenu(false); onDelete(); }} className="flex w-full cursor-pointer items-center gap-2 rounded-lg bg-[#fff1f3] px-2.5 py-2 text-[13.5px] font-semibold text-[#d81e45]"><Trash2 size={14} /> Yes, delete it</button>
            : <button type="button" role="menuitem" onClick={() => setConfirm(true)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-[13.5px] text-[#d81e45] hover:bg-[#fff1f3]"><Trash2 size={14} /> Delete</button>}
        </div>
      )}
    </div>
  );
}

function Sidebar({ chats, active, signedIn, onNew, onOpen, onRename, onDelete, onCollapse, onClose }: {
  chats: AdvisorChatRef[]; active: string | null; signedIn: boolean;
  onNew: () => void; onOpen: (c: AdvisorChatRef) => void; onRename: (c: AdvisorChatRef, t: string) => void; onDelete: (c: AdvisorChatRef) => void;
  onCollapse?: () => void; onClose?: () => void;
}) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => chats.filter((c) => !q.trim() || c.title.toLowerCase().includes(q.trim().toLowerCase())), [chats, q]);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-1 pb-3">
        <span className="flex items-center gap-2"><AdvisorOrb size={28} /><span className="text-[15px] font-extrabold">Property Advisor</span></span>
        {onCollapse && <button type="button" onClick={onCollapse} aria-label="Hide chats" title="Hide chats" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--s-muted)] hover:bg-black/[0.05] hover:text-black"><PanelLeftClose size={18} /></button>}
        {onClose && <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg hover:bg-black/[0.05]"><X size={18} /></button>}
      </div>
      <button type="button" onClick={onNew} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[14.5px] font-semibold text-black hover:bg-black/[0.05]">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--s-red)] text-white"><SquarePen size={14} strokeWidth={2.4} /></span> New chat
      </button>
      <label className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-[var(--s-muted)] focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10 hover:bg-black/[0.04]">
        <Search size={16} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" className="min-w-0 flex-1 bg-transparent text-[14px] text-black outline-none placeholder:text-[var(--s-muted)]" />
      </label>
      <div className="mt-3 min-h-0 flex-1 overflow-y-auto pr-1" data-lenis-prevent>
        {!chats.length ? (
          <div className="mt-6 px-3 text-center">
            <MessageSquare size={22} className="mx-auto text-[var(--s-faint)]" />
            <p className="mt-2 text-[13px] leading-5 text-[var(--s-muted)]">Your chats will appear here.</p>
          </div>
        ) : !shown.length ? <p className="px-3 text-[13px] text-[var(--s-muted)]">No chats match “{q}”.</p> : GROUPS.map((g) => {
          const rows = shown.filter((c) => groupOf(c.at) === g);
          if (!rows.length) return null;
          return (
            <div key={g} className="mb-3">
              <p className="px-3 pb-1 text-[12px] font-semibold text-[var(--s-faint)]">{g}</p>
              {rows.map((c) => <ChatRow key={c.id} c={c} active={c.id === active} onOpen={() => onOpen(c)} onRename={(t) => onRename(c, t)} onDelete={() => onDelete(c)} />)}
            </div>
          );
        })}
      </div>
      {!signedIn && (
        <Link href="/login?next=/advisor" className="mt-2 block rounded-2xl bg-white p-3 text-[12.5px] leading-[18px] text-[var(--s-muted)] ring-1 ring-[var(--s-line)] hover:ring-black/20">
          <span className="font-bold text-black">Sign in</span> to keep your chats on every device.
        </Link>
      )}
    </div>
  );
}

/** The Property Advisor on a page of its own: chats on the left, the conversation in the middle. */
export function AdvisorPage() {
  const [ready, setReady] = useState<boolean | null>(null);
  const onReady = useCallback((ok: boolean) => setReady(ok), []);
  const params = useSearchParams();
  const question = params?.get('q')?.slice(0, 300) ?? undefined;
  // The phone app opens the Advisor from a reel: keep the chat tied to that reel.
  const aboutParam = params?.get('about') ?? '';
  const about = question && /^reel:[a-z0-9]{10,40}$/i.test(aboutParam) ? aboutParam : undefined;
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const [chats, setChats] = useState<AdvisorChatRef[]>([]);
  const [active, setActive] = useState<AdvisorChatRef | null | undefined>(undefined);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  /** Phones: the advisor covers the site's bars while reading or typing, and makes room for them again on the way up. */
  const [tucked, setTucked] = useState(false);
  // Phones: the page under the advisor stays put, so the bars never half-cover it.
  useEffect(() => {
    document.documentElement.classList.add('advisor-page');
    window.scrollTo(0, 0);
    return () => document.documentElement.classList.remove('advisor-page');
  }, []);

  // This browser's chats, plus the account's when signed in.
  useEffect(() => {
    const local = chatHistory();
    const last = savedConversation();
    if (last && !local.some((c) => c.id === last.id)) local.unshift({ id: last.id, secret: last.secret, title: 'Earlier chat', at: new Date().toISOString() });
    setChats(local);
    // A question passed in starts a new chat; otherwise pick up where they left off.
    setActive(question ? null : last ? local.find((c) => c.id === last.id) ?? null : null);
    if (!signedIn) return;
    advisorApi.mine().then((rows) => {
      setChats((have) => {
        const byId = new Map(have.map((c) => [c.id, c]));
        for (const r of rows) byId.set(r.id, { ...byId.get(r.id), id: r.id, title: r.title || 'Untitled chat', at: r.updatedAt });
        return [...byId.values()].sort((a, b) => b.at.localeCompare(a.at));
      });
    }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedIn]);

  const newChat = () => { rememberConversation(null); setActive(null); setDrawer(false); setTucked(false); };
  const open = (c: AdvisorChatRef) => { setActive(c); setDrawer(false); };
  const started = (c: { id: string; secret: string }, first: string) => {
    const ref: AdvisorChatRef = { id: c.id, secret: c.secret, title: first.slice(0, 80), at: new Date().toISOString() };
    saveChat(ref);
    setChats((have) => [ref, ...have.filter((x) => x.id !== ref.id)]);
    setActive(ref);
  };
  const rename = (c: AdvisorChatRef, title: string) => {
    const next = { ...c, title };
    setChats((have) => have.map((x) => (x.id === c.id ? next : x)));
    if (c.secret || chatHistory().some((x) => x.id === c.id)) saveChat(next);
    advisorApi.rename(c.id, title, c.secret).catch(() => undefined);
  };
  const remove = (c: AdvisorChatRef) => {
    setChats((have) => have.filter((x) => x.id !== c.id));
    dropChat(c.id);
    if (active?.id === c.id) newChat();
    if (savedConversation()?.id === c.id) rememberConversation(null);
    advisorApi.forget(c.id, c.secret).catch(() => undefined);
  };

  if (ready === false) {
    return (
      <div className="mx-auto max-w-[560px] pt-16 text-center">
        <AdvisorOrb size={56} className="mx-auto" />
        <h1 className="mt-4 text-[26px] font-extrabold">The Property Advisor is resting 😴</h1>
        <p className="mt-2 text-[15.5px] text-[var(--s-muted)]">It will be back soon. Meanwhile, browse homes or ask our team in the help chat.</p>
        <div className="mt-6 flex justify-center gap-2">
          <Link href="/" className="rounded-full bg-black px-5 py-3 text-[15px] font-bold text-white">Homes for sale</Link>
          <Link href="/rent" className="rounded-full bg-[var(--s-fill)] px-5 py-3 text-[15px] font-bold">Homes to rent</Link>
        </div>
      </div>
    );
  }

  const side = { chats, active: active?.id ?? null, signedIn, onNew: newChat, onOpen: open, onRename: rename, onDelete: remove };
  return (
    <div className={cn('advisor-frame advisor-mobile flex gap-5 pt-3 lg:h-[calc(100dvh-110px)] lg:min-h-[520px] lg:pt-5', tucked && 'advisor-tucked')}>
      {/* The chat list, lined up with the site's left edge. */}
      <aside aria-label="Your chats" className={cn('hidden shrink-0 flex-col rounded-[24px] bg-[var(--s-tile,#f8f8f8)] transition-[width] duration-300 lg:flex', collapsed ? 'w-[60px] items-center p-2.5' : 'w-[284px] p-3')}>
        {collapsed ? (
          <>
            <button type="button" onClick={() => setCollapsed(false)} aria-label="Show chats" title="Show chats" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--s-muted)] hover:bg-black/[0.05] hover:text-black"><PanelLeftOpen size={19} /></button>
            <button type="button" onClick={newChat} aria-label="New chat" title="New chat" className="mt-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--s-red)] text-white"><SquarePen size={16} strokeWidth={2.4} /></button>
            <button type="button" onClick={() => setCollapsed(false)} aria-label="Search chats" title="Search chats" className="mt-2 flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--s-muted)] hover:bg-black/[0.05] hover:text-black"><Search size={18} /></button>
          </>
        ) : <Sidebar {...side} onCollapse={() => setCollapsed(true)} />}
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Phones: the list opens as a drawer. */}
        <div className="mb-2 flex items-center justify-between lg:hidden">
          <button type="button" onClick={() => setDrawer(true)} className="flex cursor-pointer items-center gap-2 rounded-full bg-[var(--s-fill)] px-3.5 py-2 text-[13.5px] font-semibold"><History size={16} /> Chats</button>
          <button type="button" onClick={newChat} aria-label="New chat" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[var(--s-red)] text-white"><SquarePen size={15} strokeWidth={2.4} /></button>
        </div>
        {active !== undefined && (
          <AdvisorChat page about={about} onReady={onReady} initial={question} conversation={active} onConversation={started} onNew={newChat} onTuck={setTucked} />
        )}
      </section>

      {drawer && (
        <div className="fixed inset-0 z-[200] lg:hidden" role="dialog" aria-modal aria-label="Your chats">
          <button type="button" aria-label="Close" onClick={() => setDrawer(false)} className="absolute inset-0 bg-black/40" />
          <div className="advisor-drawer absolute inset-y-0 left-0 flex w-[86vw] max-w-[340px] flex-col bg-[#f8f8f8] p-3 pt-4 shadow-2xl">
            <Sidebar {...side} onClose={() => setDrawer(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
