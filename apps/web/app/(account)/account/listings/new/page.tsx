'use client';

import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../../../../lib/stores/auth.store';
import { PageTitle } from '../../../../../components/account/pieces';
import { BecomeLandlord } from '../../../../../components/landlord/BecomeLandlord';
import { ListingForm } from '../../../../../components/landlord/ListingForm';

/** Add a home for rent. */
export default function NewLandlordListingPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const role = useAuthStore((s) => s.user?.role);
  if (role && role !== 'LANDLORD') return <><PageTitle title="List your home" /><BecomeLandlord /></>;
  return (
    <div className="max-w-[760px]">
      <PageTitle title="List your home" note="A few details and some photos. It takes about five minutes." />
      <ListingForm onSaved={(l) => { void qc.invalidateQueries({ queryKey: ['landlord-listings'] }); router.push(`/account/listings/${l.id}?new=1`); }} />
    </div>
  );
}
