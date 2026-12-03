'use client';

import 'material-symbols/rounded.css';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { CreateList, type CreateItem } from './CreateMenu';
import { MaterialIcon } from './MaterialIcon';
import { cn } from '../../lib/utils';
import { tr, trIn } from '../../lib/i18n';

export interface MobileNavItem { label: string; href: string; icon: string; group?: string }

function Badge({ n, className }: { n?: number; className?: string }) {
  if (!n || n < 1) return null;
  return (
    <span className={cn('absolute flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[var(--s-red)] px-1 text-[10.5px] font-bold leading-none text-white ring-2 ring-[var(--s-card)]', className)}>
      {n > 99 ? '99+' : n}
    </span>
  );
}

/**
 * Phone navigation for both portals, laid out like a social app: home, the
 * two inboxes people live in, a create button in the middle, and a menu
 * sheet that holds every page in the side menu's groups.
 */
export function MobileNav({
  items, bottom = [], badges = {}, home, tabs, create,
}: {
  items: MobileNavItem[];
  bottom?: MobileNavItem[];
  badges?: Record<string, number | undefined>;
  /** The overview path, matched exactly. */
  home: string;
  /** Pages wanted beside Home, best first. Ones a staff login can't open are passed over. */
  tabs: string[];
  create: CreateItem[];
}) {
  const pathname = usePathname();
  const [sheet, setSheet] = useState<'menu' | 'create' | null>(null);
  useEffect(() => setSheet(null), [pathname]);
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(null); };
    document.addEventListener('keydown', esc);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', esc); };
  }, [sheet]);

  const all = [...items, ...bottom];
  // The most specific match wins, as in the side menu.
  const activeHref = all
    .filter((i) => (i.href === home || i.href === '/' ? pathname === i.href : pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const homeItem = items.find((i) => i.href === home);
  const wanted = [...tabs.map((h) => items.find((i) => i.href === h)), ...items]
    .filter((i): i is MobileNavItem => !!i && i.href !== home);
  const side = [...new Map(wanted.map((i) => [i.href, i])).values()].slice(0, 2);
  const shown = new Set([home, ...side.map((i) => i.href)]);
  const menuBadge = all.filter((i) => !shown.has(i.href)).reduce((n, i) => n + (badges[i.href] ?? 0), 0);
  const groups = [...new Set(items.filter((i) => i.href !== home).map((i) => i.group ?? ''))];

  const tabCls = 'relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5';
  const tabInner = (icon: string, label: string, active: boolean, badge?: number) => (
    <>
      <span className={cn('relative', active ? 'text-[var(--s-ink)]' : 'text-[var(--s-faint)]')}>
        <MaterialIcon name={icon} size={26} fill={active} weight={active ? 600 : 400} className="block" />
        <Badge n={badge} className="-right-2.5 -top-1" />
      </span>
      <span className={cn('max-w-full truncate px-0.5 text-[11px] leading-[14px]', active ? 'font-bold text-[var(--s-ink)]' : 'font-medium text-[var(--s-faint)]')}>{label}</span>
    </>
  );
  const link = (item: MobileNavItem, label = tr(item.label)) => {
    const active = activeHref === item.href && !sheet;
    return <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={tabCls}>{tabInner(item.icon, label, active, badges[item.href])}</Link>;
  };

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-[42] border-t border-[var(--s-hair)] bg-[var(--s-card)] pb-[env(safe-area-inset-bottom)] md:hidden" aria-label={tr('Pages')}>
        <div className="mx-auto flex h-14 max-w-lg items-stretch px-1">
          {homeItem && link({ ...homeItem, icon: 'home' }, trIn('nav', 'Home'))}
          {side[0] && link(side[0])}
          {create.length > 0 && (
            <button type="button" onClick={() => setSheet((s) => (s === 'create' ? null : 'create'))} aria-expanded={sheet === 'create'} aria-label={tr('Create')} className={tabCls}>
              <span className="flex h-9 w-12 items-center justify-center rounded-xl bg-[var(--s-red)] text-white">
                <MaterialIcon name="add" size={26} weight={600} className={cn('transition-transform duration-200', sheet === 'create' && 'rotate-45')} />
              </span>
            </button>
          )}
          {side[1] && link(side[1])}
          <button type="button" onClick={() => setSheet((s) => (s === 'menu' ? null : 'menu'))} aria-expanded={sheet === 'menu'} className={tabCls}>
            {tabInner(sheet === 'menu' ? 'close' : 'menu', tr('Menu'), sheet === 'menu' || (!sheet && !!activeHref && !shown.has(activeHref)), menuBadge)}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {sheet && (
          <motion.div
            key={sheet} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[41] bg-black/45 md:hidden" onClick={() => setSheet(null)}
          >
            <motion.div
              role="dialog" aria-modal="true" aria-label={sheet === 'menu' ? tr('All pages') : tr('Create')}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 420, damping: 40 }}
              onClick={(e) => e.stopPropagation()} data-lenis-prevent
              className="studio-type absolute inset-x-0 bottom-0 max-h-[86dvh] overflow-y-auto overscroll-contain rounded-t-2xl bg-[var(--s-card)] px-4 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-2.5"
            >
              <span aria-hidden className="mx-auto mb-3 block h-1 w-9 rounded-full bg-[var(--s-line)]" />
              {sheet === 'create' ? (
                <>
                  <h2 className="px-2.5 pb-1 text-[17px] font-bold">{tr('Create')}</h2>
                  <CreateList items={create} onPick={() => setSheet(null)} />
                </>
              ) : (
                [...groups.map((g) => ({ title: g, rows: items.filter((i) => i.href !== home && (i.group ?? '') === g) })), { title: tr('Help and settings'), rows: bottom }]
                  .filter((s) => s.rows.length)
                  .map((s) => (
                    <section key={s.title} className="mb-5 last:mb-0">
                      {s.title && <h2 className="mb-2.5 text-[15px] font-bold">{tr(s.title)}</h2>}
                      <ul className="grid grid-cols-4 gap-x-2 gap-y-3">
                        {s.rows.map((item) => {
                          const active = activeHref === item.href;
                          return (
                            <li key={item.href}>
                              <Link href={item.href} onClick={() => setSheet(null)} aria-current={active ? 'page' : undefined} className="block text-center">
                                <span className={cn('relative flex h-[52px] items-center justify-center rounded-xl border', active ? 'border-[var(--s-ink)] bg-[var(--s-ink)] text-[var(--s-card)]' : 'border-[var(--s-hair)] bg-[var(--s-tile)] active:bg-[var(--s-fill)]')}>
                                  <MaterialIcon name={item.icon} size={24} fill={active} />
                                  <Badge n={badges[item.href]} className="-right-1 -top-1.5" />
                                </span>
                                <span className={cn('mt-1.5 block text-[12px] leading-[15px]', active ? 'font-bold' : 'text-[var(--s-text)]')}>{tr(item.label)}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
