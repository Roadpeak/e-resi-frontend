import { notFound } from 'next/navigation';
import { ListingGone } from '../../../components/property/ListingGone';
import { fetchGone, goneMetadata } from '../../../lib/api/fetch-gone';
import { FloatingChat } from '../../../components/chat/FloatingChat';
import { ChatAudienceProvider } from '../../../components/chat/ChatWithDeveloper';
import { fetchProperty, fetchPropertySlugs } from '../../../lib/api/fetch-property';
import { BackToBrowse } from '../../../components/property/BackToBrowse';
import { AudioGuide } from '../../../components/audio-guide/AudioGuide';
import { TrackPageView } from '../../../components/property/TrackPageView';
import { GoogleOneTap } from '../../../components/auth/GoogleOneTap';
import { AgentReferralBar } from '../../../components/property/AgentReferralBar';
import { ClassicTemplate } from '../../../components/property/classic/ClassicTemplate';
import { forClassic } from '../../../components/property/classic/data';
import { resolveBranding, themeVars, type BrandingSource } from '../../../lib/branding/theme';
import { templateFontVars } from '../../../lib/branding/templates';
import { LuxeDarkTemplate } from '../../../components/property/templates/luxe-dark/LuxeDarkTemplate';
import { KitTemplate } from '../../../components/property/templates/KitTemplate';
import { STUDIO_TEMPLATES } from '../../../components/property/templates/studio';
import { PhotoAltProvider } from '../../../components/property/templates/studio/primitives';
import { JsonLd, SITE_URL, breadcrumbs } from '../../../components/seo/JsonLd';
import type { Metadata } from 'next';
import type { Property } from '../../../lib/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

async function fetchRentListings(propertyId: string) {
  try {
    const res = await fetch(`${API_BASE}/rent-listings?propertyId=${propertyId}&limit=10`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const json = await res.json();
    const items = json.data?.data ?? json.data ?? [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const property = await fetchProperty(slug);
  const offline = !property || property.status === 'PENDING_PAYMENT' || property.status === 'PAUSED';
  if (offline) {
    const gone = await fetchGone(slug);
    if (gone) return goneMetadata(gone);
    if (!property) return { title: 'Property Not Found' };
  }
  if (!property) return { title: 'Property Not Found' };
  const city = property.address?.city;
  const description = property.tagline
    ? `${property.tagline} — tour ${property.name} in cinematic, 3D and VR${city ? ` in ${city}, Kenya` : ' in Kenya'}.`
    : `Tour ${property.name} in cinematic, 3D and VR${city ? ` in ${city}, Kenya` : ' in Kenya'}. Verified property developer listing on E-resi.`;
  // The mini-site is the developer's own sales site, so it identifies as the
  // development — `absolute` bypasses the "… | E-resi" template that would
  // otherwise put our name in the tab of a link they shared.
  // siteName carries the developer instead, since that is what a WhatsApp
  // preview renders above the title.
  const developerName = property.developer?.name;

  // `images` is deliberately not set here. The generated card lives in
  // opengraph-image.tsx, and Next serves it from a content-hashed path
  // (…/opengraph-image-1t04xb) that it injects automatically. Hardcoding
  // "/<slug>/opengraph-image" produced a 404 — and a broken share preview is
  // invisible until someone actually pastes the link into WhatsApp.
  // Marketplace-first: e-resi.com/<slug> is the original unless the owner
  // chose their own domain as the primary search address — and even then
  // only while that domain is live, so a canonical never points at an
  // address that does not yet resolve.
  const p = property as { customDomain?: string | null; domainStatus?: string | null; seoPrimaryDomain?: boolean; status?: string };
  const domainFirst = !!(p.customDomain && p.seoPrimaryDomain && p.domainStatus === 'ACTIVE');
  const canonical = domainFirst ? `https://${p.customDomain}/` : `/${slug}`;
  // Not live yet (draft, awaiting its listing fee) or paused for an unpaid
  // fee: reachable by its link, never in search results. Sold out stays
  // indexed with its status shown.
  const hidden = p.status === 'DRAFT' || p.status === 'PENDING_PAYMENT' || p.status === 'PAUSED';
  return {
    ...(hidden && { robots: { index: false, follow: true } }),
    title: { absolute: `${property.name}${city ? ` — ${city}` : ''}` },
    description,
    alternates: { canonical },
    openGraph: {
      siteName: developerName || 'E-resi',
      title: property.name,
      description,
      url: canonical,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: property.name,
      description,
    },
  };
}

// Static params come from the live API; ISR handles new slugs at runtime
export async function generateStaticParams() {
  const liveSlugs = await fetchPropertySlugs();
  return liveSlugs.map((slug) => ({ slug }));
}

/** The canonical address, by the same rule as the metadata: marketplace-first unless the owner chose their live domain. */
function canonicalUrl(property: Property, slug: string) {
  const p = property as { customDomain?: string | null; domainStatus?: string | null; seoPrimaryDomain?: boolean };
  return p.customDomain && p.seoPrimaryDomain && p.domainStatus === 'ACTIVE' ? `https://${p.customDomain}/` : `${SITE_URL}/${slug}`;
}

const RESIDENCE_TYPE: Record<string, string> = {
  APARTMENT: 'ApartmentComplex', PENTHOUSE: 'ApartmentComplex', VILLA: 'SingleFamilyResidence',
  TOWNHOUSE: 'House', OFFICE: 'Place', COMMERCIAL: 'Place', LAND: 'Place',
};

/** Schema.org description of the development: what it is, where, what it costs and whether units are left. */
function developmentSchema(property: Property, slug: string) {
  const url = canonicalUrl(property, slug);
  const images = [property.heroImageUrl, ...(property.galleryImages ?? [])].filter(Boolean).slice(0, 8);
  const a = property.address;
  const availability = property.status === 'SOLD_OUT' || property.availableUnits === 0
    ? 'https://schema.org/SoldOut'
    : property.status === 'OFF_PLAN' ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock';
  const seller = property.listedByAgent
    ? { '@type': 'RealEstateAgent', name: property.listedByAgent.displayName, url: `${SITE_URL}/agents/${property.listedByAgent.id}` }
    : property.developer?.name
      ? { '@type': 'Organization', name: property.developer.name, ...(property.developer.id ? { url: `${SITE_URL}/developers/${property.developer.id}` } : {}) }
      : undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: property.name,
    url,
    ...(property.description || property.tagline ? { description: (property.description || property.tagline).slice(0, 500) } : {}),
    ...(images.length ? { image: images } : {}),
    ...(property.priceFrom ? {
      offers: {
        '@type': 'AggregateOffer',
        businessFunction: 'http://purl.org/goodrelations/v1#Sell',
        priceCurrency: property.currency || 'KES',
        lowPrice: property.priceFrom,
        ...(property.priceTo && property.priceTo > property.priceFrom ? { highPrice: property.priceTo } : {}),
        ...(property.availableUnits ? { offerCount: property.availableUnits } : {}),
        availability,
        url,
        ...(seller ? { seller } : {}),
      },
    } : {}),
    about: {
      '@type': RESIDENCE_TYPE[String(property.category ?? '').toUpperCase()] ?? 'Residence',
      name: property.name,
      address: {
        '@type': 'PostalAddress',
        ...(a?.neighborhood ? { addressLocality: a.neighborhood } : {}),
        ...(a?.city ? { addressRegion: a.city } : {}),
        addressCountry: 'KE',
      },
      ...(a?.coordinates?.lat && a?.coordinates?.lng ? { geo: { '@type': 'GeoCoordinates', latitude: a.coordinates.lat, longitude: a.coordinates.lng } } : {}),
      // The building's own features (amenities on the page are nearby places).
      ...(property.features?.length ? {
        amenityFeature: property.features.slice(0, 20).map((f) => ({ '@type': 'LocationFeatureSpecification', name: f.replace(/-/g, ' '), value: true })),
      } : {}),
    },
  };
}

export default async function PropertyPage({ params }: Props) {
  const { slug } = await params;

  const property: Property | null = await fetchProperty(slug);
  // Awaiting its listing fee or paused for non-payment: not on show to buyers.
  if (!property || property.status === 'PENDING_PAYMENT' || property.status === 'PAUSED') {
    // Taken down or offline: say so, and point to homes like it, instead of a dead end.
    const gone = await fetchGone(slug);
    if (gone) return <ListingGone gone={gone} />;
    notFound();
  }

  const rentListings = await fetchRentListings(property.id);

  // Effective branding: the development's own values, then the developer's
  // defaults, then ours. Resolved server-side so the page paints already
  // branded — no flash of e-resi blue before the developer's colour loads.
  //
  // Deliberately does NOT read searchParams: doing so opts this route out of
  // static generation entirely (DYNAMIC_SERVER_USAGE against
  // generateStaticParams), which would make every buyer's page slower to
  // serve a dashboard preview feature. The customise screen previews via
  // /[slug]/preview instead.
  const branding = resolveBranding(property as BrandingSource);

  const template = branding.template;

  // Templates that own the whole page render their own nav, sections and
  // footer — the shared sections are built for a white ground and are
  // unreadable on this one, so they are replaced rather than re-skinned.
  if (template.key !== 'CLASSIC') {
    const Rendered = template.key === 'LUXE_DARK' ? LuxeDarkTemplate : STUDIO_TEMPLATES[template.key] ?? null;
    return (
      <ChatAudienceProvider agent={!!property.listedByAgent}>
      <main
        style={{
          ...themeVars(branding.theme),
          ...templateFontVars(template, branding.theme.font),
          // The template's own face wins over the developer's brand pairing:
          // its type is part of the design, not a default to be overridden.
          fontFamily: 'var(--tpl-font-body)',
        }}
      >
        <JsonLd data={developmentSchema(property, slug)} />
        <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: property.name, path: `/${slug}` }])} />
        <TrackPageView propertyId={property.id} />
        <GoogleOneTap propertyId={property.id} />
        <AgentReferralBar propertySlug={property.slug} />
        <FloatingChat propertySlug={property.slug} />
        <AudioGuide slug={property.slug} name={property.name} />
      <BackToBrowse />
        <PhotoAltProvider name={property.name}>
        {Rendered ? (
          <Rendered
            templateKey={template.key}
            property={property}
            ctaLabel={branding.ctaLabel}
            overlay={branding.heroOverlay}
            sections={branding.sections}
            whiteLabel={branding.whiteLabel}
            sectionCopy={branding.sectionCopy}
            unitPriceDisplay={branding.unitPriceDisplay}
            rentListings={rentListings}
          />
        ) : (
          <KitTemplate
            template={template}
            property={property}
            ctaLabel={branding.ctaLabel}
            overlay={branding.heroOverlay}
            sections={branding.sections}
            whiteLabel={branding.whiteLabel}
            sectionCopy={branding.sectionCopy}
            unitPriceDisplay={branding.unitPriceDisplay}
            rentListings={rentListings}
          />
        )}
        </PhotoAltProvider>
      </main>
      </ChatAudienceProvider>
    );
  }

  return (
    <ChatAudienceProvider agent={!!property.listedByAgent}>
      <main style={{ ...themeVars(branding.theme), fontFamily: 'var(--brand-font-body)', '--chat-ink': '#141414' } as React.CSSProperties}>
        <JsonLd data={developmentSchema(property, slug)} />
        <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: property.name, path: `/${slug}` }])} />
        <TrackPageView propertyId={property.id} />
        <GoogleOneTap propertyId={property.id} />
        <AgentReferralBar propertySlug={property.slug} />
        <FloatingChat propertySlug={property.slug} phoneBar />
        <AudioGuide slug={property.slug} name={property.name} />
        <ClassicTemplate property={property} branding={forClassic(branding)} rentListings={rentListings} />
      </main>
    </ChatAudienceProvider>
  );
}
