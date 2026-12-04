import type { Metadata } from 'next';
import { HydrationBoundary, QueryClient, dehydrate } from '@tanstack/react-query';
import { FIRST_HOMES } from '../../../components/join/first-homes';
import { InvestorJoin } from '../../../components/join/InvestorJoin';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { faqSchema } from '../../../components/seo/ContentShell';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchJoinHomes } from '../../../lib/api/fetch-join';
import { propertiesApi } from '../../../lib/api/properties';
import { toProperty } from '../../../lib/api/queries';

/** Areas come from the homes on sale, refreshed every 5 minutes. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Property Investment Kenya — Tour in 3D & VR Before You Buy',
  description:
    "Invest in Kenya's properties digitally. Tour apartments and villas in cinematic, 3D and "
    + 'VR before you commit — availability, plans and pricing.',
  alternates: { canonical: '/for-investors' },
  openGraph: {
    siteName: 'E-resi',
    title: 'Property Investment in Kenya — Tour Before You Buy | E-resi',
    description:
      "Cinematic, 3D and VR tours of Kenyan developments, with unit-level availability and "
      + 'pricing. From the developers behind them.',
    url: '/for-investors',
    type: 'website',
  },
};

const QUESTIONS: [string, string][] = [
  ['Does it cost me anything?', 'No. Looking, saving, chatting and booking a visit are all free.'],
  ['Can I buy from abroad?', 'Yes, many people do. Take a tour online, ask for a live video call, and talk to the seller yourself.'],
  ['How do I know who I’m dealing with?', 'Look for the blue tick: it means we checked their papers. Every home also shows who is selling it. Always have an advocate look at the papers before you pay.'],
  ['Who do I pay?', 'The developer, into the account named in your sale agreement. You never pay for a home through e-resi.'],
  ['Do I need a headset for the tours?', 'No, your phone is fine. A headset just makes it more fun.'],
];

export default async function ForInvestorsPage() {
  const qc = new QueryClient();
  // The first homes are in the page itself, under the key the browser asks for.
  const [homes] = await Promise.all([fetchJoinHomes(60), qc.prefetchQuery({
    queryKey: ['properties', FIRST_HOMES],
    queryFn: async () => {
      const res = await propertiesApi.list(FIRST_HOMES);
      return { items: (res.data ?? []).map(toProperty), total: res.meta?.total ?? 0, near: res.meta?.near ?? null };
    },
  })]);
  // The areas with the most homes first, so every button leads somewhere.
  const count = new Map<string, number>();
  for (const h of homes) if (h.area) count.set(h.area, (count.get(h.area) ?? 0) + 1);
  const areas = [...count].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([a]) => a);
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(QUESTIONS)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'For investors', path: '/for-investors' }])} />
      <HydrationBoundary state={dehydrate(qc)}><InvestorJoin areas={areas} questions={QUESTIONS} /></HydrationBoundary>
    </ExploreShell>
  );
}
