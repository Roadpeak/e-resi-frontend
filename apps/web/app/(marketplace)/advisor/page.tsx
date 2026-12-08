import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { AdvisorPage } from '../../../components/advisor/AdvisorPage';

export const metadata: Metadata = {
  title: 'Property Advisor — Buying, Renting and Mortgages in Kenya',
  description: 'Ask the e-resi Property Advisor about buying, renting and investing in property in Kenya: costs, taxes, mortgages, areas, and the right homes, agents and developers.',
  alternates: { canonical: '/advisor' },
};

export default function Advisor() {
  return <ExploreShell section="advisor"><Suspense><AdvisorPage /></Suspense></ExploreShell>;
}
