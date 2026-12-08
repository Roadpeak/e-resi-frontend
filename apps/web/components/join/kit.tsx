'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import type { SupportCategory } from '../../lib/api/support';
import type { JoinHome, JoinPerson } from '../../lib/api/fetch-join';
import { homeLabelFor, homePathFor } from '../../lib/auth/role-home';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { PosterAvatar } from '../social/actions';
import { greyPill, redPill } from './styles';
import { STEP_VH, useScrollSteps, useWide } from './scroll-steps';

/**
 * What e-resi's "join us" and company pages are made from. They are browsed,
 * not read: one thing at a time, shown on a phone, with a line under it.
 */

/** The page's one big line. */
export function Title({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h1 className={cn('text-[40px] font-extrabold tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-[52px] xl:text-[64px]', className)} style={{ lineHeight: 1.04, textWrap: 'balance' }}>{children}</h1>;
}

export function Block({ title, line, children, className, id }: { title?: string; line?: string; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={cn('mt-20 scroll-mt-24 lg:mt-28', className)}>
      {title && <h2 className="text-[28px] font-extrabold tracking-[-0.02em] lg:text-[38px]" style={{ lineHeight: 1.12, textWrap: 'balance' }}>{title}</h2>}
      {line && <p className="mt-2 max-w-[56ch] text-[16.5px] leading-6 text-[var(--s-muted)] lg:text-[18px]">{line}</p>}
      <div className={cn((title || line) && 'mt-7 lg:mt-9')}>{children}</div>
    </section>
  );
}

/** Sign up, or straight to their own pages for someone who already has. */
export function JoinButton({ role, label, className }: { role: 'agent' | 'developer' | 'investor'; label: string; className?: string }) {
  const { isAuthenticated, user } = useAuthStore();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const mine = ready && isAuthenticated && user && user.role === role.toUpperCase();
  return (
    <Link href={mine ? homePathFor(user.role) : `/register?role=${role}`} className={cn(redPill, className)}>
      {mine ? homeLabelFor(user.role) : label} <ArrowRight size={19} strokeWidth={2.6} aria-hidden />
    </Link>
  );
}

/** Opens the help window on a new message. */
export function AskButton({ label = 'Chat to us', category, className }: { label?: string; category?: SupportCategory; className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('eresi:help', { detail: category }))} className={cn(greyPill, className)}>
      <MessageCircle size={20} strokeWidth={2.4} aria-hidden /> {label}
    </button>
  );
}

/** A phone with something on it. The label says what a person would see. */
export function Phone({ label, dark = false, className, children }: { label: string; dark?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={label} className={cn('relative mx-auto aspect-[9/18.6] w-[276px] shrink-0 rounded-[46px] bg-black p-[9px] shadow-[0_18px_50px_rgba(0,0,0,0.2)]', className)}>
      <div className={cn('relative flex h-full select-none flex-col overflow-hidden rounded-[37px]', dark ? 'bg-black text-white' : 'bg-white text-black')}>
        <span className="absolute left-1/2 top-2 z-20 h-[22px] w-[78px] -translate-x-1/2 rounded-full bg-black" />
        {children}
      </div>
    </div>
  );
}

export interface Scene { key: string; title: string; line: string; tint: string; screen: React.ReactNode }

/**
 * What you get, one screen at a time. Computers get a list to point at beside
 * a phone; phones get cards to swipe.
 */
export function Scenes({ items }: { items: Scene[] }) {
  // Computers: scrolling moves through the list while it stays pinned, like Apple's feature pages.
  const wide = useWide();
  const scroll = useScrollSteps(items.length, wide);
  const at = scroll.at;
  const on = items[at];
  return (
    <>
      <div ref={scroll.ref} className="relative hidden lg:block" style={{ height: `${items.length * STEP_VH + 60}vh` }}>
      <div className="sticky top-[max(88px,calc(50vh-330px))] grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-center gap-12 xl:gap-20">
        <ul>
          {items.map((s, i) => (
            <li key={s.key}>
              <button type="button" onClick={() => scroll.goTo(i)} aria-pressed={i === at}
                className="block w-full cursor-pointer py-3 text-left">
                <span className={cn('block text-[30px] font-extrabold leading-9 tracking-[-0.02em] transition-colors xl:text-[34px] xl:leading-10', i === at ? 'text-black' : 'text-[#a3a4a9]')}>{s.title}</span>
                <span className={cn('grid transition-[grid-template-rows,opacity] duration-300', i === at ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                  <span className="overflow-hidden"><span className="block max-w-[40ch] pt-1 text-[17px] leading-6 text-[var(--s-muted)]">{s.line}</span></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex h-[640px] items-center justify-center overflow-hidden rounded-[40px] transition-colors duration-300" style={{ background: on.tint }}>
          <div key={on.key} className="join-in">{on.screen}</div>
        </div>
      </div>
      </div>

      <Rail label="What you get" className="lg:hidden">
        {items.map((s) => (
          <article key={s.key} className="h-[520px] w-[290px] shrink-0 snap-start overflow-hidden rounded-[32px] px-6 pt-6" style={{ background: s.tint }}>
            <h3 className="text-[24px] font-extrabold leading-7 tracking-[-0.02em]">{s.title}</h3>
            <p className="mb-6 mt-1.5 min-h-[66px] text-[15.5px] leading-[22px]">{s.line}</p>
            <div className="-mx-4 flex justify-center">{s.screen}</div>
          </article>
        ))}
      </Rail>
    </>
  );
}

/** Cards to swipe sideways. Computers get arrows when there is more. */
export function Rail({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ left: false, right: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const look = () => setMore({ left: el.scrollLeft > 8, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
    look();
    el.addEventListener('scroll', look, { passive: true });
    const ro = new ResizeObserver(look);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', look); ro.disconnect(); };
  }, []);
  const go = (d: 1 | -1) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  const arrow = 'absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white text-black shadow-[0_3px_14px_rgba(0,0,0,0.2)] lg:flex';
  return (
    <div className={cn('relative', className)}>
      <div ref={ref} role="group" aria-label={label} className="scrollbar-hide -mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:gap-5 lg:px-0">{children}</div>
      {more.left && <button type="button" aria-label="Back" onClick={() => go(-1)} className={cn(arrow, '-left-5')}><ChevronLeft size={22} /></button>}
      {more.right && <button type="button" aria-label="More" onClick={() => go(1)} className={cn(arrow, '-right-5')}><ChevronRight size={22} /></button>}
    </div>
  );
}

/** Real people already here, as a row of round pictures. */
export function Faces({ people, size = 92 }: { people: JoinPerson[]; size?: number }) {
  if (!people.length) return null;
  return (
    <Rail label="Already on e-resi">
      {people.map((p) => (
        <Link key={p.href} href={p.href} className="group w-[104px] shrink-0 snap-start text-center lg:w-[124px]">
          <span className="mx-auto block w-fit rounded-full border-[3px] border-[var(--s-red)] p-[3px] transition-transform group-hover:scale-[1.04]"><PosterAvatar name={p.name} imageUrl={p.image} size={size} /></span>
          <span className="mt-2 line-clamp-2 text-[14px] font-bold leading-[18px] [overflow-wrap:anywhere]">{p.name}</span>
        </Link>
      ))}
    </Rail>
  );
}

/** Small round pictures, overlapping, beside a line of text. */
export function FaceStack({ people, children }: { people: JoinPerson[]; children: React.ReactNode }) {
  if (people.length < 3) return null;
  return (
    <p className="flex items-center gap-3 text-[15px] leading-5 text-[var(--s-muted)]">
      <span className="flex shrink-0 -space-x-2.5">{people.slice(0, 4).map((p) => <span key={p.href} className="rounded-full ring-2 ring-white"><PosterAvatar name={p.name} imageUrl={p.image} size={36} /></span>)}</span>
      <span>{children}</span>
    </p>
  );
}

export function Homes({ homes, label }: { homes: JoinHome[]; label: string }) {
  return (
    <Rail label={label}>
      {homes.map((h) => (
        <Link key={h.href} href={h.href} className="group w-[220px] shrink-0 snap-start lg:w-[256px]">
          <span className="relative block aspect-[3/4] overflow-hidden rounded-3xl bg-[var(--s-fill)]">
            <Image src={h.image} alt="" fill sizes="256px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          </span>
          <span className="mt-3 block truncate text-[16px] font-bold leading-5">{h.name}</span>
          <span className="block truncate text-[14.5px] leading-5 text-[var(--s-muted)]">{[h.area, h.price && `from ${h.price}`].filter(Boolean).join(' · ')}</span>
        </Link>
      ))}
    </Rail>
  );
}

/** Questions as a chat: tap one and the answer comes back. */
export function Questions({ items, title = 'Ask away' }: { items: [string, string][]; title?: string }) {
  const id = useId();
  const [open, setOpen] = useState<Set<string>>(() => new Set([items[0]?.[0]]));
  const toggle = (q: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(q)) n.add(q); return n; });
  return (
    <section className="mt-20 lg:mt-28">
      <div className="mx-auto max-w-[680px]">
        {title && <h2 className="text-center text-[28px] font-extrabold leading-9 tracking-[-0.02em] lg:text-[38px] lg:leading-[44px]">{title}</h2>}
        <ul className="mt-8 space-y-3">
          {items.map(([q, a], i) => {
            const on = open.has(q);
            return (
              <li key={q}>
                <button type="button" onClick={() => toggle(q)} aria-expanded={on} aria-controls={`${id}${i}`}
                  className={cn('ml-auto block w-fit max-w-[88%] cursor-pointer rounded-[24px] rounded-br-lg border-2 px-5 py-3 text-left text-[16px] font-bold leading-[22px] transition-colors', on ? 'border-black bg-black text-white' : 'border-[var(--s-line)] bg-white hover:border-black')}>{q}</button>
                <div id={`${id}${i}`} hidden={!on} className="join-in mt-3 w-fit max-w-[88%] rounded-[24px] rounded-bl-lg bg-[var(--s-fill)] px-5 py-3 text-[16px] leading-[23px]">{a}</div>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex justify-center"><AskButton label="Ask something else" /></div>
      </div>
    </section>
  );
}

/** The whole list, for people who want it, folded away for everyone else. */
export function Everything({ groups }: { groups: { title: string; items: string[] }[] }) {
  return (
    <details className="group mt-16 rounded-[32px] bg-[var(--s-fill)] lg:mt-20">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-[18px] font-bold lg:px-9 lg:py-6 lg:text-[20px] [&::-webkit-details-marker]:hidden">
        See everything you get <ChevronDown size={24} strokeWidth={2.4} aria-hidden className="shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid gap-x-8 gap-y-9 px-6 pb-8 pt-2 sm:grid-cols-2 lg:grid-cols-4 lg:px-9 lg:pb-10">
        {groups.map((g) => (
          <div key={g.title}>
            <h3 className="text-[16.5px] font-bold">{g.title}</h3>
            <ul className="mt-2.5 space-y-2 text-[15px] leading-5 text-[var(--s-text)]">
              {g.items.map((t) => <li key={t} className="flex gap-2"><Check size={17} strokeWidth={2.8} className="mt-px shrink-0" aria-hidden />{t}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

/** The last thing on the page: one line and one button. */
export function Bye({ title, tint = '#fbeb4f', children }: { title: string; tint?: string; children: React.ReactNode }) {
  return (
    <section className="mb-6 mt-20 rounded-[36px] px-6 py-14 text-center lg:mt-28 lg:py-20" style={{ background: tint }}>
      <h2 className="mx-auto max-w-[18ch] text-[32px] font-extrabold tracking-[-0.03em] [overflow-wrap:anywhere] lg:text-[48px]" style={{ lineHeight: 1.08, textWrap: 'balance' }}>{title}</h2>
      <div className="mt-7 flex flex-wrap justify-center gap-3">{children}</div>
    </section>
  );
}

/** A bright card: somewhere to go, something to tap, or just good to know. */
export function Tile({ href, onClick, tint, title, line, icon }: { href?: string; onClick?: () => void; tint: string; title: string; line?: string; icon: React.ReactNode }) {
  const cls = cn('flex min-h-[168px] w-full flex-col items-start rounded-[28px] p-5 text-left lg:min-h-[220px] lg:p-6', (href || onClick) && 'cursor-pointer transition-transform hover:-translate-y-1');
  const body = (
    <>
      <span aria-hidden className="[&>svg]:h-8 [&>svg]:w-8 lg:[&>svg]:h-9 lg:[&>svg]:w-9">{icon}</span>
      <span className="mt-auto block pt-6 text-[19px] font-extrabold leading-6 tracking-[-0.01em] lg:text-[23px] lg:leading-7">{title}</span>
      {line && <span className="mt-1 block text-[15px] leading-5 lg:text-[16px] lg:leading-[22px]">{line}</span>}
    </>
  );
  if (href) return <Link href={href} className={cls} style={{ background: tint }}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls} style={{ background: tint }}>{body}</button>;
  return <div className={cls} style={{ background: tint }}>{body}</div>;
}
