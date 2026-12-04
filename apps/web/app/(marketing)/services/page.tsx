import type { Metadata } from 'next';
import Link from 'next/link';
import { Clapperboard, Smartphone, Tag } from 'lucide-react';
import { Block, Questions, Tile, Title } from '../../../components/join/kit';
import { TINT } from '../../../components/join/styles';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { JsonLd, breadcrumbs } from '../../../components/seo/JsonLd';
import { ServiceRequestForm } from '../../../components/services/ServiceRequestForm';
import type { CatalogService } from '../../../lib/api/service-requests';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Property Photography, Drone, 3D & VR Tours in Kenya — Request a Quote',
  description:
    'Property media production across Kenya: photography, drone video, cinematic walkthroughs, 3D scans, VR and 360° tours and CGI for developers, agents, buyers, investors and tenants. Tell us what you need and get a quote within an hour.',
  alternates: { canonical: '/services' },
  openGraph: {
    title: 'Property media production in Kenya — request a quote | e-resi',
    description: 'Photography, drone, cinematic video, 3D scans, VR and 360° tours. Quote within an hour; pay by M-Pesa or card.',
    url: '/services',
  },
};

/** The live production catalogue, read at build and every 10 minutes after. */
async function fetchCatalog(): Promise<CatalogService[]> {
  try {
    const res = await fetch(`${API_BASE}/production-tiers/catalog`, { next: { revalidate: 600 } });
    if (!res.ok) return [];
    const json = await res.json();
    return (json.data?.services ?? []).filter((s: CatalogService & { isActive?: boolean }) => s.isActive !== false);
  } catch {
    return [];
  }
}

const FAQS: [string, string][] = [
  ['How fast is the quote?', 'Within an hour. It lands in your email and your e-resi account, with every price listed.'],
  ['Does my home have to be on e-resi?', 'No. Just tell us where it is and what you’d like.'],
  ['What if the price isn’t right?', 'Ask us to change it. We’ll send you a new one.'],
  ['How do I pay?', 'By M-Pesa or card, once you’ve said yes to the quote. Then we book the crew.'],
  ['Where do you go?', 'All over Kenya, mostly in and around Nairobi. Any travel is in the quote.'],
];

export default async function ServicesPage() {
  const services = await fetchCatalog();

  return (
    <ExploreShell fullFooter>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'Service',
        name: 'Property media production',
        serviceType: 'Real estate photography, drone video, 3D scanning and virtual tours',
        provider: { '@type': 'Organization', name: 'e-resi', url: 'https://e-resi.com' },
        areaServed: { '@type': 'Country', name: 'Kenya' },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Production services',
          itemListElement: services.map((s) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: s.label, ...(s.description && { description: s.description }) },
          })),
        },
      }} />
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      }} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Production services', path: '/services' }])} />


      <section className="pt-8 lg:pt-12">
        <Title>What shall we film?</Title>
        <p className="mt-4 max-w-[46ch] text-[18px] leading-[26px] text-[var(--s-muted)] lg:text-[20px] lg:leading-7">
          Tap what you&rsquo;d like and tell us where. You&rsquo;ll have a price within an hour. Not sure? <Link href="/3d-demo" className="font-bold text-black underline underline-offset-4">Try a 3D tour</Link> first.
        </p>
        <div id="request" className="mt-9 scroll-mt-24"><ServiceRequestForm services={services} /></div>
      </section>

      <Block title="And then?">
        <div className="grid gap-4 sm:grid-cols-3">
          <Tile tint={TINT.yellow} icon={<Tag />} title="We send a price" line="Within an hour. Say yes, or ask us to change it." />
          <Tile tint={TINT.cyan} icon={<Smartphone />} title="You pay" line="By M-Pesa or card, whichever is easier." />
          <Tile tint={TINT.pink} icon={<Clapperboard />} title="We come and film" line="Then we send you everything, ready to share." />
        </div>
      </Block>

      <Questions items={FAQS} />
    </ExploreShell>
  );
}
