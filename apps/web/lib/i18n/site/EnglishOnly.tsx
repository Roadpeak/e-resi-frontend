'use client';

import { useSyncExternalStore } from 'react';
import { readSiteLanguage } from './languages';

const none = () => () => {};

/**
 * Text that stays in English whatever language is chosen: the legal pages and
 * the guides. Readers of another language are told so, in their language.
 */
export function EnglishOnly({ children, className }: { children: React.ReactNode; className?: string }) {
  const lang = useSyncExternalStore(none, readSiteLanguage, () => 'en' as const);
  return (
    <div className={className}>
      {lang !== 'en' && (
        <p className="mb-6 rounded-2xl bg-[#f4f4f5] px-4 py-3 text-[15px] text-[#3f3f46]">This page is available in English only. The English version applies.</p>
      )}
      <div translate="no" lang="en" dir="ltr">{children}</div>
    </div>
  );
}
