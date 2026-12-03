import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageFrom, pagedMetadata, propertyFiltersFrom } from '../../../lib/seo/paging';
import { SaleServerPage } from '../../../components/sale/SaleServerPage';

const BASE: Metadata = {
  title: "Buy Kenya's Top Properties",
  description: "Buy Kenya's top properties. Discover verified developments with immersive cinematic, 3D and VR tours — invest in Kenya's properties digitally, from anywhere.",
  alternates: { canonical: '/properties' },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Page N of the list lives at ?page=N with its own canonical and title. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return pagedMetadata(BASE, '/properties', pageFrom(await searchParams) ?? 1);
}

export default async function Properties({ searchParams }: Props) {
  const sp = await searchParams;
  const page = pageFrom(sp);
  if (page === null) notFound();
  return <SaleServerPage heading="Properties for sale" path="/properties" label="Properties for sale in Kenya" directoryTitle="All developments for sale in Kenya" page={page} filters={propertyFiltersFrom(sp)} />;
}
