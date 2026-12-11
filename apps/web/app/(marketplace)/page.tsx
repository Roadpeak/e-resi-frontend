import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageFrom, pagedMetadata, propertyFiltersFrom } from '../../lib/seo/paging';
import { SaleServerPage } from '../../components/sale/SaleServerPage';

const TITLE = 'Houses & Apartments for Sale and Rent in Kenya | e-resi';
const DESCRIPTION = 'Homes for sale and to rent in Kenya: off-plan and ready apartments, villas and commercial space from verified developers and agents. Tour them in 3D before you visit.';

const BASE: Metadata = {
  // The full title, not run through the layout's "%s | E-resi" template.
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { siteName: 'E-resi', title: TITLE, description: DESCRIPTION, url: '/', type: 'website' },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Page N of the list lives at /?page=N with its own canonical and title. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = pageFrom(await searchParams) ?? 1;
  return page > 1 ? pagedMetadata({ ...BASE, title: 'Homes for sale in Kenya' }, '/', page) : BASE;
}

/** The homepage is the homes: what people come for, first. The pitch lives at /why-e-resi. */
export default async function HomePage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  if (page === null) notFound();
  return <SaleServerPage heading="Homes for sale" path="/" label="Homes for sale in Kenya" directoryTitle="All developments for sale in Kenya" page={page} filters={propertyFiltersFrom(sp)} />;
}
