/**
 * Server-side fetch helpers for property pages (SSG/ISR).
 * Used by [slug]/page.tsx and [slug]/tour/* pages.
 */
import type { Property, PropertyTour, TourSection, TourScene } from '../types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

/** Map the backend developer profile onto the shape the UI expects. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normaliseDeveloper(dev: any) {
  return {
    ...dev,
    name: dev?.name ?? dev?.companyName ?? '',
  };
}

/** The property logo is stored as a media row tagged with a sentinel title. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function findLogo(raw: any): string | undefined {
  return (raw.media ?? []).find((m: any) => m?.title === '__logo__')?.url ?? undefined;
}

/**
 * Photographs of the surrounding area, tagged with a sentinel title.
 *
 * Same mechanism as the logo: a media row whose title marks what it is for.
 * These belong to the neighbourhood rather than the building, so they are
 * pulled out here and excluded from the gallery below — a shot of the local
 * high street among the apartment photography reads as a mistake.
 */
export const AREA_PHOTO_TAG = '__area__';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function areaPhotosOf(raw: any): { id: string; url: string; title?: string | null }[] {
  return (raw?.media ?? [])
    .filter((m: any) => m?.title === AREA_PHOTO_TAG && m?.url)
    .map((m: any, i: number) => ({ id: m.id ?? `area-${i}`, url: m.url as string, title: null }));
}

/** Gallery images may arrive as MediaAsset objects or plain URLs. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normaliseGallery(raw: any): string[] {
  const source = raw.galleryImages ?? raw.media ?? [];
  return source
    .filter((m: any) => typeof m === 'string'
      || (m?.title !== '__logo__' && m?.title !== AREA_PHOTO_TAG && m?.url))
    .map((m: any) => (typeof m === 'string' ? m : m.url))
    .filter(Boolean);
}

/** Normalise flat backend fields into the nested shape the frontend expects. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normaliseProperty(raw: any): Property {
  return {
    ...raw,
    address: raw.address ?? {
      neighborhood: raw.neighborhood ?? '',
      city: raw.city ?? '',
      county: raw.county ?? '',
      country: raw.country ?? 'Kenya',
      coordinates: { lat: raw.latitude ?? 0, lng: raw.longitude ?? 0 },
    },
    // Counted from the units themselves when the denormalised columns are
    // null, which they are on every development whose counts were never
    // backfilled. Coercing straight to 0 made a page advertise "0 available"
    // beside a unit list showing four for sale.
    // Hand-counted unit types add to the inventory; types counted from their
    // linked units are already in raw.units, so they are not added twice.
    availableUnits:
      raw.availableUnits
      ?? (Array.isArray(raw.units)
        ? raw.units.filter((u: any) => String(u?.status ?? '').toLowerCase() === 'available').length
          + manualTypes(raw).reduce((n: number, t: any) => n + (t.counts?.available ?? 0), 0)
        : undefined)
      ?? raw._count?.units
      ?? 0,
    totalUnits: raw.totalUnits ?? ((Array.isArray(raw.units) ? raw.units.length : 0)
      + manualTypes(raw).reduce((n: number, t: any) => n + (t.counts?.total ?? 0), 0)),
    currency: raw.currency ?? 'KES',
    // Kept as the API sends it (UPPER_SNAKE). It used to be lowercased here,
    // which is why the frontend grew a parallel status vocabulary that no
    // longer matched anything the API would accept.
    status: raw.status,
    // Backend returns MediaAsset objects; the UI expects plain URLs.
    // The logo is stored as a media row with a sentinel title — keep it out of galleries.
    galleryImages: normaliseGallery(raw),
    /** Neighbourhood photography, kept apart from the building's own. */
    areaPhotos: areaPhotosOf(raw),
    logoUrl: findLogo(raw),
    // Backend exposes the developer as companyName; the UI reads .name.
    developer: normaliseDeveloper(raw.developer),
    listedByAgent: raw.listedByAgent ?? null,
    // Scene categories/enums arrive UPPER_SNAKE from Prisma; the UI keys off lower_snake.
    cinematicScenes: (raw.cinematicScenes ?? []).map((s: any) => ({
      ...s,
      category: String(s.category ?? 'full_tour').toLowerCase(),
    })),
    floorPlans: raw.floorPlans ?? [],
    units: raw.units ?? [],
    unitTypes: raw.unitTypes ?? [],
    amenities: raw.amenities ?? [],
    constructionUpdates: raw.constructionUpdates ?? [],
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function manualTypes(raw: any): any[] {
  return (raw.unitTypes ?? []).filter((t: any) => t?.counts?.source === 'manual');
}

export async function fetchProperty(slug: string): Promise<Property | null> {
  try {
    const res = await fetch(`${API_BASE}/properties/${slug}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const json = await res.json();
    const raw = json.data ?? json;
    return normaliseProperty(raw);
  } catch {
    return null;
  }
}

/** Build slugs for generateStaticParams from the live API (falls back to empty array at build time). */
/**
 * Published 3D models for a property, server-side.
 *
 * Used to decide whether the tour route exists at all. Returns an empty list
 * on any failure, so a momentary API blip renders the page's own empty state
 * rather than a 404 the visitor cannot distinguish from a dead link.
 */
export async function fetchTwins(slug: string): Promise<{ id: string; meshUrl: string }[]> {
  try {
    const res = await fetch(`${API_BASE}/properties/${slug}/twin`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    const data = json.data ?? json;
    return Array.isArray(data) ? data : data ? [data] : [];
  } catch {
    return [];
  }
}

export async function fetchPropertySlugs(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE}/properties?limit=100`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const json = await res.json();
    const items: Array<{ slug: string }> = json.data?.data ?? json.data ?? [];
    return items.map((p) => p.slug);
  } catch {
    return [];
  }
}

/** The subset of a property the landing-page showcase renders. */
export interface ShowcaseProperty {
  slug: string;
  name: string;
  location: string;
  tag: string;
  imageUrl: string;
  /** What the development is listed for: units on sale, open rent listings, or both. */
  deals: Array<'Selling' | 'Renting'>;
}

/**
 * Selling unless the development only has rentals: a development is sold by default, and says
 * Renting as well once it has open rent listings (counted by the API's public list).
 */
function dealsOf(p: any): Array<'Selling' | 'Renting'> {
  const rentals = Number(p._count?.rentListings ?? 0);
  const units = Number(p._count?.units ?? 0);
  if (rentals > 0 && units === 0) return ['Renting'];
  return rentals > 0 ? ['Selling', 'Renting'] : ['Selling'];
}

/** Title-case an UPPER_SNAKE enum for display ("OFF_PLAN" → "Off Plan"). */
function humaniseEnum(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Featured developments for the landing-page showcase.
 *
 * Returns [] rather than throwing when the API is unreachable — this renders on
 * the landing page, which must not fail to build or serve because the backend
 * is down. The caller drops the section entirely when the list is empty.
 */
export async function fetchFeaturedProperties(limit = 6): Promise<ShowcaseProperty[]> {
  try {
    const res = await fetch(
      `${API_BASE}/properties?limit=${limit}&sortBy=featured`,
      { next: { revalidate: 300 } },
    );
    if (!res.ok) return [];
    const json = await res.json();
    // The endpoint is paginated, so the list is one level deeper than `data`.
    const items: any[] = json.data?.data ?? json.data ?? [];

    return items
      // A card is only worth showing if it can link somewhere and show an image.
      .filter((p) => p?.slug && (p.heroImageUrl || p.galleryImages?.[0] || p.media?.[0]?.url))
      .map((p): ShowcaseProperty => {
        const address = p.address ?? {};
        const location = [
          String(p.neighborhood ?? address.neighborhood ?? '').replace(/ ward$/i, ''),
          p.city ?? address.city,
        ]
          .filter(Boolean)
          .join(', ');

        return {
          slug: p.slug,
          name: p.name ?? 'Untitled development',
          location: location || 'Kenya',
          // Prefer the human tagline; fall back to the category enum.
          tag: p.tagline || (p.category ? humaniseEnum(String(p.category)) : 'Development'),
          deals: dealsOf(p),
          imageUrl:
            p.heroImageUrl
            || p.galleryImages?.[0]
            || p.media?.find((m: any) => m?.title !== '__logo__' && m?.url)?.url,
        };
      });
  } catch {
    return [];
  }
}

/**
 * Convert the backend property's embedded tour data into the
 * PropertyTour shape expected by Tour3DClient / TourVRClient.
 */
export function buildTour(property: Property & {
  tourSections3D?: Array<{
    id: string; label: string; order?: number;
    scenes: Array<{
      id: string; label: string; description?: string | null;
      imageUrl?: string | null; videoUrl?: string | null;
      thumbnailUrl?: string | null; cameraPreset?: string | null;
    }>;
  }>;
  tourScenesVR?: Array<{
    id: string; label: string; description?: string | null;
    imageUrl?: string | null; videoUrl?: string | null;
    thumbnailUrl?: string | null; cameraPreset?: string | null;
  }>;
}): PropertyTour {
  const sections3D: TourSection[] = (property.tourSections3D ?? []).map((s) => ({
    id: s.id,
    type: 'property_views' as const,
    label: s.label,
    icon: '🏠',
    scenes: s.scenes.map((sc): TourScene => ({
      id: sc.id,
      label: sc.label,
      description: sc.description ?? undefined,
      imageUrl: sc.imageUrl ?? '',
      videoUrl: sc.videoUrl ?? undefined,
      thumbnailUrl: sc.thumbnailUrl ?? sc.imageUrl ?? property.heroImageUrl ?? '',
      cameraPreset: (sc.cameraPreset?.toLowerCase() as TourScene['cameraPreset']) ?? 'interior',
    })),
  }));

  const vrScenes: TourScene[] = (property.tourScenesVR ?? []).map((sc) => ({
    id: sc.id,
    label: sc.label,
    description: sc.description ?? undefined,
    imageUrl: sc.imageUrl ?? '',
    videoUrl: sc.videoUrl ?? undefined,
    thumbnailUrl: sc.thumbnailUrl ?? sc.imageUrl ?? property.heroImageUrl ?? '',
    cameraPreset: (sc.cameraPreset?.toLowerCase() as TourScene['cameraPreset']) ?? 'interior',
  }));

  // VR scenes are wrapped in a single section
  const sectionsVR: TourSection[] = vrScenes.length > 0
    ? [{ id: 'vr-main', type: 'property_views' as const, label: 'VR Experience', icon: '🥽', scenes: vrScenes }]
    : [];

  const allSections = sections3D.length > 0 ? sections3D : sectionsVR;

  return {
    propertyId: property.id,
    has3D: property.has3DTour,
    hasVR: property.hasVRTour,
    sections: allSections.length > 0 ? allSections : [{
      id: 'placeholder',
      type: 'property_views' as const,
      label: 'Tour',
      icon: '🏠',
      scenes: [],
    }],
  };
}
