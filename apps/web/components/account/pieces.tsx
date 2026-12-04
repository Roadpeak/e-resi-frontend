'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Building2, type LucideIcon } from 'lucide-react';
import type { Property, RentListing } from '../../lib/types';
import { cn } from '../../lib/utils';
import { formatRent } from '../rent/rent-filter';
import { salePrice } from '../sale/sale-filter';

export const primary = 'inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-red)] px-6 text-[15.5px] font-bold text-white transition-colors hover:bg-[var(--s-red-hover)] disabled:cursor-default disabled:opacity-50';
export const plain = 'inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-fill)] px-6 text-[15.5px] font-bold text-black transition-colors hover:bg-[var(--s-fill-hover)] disabled:cursor-default disabled:opacity-50';
/** The same two, inside a card. */
export const smallPrimary = primary.replace('h-12', 'h-10').replace('px-6', 'px-4').replace('text-[15.5px]', 'text-[14.5px]');
export const smallPlain = plain.replace('h-12', 'h-10').replace('px-6', 'px-4').replace('text-[15.5px]', 'text-[14.5px]');
export const card = 'rounded-3xl border border-[var(--s-hair)] bg-white';
export const input = 'h-12 w-full rounded-xl border-2 border-transparent bg-[var(--s-fill)] px-4 text-[16px] font-medium text-black outline-none placeholder:font-normal placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white disabled:text-[var(--s-muted)]';

export function PageTitle({ title, note, action }: { title: string; note?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 lg:mb-8">
      <div className="min-w-0">
        <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[36px] lg:leading-[42px]">{title}</h1>
        {note && <p className="mt-1 max-w-[60ch] text-[15.5px] text-[var(--s-muted)]">{note}</p>}
      </div>
      {action}
    </header>
  );
}

export function Chips<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; label: string }) {
  return (
    <div role="group" aria-label={label} className="mb-6 flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
          className={cn('flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14.5px] font-bold transition-colors', o.value === value ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]')}>
          {o.label}{!!o.count && <span className="tabular-nums">{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

/** Where something stands. The word says it; the colour only helps. */
export function Tag({ tone, children }: { tone: 'good' | 'wait' | 'off'; children: React.ReactNode }) {
  return <span className={cn('inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[13px] font-bold text-black', tone === 'good' ? 'bg-[#c9ecb4]' : tone === 'wait' ? 'bg-[#fdec4f]' : 'bg-[#e9e9ea]')}>{children}</span>;
}

export function Waiting({ rows = 2 }: { rows?: number }) {
  return <div role="status" aria-label="Loading" className="animate-pulse space-y-4">{Array.from({ length: rows }, (_, i) => <div key={i} className="h-40 rounded-3xl bg-[var(--s-fill)]" />)}</div>;
}

export function Problem({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="rounded-3xl bg-[var(--s-fill)] px-6 py-12 text-center">
      <p className="text-[19px] font-bold">This did not load</p>
      <p className="mb-5 mt-1 text-[15.5px] text-[var(--s-muted)]">Check your connection and try again.</p>
      <button type="button" onClick={onRetry} className="h-11 cursor-pointer rounded-full bg-black px-6 text-[15px] font-bold text-white">Try again</button>
    </div>
  );
}

export function Nothing({ icon: Icon, title, body, children }: { icon: LucideIcon; title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-14 text-center">
      <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--s-fill)]"><Icon size={34} aria-hidden /></span>
      <p className="text-[20px] font-bold">{title}</p>
      <p className="mt-1 max-w-[40ch] text-[15.5px] text-[var(--s-muted)]">{body}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function Photo({ src, sizes, className }: { src?: string | null; sizes: string; className?: string }) {
  return (
    <span className={cn('relative block overflow-hidden bg-[var(--s-fill)]', className)}>
      {src ? <Image src={src} alt="" fill sizes={sizes} className="object-cover" /> : <span className="flex h-full items-center justify-center text-[var(--s-faint)]"><Building2 size={30} strokeWidth={1.5} aria-hidden /></span>}
    </span>
  );
}

export interface Tile { key: string; href: string; image?: string | null; price: string; note?: string; name: string; where: string }

export const saleTile = (p: Property): Tile => ({
  key: p.id, href: `/${p.slug}`, image: p.heroImageUrl, name: p.name, where: p.address.neighborhood || p.address.city,
  price: p.priceFrom ? `From ${salePrice(p.priceFrom, p.currency)}` : 'Price on request',
});
export const rentTile = (l: RentListing): Tile => ({
  key: l.id, href: `/rent/${l.slug}`, image: l.heroImageUrl, name: l.name, where: l.address.neighborhood || l.address.city,
  price: l.priceFrom ? formatRent(l.priceFrom, l.currency) : 'Rent on request', note: l.priceFrom ? 'a month' : undefined,
});

/** A row of homes: swiped on phones, four across on computers. */
export function HomesRow({ title, more, tiles }: { title: string; more: string; tiles: Tile[] }) {
  if (!tiles.length) return null;
  return (
    <section className="mt-10 lg:mt-12">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-[21px] leading-7 lg:text-[24px]">{title}</h2>
        <Link href={more} className="shrink-0 py-1 text-[15px] font-bold underline-offset-4 hover:underline">See all</Link>
      </div>
      <ul className="scrollbar-hide -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0">
        {tiles.slice(0, 4).map((t) => (
          <li key={t.key} className="w-[44vw] max-w-[220px] shrink-0 snap-start lg:w-auto lg:max-w-none">
            <Link href={t.href} className="group block">
              <Photo src={t.image} sizes="(max-width: 1024px) 220px, 280px" className="aspect-[4/5] rounded-2xl" />
              <span className="mt-2.5 block text-[16px] font-bold leading-[21px]">{t.price}{t.note && <span className="text-[13.5px] font-normal text-[var(--s-muted)]"> {t.note}</span>}</span>
              <span className="mt-0.5 block truncate text-[14.5px] font-semibold">{t.name}</span>
              <span className="block truncate text-[13.5px] text-[var(--s-muted)]">{t.where}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
