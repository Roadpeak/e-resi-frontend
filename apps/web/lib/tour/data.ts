import { fetchProperty } from '../api/fetch-property';
import type { DigitalTwin } from '../api/twins';
import type { CinematicScene, Property, TourScene } from '../types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export type TourKind = 'film' | '3d' | 'vr' | 'street';

/** Everything the tour pages of one development need. */
export interface TourData {
  slug: string;
  id: string;
  name: string;
  area: string;
  address: string;
  cover: string | null;
  films: CinematicScene[];
  models: DigitalTwin[];
  /** Photos and clips from before there were models, in their groups. */
  scenes3D: { label: string; scenes: TourScene[] }[];
  /** 360° photos and films. */
  scenes360: TourScene[];
  place: { latitude: number; longitude: number } | null;
  kinds: TourKind[];
}

/** Null when there is no such development. `models` is empty if they could not be read. */
export async function fetchTour(slug: string): Promise<TourData | null> {
  const property = await fetchProperty(slug) as (Property & {
    tourSections3D?: { label: string; scenes: TourScene[] }[]; tourScenesVR?: TourScene[];
  }) | null;
  if (!property) return null;

  const models: DigitalTwin[] = await fetch(`${API_BASE}/properties/${slug}/twin`, { next: { revalidate: 60 } })
    .then(async (r) => (r.ok ? ((await r.json()).data ?? []) : []))
    .catch(() => []);
  const scenes3D = (property.tourSections3D ?? []).filter((s) => s.scenes.length);
  const scenes360 = (property.tourScenesVR ?? []).filter((s) => s.imageUrl || s.videoUrl);
  const films = (property.cinematicScenes ?? []).filter((s) => s.videoUrl);
  const { lat, lng } = property.address.coordinates;
  // A development nobody has pinned comes back as 0, 0: the sea off Ghana.
  const place = lat && lng ? { latitude: lat, longitude: lng } : null;

  return {
    slug: property.slug, id: property.id, name: property.name,
    area: [property.address.neighborhood, property.address.city].filter(Boolean).join(', '),
    address: [property.address.street, property.address.neighborhood, property.address.city].filter(Boolean).join(', '),
    cover: property.galleryImages?.[0] ?? property.heroImageUrl ?? null,
    films, models, scenes3D, scenes360, place,
    kinds: [
      ...(films.length ? ['film' as const] : []),
      ...(models.length || scenes3D.length ? ['3d' as const] : []),
      ...(models.length || scenes360.length ? ['vr' as const] : []),
      ...(place ? ['street' as const] : []),
    ],
  };
}
