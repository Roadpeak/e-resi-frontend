import type { Metadata } from 'next';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { HeroSection } from '../../../components/marketplace/HeroSection';
import { PropertyShowcase } from '../../../components/marketplace/PropertyShowcase';
import { ManifestoSection } from '../../../components/marketplace/ManifestoSection';
import { SplitFeature } from '../../../components/marketplace/SplitFeature';
import { AudienceSection } from '../../../components/marketplace/AudienceSection';
import { fetchFeaturedProperties } from '../../../lib/api/fetch-property';
import { fetchHome3D } from '../../../lib/api/site';

export const metadata: Metadata = {
  // The homepage title IS the full brand title, so it must bypass the root
  // layout's `%s | E-resi` template (an `absolute` title does that) — a plain
  // string here would render as "E-resi — ... | E-resi".
  title: 'Why e-resi: Immersive Property in Kenya',
  description:
    'Tour Kenyan homes before you visit. Off-plan developments, homes for sale and to rent, '
    + 'verified developers and agents — in cinematic, 3D and VR.',
  alternates: { canonical: '/why-e-resi' },
  openGraph: {
    // openGraph is replaced wholesale, not merged, with the layout's — siteName
    // has to be repeated here or it silently drops off this page's OG tags.
    siteName: 'E-resi',
    title: 'E-resi — Immersive Property in Kenya: Off-Plan, Sale & Rent',
    description:
      'Tour Kenyan homes before you visit. Off-plan developments, homes for sale and to rent, '
      + 'verified developers and agents — in cinematic, 3D and VR.',
    url: '/why-e-resi',
    type: 'website',
  },
};

export default async function WhyEresiPage() {
  // Featured developments for the showcase. Fetched here rather than in the
  // component so the cards are server-rendered; returns [] if the API is
  // unreachable, and the showcase drops itself when there is nothing to show.
  const [featured, showcase] = await Promise.all([fetchFeaturedProperties(6), fetchHome3D()]);

  return (
    <main className="relative bg-ink text-chalk">
      <Navbar />
      <HeroSection />
      <PropertyShowcase properties={featured} />
      <ManifestoSection showcase={showcase} />
      <SplitFeature />
      <AudienceSection />
      <Footer />
    </main>
  );
}
