import { Suspense } from 'react';
import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { propertiesApi, type PropertiesQuery } from '../../lib/api/properties';
import { toProperty } from '../../lib/api/queries';
import { BROWSE_PAGE_SIZE } from '../../lib/seo/paging';
import type { PropertyCategory, PropertyFilters } from '../../lib/types';
import { PropertyDirectory } from '../marketplace/PropertyDirectory';
import { SalePage } from './SalePage';
import { SaleShell } from './SaleShell';
import { saleQuery } from './sale-filter';

/**
 * A sale browse page with its homes already in the HTML, for search engines
 * and for phones on a slow line. The keys are the ones SalePage asks for, so
 * the browser picks the lists up without asking again.
 */
export async function SaleServerPage({ category, heading, path, label, directoryTitle, page, filters }: {
  category?: PropertyCategory; heading: string; path: string; label: string; directoryTitle: string; page: number; filters?: Partial<PropertyFilters>;
}) {
  const qc = new QueryClient();
  const load = (query: PropertiesQuery) => qc.prefetchQuery({
    queryKey: ['properties', query],
    queryFn: async () => {
      const res = await propertiesApi.list(query);
      return { items: (res.data ?? []).map(toProperty), total: res.meta?.total ?? 0, near: res.meta?.near ?? null };
    },
  });
  await Promise.all([load({ ...saleQuery({ sortBy: 'featured', ...filters }, category), page, limit: BROWSE_PAGE_SIZE }), load({ limit: 100 })]);

  return (
    <HydrationBoundary state={dehydrate(qc)}>
      <Suspense>
        <SaleShell>
          <SalePage lockedCategory={category} heading={heading} initialPage={page} basePath={path} initialFilters={filters} seed={Math.floor(Math.random() * 2 ** 31)} />
          <PropertyDirectory page={page} title={directoryTitle} path={path} label={label} category={category} />
        </SaleShell>
      </Suspense>
    </HydrationBoundary>
  );
}
