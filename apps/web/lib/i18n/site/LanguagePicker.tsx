'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, Globe } from 'lucide-react';
import { PICKABLE, chooseSiteLanguage, readSiteLanguage } from './languages';
import { cn } from '../../utils';

const none = () => () => {};

/** A globe that opens the list of languages. Its own names are never translated. */
export function LanguagePicker({ tone = 'light', label = false, up = false, className }: {
  tone?: 'light' | 'dark'; /** Show the language's name beside the globe. */ label?: boolean; /** Open above, for footers. */ up?: boolean; className?: string;
}) {
  const current = useSyncExternalStore(none, readSiteLanguage, () => 'en' as const);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
  }, [open]);
  const name = PICKABLE.find((l) => l.code === current)?.name ?? 'English';
  // Nothing to choose until a language is ready.
  if (PICKABLE.length < 2) return null;
  return (
    <div ref={box} translate="no" className={cn('relative notranslate', className)}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Language: ${name}`}
        className={cn('flex h-10 items-center gap-1.5 rounded-full px-2.5 text-[14.5px] font-semibold transition-colors',
          tone === 'dark' ? 'text-stone/60 hover:text-chalk' : 'text-[var(--s-muted,#555)] hover:bg-black/5 hover:text-black')}>
        <Globe size={20} aria-hidden />{label && <span>{name}</span>}
      </button>
      {open && (
        <ul role="listbox" aria-label="Language"
          className={cn('absolute z-50 max-h-[70vh] w-48 overflow-y-auto rounded-2xl border border-black/10 bg-white py-2 text-black shadow-xl', up ? 'bottom-12' : 'top-12', 'end-0')}>
          {PICKABLE.map((l) => (
            <li key={l.code}>
              <button type="button" role="option" aria-selected={l.code === current} dir={'rtl' in l ? 'rtl' : 'ltr'}
                onClick={() => { setOpen(false); if (l.code !== current) chooseSiteLanguage(l.code); }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-[15px] hover:bg-black/5">
                {l.name}{l.code === current && <Check size={17} aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
