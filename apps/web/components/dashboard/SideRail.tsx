'use client';

import 'material-symbols/rounded.css';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MaterialIcon } from './MaterialIcon';
import { CreateButton, type CreateItem } from './CreateMenu';
import { MobileNav } from './MobileNav';
import { cn } from '../../lib/utils';
import { tr } from '../../lib/i18n';

export interface SideRailItem { label: string; href: string; icon: string; group?: string }

function RailItem({
  label, href, icon, active, badge, expanded,
}: {
  label: string; href: string; icon: string; active?: boolean; badge?: number; expanded?: boolean;
}) {
  // Fixed-position tooltip: the list scrolls on short viewports, and an
  // absolute label would be clipped. Only for the collapsed rail; expanded
  // rows carry their own label.
  const [tipY, setTipY] = useState<number | null>(null);
  const showBadge = !!badge && badge > 0;

  return (
    <Link
      href={href}
      aria-label={tr(label)}
      aria-current={active ? 'page' : undefined}
      onMouseEnter={(e) => {
        if (expanded) return;
        const r = e.currentTarget.getBoundingClientRect();
        setTipY(r.top + r.height / 2);
      }}
      onMouseLeave={() => setTipY(null)}
      className={cn(
        'group relative flex shrink-0 items-center rounded-xl text-[var(--s-ink)] transition-colors',
        expanded
          ? 'h-10 w-full gap-3 px-3'
          // Many items do not fit a laptop-height rail at 40px; step down on short screens.
          : 'h-10 w-10 justify-center [@media(max-height:880px)]:h-9',
        active ? 'bg-[var(--s-fill)]' : 'hover:bg-[var(--s-tile)]',
      )}
    >
      <MaterialIcon name={icon} size={22} fill={active} weight={active ? 500 : 400} className={active ? 'text-[var(--s-red)]' : ''} />
      {expanded && <span className={cn('min-w-0 flex-1 truncate text-[14.5px]', active ? 'font-bold' : 'font-medium')}>{tr(label)}</span>}
      {showBadge && (expanded ? (
        <span className="ml-auto rounded-full bg-[var(--s-red)] px-1.5 text-[11px] font-bold leading-[18px] text-white">{badge! > 99 ? '99+' : badge}</span>
      ) : (
        <span className="absolute right-0.5 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[var(--s-red)] px-0.5 text-[8px] font-bold text-white">
          {badge! > 9 ? '9+' : badge}
        </span>
      ))}
      {tipY !== null && !expanded && (
        <span
          className="pointer-events-none fixed left-14 z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[var(--s-ink)] px-2.5 py-1.5 text-[13px] font-semibold text-[var(--s-card)]"
          style={{ top: tipY }}
        >
          {tr(label)}
        </span>
      )}
    </Link>
  );
}

/**
 * The developer dashboard's and the agent portal's side menu.
 *
 * A white panel with the red create button on top. Open with labels on wide
 * screens and icons only on narrower ones, until someone chooses; the choice
 * is remembered per portal. A small heading starts each group. A fade and arrow at either end show when there is
 * more of the list to scroll to.
 */
export function SideRail({
  items, bottom, badges, home, storageKey, label, tabs, create,
}: {
  items: SideRailItem[];
  bottom: SideRailItem[];
  badges: Record<string, number | undefined>;
  /** The portal's index route: matched exactly, never as a prefix. */
  home: string;
  storageKey: string;
  label: string;
  /** The phone menu's pages beside Home, best first. */
  tabs: string[];
  create: CreateItem[];
}) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ up: false, down: false });

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* private mode */ }
    setExpanded(saved ? saved === '1' : window.matchMedia('(min-width: 1280px)').matches);
  }, [storageKey]);
  const toggle = () => setExpanded((v) => {
    try { localStorage.setItem(storageKey, v ? '0' : '1'); } catch { /* private mode */ }
    return !v;
  });

  const measure = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setMore({ up: el.scrollTop > 4, down: el.scrollTop + el.clientHeight < el.scrollHeight - 4 });
  }, []);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure, expanded, items.length]);
  const nudge = (dir: 1 | -1) => listRef.current?.scrollBy({ top: dir * 220, behavior: 'smooth' });

  // The most specific match wins, so a sub-page lights its own entry only.
  const activeHref = items
    .filter((i) => (i.href === home ? pathname === home : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <>
      <MobileNav items={items} bottom={bottom} badges={badges} home={home} tabs={tabs} create={create} />
      <nav
        aria-label={tr(label)}
        className={cn(
          'sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 flex-col justify-between gap-2 rounded-tr-2xl bg-[var(--s-card)] py-3 transition-[width] duration-200 ease-out md:flex',
          expanded ? 'w-60 items-stretch px-3' : 'w-16 items-center',
        )}
      >
        <CreateButton items={create} expanded={expanded} />


        <div className="relative flex min-h-0 flex-1 flex-col">
          {/* Scrolls when the viewport is shorter than the list; scrollbar hidden, as Google does. */}
          <div
            ref={listRef}
            onScroll={measure}
            className={cn('flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', expanded ? 'items-stretch' : 'items-center')}
          >
            {items.map((item, i) => (
              <Fragment key={item.href}>
                {expanded && item.group && item.group !== items[i - 1]?.group && (
                  <div className="px-3 pb-1 pt-4 text-[13px] font-medium text-[var(--s-faint)]">
                    {tr(item.group)}
                  </div>
                )}
                <RailItem {...item} expanded={expanded} active={item.href === activeHref} badge={badges[item.href]} />
              </Fragment>
            ))}
          </div>

          {/* More-to-scroll hints: a fade over the edge and an arrow that scrolls. */}
          {more.up && (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex h-10 justify-center bg-gradient-to-b from-[var(--s-card)] to-transparent">
              <button type="button" aria-label={tr('Scroll menu up')} onClick={() => nudge(-1)}
                className="pointer-events-auto flex h-6 w-6 items-center justify-center rounded-full bg-[var(--s-card)] text-[var(--s-muted)] shadow-[0_1px_4px_rgba(0,0,0,0.22)] hover:text-[var(--s-ink)]">
                <MaterialIcon name="keyboard_arrow_up" size={18} />
              </button>
            </div>
          )}
          {more.down && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex h-12 items-end justify-center bg-gradient-to-t from-[var(--s-card)] to-transparent pb-0.5">
              <button type="button" aria-label={tr('Scroll menu down — more items')} onClick={() => nudge(1)}
                className="pointer-events-auto flex h-6 w-6 animate-bounce items-center justify-center rounded-full bg-white text-[#5f6368] shadow-[0_1px_3px_rgba(60,64,67,0.3)] [animation-iteration-count:2] hover:text-[#202124]">
                <MaterialIcon name="keyboard_arrow_down" size={18} />
              </button>
            </div>
          )}
        </div>

        <div className={cn('flex shrink-0 flex-col gap-1 border-t border-[var(--s-hair)] pt-2', expanded ? 'items-stretch' : 'items-center')}>
          {bottom.map((item) => (
            <RailItem key={item.href} {...item} expanded={expanded} active={pathname === item.href} badge={badges[item.href]} />
          ))}
          <button
            type="button"
            onClick={toggle}
            aria-label={expanded ? tr('Collapse menu') : tr('Expand menu')}
            aria-expanded={expanded}
            title={expanded ? undefined : tr('Expand menu')}
            className={cn('flex h-10 shrink-0 cursor-pointer items-center rounded-xl text-[var(--s-muted)] transition-colors hover:bg-[var(--s-tile)]', expanded ? 'w-full gap-3 px-3 text-[14.5px] font-medium' : 'w-10 justify-center')}
          >
            <MaterialIcon name={expanded ? 'left_panel_close' : 'left_panel_open'} size={22} />
            {expanded && tr('Collapse menu')}
          </button>
        </div>
      </nav>
    </>
  );
}
