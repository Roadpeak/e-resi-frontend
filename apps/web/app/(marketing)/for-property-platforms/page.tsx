import type { Metadata } from 'next';
import { PlatformPartners } from '../../../components/join/PlatformPartners';

export const metadata: Metadata = {
  title: 'For property platforms — partner API and paid leads',
  description: 'Property portals, listing apps, agencies and marketers: show live Kenyan developments on your site through the e-resi Exchange API and get paid for every verified buyer you send.',
  alternates: { canonical: '/for-property-platforms' },
};

export default function ForPropertyPlatformsPage() {
  return <PlatformPartners />;
}
