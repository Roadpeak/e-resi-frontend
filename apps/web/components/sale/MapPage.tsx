'use client';

import dynamic from 'next/dynamic';
import { useProperties } from '../../lib/api/queries';
import type { Property } from '../../lib/types';
import { places } from './sale-filter';

const HomesMap = dynamic(() => import('../map/HomesMap').then((m) => m.HomesMap), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-[var(--s-fill)]" /> });

/** Every development for sale, on one map. */
export function MapPage() {
  const { data } = useProperties({ limit: 100 });
  const homes = (data?.items ?? []) as unknown as Property[];
  return (
    <div className="pt-5 lg:pt-9">
      <h1 className="text-[28px] font-extrabold leading-[34px] tracking-[-0.02em] lg:text-[40px] lg:leading-[46px]">Homes for sale on the map</h1>
      <p className="mb-5 mt-1 min-h-6 text-[15.5px] text-[var(--s-muted)] lg:text-[17px]">{data ? `${places(data.total)}. Tap a price to see it.` : ''}</p>
      <div className="-mx-4 h-[68dvh] min-h-[420px] overflow-hidden sm:mx-0 sm:rounded-3xl">{data && <HomesMap properties={homes} inPage />}</div>
    </div>
  );
}
