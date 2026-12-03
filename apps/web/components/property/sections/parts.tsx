'use client';

import { useEffect, useRef, useState } from 'react';
import type { SectionCopy } from '../../../lib/branding/theme';
import { cn } from '../../../lib/utils';
import { skinVars, type Skin } from './skins';

export type Words = keyof Skin['words'];
const LABELS: Record<Words, string> = { tours: 'Tours', location: 'Location', amenities: 'Amenities', climate: 'Climate', booking: 'Viewings' };
const NUMBERS: Record<Words, string> = { tours: '01', location: '02', amenities: '03', climate: '04', booking: '05' };

/** A section across the whole page, in its template's colours. */
export function Band({ skin, children, className, flush }: { skin: Skin; children: React.ReactNode; className?: string; /** No room above or below. */ flush?: boolean }) {
  return <div style={skinVars(skin)} className={cn('relative', !flush && 'py-16 sm:py-24', className)}>{children}</div>;
}

export function Inner({ skin, children, className }: { skin: Skin; children: React.ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full px-5 sm:px-10', className)} style={{ maxWidth: skin.width + 80 }}>{children}</div>;
}

export function Title({ skin, text, className }: { skin: Skin; text: string; className?: string }) {
  const h = skin.heading;
  const words = text.split(' ');
  const cut = Math.max(1, Math.ceil(words.length / 2));
  return (
    <h2 className={cn(h.size, h.upper && 'uppercase', 'text-balance', className)} style={{ color: 'var(--i)', fontFamily: 'var(--tpl-font-heading, var(--brand-font-heading))', fontWeight: h.weight, letterSpacing: h.tracking, lineHeight: h.leading }}>
      {h.italicTail && words.length > 1 ? <>{words.slice(0, cut).join(' ')} <em>{words.slice(cut).join(' ')}</em></> : text}
    </h2>
  );
}

export function Label({ skin, of }: { skin: Skin; of: Words }) {
  const t = LABELS[of];
  if (skin.label === 'none') return null;
  if (skin.label === 'pill') return <p className="mb-4 inline-flex h-8 items-center rounded-full border border-[var(--l)] px-3.5 text-[13.5px] text-[var(--m)]">{t}</p>;
  if (skin.label === 'dot') return <p className="mb-4 flex items-center gap-2 text-[14px] text-[var(--m)]"><span className="h-1.5 w-1.5 rounded-full bg-[var(--a)]" />{t}</p>;
  if (skin.label === 'star') return <p className="mb-3 flex items-center gap-2 text-[14px] text-[var(--m)]"><span aria-hidden className="text-[var(--a)]">✳</span>{t}</p>;
  if (skin.label === 'number') return <p className="mb-5 flex items-center gap-3 text-[14px] text-[var(--m)]"><span className="tabular-nums">{NUMBERS[of]}</span><span className="h-px w-10 bg-[var(--l)]" />{t}</p>;
  return <p className="mb-3 text-[12.5px] font-medium uppercase tracking-[0.14em] text-[var(--k)]">{t}</p>;
}

/** A section's heading: the template's words, or the developer's own. */
export function Head({ skin, of, copy, className, center, children }: { skin: Skin; of: Words; copy?: SectionCopy; className?: string; center?: boolean; children?: React.ReactNode }) {
  const mid = center ?? skin.heading.center;
  return (
    <div className={cn('mb-9 sm:mb-12', mid && 'mx-auto max-w-3xl text-center [&>p]:justify-center', className)}>
      <Label skin={skin} of={of} />
      <Title skin={skin} text={copy?.heading?.trim() || skin.words[of]} />
      {(copy?.body || children) && <div className={cn('mt-4 max-w-[58ch] text-[17px] leading-relaxed text-[var(--m)]', mid && 'mx-auto')}>{copy?.body || children}</div>}
      {copy?.ctaLabel && copy?.ctaHref && (
        <a href={copy.ctaHref} {...(/^https?:/i.test(copy.ctaHref) ? { target: '_blank', rel: 'noreferrer noopener' } : {})} className={cn(button, 'mt-6')}>{copy.ctaLabel}</a>
      )}
    </div>
  );
}

export const button = 'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--b)] bg-[var(--a)] px-6 text-[16px] font-medium text-[var(--ao)] transition-opacity hover:opacity-85 disabled:opacity-50';
export const quiet = 'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-[var(--b)] border border-[var(--l)] px-5 text-[15.5px] font-medium text-[var(--i)] transition-colors hover:border-[var(--i)]';

/** True once the element has come near the screen; nothing heavy starts before. */
export function useNear<T extends HTMLElement>(margin = '300px') {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, near] as const;
}
