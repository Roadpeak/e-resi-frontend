import type { Metadata } from 'next';
import { DevelopmentJoin } from '../../../components/join/DevelopmentJoin';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { faqSchema } from '../../../components/seo/ContentShell';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchJoinHomes } from '../../../lib/api/fetch-join';

/** The people and homes shown are real, refreshed every 5 minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'List Your Development — Sell Off-Plan on e-resi',
  description:
    'Sell your development before it is built. Immersive tours, your own branded website, every lead in '
    + 'one inbox, agents who bring buyers, and insights on every visitor. Free to sign up — no commission on sales.',
  alternates: { canonical: '/list-development' },
};

const QUESTIONS: [string, string][] = [
  ['Can I list something that isn’t built?', 'Yes, most are. Drawings and renders are enough to start.'],
  ['What does it cost?', 'Joining is free. Today’s listing and filming prices are on our pricing page, and we take no share of a sale.'],
  ['How long until it’s live?', 'We usually check a new company within a working day. After that, it’s up to how quickly you add your homes.'],
  ['I don’t have good photos', 'Send us what you have, or ask us to come and film. You only pay for what you pick.'],
  ['Can agents sell it for me?', 'Yes. Work with agents you know, or set a commission and let others bring buyers.'],
];

/** The full list, folded away at the end of the page. */
const EVERYTHING = [
  { title: 'Sell off-plan', items: ['List from plans', 'Every unit, tracked', 'You decide how prices show', 'Buyers reserve units', 'Construction updates', 'Share documents safely', 'Payments stay with you', 'Deals in one place'] },
  { title: 'Immersive tours', items: ['Cinematic tours', '3D walkthroughs', 'VR, headset-ready', 'Live guided tours on calls', 'Tours per unit type', 'Upload your own media', 'Or we produce it', 'Works on any phone'] },
  { title: 'Leads', items: ['Inquiries in one place', 'Viewing requests', 'Chat with buyers', 'Know who sent them', 'Agent leads, credited', 'Instant alerts'] },
  { title: 'Your website', items: ['Eight designer templates', 'Your colours and fonts', 'Made for WhatsApp', 'Your own e-resi address', 'Or your own domain', 'White-label option'] },
  { title: 'Insights', items: ['Views and visitors', 'Where buyers are', 'Devices and browsers', 'Where they came from', 'What they looked at', 'Your sales funnel'] },
  { title: 'Team & agents', items: ['All developments, one dashboard', 'Staff accounts', 'Partner with agents', 'Publish your commission', 'See each agent’s results', 'Commission on record'] },
];

export default async function ListDevelopmentPage() {
  const homes = await fetchJoinHomes(12);
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(QUESTIONS)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'List a development', path: '/list-development' }])} />
      <DevelopmentJoin homes={homes} questions={QUESTIONS} everything={EVERYTHING} />
    </ExploreShell>
  );
}
