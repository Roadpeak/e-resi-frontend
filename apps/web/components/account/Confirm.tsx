'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';

/** Asks before something that cannot be taken back. */
export function Confirm({ title, body, yes, no = 'Keep it', busy, error, onYes, onNo }: { title: string; body: string; yes: string; no?: string; busy?: boolean; error?: string; onYes: () => void; onNo: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => before?.focus?.();
  }, []);
  return createPortal(
    <div className="social fixed inset-0 z-[80] flex items-end justify-center !bg-transparent sm:items-center" onKeyDown={(e) => { if (e.key === 'Escape') onNo(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onNo} className="absolute inset-0 cursor-default bg-black/50" />
      <div ref={box} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-body"
        className="relative w-full rounded-t-3xl bg-white px-6 pb-[max(env(safe-area-inset-bottom),24px)] pt-7 text-center outline-none sm:max-w-[400px] sm:rounded-3xl">
        <h2 id="confirm-title" className="text-[21px] leading-7">{title}</h2>
        <p id="confirm-body" className="mx-auto mt-2 max-w-[34ch] text-[15.5px] text-[var(--s-muted)]">{body}</p>
        {error && <p role="alert" className="mt-3 text-[14.5px] font-semibold text-[var(--s-red-text)]">{error}</p>}
        <div className="mt-6 grid gap-2">
          <button type="button" onClick={onYes} disabled={busy} className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-red)] text-[16px] font-bold text-white hover:bg-[var(--s-red-hover)] disabled:opacity-60">{busy && <Loader2 size={18} className="animate-spin" aria-hidden />}{yes}</button>
          <button type="button" onClick={onNo} className="h-12 cursor-pointer rounded-full bg-[var(--s-fill)] text-[16px] font-bold hover:bg-[var(--s-fill-hover)]">{no}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
