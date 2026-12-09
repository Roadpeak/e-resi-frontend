import type { Metadata } from 'next';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { GetApp } from '../../../components/pwa/GetApp';
import { fetchAndroidRelease } from '../../../lib/api/app-release';

export const metadata: Metadata = {
  title: 'Get the e-resi app',
  description: 'Homes for sale and rent in Kenya, property reels and your agent or developer dashboard in the e-resi app for Android and iPhone.',
  alternates: { canonical: '/app' },
};

export const revalidate = 60;

export default async function AppPage() {
  const release = await fetchAndroidRelease();
  return <ExploreShell><GetApp release={release} /></ExploreShell>;
}
