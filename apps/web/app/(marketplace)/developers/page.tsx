import type { Metadata } from 'next';
import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { developersApi } from '../../../lib/api/developers';
import { DevelopersPage } from '../../../components/developers/DevelopersPage';
import { ExploreShell } from '../../../components/social/ExploreShell';

/** Regenerated from live data every 5 minutes, not frozen at build time. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Top Property Developers in Kenya',
  description: 'Property developers in Kenya and what each is building now: off-plan and ready apartments in Westlands, Kilimani and beyond, with prices, photos and how to reach them directly.',
  alternates: { canonical: '/developers' },
};

/** Page 1 prefetched under the directory's own query key: every developer link is in the HTML. */
export default async function DevelopersRoute() {
  const qc = new QueryClient();
  await qc.prefetchQuery({
    queryKey: ['developers-directory', 1, ''],
    queryFn: () => developersApi.list({ page: 1, limit: 12 }),
  }).catch(() => undefined);
  return (
    <ExploreShell section="developers" fullFooter>
      <HydrationBoundary state={dehydrate(qc)}>
        <DevelopersPage />
      </HydrationBoundary>
    </ExploreShell>
  );
}
