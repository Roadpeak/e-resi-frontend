import type { Metadata } from 'next';
import { PartnerApply } from '../../../../components/join/PartnerApply';

export const metadata: Metadata = {
  title: 'Become a partner — apply to e-resi Exchange',
  description: 'Property portals, agencies and marketers: apply to partner with e-resi in about two minutes, then get paid for the buyers you send to Kenyan developments.',
  alternates: { canonical: '/for-property-platforms/apply' },
};

export default function PartnerApplyPage() {
  return <PartnerApply />;
}
