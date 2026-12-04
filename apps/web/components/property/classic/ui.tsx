'use client';

import type { SectionCopy } from '../../../lib/branding/theme';
import { cn } from '../../../lib/utils';

/** The page's one width, the same as the sections every template shares. */
export const wrap = 'mx-auto w-full max-w-[1440px] px-5 sm:px-10';
export const solid = 'inline-flex h-[52px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[var(--brand)] px-7 text-[16px] font-semibold text-[var(--brand-on)] transition-opacity hover:opacity-85';
export const outline = 'inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#dcdcd9] bg-white px-5 text-[15px] font-medium text-[#141414] transition-colors hover:border-[#141414]';
export const heading = { fontFamily: 'var(--brand-font-heading)' } as const;

export const toBooking = () => document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

export function Heading({ text, copy, children }: { text: string; copy?: SectionCopy; /** Buttons on the right. */ children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 sm:mb-10">
      <div>
        <h2 className="text-balance text-[32px] font-semibold leading-[1.08] tracking-[-0.025em] text-[#141414] sm:text-[44px]" style={heading}>{copy?.heading?.trim() || text}</h2>
        {copy?.body?.trim() && <p className="mt-4 max-w-[58ch] whitespace-pre-line text-[17px] leading-relaxed text-[#63635f]">{copy.body.trim()}</p>}
        {copy?.ctaLabel && copy.ctaHref && <a href={copy.ctaHref} {...(/^https?:/i.test(copy.ctaHref) ? { target: '_blank', rel: 'noreferrer noopener' } : {})} className={cn(outline, 'mt-5')}>{copy.ctaLabel}</a>}
      </div>
      {children}
    </div>
  );
}

export const chip = (on: boolean) => cn('h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full px-5 text-[15px] font-medium transition-colors', on ? 'bg-[#141414] text-white' : 'bg-[#f3f3f1] text-[#141414] hover:bg-[#e9e9e6]');
