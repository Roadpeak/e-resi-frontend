import type { Metadata } from 'next';
import { DeveloperJoin } from '../../../components/join/DeveloperJoin';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { faqSchema } from '../../../components/seo/ContentShell';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchDeveloperFaces, fetchJoinHomes } from '../../../lib/api/fetch-join';

/** The people and homes shown are real, refreshed every 5 minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Sell Off-Plan — Property Developer Marketing, Kenya',
  description:
    'Sell off-plan with confidence. We produce your cinematic, 3D and VR tours and hand you a '
    + 'branded page, plus one dashboard for leads. No commission on sales.',
  alternates: { canonical: '/for-developers' },
  openGraph: {
    siteName: 'E-resi',
    title: 'Sell Your Development Off-Plan — E-resi for Property Developers',
    description:
      'Cinematic, 3D and VR production, a branded mini-site you can share on WhatsApp, and '
      + 'one dashboard for units, leads and reservations. No commission on your sales.',
    url: '/for-developers',
    type: 'website',
  },
};

const QUESTIONS: [string, string][] = [
  ['It isn’t built yet. Is that OK?', 'That’s what we’re here for. Start with your drawings, and we can turn them into something people can walk through.'],
  ['Do you take a share of each sale?', 'No. Whatever a home sells for, the full price is yours.'],
  ['Do buyers pay through e-resi?', 'No. They pay you directly, the way you already do it.'],
  ['What will you ask us for?', 'Your company registration, tax registration and a director’s ID. We usually check them within a working day.'],
  ['Can we use our own web address?', 'Yes. Use a short e-resi one, or your own, and we help you set it up.'],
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

export default async function ForDevelopersPage() {
  const [people, homes] = await Promise.all([fetchDeveloperFaces(), fetchJoinHomes()]);
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(QUESTIONS)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'For developers', path: '/for-developers' }])} />
      <DeveloperJoin people={people} homes={homes} questions={QUESTIONS} everything={EVERYTHING} />
    </ExploreShell>
  );
}
