'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { MaterialIcon } from '../dashboard/MaterialIcon';

/** Building blocks of the admin console, in the studio look (tokens from studio.css). */

export const card = 'min-w-0 rounded-2xl bg-[var(--s-card)] p-4 sm:p-5';

export function PageHead({ title, sub, back, children }: { title: string; sub?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <header className="mb-5 pt-3">
      {back && (
        <Link href={back.href} className="mb-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--s-muted)] hover:text-[var(--s-ink)]">
          <ArrowLeft size={16} strokeWidth={2.4} /> {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-bold leading-8 text-[var(--s-ink)] [overflow-wrap:anywhere]">{title}</h1>
          {sub && <div className="mt-0.5 text-[14.5px] text-[var(--s-muted)]">{sub}</div>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}

export function Card({ title, href, action, className, children }: { title?: string; href?: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn(card, className)}>
      {title && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {href ? (
            <Link href={href} className="flex items-center gap-1 text-[17px] font-bold text-[var(--s-ink)] hover:underline">{title}<ChevronRight size={18} strokeWidth={2.4} /></Link>
          ) : <h2 className="text-[17px] font-bold text-[var(--s-ink)]">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, icon, href, hot, note }: { label: string; value: React.ReactNode; icon?: string; href?: string; hot?: boolean; note?: string }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="truncate text-[13.5px] font-medium text-[var(--s-muted)]">{label}</span>
        {icon && <MaterialIcon name={icon} size={20} className={hot ? 'text-[var(--s-red)]' : 'text-[var(--s-faint)]'} fill={hot} />}
      </span>
      <span className="mt-1 block text-[26px] font-bold leading-8 tabular-nums text-[var(--s-ink)]">{value}</span>
      {note && <span className="mt-0.5 block truncate text-[12.5px] text-[var(--s-faint)]">{note}</span>}
    </>
  );
  const cls = cn(card, 'block', hot && 'ring-2 ring-[var(--s-red)]', href && 'transition-colors hover:bg-[var(--s-tile)]');
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

const TONE: Record<string, string> = {
  good: 'bg-[#dff5e1] text-[#11632b]',
  warn: 'bg-[#fff1c2] text-[#7a5300]',
  bad: 'bg-[#ffe1e6] text-[#b3123a]',
  info: 'bg-[#dcefff] text-[#0b4f8a]',
  quiet: 'bg-[var(--s-fill)] text-[var(--s-muted)]',
};
const STATUS_TONE: Record<string, keyof typeof TONE> = {
  ACTIVE: 'good', APPROVED: 'good', VERIFIED: 'good', PAID: 'good', CONFIRMED: 'good', COMPLETED: 'good', REPLIED: 'good', AVAILABLE: 'good', SUCCESS: 'good', SUCCEEDED: 'good', PUBLISHED: 'good', RESOLVED: 'good', LIVE: 'good',
  PENDING: 'warn', PENDING_REVIEW: 'warn', DRAFT: 'warn', NEW: 'info', OPEN: 'info', ISSUED: 'warn', RESERVED: 'warn', OFF_PLAN: 'info', NOT_SUBMITTED: 'quiet', PARTIALLY_AVAILABLE: 'warn', PROCESSING: 'warn',
  REJECTED: 'bad', SUSPENDED: 'bad', FAILED: 'bad', CANCELLED: 'bad', OVERDUE: 'bad', REMOVED: 'bad', TERMINATED: 'bad', EXPIRED: 'bad',
  SOLD: 'quiet', SOLD_OUT: 'quiet', CLOSED: 'quiet', READ: 'quiet', ARCHIVED: 'quiet', HIDDEN: 'quiet', FULLY_LET: 'quiet', WAIVED: 'quiet', REFUNDED: 'quiet',
};

/** A status word in a soft colour that says how it is going. */
export function Chip({ status, tone, children }: { status?: string; tone?: keyof typeof TONE; children?: React.ReactNode }) {
  const t = tone ?? (status ? STATUS_TONE[status] : undefined) ?? 'quiet';
  return <span className={cn('inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold', TONE[t])}>{children ?? words(status ?? '')}</span>;
}

export const words = (s: string) => (s ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ') : '');
export const fullName = (u?: { firstName?: string | null; lastName?: string | null; email?: string | null } | null) =>
  (u ? `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.email || '' : '');
export const money = (n: number | null | undefined, c = 'KES') => (n == null ? '–' : `${c} ${Math.round(n).toLocaleString('en-KE')}`);
export const day = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');

/** "5 min ago", "3 days ago", then the date. */
export function ago(iso?: string | null) {
  if (!iso) return 'never';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) { const d = Math.floor(s / 86400); return `${d} day${d === 1 ? '' : 's'} ago`; }
  return day(iso);
}

export function Avatar({ name, src, size = 40, square = false }: { name: string; src?: string | null; size?: number; square?: boolean }) {
  return (
    <span style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      className={cn('flex shrink-0 items-center justify-center overflow-hidden bg-[var(--s-fill)] font-bold text-[var(--s-ink)]', square ? 'rounded-xl' : 'rounded-full')}>
      {/* eslint-disable-next-line @next/next/no-img-element -- uploaded host */}
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : (name.trim().charAt(0).toUpperCase() || '·')}
    </span>
  );
}

/** One line in a list: picture, two lines of text, something on the right. Whole row opens `href`. */
export function Row({ href, lead, title, sub, end }: { href?: string; lead?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; end?: React.ReactNode }) {
  const inner = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold text-[var(--s-ink)]">{title}</span>
        {sub && <span className="block truncate text-[13.5px] text-[var(--s-muted)]">{sub}</span>}
      </span>
      {end && <span className="flex shrink-0 items-center gap-2 text-[13px] text-[var(--s-faint)]">{end}</span>}
    </>
  );
  const cls = 'flex min-h-[52px] items-center gap-3 rounded-xl px-2 py-2 -mx-2';
  return href ? <Link href={href} className={cn(cls, 'transition-colors hover:bg-[var(--s-tile)]')}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-[var(--s-hair)]">
      {items.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 text-[14px]">
          <dt className="shrink-0 text-[var(--s-muted)]">{k}</dt>
          <dd className="min-w-0 text-right font-medium text-[var(--s-ink)] [overflow-wrap:anywhere]">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-[14px] text-[var(--s-faint)]">{children}</p>;
}

export function Loading() {
  return <div className="flex h-48 items-center justify-center"><MaterialIcon name="progress_activity" size={28} className="animate-spin text-[var(--s-faint)]" /></div>;
}

export const btn = 'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-[14px] font-semibold transition-colors disabled:opacity-50';
export const btnQuiet = cn(btn, 'bg-[var(--s-card)] text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]');
export const btnInCard = cn(btn, 'bg-[var(--s-fill)] text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]');
export const btnRed = cn(btn, 'bg-[var(--s-red)] text-white hover:bg-[var(--s-red-hover)]');
export const btnDanger = cn(btn, 'bg-[var(--s-fill)] text-[var(--s-red-text)] hover:bg-[#ffe1e6]');

/** Tabs along the top of a page. */
export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string; count?: number }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div role="tablist" className="mb-4 flex gap-1 overflow-x-auto border-b border-[var(--s-line)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={t.key === value} onClick={() => onChange(t.key)}
          className={cn('-mb-px flex h-11 shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-3 text-[15px] font-semibold transition-colors',
            t.key === value ? 'border-[var(--s-ink)] text-[var(--s-ink)]' : 'border-transparent text-[var(--s-faint)] hover:text-[var(--s-ink)]')}>
          {t.label}{t.count != null && <span className="text-[13px] font-medium text-[var(--s-faint)]">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** A filter that a link can set: /admin/properties?status=DRAFT. Read once, when the page opens. */
export function useFromUrl(key: string, set: (v: string) => void) {
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get(key);
    if (v !== null) set(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Checked by e-resi: a blue tick, like on the public pages. */
export function Verified({ size = 17, label = 'Verified' }: { size?: number; label?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={label} className="inline-block shrink-0 align-[-3px]">
      <title>{label}</title>
      <path fill="#20a7f4" d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3L2.6 15.8l1-3.1-1-3.1 2.6-1.9 1-3 3.2.1z" />
      <path fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M7.8 12.3l2.8 2.8 5.6-5.8" />
    </svg>
  );
}

/** Where a business stands with its checks: a tick once approved, otherwise a word. */
export function KybMark({ status, size }: { status?: string | null; size?: number }) {
  if (status === 'APPROVED') return <Verified size={size} />;
  if (status === 'PENDING') return <Chip tone="warn">To check</Chip>;
  if (status === 'REJECTED') return <Chip tone="bad">Rejected</Chip>;
  return <Chip tone="quiet">Not sent</Chip>;
}

/** A search box for the top of a list. */
export function SearchBox({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={cn('dash-search flex h-10 min-w-[220px] items-center gap-2.5 rounded-full bg-[var(--s-card)] px-4', className)}>
      <MaterialIcon name="search" size={19} className="text-[var(--s-faint)]" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent text-[15px] text-[var(--s-ink)] outline-none placeholder:text-[var(--s-faint)]" />
    </label>
  );
}

/** A short message at the top of a page after something is done. */
export function Note({ note }: { note: { ok: boolean; text: string } | null }) {
  if (!note) return null;
  return <p role="status" className={cn('mb-4 rounded-xl px-4 py-3 text-[14px] font-semibold', note.ok ? 'bg-[#dff5e1] text-[#11632b]' : 'bg-[#ffe1e6] text-[#b3123a]')}>{note.text}</p>;
}

/** A dialog over the page. */
export function Modal({ open, title, onClose, children, wide = false }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-6" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}
        className={cn('max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-[var(--s-card)] p-5 shadow-2xl sm:rounded-3xl sm:p-6', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-[19px] font-bold text-[var(--s-ink)]">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-1 -mt-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-[var(--s-fill)]"><MaterialIcon name="close" size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** A plain table in a card: header row, then rows that can each open a page. */
export function Table<T>({ cols, rows, rowKey, href, onRow, empty = 'Nothing here.' }: {
  cols: { label: string; cell: (r: T) => React.ReactNode; className?: string; hideSm?: boolean }[];
  rows: T[]; rowKey: (r: T) => string; href?: (r: T) => string | undefined; onRow?: (r: T) => void; empty?: string;
}) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="-mx-4 overflow-x-auto sm:-mx-5">
      <table className="w-full text-left text-[14px] md:min-w-[560px]">
        <thead><tr className="border-b border-[var(--s-hair)] text-[12.5px] text-[var(--s-faint)]">
          {cols.map((c) => <th key={c.label} className={cn('px-4 py-2.5 font-semibold first:pl-4 sm:first:pl-5 last:pr-4 sm:last:pr-5', c.hideSm && 'max-md:hidden', c.className)}>{c.label}</th>)}
        </tr></thead>
        <tbody className="divide-y divide-[var(--s-hair)]">
          {rows.map((r) => {
            const link = href?.(r);
            return (
              <tr key={rowKey(r)} onClick={link ? undefined : onRow ? () => onRow(r) : undefined}
                className={cn('align-middle', link && 'relative', (link || onRow) && 'cursor-pointer transition-colors hover:bg-[var(--s-tile)]')}>
                {cols.map((c, i) => (
                  <td key={c.label} className={cn('px-4 py-3 first:pl-4 sm:first:pl-5 last:pr-4 sm:last:pr-5', c.hideSm && 'max-md:hidden', c.className)}>
                    {link && i === 0 ? <Link href={link} className="block after:absolute after:inset-0 ">{c.cell(r)}</Link> : c.cell(r)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** A "more" button with a short list of actions. */
export function MoreMenu({ items, label = 'More actions' }: { items: ({ label: string; icon?: string; onClick?: () => void; href?: string; danger?: boolean } | false | null | undefined)[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const list = items.filter(Boolean) as { label: string; icon?: string; onClick?: () => void; href?: string; danger?: boolean }[];
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-[var(--s-fill)] text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]">
        <MaterialIcon name="more_horiz" size={20} />
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-30 min-w-[200px] rounded-xl bg-[var(--s-card)] p-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.18)]">
          {list.map((i) => {
            const cls = cn('flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] font-medium hover:bg-[var(--s-fill)]', i.danger ? 'text-[var(--s-red-text)]' : 'text-[var(--s-ink)]');
            const body = <>{i.icon && <MaterialIcon name={i.icon} size={18} />}{i.label}</>;
            return i.href ? <Link key={i.label} href={i.href} className={cls} onClick={() => setOpen(false)}>{body}</Link>
              : <button key={i.label} type="button" className={cls} onClick={() => { setOpen(false); i.onClick?.(); }}>{body}</button>;
          })}
        </div>
      )}
    </div>
  );
}
