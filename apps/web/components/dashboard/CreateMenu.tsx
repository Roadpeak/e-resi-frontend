'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MaterialIcon } from './MaterialIcon';
import { tr } from '../../lib/i18n';
import { cn } from '../../lib/utils';

/** Something that can be started from anywhere: the red button's choices. */
export interface CreateItem { label: string; desc: string; href: string; icon: string }

export function CreateList({ items, onPick }: { items: CreateItem[]; onPick: () => void }) {
  return (
    <ul>
      {items.map((i) => (
        <li key={i.href}>
          <Link href={i.href} onClick={onPick} className="flex items-center gap-3.5 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-[var(--s-tile)] active:bg-[var(--s-fill)]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--s-fill)] text-[var(--s-ink)]"><MaterialIcon name={i.icon} size={23} /></span>
            <span className="min-w-0">
              <span className="block text-[15px] font-semibold leading-5 text-[var(--s-ink)]">{tr(i.label)}</span>
              <span className="block text-[13px] leading-[18px] text-[var(--s-faint)]">{tr(i.desc)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The red button at the top of the side menu. */
export function CreateButton({ items, expanded }: { items: CreateItem[]; expanded: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  if (!items.length) return null;
  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={tr('Create')}
        className={cn(
          'flex cursor-pointer items-center justify-center gap-2 bg-[var(--s-red)] text-white transition-colors hover:bg-[var(--s-red-hover)]',
          expanded ? 'h-11 w-full rounded-xl text-[15px] font-semibold' : 'h-10 w-10 rounded-xl',
        )}
      >
        <MaterialIcon name="add" size={22} weight={600} />
        {expanded && tr('Create')}
      </button>
      {open && (
        <div className={cn('absolute z-50 w-[300px] rounded-2xl bg-[var(--s-card)] p-2 shadow-[0_8px_32px_rgba(0,0,0,0.16)]', expanded ? 'left-0 top-[52px]' : 'left-14 top-0')}>
          <CreateList items={items} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
