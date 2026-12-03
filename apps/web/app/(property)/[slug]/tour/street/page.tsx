import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TrackTour } from '../../../../../components/property/TrackTour';
import { TourClient } from '../../../../../components/tour/TourClient';
import { fetchPropertySlugs } from '../../../../../lib/api/fetch-property';
import { fetchTour } from '../../../../../lib/tour/data';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await fetchTour((await params).slug);
  if (!tour) return { title: 'street view' };
  return {
    title: `${tour.name}: street view`,
    description: `See the road outside ${tour.name}${tour.area ? `, ${tour.area}` : ''}, the map, and the view from above.`,
    alternates: { canonical: `/${tour.slug}/tour/street` },
    ...(tour.cover && { openGraph: { images: [tour.cover] } }),
  };
}

export async function generateStaticParams() {
  return (await fetchPropertySlugs()).map((slug) => ({ slug }));
}

export default async function TourStreetPage({ params }: Props) {
  const tour = await fetchTour((await params).slug);
  if (!tour?.kinds.includes('street')) notFound();
  return (
    <>
      <TrackTour propertyId={tour.id} tour="STREET" />
      <TourClient tour={tour} kind="street" />
    </>
  );
}
