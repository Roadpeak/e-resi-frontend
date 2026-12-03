import type { Metadata } from 'next';
import { MapPage } from '../../../../components/sale/MapPage';
import { ExploreShell } from '../../../../components/social/ExploreShell';

export const metadata: Metadata = {
  title: 'Map of Developments',
  description: 'Explore live developments across Kenya on the map, with pricing and photos.',
  alternates: { canonical: '/map/locations' },
};

export default function MapLocationsRoute() {
  return <ExploreShell section="buy"><MapPage /></ExploreShell>;
}
