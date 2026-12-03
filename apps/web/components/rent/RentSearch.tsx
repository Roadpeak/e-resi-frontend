'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useRentFiltersStore } from '../../lib/stores/rent-filters.store';
import { SearchBox } from '../social/SearchBox';

const BROWSE = /^\/rent(\/(apartments|villas|commercial))?\/?$/;

/** Search rentals by area, building or name. */
export function RentSearch({ focus }: { focus?: boolean }) {
  const router = useRouter();
  const live = BROWSE.test(usePathname());
  const query = useRentFiltersStore((s) => s.filters.query);
  const setFilter = useRentFiltersStore((s) => s.setFilter);
  return <SearchBox query={query} onQuery={(q) => setFilter('query', q)} live={live} onGo={() => router.push('/rent?view=search')} focus={focus} label="Search homes to rent" />;
}
