import { notFound } from 'next/navigation';
import { FloatingChat } from '../../../components/chat/FloatingChat';
import { ChatAudienceProvider } from '../../../components/chat/ChatWithDeveloper';
import { fetchProperty, fetchPropertySlugs } from '../../../lib/api/fetch-property';
import { PropertyTopbar } from '../../../components/property/PropertyTopbar';
import { BackToBrowse } from '../../../components/property/BackToBrowse';
import { TrackPageView } from '../../../components/property/TrackPageView';
import { GoogleOneTap } from '../../../components/auth/GoogleOneTap';
import { AgentReferralBar } from '../../../components/property/AgentReferralBar';
import { PropertyFooter } from '../../../components/property/PropertyFooter';
import { PropertyHero } from '../../../components/property/PropertyHero';
import { PropertyOverview } from '../../../components/property/PropertyOverview';
import { PropertyGallery } from '../../../components/property/PropertyGallery';
import { PropertyTours } from '../../../components/property/PropertyTours';
import { PropertyFloorPlans } from '../../../components/property/PropertyFloorPlans';
import { PropertyUnits } from '../../../components/property/PropertyUnits';
import { PropertyLocation } from '../../../components/property/PropertyLocation';
import { PropertyInsights } from '../../../components/property/PropertyInsights';
import { PropertyConstruction } from '../../../components/property/PropertyConstruction';
import { PropertyBooking } from '../../../components/property/PropertyBooking';
import { PropertyRentListings } from '../../../components/property/PropertyRentListings';
import { resolveBranding, themeVars, type BrandingSource } from '../../../lib/branding/theme';
import { surfaceTokens, surfaceVars, templateFontVars } from '../../../lib/branding/templates';
import { TemplateHero } from '../../../components/property/templates/TemplateHero';
import { LuxeDarkTemplate } from '../../../components/property/templates/luxe-dark/LuxeDarkTemplate';
import { KitTemplate } from '../../../components/property/templates/KitTemplate';
import { STUDIO_TEMPLATES } from '../../../components/property/templates/studio';
import { PhotoAltProvider } from '../../../components/property/templates/studio/primitives';
import { JsonLd, SITE_URL, breadcrumbs } from '../../../components/seo/JsonLd';
import { TemplateSection } from '../../../components/property/templates/TemplateShell';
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

/**
 * Sections whose component already renders its own `<section id="…">`. The
 * page must not add a second element with the same id — duplicate ids break
 * `getElementById` scroll targets and the IntersectionObserver scroll-spy.
 */
const SELF_ANCHORED = new Set([
  'gallery', 'tours', 'floorplans', 'units', 'location', 'construction', 'booking',
]);

/**
 * Sections that span the viewport rather than sitting in the centred column.
 *
 * They are rendered outside the max-width container instead of escaping it:
 * negative margins and `w-screen` both resolve against the padded wrapper, not
 * the viewport, so the section ends up inset by exactly the gutters it was
 * meant to break out of.
 */
const FULL_BLEED = new Set(['tours']);

/**
 * Group consecutive sections by whether they are full-bleed, so each run can
 * be wrapped in the layout it needs.
 */
function runs(ids: string[]): Array<{ bleed: boolean; ids: string[] }> {
  return ids.reduce<Array<{ bleed: boolean; ids: string[] }>>((acc, id) => {
    const bleed = FULL_BLEED.has(id);
    const last = acc[acc.length - 1];
    if (last && last.bleed === bleed) last.ids.push(id);
    else acc.push({ bleed, ids: [id] });
    return acc;
  }, []);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const property = await fetchProperty(slug);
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
  if (!property || property.status === 'PENDING_PAYMENT' || property.status === 'PAUSED') notFound();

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

  // Sections are keyed by the same anchor ids the topbar links to, so
  // reordering and hiding need no changes in the section components.
  const blocks: Record<string, React.ReactNode> = {
    overview: <PropertyOverview property={property} />,
    gallery: (
      <PropertyGallery
        images={property.galleryImages}
        name={property.name}
        latitude={property.address?.coordinates?.lat}
        longitude={property.address?.coordinates?.lng}
        address={[property.address?.street, property.address?.neighborhood, property.address?.city]
          .filter(Boolean).join(', ')}
        areaPhotos={property.areaPhotos ?? []}
      />
    ),
    tours: (
      <PropertyTours
        propertySlug={property.slug}
        propertyName={property.name}
        has3D={property.has3DTour}
        hasVR={property.hasVRTour}
        hasCinematic={property.hasCinematicTour}
        backdropUrl={property.galleryImages?.[0] ?? property.heroImageUrl}
        photos={property.galleryImages}
        areaPhotos={property.areaPhotos}
        latitude={property.address?.coordinates?.lat}
        longitude={property.address?.coordinates?.lng}
        address={[property.address?.neighborhood, property.address?.city].filter(Boolean).join(', ')}
      />
    ),
    floorplans: <PropertyFloorPlans floorPlans={property.floorPlans} />,
    units: (
      <PropertyUnits
        units={property.units}
        unitTypes={property.unitTypes}
        currency={property.currency}
        propertySlug={property.slug}
        priceDisplay={branding.unitPriceDisplay}
      />
    ),
    rentals: rentListings.length > 0 ? <PropertyRentListings listings={rentListings} /> : null,
    location: <PropertyLocation address={property.address} amenities={property.amenities} />,
    insights: <PropertyInsights property={property as never} />,
    construction: property.constructionUpdates?.length
      ? <PropertyConstruction updates={property.constructionUpdates} />
      : null,
    booking: <PropertyBooking property={property} />,
  };

  const template = branding.template;
  const surface = surfaceTokens(template.surface);

  // Sections that will actually render, so band striping counts real blocks —
  // numbering by position in `branding.sections` would alternate on hidden
  // ones too and produce two identical grounds in a row.
  const visible = branding.sections.filter((id) => blocks[id]);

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
        <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Properties for sale', path: '/properties' }, { name: property.name, path: `/${slug}` }])} />
        <TrackPageView propertyId={property.id} />
        <GoogleOneTap propertyId={property.id} />
        <AgentReferralBar propertySlug={property.slug} />
        <FloatingChat propertySlug={property.slug} />
      <BackToBrowse />
        <PhotoAltProvider name={property.name}>
        {Rendered ? (
          <Rendered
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
    <main
      className="min-h-screen"
      style={{
        ...themeVars(branding.theme),
        ...surfaceVars(template.surface),
        background: surface.bg,
        color: surface.text,
        fontFamily: 'var(--brand-font-body)',
      }}
    >
      <JsonLd data={developmentSchema(property, slug)} />
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Properties for sale', path: '/properties' }, { name: property.name, path: `/${slug}` }])} />
      <TrackPageView propertyId={property.id} />
        <GoogleOneTap propertyId={property.id} />
        <AgentReferralBar propertySlug={property.slug} />
        <FloatingChat propertySlug={property.slug} />
      <BackToBrowse />
      <PropertyTopbar
        property={property}
        ctaLabel={branding.ctaLabel}
        navbarStyle={branding.navbarStyle}
        navbar={branding.navbar}
      />

      {/* A template with a signature opening supplies its own hero; the rest
          fall through to the configurable one, so CLASSIC — and any
          development that has never picked a template — is untouched. */}
      {template.ownsHero ? (
        <TemplateHero
          templateKey={template.key}
          property={property}
          ctaLabel={branding.ctaLabel}
          overlay={branding.heroOverlay}
        />
      ) : (
        <PropertyHero
          property={property}
          heroStyle={branding.heroStyle}
          ctaLabel={branding.ctaLabel}
          overlay={branding.heroOverlay}
        />
      )}

      {template.key === 'CLASSIC' ? (
        // The original single-column layout, with one change: full-bleed
        // sections are rendered outside the centred container rather than
        // trying to escape it. Margin and transform tricks all measure against
        // the padded wrapper rather than the viewport, so they leave the
        // section inset by the gutters — the container simply has to end.
        //
        // Spacing carries hierarchy. Every section used to be separated by a
        // flat space-y-24, so the page read as a stack of unrelated blocks with
        // no sense of which mattered. Sections now get more air than they did,
        // and a full-bleed break gets more still, because its whole job is to
        // interrupt. Rhythm is most of what separates a designed page from a
        // rendered list of components.
        <div className="pb-28 pt-12 sm:pt-16">
          {runs(visible).map((run, i) =>
            run.bleed ? (
              <div key={`bleed-${i}`} className="my-28 sm:my-32">
                {run.ids.map((id) => (
                  <div key={id}>{blocks[id]}</div>
                ))}
              </div>
            ) : (
              <div
                key={`col-${i}`}
                className="mx-auto max-w-7xl space-y-20 px-4 sm:space-y-28 sm:px-6 lg:px-8"
              >
                {/* Only wrap with an id when the component does not already
                    provide its own <section id="…">. Wrapping unconditionally
                    put the same id in the DOM twice, which silently breaks the
                    topbar's anchor navigation and scroll-spy. */}
                {run.ids.map((id) => (
                  <div key={id} id={SELF_ANCHORED.has(id) ? undefined : id}>
                    {blocks[id]}
                  </div>
                ))}
              </div>
            ),
          )}
        </div>
      ) : (
        <div className="pb-10">
          {visible.map((id, i) => (
            <TemplateSection
              key={id}
              // Same rule as above — a section that anchors itself must not be
              // given the id twice.
              id={SELF_ANCHORED.has(id) ? '' : id}
              index={i}
              template={template}
            >
              {blocks[id]}
            </TemplateSection>
          ))}
        </div>
      )}

      <PropertyFooter property={property} whiteLabel={branding.whiteLabel} />
    </main>
    </ChatAudienceProvider>
  );
}
