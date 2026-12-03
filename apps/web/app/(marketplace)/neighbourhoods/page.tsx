import type { Metadata } from 'next';
import { AreasPage } from '../../../components/areas/AreasPage';
import { ExploreShell } from '../../../components/social/ExploreShell';
import { JsonLd, breadcrumbs, itemList } from '../../../components/seo/JsonLd';
import { fetchAreas } from '../../../lib/seo/areas';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Nairobi Area Guides — Where to Live, Rent and Buy',
  description:
    'Area guides for Nairobi neighbourhoods: what living there is like, schools, getting around, and the homes for sale and to rent in each area.',
  alternates: { canonical: '/neighbourhoods' },
  openGraph: {
    siteName: 'E-resi',
    title: 'Nairobi Area Guides — E-resi',
    description: 'Where to live in Nairobi: area by area, with homes for sale and to rent.',
    url: '/neighbourhoods',
    type: 'website',
  },
};

/** Every area guide, with what is for sale and to rent in each. */
export default async function Neighbourhoods() {
  const areas = (await fetchAreas()).sort((a, b) =>
    (b.propertyCount + b.rentCount) - (a.propertyCount + a.rentCount) || a.name.localeCompare(b.name));

  return (
    <ExploreShell section="areas">
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Area guides', path: '/neighbourhoods' }])} />
      <JsonLd data={itemList('Area guides', areas.map((a) => ({ url: `/neighbourhoods/${a.slug}`, name: `${a.name}, ${a.city}`, image: a.heroImageUrl })))} />
      <AreasPage areas={areas} />
    </ExploreShell>
  );
}
