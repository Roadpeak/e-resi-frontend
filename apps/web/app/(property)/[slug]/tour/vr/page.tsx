import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { TrackTour } from '../../../../../components/property/TrackTour';
import { TourClient } from '../../../../../components/tour/TourClient';
import { fetchPropertySlugs } from '../../../../../lib/api/fetch-property';
import { fetchTour } from '../../../../../lib/tour/data';

interface Props { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await fetchTour((await params).slug);
  if (!tour) return { title: 'VR and 360° tour' };
  return {
    title: `${tour.name}: VR and 360° tour`,
    description: `Look around ${tour.name}${tour.area ? `, ${tour.area}` : ''} in 360°, on your phone or in a VR headset.`,
    alternates: { canonical: `/${tour.slug}/tour/vr` },
    ...(tour.cover && { openGraph: { images: [tour.cover] } }),
  };
}

export async function generateStaticParams() {
  return (await fetchPropertySlugs()).map((slug) => ({ slug }));
}

export default async function TourVRPage({ params }: Props) {
  const tour = await fetchTour((await params).slug);
  if (!tour?.kinds.includes('vr')) notFound();
  return (
    <>
      <TrackTour propertyId={tour.id} tour="VR" />
      <TourClient tour={tour} kind="vr" />
    </>
  );
}
