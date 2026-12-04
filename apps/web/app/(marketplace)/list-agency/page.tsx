import type { Metadata } from 'next';
import { AgencyJoin } from '../../../components/join/AgencyJoin';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { faqSchema } from '../../../components/seo/ContentShell';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchAgentFaces, fetchJoinHomes } from '../../../lib/api/fetch-join';

/** The people and homes shown are real, refreshed every 5 minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'List Your Agency — Sell Developments on e-resi',
  description:
    'Sell verified developments with published commission, share links that credit every buyer to you, '
    + 'close with immersive tours and track your commission. For agencies and independent agents in Kenya.',
  alternates: { canonical: '/list-agency' },
};

const QUESTIONS: [string, string][] = [
  ['How do I find homes to sell?', 'Some developments are open to agents, with the commission shown. Ask for one, or team up with a developer you already know.'],
  ['What will you ask me for?', 'An agency shows its registration papers. If it’s just you, your ID is enough.'],
  ['What does it cost?', 'Joining is free. Today’s prices are always on our pricing page.'],
  ['Can my team use it as well?', 'Yes. Invite them, and choose what each person can see.'],
  ['My clients live abroad. Will it work?', 'Very well. Show them round on a live video call, or send a private page with the homes you picked for them.'],
];

/** The full list, folded away at the end of the page. */
const EVERYTHING = [
  { title: 'Homes to sell', items: ['Developments open to agents', 'Direct partnerships', 'Your listings, one place'] },
  { title: 'Get credited', items: ['Your personal link', 'Your name on the page', 'Chats come to you', 'Every lead under your name', 'See who opened it'] },
  { title: 'Close faster', items: ['Cinematic tours', '3D walkthroughs', 'VR tours', 'Live guided tours', 'Client rooms', 'Know what they liked'] },
  { title: 'Commission', items: ['Rate agreed up front', 'Sales record', 'Both sides see it', 'Paid straight to you'] },
  { title: 'Profile', items: ['Public agent profile', 'Genuine reviews', 'Found by area and specialty', 'Agency or independent'] },
  { title: 'Lettings', items: ['Owner invitations', 'Tenants message you', 'Edit the listing'] },
  { title: 'Dashboard', items: ['Inquiries and messages', 'Viewings and reservations', 'Share in one tap'] },
];

export default async function ListAgencyPage() {
  const [people, homes] = await Promise.all([fetchAgentFaces(), fetchJoinHomes()]);
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(QUESTIONS)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'List your agency', path: '/list-agency' }])} />
      <AgencyJoin people={people} homes={homes} questions={QUESTIONS} everything={EVERYTHING} />
    </ExploreShell>
  );
}
