'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

/** Filters in one sheet: from the bottom on phones, centred on a computer. */
export function FilterSheet({ onClose, onClear, canClear, onApply, canApply, applyLabel, children }: {
  onClose: () => void; onClear: () => void; canClear: boolean; onApply: () => void; canApply: boolean; applyLabel: string; children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    return () => { document.body.style.overflow = overflow; back?.focus?.({ preventScroll: true }); };
  }, []);

  return createPortal(
    <div className="social fixed inset-0 z-[80] flex items-end justify-center !bg-transparent lg:items-center" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/50" />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="filters-title"
        className="relative flex max-h-[90dvh] w-full flex-col rounded-t-3xl bg-white outline-none lg:max-h-[min(760px,88dvh)] lg:max-w-[560px] lg:rounded-3xl">
        <header className="flex items-center justify-between px-5 pb-3 pt-5 lg:px-7">
          <h2 id="filters-title" className="text-[20px]">Filters</h2>
          <button type="button" onClick={onClose} aria-label="Close filters" className="-mr-2 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full hover:bg-[var(--s-fill)]"><X size={22} /></button>
        </header>
        <div data-lenis-prevent className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-5 pb-7 lg:px-7">{children}</div>
        <footer className="flex items-center gap-3 border-t border-[var(--s-hair)] px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-4 lg:px-7">
          <button type="button" onClick={onClear} disabled={!canClear} className="h-12 cursor-pointer rounded-full px-4 text-[15.5px] font-bold hover:bg-[var(--s-fill)] disabled:cursor-default disabled:opacity-35">Clear all</button>
          <button type="button" onClick={onApply} disabled={!canApply}
            className="h-12 flex-1 cursor-pointer rounded-full bg-[var(--s-red)] text-[16px] font-bold text-white hover:bg-[var(--s-red-hover)] disabled:cursor-default disabled:bg-[var(--s-fill)] disabled:text-[var(--s-muted)]">
            <span aria-live="polite">{applyLabel}</span>
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}

export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <section><h3 className="mb-3 text-[16px] font-bold">{title}</h3><div className="flex flex-wrap gap-2">{children}</div></section>;
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cn('flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-colors', on ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]')}>{children}</button>
  );
}

/** A price in shillings, with the commas put in as it is typed. */
export function MoneyField({ label, value, onChange, digits = 9 }: { label: string; value?: number; onChange: (v?: number) => void; digits?: number }) {
  return (
    <label className="min-w-0 flex-1 text-[13.5px] font-medium text-[var(--s-muted)]">{label}
      <span className="mt-1.5 flex h-12 items-center gap-2 rounded-xl border-2 border-transparent bg-[var(--s-fill)] px-3.5 focus-within:border-black focus-within:bg-white">
        <span className="text-[14px]">KES</span>
        <input inputMode="numeric" placeholder="Any" value={value?.toLocaleString('en-KE') ?? ''}
          onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, digits); onChange(d ? Number(d) : undefined); }}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-bold tabular-nums text-black !shadow-none !outline-none !ring-0 placeholder:font-normal placeholder:text-[var(--s-faint)]" />
      </span>
    </label>
  );
}
