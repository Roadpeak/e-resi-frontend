'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Building2, Check, Eye, ListChecks, type LucideIcon } from 'lucide-react';
import { compactCount, reelPoster, type Reel } from '../../lib/api/reels';
import { currentLanguage, tr } from '../../lib/i18n';
import { cdnImage } from '../../lib/media/cdn';
import { cn } from '../../lib/utils';
import { StudioHeading, StudioMore, StudioPills, studioCard } from './studio';

/** Cards the agent and developer overviews share. Callers pass text already translated. */

export interface Step { done: boolean; label: string; hint: string; href: string }
export interface Tool { label: string; href: string; icon: LucideIcon; page: string; badge?: number; badgeLabel?: string; external?: boolean }

/** The next thing to set up, with the full list a tap away. */
export function SetUpCard({ steps, className }: { steps: Step[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done)!;
  return (
    <section className={cn(studioCard, '!p-2', className)} aria-label={tr('Getting set up')}>
      <div className="flex items-center gap-3">
        <span className="flex h-[68px] w-[68px] shrink-0 flex-col items-center justify-center rounded-xl bg-black text-white">
          <ListChecks size={24} aria-hidden />
          <span className="mt-1 text-[13px] font-bold tabular-nums">{done}/{steps.length}<span className="sr-only"> {tr('steps done')}</span></span>
        </span>
        <div className="min-w-0 flex-1 pr-2">
          <p className="text-[15px] leading-5">{next.label}{currentLanguage() === 'zh' ? '。' : '. '}{next.hint}</p>
          <p className="mt-1.5 flex gap-5 text-[15px] font-semibold">
            <Link href={next.href} className="text-[var(--s-red-text)]">{tr('Continue')}</Link>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer text-[var(--s-muted)]">{open ? tr('Hide steps') : tr('All steps')}</button>
          </p>
        </div>
      </div>
      {open && (
        <ul className="mt-2 border-t border-[var(--s-hair)] px-2 pt-2">
          {steps.map((s) => (
            <li key={s.label}>
              {s.done ? (
                <span className="flex items-center gap-3 py-2 text-[14.5px] text-[var(--s-faint)]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--s-ink)] text-[var(--s-card)]"><Check size={12} strokeWidth={3} aria-hidden /></span>
                  {s.label}<span className="sr-only"> ({tr('done')})</span>
                </span>
              ) : (
                <Link href={s.href} className="flex items-center gap-3 py-2 text-[14.5px] font-medium">
                  <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--s-line)]" />{s.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A bright card with one action. Its colours are the same in dark mode. */
export function PromoCard({ tint, icon: Icon, title, text, href, action }: { tint: string; icon: LucideIcon; title: string; text: string; href: string; action: string }) {
  return (
    <div className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-3.5" style={{ background: tint, color: '#000' }}>
      <Icon size={150} strokeWidth={2.5} aria-hidden className="pointer-events-none absolute -bottom-5 -right-9 opacity-[0.06]" />
      <Icon size={22} strokeWidth={2.4} aria-hidden />
      <h3 className="mt-2 text-[16px] font-bold leading-5">{title}</h3>
      <p className="mb-4 mt-1.5 text-[13.5px] leading-[17px]">{text}</p>
      <Link href={href} className="relative mt-auto flex h-8 items-center justify-center rounded-full px-2 text-[14.5px] font-semibold transition-opacity hover:opacity-85" style={{ background: '#fff' }}>{action}</Link>
    </div>
  );
}

const STRIP_ITEM = 'w-[107px] shrink-0 snap-start sm:w-[132px]';

/** A row of pictures that scrolls sideways and runs off the card's edge. */
export function Strip({ children }: { children: React.ReactNode }) {
  return <ul className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-5 sm:scroll-px-5 sm:px-5 [&::-webkit-scrollbar]:hidden">{children}</ul>;
}

export function Thumb({ src, children }: { src: string | null; children?: React.ReactNode }) {
  return (
    <span className="relative block aspect-[3/4] overflow-hidden rounded-lg bg-[var(--s-fill)]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : <span className="flex h-full items-center justify-center text-[var(--s-faint)]"><Building2 size={26} aria-hidden /></span>}
      {children}
    </span>
  );
}

export function Count({ icon: Icon, value, label }: { icon: LucideIcon; value: number; label: string }) {
  return (
    <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-6 text-[13.5px] font-semibold text-white">
      <Icon size={15} strokeWidth={2.4} aria-hidden />{compactCount(value)}<span className="sr-only"> {label}</span>
    </span>
  );
}

export interface ListingTab {
  key: string; label: string; total?: number; href: string; page: string; all: string; empty: string;
  rows: { id: string; href: string; image?: string | null; name: string; price: string; tag?: string; views?: number }[];
}

export function ListingsCard({ title, tabs, className }: { title: string; tabs: ListingTab[]; className?: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  // Open on the first kind they actually have.
  const tab = tabs.find((t) => t.key === picked) ?? tabs.find((t) => t.rows.length) ?? tabs[0];
  if (!tab) return null;
  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title={title} href={tab.href} />
      <div className="mt-3">
        <StudioPills label={tr('Kind of listing')} value={tab.key} onChange={setPicked} options={tabs.map((t) => ({ key: t.key, label: t.total ? `${t.label} ${t.total}` : t.label }))} />
      </div>
      {tab.rows.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-[var(--s-muted)]">{tab.total === undefined ? tr('Loading…') : tab.empty}</p>
      ) : (
        <Strip>
          {tab.rows.map((r) => (
            <li key={r.id} className={STRIP_ITEM}>
              <Link href={r.href} className="block">
                <Thumb src={r.image ? cdnImage(r.image, 132, 176) : null}>
                  {r.tag && <span className="absolute left-1.5 top-1.5 max-w-[calc(100%-12px)] truncate rounded-md bg-black/60 px-1.5 py-0.5 text-[11.5px] font-medium capitalize text-white">{r.tag}</span>}
                  {r.views !== undefined && <Count icon={Eye} label={tr('views')} value={r.views} />}
                </Thumb>
                <span className="mt-2 line-clamp-2 text-[14px] leading-[18px] text-[var(--s-text)]">{r.name}</span>
                <span className="mt-0.5 block truncate text-[12.5px] text-[var(--s-faint)]">{r.price}</span>
              </Link>
            </li>
          ))}
        </Strip>
      )}
      <StudioMore href={tab.href}>{tab.all}</StudioMore>
    </section>
  );
}

/** Icon tiles with their name underneath. */
export function ToolTiles({ tiles }: { tiles: Tool[] }) {
  if (!tiles.length) return null;
  return (
    <ul className="mt-3 grid grid-cols-4 gap-2">
      {tiles.map(({ label, href, icon: Icon, badge, badgeLabel }) => (
        <li key={href}>
          <Link href={href} className="group block text-center">
            <span className="relative flex h-12 items-center justify-center rounded-xl border border-[var(--s-hair)] bg-[var(--s-tile)] transition-colors group-hover:bg-[var(--s-fill)]">
              <Icon size={22} strokeWidth={2} aria-hidden />
              {!!badge && <span className="absolute right-1.5 top-1 text-[11.5px] font-semibold tabular-nums text-[var(--s-faint)]">{badge}<span className="sr-only"> {badgeLabel}</span></span>}
            </span>
            <span className="mt-1.5 block text-[12.5px] leading-4 text-[var(--s-text)]">{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Outlined two-across shortcuts. */
export function ToolGrid({ tools }: { tools: Tool[] }) {
  return (
    <ul className="mt-3 grid grid-cols-2 gap-2">
      {tools.map(({ label, href, icon: Icon, badge, badgeLabel, external }) => {
        const cls = 'flex h-[58px] items-center gap-2.5 rounded-xl border border-[var(--s-line)] px-3 text-[14.5px] font-semibold transition-colors hover:bg-[var(--s-tile)]';
        const inner = (
          <>
            <Icon size={20} strokeWidth={2} className="shrink-0" aria-hidden />
            <span className="line-clamp-2 min-w-0 leading-[18px]">{label}</span>
            {!!badge && <span className="ml-auto shrink-0 rounded-full bg-[var(--s-red)] px-1.5 text-[11.5px] font-bold leading-[18px] text-white">{badge > 99 ? '99+' : badge}<span className="sr-only"> {badgeLabel}</span></span>}
          </>
        );
        return (
          <li key={href} className="min-w-0">
            {external ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>}
          </li>
        );
      })}
    </ul>
  );
}

/** Live reels, most watched first. */
export function ReelsCard({ reels, href, className }: { reels: Reel[]; href: string; className?: string }) {
  const sum = (k: 'viewCount' | 'likeCount' | 'commentCount') => compactCount(reels.reduce((n, r) => n + r[k], 0));
  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title={tr('Your reels')} href={href} />
      <p className="mt-1 text-[14px] text-[var(--s-muted)]">
        {tr('{views} views · {likes} likes · {comments} comments', { views: sum('viewCount'), likes: sum('likeCount'), comments: sum('commentCount') })}
      </p>
      <Strip>
        {[...reels].sort((a, b) => b.viewCount - a.viewCount).slice(0, 10).map((r, i) => {
          const poster = reelPoster(r);
          return (
            <li key={r.id} className={STRIP_ITEM}>
              <a href={`/reels?start=${r.id}`} target="_blank" rel="noreferrer" className="block">
                <Thumb src={poster ? cdnImage(poster, 132, 176) : null}>
                  {i < 3 && r.viewCount > 0 && (
                    <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md text-[12px] font-bold text-black" style={{ background: ['#f7d774', '#dfe2e6', '#eebf8c'][i] }}>{i + 1}</span>
                  )}
                  <Count icon={Eye} label={tr('views')} value={r.viewCount} />
                </Thumb>
                <span className="mt-2 line-clamp-2 text-[14px] leading-[18px] text-[var(--s-text)]">{r.caption || tr('Untitled reel')}</span>
              </a>
            </li>
          );
        })}
      </Strip>
      <StudioMore href={href}>{tr('Manage reels')}</StudioMore>
    </section>
  );
}

/** A picture-sized icon, a line of text and one link: something that needs doing. */
export function NoticeCard({ icon: Icon, text, href, action, className }: { icon: LucideIcon; text: string; href: string; action: string; className?: string }) {
  return (
    <section className={cn(studioCard, 'flex items-center gap-3 !p-2', className)}>
      <span className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-xl bg-black text-white"><Icon size={30} aria-hidden /></span>
      <div className="min-w-0 pr-2">
        <p className="text-[15px] leading-5">{text}</p>
        <Link href={href} className="mt-1.5 inline-block text-[15px] font-semibold text-[var(--s-red-text)]">{action}</Link>
      </div>
    </section>
  );
}

/** A person in a list: their initial, or the day for a viewing. */
export function PersonRow({ name, detail, href, date, status, statusHot, when, children }: {
  name: string; detail: string; href: string;
  /** Month and day, shown instead of the initial. */
  date?: { month: string; day: string };
  status?: string; statusHot?: boolean; when?: string; children?: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        {date ? (
          <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--s-fill)]">
            <span className="text-[11px] font-medium leading-3 text-[var(--s-muted)]">{date.month}</span>
            <span className="text-[17px] font-bold leading-5">{date.day}</span>
          </span>
        ) : (
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--s-fill)] text-[16px] font-bold">{name.charAt(0).toUpperCase()}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold leading-5">{name}</span>
          <span className="block truncate text-[13px] text-[var(--s-faint)]">{detail}</span>
        </span>
        {(status || when) && (
          <span className="shrink-0 text-right">
            {status && <span className={cn('block text-[13px] font-semibold', statusHot ? 'text-[var(--s-red-text)]' : 'text-[var(--s-muted)]')}>{status}</span>}
            {when && <span className="block text-[12.5px] text-[var(--s-faint)]">{when}</span>}
          </span>
        )}
      </Link>
      {children}
    </li>
  );
}
