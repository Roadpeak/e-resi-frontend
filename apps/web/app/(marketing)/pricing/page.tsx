import type { Metadata } from 'next';
import { Questions } from '../../../components/join/kit';
import { PricingView, type Pack, type Service } from '../../../components/join/PricingView';
import { faqSchema } from '../../../components/seo/ContentShell';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { fetchFees } from '../../../lib/api/fetch-join';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'What it costs to list a development on e-resi — production packages priced once per development, plus a flat monthly listing fee. No commission on sales.',
  alternates: { canonical: '/pricing' },
  openGraph: {
    siteName: 'E-resi',
    title: 'e-resi pricing',
    description:
      'Production priced once per development, a flat monthly listing fee, and no commission on any sale.',
    url: '/pricing',
    type: 'website',
  },
};

const API = process.env.NEXT_PUBLIC_API_URL ?? 'https://api.e-resi.com/api';

interface Catalog { services: (Service & { isActive?: boolean })[]; listingFee: { freeMonths: number }; taxRatePercent: number }

const QUESTIONS: [string, string][] = [
  ['Do you take a share when a home sells?', 'Never. Whatever it goes for, it’s yours.'],
  ['Is filming a subscription?', 'No. You pick what you need and pay once.'],
  ['None of these fit. What now?', 'Tell us what you have in mind and we’ll send you a price.'],
  ['How do I pay?', 'By M-Pesa or card. You get an invoice first, so there are no surprises.'],
];

/** Prices are set in admin. If one cannot be read, that part of the page is left out. */
async function read<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 300 } });
    return res.ok ? (await res.json()).data ?? null : null;
  } catch { return null; }
}

/** Without a name of its own a package arrives as "TOUR_CINEMATIC". */
const labelOf = (t: Pack) => (t.label && t.label !== t.tier ? t.label : (t.tier.charAt(0) + t.tier.slice(1).toLowerCase()).replace(/_/g, ' '));

export default async function PricingPage() {
  const [packs, catalog, fees] = await Promise.all([
    read<Pack[]>('/production-tiers/pricing'), read<Catalog>('/production-tiers/catalog'), fetchFees(),
  ]);
  return (
    <ExploreShell fullFooter>
      <JsonLd data={faqSchema(QUESTIONS)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Pricing', path: '/pricing' }])} />
      <PricingView
        fees={fees}
        freeMonths={catalog?.listingFee.freeMonths ?? 0}
        // "Listing only" is not filming; what listing costs is at the top.
        packs={(packs ?? []).filter((t) => t.tier !== 'LISTING_ONLY').map((t) => ({ tier: t.tier, label: labelOf(t), price: t.price, currency: t.currency, features: t.features ?? [] }))}
        services={(catalog?.services ?? []).filter((s) => s.isActive !== false).map(({ key, label, category, price, currency }) => ({ key, label, category, price, currency }))}
        tax={catalog?.taxRatePercent ?? 0}
      />
      <Questions items={QUESTIONS} />
    </ExploreShell>
  );
}
