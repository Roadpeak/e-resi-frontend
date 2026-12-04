import type { Metadata } from 'next';
import { AgentJoin } from '../../../components/join/AgentJoin';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { faqSchema } from '../../../components/seo/ContentShell';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchAgentFaces } from '../../../lib/api/fetch-join';

/** The people and homes shown are real, refreshed every 5 minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'For Real Estate Agents in Kenya — Everything You Can Do on e-resi',
  description:
    'Your own agent website, listings for sale and to rent, developer mandates with published commission, '
    + 'leads credited to you, immersive tours, client rooms, a deals ledger and analytics. For agencies and independent agents in Kenya.',
  alternates: { canonical: '/for-agents' },
  openGraph: {
    siteName: 'E-resi',
    title: 'e-resi for Real Estate Agents in Kenya',
    description:
      'A website, listings, rentals, developer mandates, leads, tours and commission tracking — one platform for agents.',
    url: '/for-agents',
    type: 'website',
  },
};

const QUESTIONS: [string, string][] = [
  ['What does it cost?', 'Joining is free. Today’s prices are always on our pricing page, and we never take a share of your commission.'],
  ['Do I really get my own website?', 'Yes. Pick a look and it’s live at yourname.e-resi.com, with your homes already on it. You can use your own web address too.'],
  ['How do you know a client is mine?', 'By your link. Anyone who opens it and asks, books or reserves is marked as yours, by itself.'],
  ['Who pays my commission?', 'The developer or the owner, straight to you, at the rate you agreed. We only keep the record.'],
  ['Can I look after rentals too?', 'Yes. List your own, or say yes when an owner invites you to find them a tenant.'],
];

/** The full list, folded away at the end of the page. */
const EVERYTHING = [
  { title: 'Your website', items: ['Ready-made looks', 'Your web address', 'Edit your own content', 'Listings fill it automatically', 'Enquiries and viewings'] },
  { title: 'Listings', items: ['Full property pages', 'Units and unit types', 'Tours on every listing', 'Your colours on every page', 'Listing insights', 'Permission to sell on record'] },
  { title: 'Rentals', items: ['List rentals', 'Owner lettings', 'Tenants message you', 'Visits and taps'] },
  { title: 'Homes to sell', items: ['Developments open to agents', 'Developer partnerships', 'Partner listings'] },
  { title: 'Leads', items: ['Your personal links', 'One leads list', 'Messages', 'Viewings calendar', 'See who tapped to call'] },
  { title: 'Selling tools', items: ['Cinematic tours', '3D walkthroughs', 'VR tours', 'Live guided tours', 'Client rooms', 'Know what they liked'] },
  { title: 'Property reels', items: ['Post reels', 'Linked to the listing', 'Shown to the right people', 'Likes and comments', 'On your profile'] },
  { title: 'Commission', items: ['Rate agreed up front', 'Sales record', 'Reservation tracker', 'Paid as agreed'] },
  { title: 'Profile', items: ['Agent profile page', 'Genuine reviews', 'Found by area', 'Agency or independent'] },
  { title: 'Dashboard', items: ['Overview', 'Analytics', 'Share anywhere'] },
];

export default async function ForAgentsPage() {
  const people = await fetchAgentFaces();
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(QUESTIONS)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'For agents', path: '/for-agents' }])} />
      <AgentJoin people={people} questions={QUESTIONS} everything={EVERYTHING} />
    </ExploreShell>
  );
}
