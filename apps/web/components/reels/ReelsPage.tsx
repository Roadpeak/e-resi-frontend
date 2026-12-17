'use client';

import { Suspense, useState } from 'react';
import { readBrief } from '../../lib/api/advisor';
import { useSearchParams } from 'next/navigation';
import { isFiltered, type Deal, type ReelFilterState } from './ReelFilters';
import { ReelsViewer } from './ReelsViewer';

const dealOf = (v: string | null): Deal | undefined => (v === 'RENT' || v === 'SALE' ? v : undefined);
const priceOf = (v: string | null) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 ? n : undefined; };

/** The filters live in the address, so a narrowed feed can be shared and reopened. */
export function reelsHref(f: ReelFilterState, agentId?: string, developerId?: string) {
  const p = new URLSearchParams();
  if (f.only) p.set('only', f.only);
  if (f.areas.length) p.set('area', f.areas.join('|'));
  if (f.min !== undefined) p.set('min', String(f.min));
  if (f.max !== undefined) p.set('max', String(f.max));
  if (f.features?.length) p.set('features', f.features.join('|'));
  if (agentId) p.set('agent', agentId);
  if (developerId) p.set('developer', developerId);
  const s = p.toString();
  return `/reels${s ? `?${s}` : ''}`;
}

function Inner() {
  const sp = useSearchParams();
  const deal = dealOf(sp.get('deal'));
  const agentId = sp.get('agent') ?? undefined;
  const developerId = sp.get('developer') ?? undefined;
  const filters: ReelFilterState = {
    only: dealOf(sp.get('only')),
    areas: (sp.get('area') ?? '').split('|').map((a) => a.trim()).filter(Boolean),
    min: priceOf(sp.get('min')), max: priceOf(sp.get('max')),
    features: (sp.get('features') ?? '').split('|').map((a) => a.trim()).filter(Boolean),
  };
  // A smart journey's best-fit areas and budget gently steer the "For you" feed.
  const [brief] = useState(() => (typeof window === 'undefined' ? null : readBrief()));
  const params = {
    deal, only: filters.only, agentId, developerId, start: sp.get('start') ?? undefined,
    areas: filters.areas.join('|') || undefined, minPrice: filters.min, maxPrice: filters.max,
    features: filters.features?.join('|') || undefined,
    ...(brief && !agentId && !developerId && { preferAreas: brief.areas.join('|'), preferMax: brief.max ?? undefined }),
  };
  const rent = (filters.only ?? deal) === 'RENT';
  return (
    <ReelsViewer
      // Switching feeds or filters starts again from the first reel.
      key={JSON.stringify(params)}
      params={params}
      filters={filters}
      filtered={isFiltered(filters)}
      // Same page, new address: no need to wait for the server.
      onFilters={(next) => window.history.replaceState(null, '', reelsHref(next, agentId, developerId))}
      hrefFor={(next) => reelsHref(next, agentId, developerId)}
      backHref={rent ? '/rent' : agentId ? `/agents/${agentId}` : developerId ? `/developers/${developerId}` : '/'}
    />
  );
}

export function ReelsPage() {
  return <Suspense fallback={<div className="fixed inset-0 bg-black" />}><Inner /></Suspense>;
}
