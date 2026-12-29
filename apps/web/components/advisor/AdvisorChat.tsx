'use client';

import { reelVisitorId } from '../../lib/api/reels';
import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp, BadgeCheck, Building2, Home, KeyRound, Loader2, RotateCcw, Square, UserRound } from 'lucide-react';
import {
  advisorApi, askAdvisor, rememberConversation, savedConversation, saveBrief,
  type AdvisorCard, type AdvisorChatRef, type AdvisorEntry, type AdvisorLinks, type AdvisorStage,
} from '../../lib/api/advisor';
import { AdvisorThinking, AdvisorViewCard } from './AdvisorVisuals';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from './AdvisorOrb';

const STARTERS = [
  'I start a job in Westlands. Where should I live for under KES 120K a month?',
  'Find me a 2-bedroom in Kilimani under KES 15M',
  'What is Ruaka like to live in?',
  'Who is the best agent in Lavington?',
  'What does buying a home cost on top of the price?',
  'How do 3D and VR tours work?',
  'How can I sell my listings faster?',
  'Can foreigners buy property in Kenya?',
];
/** The thinking animation plays at least this long, so a fast answer still shows its work. */
const MIN_STAGE_MS = 2600;

/** Same-site links open inside the app. */
const pathOf = (url: string) => { try { const u = new URL(url, 'https://e-resi.com'); return /(^|\.)e-resi\.com$/.test(u.hostname) || u.hostname === 'localhost' ? `${u.pathname}${u.search}` : url; } catch { return url; } };

// ─── Text ────────────────────────────────────────────────────────────────────

function inline(text: string, links: AdvisorLinks, cards: AdvisorCard[], key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\[(?:home|rental|agent|developer):[A-Za-z0-9_-]+\]\])/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) return <strong key={`${key}-${i}`} className="font-bold text-black">{p.slice(2, -2)}</strong>;
    const ref = p.match(/^\[\[(.+)\]\]$/)?.[1];
    if (ref) {
      const target = cards.find((c) => c.ref === ref)?.url ?? links[ref]?.url;
      if (!target) return null;
      return (
        <Link key={`${key}-${i}`} href={pathOf(target)} aria-label={`Open ${links[ref]?.title ?? 'it'}`}
          className="mx-0.5 inline-flex translate-y-[-1px] items-center rounded-full bg-[var(--s-fill)] px-1.5 py-0.5 align-middle text-[11.5px] font-bold text-black hover:bg-[var(--s-fill-hover)]">
          {ref.startsWith('agent') ? 'Agent' : ref.startsWith('developer') ? 'Developer' : 'See it'} ›
        </Link>
      );
    }
    return <Fragment key={`${key}-${i}`}>{p}</Fragment>;
  });
}

/** Paragraphs, bullet and numbered lists, bold, and [[ref]] links. */
function Rich({ text, links = {}, cards = [] }: { text: string; links?: AdvisorLinks; cards?: AdvisorCard[] }) {
  const blocks = text.replace(/\r/g, '').split(/\n{2,}/);
  return (
    <div className="space-y-2.5">
      {blocks.map((b, bi) => {
        const lines = b.split('\n').filter((l) => l.trim());
        if (!lines.length) return null;
        const listy = lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l));
        if (listy) {
          const ordered = /^\s*\d/.test(lines[0]);
          const Tag = ordered ? 'ol' : 'ul';
          return (
            <Tag key={bi} className={cn('space-y-1 pl-5', ordered ? 'list-decimal' : 'list-disc')}>
              {lines.map((l, li) => <li key={li}>{inline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ''), links, cards, `${bi}-${li}`)}</li>)}
            </Tag>
          );
        }
        return (
          <p key={bi}>
            {lines.map((l, li) => {
              const heading = /^#{1,4}\s+/.test(l);
              const body = inline(l.replace(/^#{1,4}\s+/, ''), links, cards, `${bi}-${li}`);
              return <Fragment key={li}>{li > 0 && <br />}{heading ? <strong className="font-bold text-black">{body}</strong> : body}</Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

const ICON = { home: Home, rental: KeyRound, agent: UserRound, developer: Building2 };

function Cards({ cards }: { cards: AdvisorCard[] }) {
  if (!cards.length) return null;
  return (
    <div className="scrollbar-hide -mx-1 mt-3 flex snap-x gap-2.5 overflow-x-auto px-1 pb-1">
      {cards.map((c) => {
        const Icon = ICON[c.kind];
        const person = c.kind === 'agent' || c.kind === 'developer';
        return (
          <Link key={c.ref} href={pathOf(c.url)} className="group w-[200px] shrink-0 snap-start overflow-hidden rounded-2xl border border-[var(--s-line)] bg-white hover:border-black/30">
            <span className={cn('relative block bg-[var(--s-fill)]', person ? 'h-[72px]' : 'h-[112px]')}>
              {c.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={c.image} alt="" loading="lazy" className={cn('h-full w-full', person ? 'object-contain p-3' : 'object-cover transition-transform duration-500 group-hover:scale-[1.04]')} />
                : <span className="flex h-full items-center justify-center text-[var(--s-faint)]"><Icon size={26} /></span>}
            </span>
            <span className="block p-3">
              <span className="flex items-center gap-1">
                <span className="truncate text-[14px] font-bold text-black">{c.title}</span>
                {c.verified && <BadgeCheck size={16} className="shrink-0 fill-[#20d5ec] text-white" aria-label="Verified" />}
              </span>
              {c.subtitle && <span className="block truncate text-[12.5px] text-[var(--s-muted)]">{c.subtitle}</span>}
              {c.price && <span className="mt-1 block truncate text-[13px] font-semibold text-black">{c.price}</span>}
            </span>
          </Link>
        );
      })}
    </div>
  );
}

// ─── Chat ────────────────────────────────────────────────────────────────────

/**
 * The e-resi Property Advisor: answers about property in Kenya and finds
 * homes, agents and developers on e-resi. Picks up the last conversation in
 * this browser.
 */
export function AdvisorChat({ about, page = false, onReady, initial, conversation, onConversation, onNew, starters, intro, compact = false, onTuck }: {
  about?: string; page?: boolean; onReady?: (ok: boolean) => void; /** A question to ask as soon as it opens. */ initial?: string;
  /** Set by a page that keeps a history: which chat to show (null for a new one). Left out, the chat picks up the last one itself. */
  conversation?: AdvisorChatRef | null;
  /** A new chat was started; its first question is the title. */
  onConversation?: (c: { id: string; secret: string }, firstMessage: string) => void;
  onNew?: () => void;
  /** Replaces the opening screen: the questions to offer, and what to show above them. */
  starters?: { label: string; ask: string; compare?: string[] }[];
  intro?: React.ReactNode;
  /** Tighter spacing for a sheet or side panel. */
  compact?: boolean;
  /** Phones: reading down or typing asks the page to tuck its bars away; scrolling up brings them back. */
  onTuck?: (tucked: boolean) => void;
}) {
  const controlled = conversation !== undefined;
  const path = usePathname() ?? '/';
  const [entries, setEntries] = useState<AdvisorEntry[]>([]);
  const [conv, setConv] = useState<{ id: string; secret: string } | null>(null);
  const [draft, setDraft] = useState('');
  const [live, setLive] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [stage, setStage] = useState<AdvisorStage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const stop = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const lastY = useRef(0);
  const touched = useRef(0);

  const convRef = useRef<{ id: string; secret: string } | null>(null);
  convRef.current = conv;
  const activeId = controlled ? (conversation?.id ?? null) : undefined;
  useEffect(() => {
    if (controlled) {
      if (conversation && convRef.current?.id === conversation.id) { setLoading(false); return; } // the chat just started here
      stop.current?.abort();
      setError(null); setLive(''); setStatus(null);
      if (!conversation) { setConv(null); setEntries([]); setLoading(false); return; }
      setLoading(true); setEntries([]);
      advisorApi.conversation(conversation.id, conversation.secret)
        .then((c) => { setConv({ id: c.id, secret: conversation.secret ?? '' }); setEntries(c.transcript); rememberConversation(conversation.secret ? { id: c.id, secret: conversation.secret } : null); })
        .catch(() => { setConv(null); setEntries([]); setError('That chat isn’t available any more.'); })
        .finally(() => setLoading(false));
      return;
    }
    const saved = savedConversation();
    if (!saved) { setLoading(false); return; }
    advisorApi.conversation(saved.id, saved.secret)
      .then((c) => { setConv(saved); setEntries(c.transcript); })
      .catch(() => rememberConversation(null))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);
  useEffect(() => { advisorApi.status().then((s) => onReady?.(s.available)).catch(() => onReady?.(false)); }, [onReady]);
  // Follow the conversation down; an empty chat stays at its top so the welcome reads first.
  useEffect(() => { if (entries.length || busy) end.current?.scrollIntoView({ block: 'end', behavior: busy ? 'auto' : 'smooth' }); }, [entries, live, status, busy]);
  useEffect(() => () => stop.current?.abort(), []);
  // A question passed in (from a teaser elsewhere): ask it once, then tidy the address.
  const asked = useRef(false);
  useEffect(() => {
    if (loading || asked.current || !initial?.trim()) return;
    asked.current = true;
    window.history.replaceState(null, '', window.location.pathname);
    void send(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, initial]);

  const send = async (text: string, compare?: string[]) => {
    const message = text.trim();
    if (!message || busy) return;
    setDraft(''); setError(null); setLive(''); setStatus(null); setStage(null); setBusy(true);
    setEntries((e) => [...e, { role: 'user', text: message, at: new Date().toISOString() }]);
    const ctl = new AbortController(); stop.current = ctl;
    let current = conv;
    let stageAt = 0;
    let answer: AdvisorEntry | null = null;
    try {
      await askAdvisor({ message, conversationId: current?.id, secret: current?.secret || undefined, page: path, // A reel stays the subject of every question; a listing only of the first.
        about: entries.length && !about?.startsWith('reel:') ? undefined : about,
        ...(about?.startsWith('reel:') && { visitorId: reelVisitorId() || undefined }),
        ...(compare?.length && { compare }) }, (e) => {
        if (e.type === 'meta') {
          const fresh = current?.id !== e.conversationId;
          current = { id: e.conversationId, secret: e.secret }; setConv(current); convRef.current = current; rememberConversation(current);
          if (fresh) onConversation?.(current, message);
        }
        else if (e.type === 'status') { setStatus(e.text); if (e.stage) { setStage(e.stage); stageAt ||= Date.now(); } }
        else if (e.type === 'text') { setStatus(null); setLive((t) => t + e.text); }
        else if (e.type === 'reset') setLive('');
        else if (e.type === 'done') {
          answer = { role: 'assistant', text: e.text, cards: e.cards, links: e.links, at: new Date().toISOString(), mode: e.mode, view: e.view };
          // A journey's best-fit areas also tune the reels feed.
          if (e.view?.kind === 'journey') saveBrief(e.view);
        } else if (e.type === 'error') {
          setLive(''); setStatus(null); setError(e.message);
          if (e.code === 'gone') { rememberConversation(null); setConv(null); }
        }
      }, ctl.signal);
      if (answer) {
        // Let the steps finish playing before the result lands.
        const wait = stageAt ? MIN_STAGE_MS - (Date.now() - stageAt) : 0;
        if (wait > 0 && !ctl.signal.aborted) { setLive(''); await new Promise((r) => setTimeout(r, wait)); }
        const done = answer;
        setLive(''); setStatus(null);
        setEntries((x) => [...x, done]);
      }
    } catch {
      if (!ctl.signal.aborted) setError('The connection dropped. Ask again.');
    } finally {
      setBusy(false); setStatus(null); setStage(null); setLive(''); stop.current = null;
      requestAnimationFrame(() => input.current?.focus());
    }
  };

  const restart = () => { if (onNew) { onNew(); return; } stop.current?.abort(); rememberConversation(null); setConv(null); setEntries([]); setError(null); setLive(''); };
  // While streaming, links aren't known yet: show names only.
  const streaming = live.replace(/\[\[[^\]]*\]?\]?/g, '').replace(/\[\[?[^\]]*$/, '');
  const empty = !entries.length && !busy;
  const last = [...entries].reverse().find((m) => m.role === 'assistant');
  // The chat takes on the advisor's colour while it plans a journey or shows one.
  const glow = (busy && !!stage) || (!busy && !!last?.view && entries[entries.length - 1] === last);
  const hrefFor = (m: AdvisorEntry) => (ref: string) => { const u = m.cards?.find((c) => c.ref === ref)?.url ?? m.links?.[ref]?.url; return u ? pathOf(u) : undefined; };

  return (
    <div className={cn('relative flex min-h-0 flex-1 flex-col', page && 'mx-auto w-full max-w-[760px]')}>
      <div aria-hidden className={cn('advisor-glow pointer-events-none absolute inset-0 -z-0', glow ? 'opacity-100' : 'opacity-0')} />
      <div className={cn('relative min-h-0 flex-1 overflow-y-auto overscroll-contain', page ? 'px-1' : compact ? 'px-4' : 'px-5')} data-lenis-prevent
        onTouchMove={() => { touched.current = Date.now(); }} onWheel={() => { touched.current = Date.now(); }}
        onScroll={onTuck ? (e) => {
          const y = e.currentTarget.scrollTop; const d = y - lastY.current;
          // Only the visitor's own scrolling moves the bars, not the chat following a new answer.
          if (Date.now() - touched.current > 700) { lastY.current = y; return; }
          if (y < 24) onTuck(false); else if (d > 10) onTuck(true); else if (d < -10) onTuck(false);
          if (Math.abs(d) > 10 || y < 24) lastY.current = y;
        } : undefined}>
        {loading ? <div className="flex justify-center pt-10"><Loader2 size={20} className="animate-spin text-[var(--s-faint)]" /></div> : empty && starters ? (
          <div className="pt-1">
            {intro}
            <div className="mt-3 flex flex-wrap gap-2">
              {starters.map((s) => (
                <button key={s.label} type="button" onClick={() => void send(s.ask, s.compare)}
                  className="cursor-pointer rounded-full border border-[var(--s-line)] bg-white px-3.5 py-2 text-left text-[13.5px] font-semibold text-black hover:border-black/30 hover:bg-[var(--s-fill)]">{s.label}</button>
              ))}
            </div>
          </div>
        ) : empty ? (
          <div className={cn(page ? 'pt-6' : 'pt-1')}>
            <AdvisorOrb size={56} />
            <p className={cn('mt-4 font-extrabold leading-[1.15] tracking-[-0.02em]', page ? 'text-[32px]' : 'text-[26px]')}>Ask anything about property in Kenya</p>
            <p className="mt-2 text-[15px] text-[var(--s-muted)]">Tell me where you work and what matters to you, and I’ll find where you should live. Or ask about buying, renting, mortgages, taxes, tours, or the right agent or developer.</p>
            <div className={cn('mt-5 grid gap-2', page && 'sm:grid-cols-2')}>
              {(page ? STARTERS : STARTERS.slice(0, 5)).map((s) => (
                <button key={s} type="button" onClick={() => void send(s)}
                  className="cursor-pointer rounded-2xl bg-[var(--s-fill)] px-4 py-3 text-left text-[14.5px] font-semibold text-black hover:bg-[var(--s-fill-hover)]">{s}</button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5 pb-4 pt-1">
            {entries.map((m, i) => (m.role === 'user' ? (
              <div key={i} className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-[20px] rounded-br-md bg-black px-4 py-2.5 text-[15px] leading-[22px] text-white">{m.text}</p></div>
            ) : (
              <div key={i} className="text-[15px] leading-[23px] text-[#2b2c31]">
                <Rich text={m.text} links={m.links} cards={m.cards} />
                {m.view && <AdvisorViewCard view={m.view} hrefOf={hrefFor(m)} />}
                {m.view?.kind !== 'listing' && m.view?.kind !== 'compare' && <Cards cards={m.cards ?? []} />}
                {m.mode === 'basic' && <p className="mt-2 text-[11.5px] text-[var(--s-faint)]">Quick answer from e-resi’s guide and listings</p>}
              </div>
            )))}
            {busy && (
              <div className="text-[15px] leading-[23px] text-[#2b2c31]">
                {streaming && !stage ? <Rich text={streaming} /> : <AdvisorThinking status={status} stage={stage} />}
                {streaming && !stage && status && <p className="mt-2 flex items-center gap-2 text-[13.5px] text-[var(--s-muted)]"><Loader2 size={14} className="animate-spin" /> {status}</p>}
              </div>
            )}
            {error && <p role="alert" className="rounded-2xl bg-[#fff1f3] px-4 py-3 text-[14px] font-semibold text-[#b3123a]">{error}</p>}
          </div>
        )}
        <div ref={end} />
      </div>

      <div className={cn('shrink-0 pt-2', page ? 'pb-[max(env(safe-area-inset-bottom),10px)] lg:pb-2' : 'border-t border-[var(--s-hair)] px-4 pb-[max(env(safe-area-inset-bottom),12px)]')}>
        <form onSubmit={(e) => { e.preventDefault(); void send(draft); }} className="flex items-end gap-2 rounded-[24px] bg-[var(--s-fill)] p-1.5 pl-4">
          <textarea ref={input} value={draft} onFocus={() => { if (onTuck && window.innerWidth < 1024) onTuck(true); }} onChange={(e) => setDraft(e.target.value.slice(0, 2000))} rows={1} placeholder="Ask about homes, areas, mortgages…" aria-label="Your question"
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(draft); } }}
            className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-[22px] outline-none placeholder:text-[var(--s-faint)]" />
          {busy
            ? <button type="button" onClick={() => stop.current?.abort()} aria-label="Stop" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black text-white"><Square size={14} className="fill-current" /></button>
            : <button type="submit" disabled={!draft.trim()} aria-label="Send" className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--s-red)] text-white disabled:cursor-default disabled:opacity-40"><ArrowUp size={20} strokeWidth={2.6} /></button>}
        </form>
        {/* On the advisor's own page the chats panel has New chat, and phones need the room: this line is for computers and the help widget. */}
        <div className={cn('mt-1.5 flex items-center justify-between gap-3 px-1', page && 'hidden lg:flex')}>
          <p className="text-[11.5px] leading-4 text-[var(--s-faint)]">{compact ? 'General information, not advice.' : 'General information, not legal or financial advice. Check important details with a professional.'}</p>
          {!!entries.length && !busy && !page && (
            <button type="button" onClick={restart} className="flex shrink-0 cursor-pointer items-center gap-1 text-[12.5px] font-bold text-[var(--s-muted)] hover:text-black"><RotateCcw size={13} /> New chat</button>
          )}
        </div>
      </div>
    </div>
  );
}
