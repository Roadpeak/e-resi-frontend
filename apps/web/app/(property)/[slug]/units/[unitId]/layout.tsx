import type { Metadata } from 'next';
import { ListingGone } from '../../../../../components/property/ListingGone';
import { fetchGone } from '../../../../../lib/api/fetch-gone';
import { fetchProperty } from '../../../../../lib/api/fetch-property';

/**
 * Metadata for a single unit.
 *
 * The page itself is a client component, so it cannot export metadata — which
 * is why a unit link previously inherited the root layout's marketing title
 * ("E-resi — Sell Property Off-Plan…"). A unit URL is one of the most-shared
 * links on the platform, since it is what a sales agent sends about a specific
 * apartment, and every one of those shares was advertising us rather than the
 * unit.
 */

interface Props {
  params: Promise<{ slug: string; unitId: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, unitId } = await params;
  const property = await fetchProperty(slug);
  if (!property) return { title: 'Unit not found' };

  const unit = property.units?.find((u) => u.id === unitId);
  const developer = property.developer?.name;
  const where = [property.address?.neighborhood, property.address?.city]
    .filter(Boolean)
    .join(', ');

  // `absolute` bypasses the root "… | E-resi" template: this is the
  // developer's own sales page, so our name does not belong in the tab of a
  // link they shared.
  const title = unit
    ? `${unit.name} — ${property.name}`
    : property.name;

  const description = unit
    ? `${unit.bedrooms === 0 ? 'Studio' : `${unit.bedrooms} bedroom`}`
      + `${unit.sqm ? `, ${unit.sqm} m²` : ''} at ${property.name}`
      + `${where ? ` in ${where}` : ''}. Tour it in 3D and VR before you commit.`
    : `Units at ${property.name}${where ? ` in ${where}` : ''}.`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${slug}/units/${unitId}` },
    openGraph: {
      // A WhatsApp preview shows this above the title, so it carries the
      // developer rather than us.
      siteName: developer || 'E-resi',
      title,
      description,
      url: `/${slug}/units/${unitId}`,
      type: 'website',
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

/** A layout or unit of a development that was taken down: the same "no longer available" page as the development. */
export default async function UnitLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string; unitId: string }> }) {
  const { slug } = await params;
  const property = await fetchProperty(slug);
  if (!property || property.status === 'PENDING_PAYMENT' || property.status === 'PAUSED') {
    const gone = await fetchGone(slug);
    if (gone) return <ListingGone gone={gone} />;
  }
  return children;
}
