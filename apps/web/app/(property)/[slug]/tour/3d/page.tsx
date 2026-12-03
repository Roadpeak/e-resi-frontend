import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TrackTour } from '../../../../../components/property/TrackTour';
import { TourClient } from '../../../../../components/tour/TourClient';
import { fetchPropertySlugs } from '../../../../../lib/api/fetch-property';
import { fetchTour } from '../../../../../lib/tour/data';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await fetchTour((await params).slug);
  if (!tour) return { title: '3D tour' };
  return {
    title: `${tour.name}: 3D tour`,
    description: `Walk through ${tour.name}${tour.area ? `, ${tour.area}` : ''}, room by room, in your browser.`,
    alternates: { canonical: `/${tour.slug}/tour/3d` },
    ...(tour.cover && { openGraph: { images: [tour.cover] } }),
  };
}

export async function generateStaticParams() {
  return (await fetchPropertySlugs()).map((slug) => ({ slug }));
}

export default async function Tour3DPage({ params }: Props) {
  const tour = await fetchTour((await params).slug);
  if (!tour?.kinds.includes('3d')) notFound();
  return (
    <>
      <TrackTour propertyId={tour.id} tour="3D" />
      <TourClient tour={tour} kind="3d" />
    </>
  );
}
