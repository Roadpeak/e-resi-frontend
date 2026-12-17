'use client';

import Link from 'next/link';
import { cn } from '../../lib/utils';

/** The Exchange's look inside the portals: studio cards, pills and plain numbers. */
export const card = 'min-w-0 rounded-2xl bg-[var(--s-card,#fff)] p-4 sm:p-5';
export const input = 'h-11 w-full rounded-xl border border-[var(--s-line,#d8d8da)] bg-[var(--s-card,#fff)] px-3.5 text-[15px] text-[var(--s-ink,#000)] outline-none focus:border-[var(--s-ink,#000)]';
export const btn = 'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--s-red,#fe2c55)] px-4 text-[14px] font-bold text-white hover:bg-[var(--s-red-hover,#e9274d)] disabled:cursor-default disabled:opacity-50';
export const ghost = 'inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[var(--s-fill,#f2f2f2)] px-4 text-[14px] font-bold text-[var(--s-ink,#000)] hover:bg-[var(--s-fill-hover,#e9e9ea)] disabled:cursor-default disabled:opacity-50';
export const label = 'mb-1.5 block text-[13.5px] font-semibold text-[var(--s-muted,#5c5d63)]';

export const money = (n: number | null | undefined, cur = 'KES') => (n == null ? '–' : `${cur} ${Math.round(n).toLocaleString('en-KE')}`);
export const day = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '–');

const TONES: Record<string, string> = {
  ACTIVE: 'bg-[#e6f4ea] text-[#137333]', APPROVED: 'bg-[#e6f4ea] text-[#137333]', ACCEPTED: 'bg-[#e6f4ea] text-[#137333]', CREDITED: 'bg-[#e6f4ea] text-[#137333]',
  PAID: 'bg-[#e6f4ea] text-[#137333]', SOLD: 'bg-[#e6f4ea] text-[#137333]', PAYABLE: 'bg-[#e6f4ea] text-[#137333]',
  DRAFT: 'bg-[var(--s-fill,#f2f2f2)] text-[var(--s-muted,#5c5d63)]', ARCHIVED: 'bg-[var(--s-fill,#f2f2f2)] text-[var(--s-muted,#5c5d63)]', COMPLETED: 'bg-[var(--s-fill,#f2f2f2)] text-[var(--s-muted,#5c5d63)]', LOST: 'bg-[var(--s-fill,#f2f2f2)] text-[var(--s-muted,#5c5d63)]', CANCELLED: 'bg-[var(--s-fill,#f2f2f2)] text-[var(--s-muted,#5c5d63)]',
  PENDING: 'bg-[#fef7e0] text-[#8a5300]', FUNDED: 'bg-[#e8f0fe] text-[#1a56c8]', UNDER_REVIEW: 'bg-[#fef7e0] text-[#8a5300]', REQUESTED: 'bg-[#fef7e0] text-[#8a5300]',
  PAUSED: 'bg-[#fef7e0] text-[#8a5300]', DISPUTED: 'bg-[#fef7e0] text-[#8a5300]',
  REJECTED: 'bg-[#fce8e6] text-[#b3261e]', DECLINED: 'bg-[#fce8e6] text-[#b3261e]', EXHAUSTED: 'bg-[#fce8e6] text-[#b3261e]', FAILED: 'bg-[#fce8e6] text-[#b3261e]', SUSPENDED: 'bg-[#fce8e6] text-[#b3261e]', REVERSED: 'bg-[#fce8e6] text-[#b3261e]',
};
const WORDS: Record<string, string> = {
  UNDER_REVIEW: 'Being checked', EXHAUSTED: 'Budget used', FUNDED: 'Starts soon', PENDING: 'Waiting', CREDITED: 'Paid out to wallet', PAYABLE: 'Ready to withdraw', APPROVED: 'Approved', REQUESTED: 'Requested',
};
export const words = (s: string) => WORDS[s] ?? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, ' ');

export function Status({ s, className }: { s: string; className?: string }) {
  return <span className={cn('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[12px] font-bold', TONES[s] ?? 'bg-[var(--s-fill,#f2f2f2)] text-[var(--s-muted,#5c5d63)]', className)}>{words(s)}</span>;
}

export function Stat({ label: l, value, note }: { label: string; value: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className={card}>
      <p className="text-[13px] font-semibold text-[var(--s-muted,#5c5d63)]">{l}</p>
      <p className="mt-1 text-[22px] font-extrabold tabular-nums text-[var(--s-ink,#000)]">{value}</p>
      {note && <p className="mt-0.5 text-[12.5px] text-[var(--s-faint,#6f7076)]">{note}</p>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { key: T; label: string; count?: number }[] }) {
  return (
    <div role="tablist" className="scrollbar-hide -mx-1 flex gap-1 overflow-x-auto px-1">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={cn('flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14px] font-bold transition-colors', value === t.key ? 'bg-[var(--s-ink,#000)] text-white' : 'text-[var(--s-muted,#5c5d63)] hover:bg-[var(--s-fill,#f2f2f2)]')}>
          {t.label}{t.count ? <span className={cn('rounded-full px-1.5 text-[12px]', value === t.key ? 'bg-white/20' : 'bg-[var(--s-fill,#f2f2f2)]')}>{t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Head({ title, sub, back, action }: { title: string; sub?: string; back?: { href: string; label: string }; action?: React.ReactNode }) {
  return (
    <div className="mb-5">
      {back && <Link href={back.href} className="mb-2 inline-block text-[14px] font-semibold text-[var(--s-muted,#5c5d63)] hover:text-[var(--s-ink,#000)]">‹ {back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[24px] font-extrabold leading-8 text-[var(--s-ink,#000)]">{title}</h1>
          {sub && <p className="mt-0.5 max-w-2xl text-[14.5px] text-[var(--s-muted,#5c5d63)]">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

export function Empty({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className={cn(card, 'py-10 text-center')}>
      <p className="text-[16px] font-bold text-[var(--s-ink,#000)]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-[14px] text-[var(--s-muted,#5c5d63)]">{body}</p>
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Errors from the API, in plain words. */
export const errorOf = (e: unknown, fallback = 'That didn’t work. Try again.') => (e && typeof e === 'object' && 'message' in e ? String((e as { message: string }).message) : fallback);
