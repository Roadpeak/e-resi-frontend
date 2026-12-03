import { Suspense } from 'react';
import { RentDetail } from '../../../../components/rent/RentDetail';
import { RentShell } from '../../../../components/rent/RentShell';

/** One home to rent. The layout fetches it on the server and fills the query this reads. */
export default async function RentListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense>
      <RentShell bottomBar={false}><RentDetail slug={slug} /></RentShell>
    </Suspense>
  );
}
