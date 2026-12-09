'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { AdvisorChat } from './AdvisorChat';

/** The Property Advisor on a page of its own. */
export function AdvisorPage() {
  const [ready, setReady] = useState<boolean | null>(null);
  const onReady = useCallback((ok: boolean) => setReady(ok), []);
  const question = useSearchParams()?.get('q')?.slice(0, 300) ?? undefined;
  return (
    <div className="advisor-frame flex h-[calc(100dvh-190px)] min-h-[520px] flex-col pt-4 lg:h-[calc(100dvh-110px)] lg:pt-6">
      {ready === false ? (
        <div className="mx-auto max-w-[560px] pt-16 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--s-fill)]"><Sparkles size={24} /></span>
          <h1 className="mt-4 text-[26px] font-extrabold">The Property Advisor is resting</h1>
          <p className="mt-2 text-[15.5px] text-[var(--s-muted)]">It will be back soon. Meanwhile, browse homes or ask our team in the help chat.</p>
          <div className="mt-6 flex justify-center gap-2">
            <Link href="/properties" className="rounded-full bg-black px-5 py-3 text-[15px] font-bold text-white">Homes for sale</Link>
            <Link href="/rent" className="rounded-full bg-[var(--s-fill)] px-5 py-3 text-[15px] font-bold">Homes to rent</Link>
          </div>
        </div>
      ) : <AdvisorChat page onReady={onReady} initial={question} />}
    </div>
  );
}
