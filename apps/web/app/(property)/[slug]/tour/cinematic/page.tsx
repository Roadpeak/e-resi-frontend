import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TrackTour } from '../../../../../components/property/TrackTour';
import { TourClient } from '../../../../../components/tour/TourClient';
import { fetchPropertySlugs } from '../../../../../lib/api/fetch-property';
import { fetchTour } from '../../../../../lib/tour/data';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await fetchTour((await params).slug);
  if (!tour) return { title: 'film' };
  return {
    title: `${tour.name}: film`,
    description: `Watch the film of ${tour.name}${tour.area ? `, ${tour.area}` : ''}.`,
    alternates: { canonical: `/${tour.slug}/tour/cinematic` },
    ...(tour.cover && { openGraph: { images: [tour.cover] } }),
  };
}

export async function generateStaticParams() {
  return (await fetchPropertySlugs()).map((slug) => ({ slug }));
}

export default async function TourFilmPage({ params }: Props) {
  const tour = await fetchTour((await params).slug);
  if (!tour?.kinds.includes('film')) notFound();
  return (
    <>
      <TrackTour propertyId={tour.id} tour="CINEMATIC" />
      <TourClient tour={tour} kind="film" />
    </>
  );
}
