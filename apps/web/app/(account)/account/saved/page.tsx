'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Chips, Nothing, PageTitle, plain, primary, Problem, Waiting } from '../../../../components/account/pieces';
import { RentCard } from '../../../../components/rent/RentCard';
import { useSavedRentals } from '../../../../components/rent/RentShell';
import { SaleCard } from '../../../../components/sale/SaleCard';
import { useSavedHomes } from '../../../../components/sale/saved';
import { useProperties, useRentListings } from '../../../../lib/api/queries';
import { useAuthStore } from '../../../../lib/stores/auth.store';
import type { Property } from '../../../../lib/types';

/** Everything hearted, for sale and to rent, as the posts people saved them from. */
export default function Saved() {
  const tenant = useAuthStore((s) => s.user?.role === 'TENANT');
  const [pick, setPick] = useState<'sale' | 'rent' | null>(null);
  const { slugs, ready: saleReady } = useSavedHomes();
  const { ids, ready: rentReady } = useSavedRentals();
  const sale = useProperties({ limit: 100 });
  const rent = useRentListings({ limit: 100 });
  const homes = ((sale.data?.items ?? []) as unknown as Property[]).filter((p) => slugs.includes(p.slug));
  const rentals = (rent.data?.items ?? []).filter((l) => ids.includes(l.id));
  // Opens on the kind they have saved, else the kind they came for.
  const show = pick ?? (homes.length && !rentals.length ? 'sale' : rentals.length && !homes.length ? 'rent' : tenant ? 'rent' : 'sale');
  const loading = sale.isLoading || rent.isLoading || !saleReady || !rentReady;
  const failed = (show === 'sale' ? sale : rent).isError;

  return (
    <>
      <PageTitle title="Saved homes" note={show === 'rent' && rentals.length ? 'Saved rentals are kept on this device.' : undefined} />
      <Chips label="Kind of home" value={show} onChange={setPick} options={[{ value: 'sale', label: 'For sale', count: homes.length }, { value: 'rent', label: 'To rent', count: rentals.length }]} />
      {loading ? <Waiting /> : failed ? <Problem onRetry={() => void (show === 'sale' ? sale : rent).refetch()} />
        : (show === 'sale' ? homes : rentals).length === 0 ? (
          <Nothing icon={Heart} title="Nothing saved yet" body="Tap the heart on a home and it waits for you here.">
            <Link href={show === 'sale' ? '/properties' : '/rent'} className={primary}>{show === 'sale' ? 'Homes for sale' : 'Homes to rent'}</Link>
            <Link href="/reels" className={plain}>Watch reels</Link>
          </Nothing>
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
            {show === 'sale' ? homes.map((p) => <SaleCard key={p.id} property={p} />) : rentals.map((l) => <RentCard key={l.id} listing={l} />)}
          </div>
        )}
    </>
  );
}
