'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ReelsViewer } from './ReelsViewer';

const dealOf = (v: string | null) => (v === 'RENT' || v === 'SALE' ? v : undefined);

function Inner() {
  const sp = useSearchParams();
  const params = {
    deal: dealOf(sp.get('deal')),
    only: dealOf(sp.get('only')),
    start: sp.get('start') ?? undefined,
    agentId: sp.get('agent') ?? undefined,
  } as const;
  const rent = (params.only ?? params.deal) === 'RENT';
  return (
    <ReelsViewer
      // Switching feeds in the side menu starts again from the first reel.
      key={`${params.only}|${params.deal}|${params.agentId}|${params.start}`}
      params={params}
      backHref={rent ? '/rent' : params.agentId ? `/agents/${params.agentId}` : '/properties'}
    />
  );
}

export function ReelsPage() {
  return <Suspense fallback={<div className="fixed inset-0 bg-black" />}><Inner /></Suspense>;
}
