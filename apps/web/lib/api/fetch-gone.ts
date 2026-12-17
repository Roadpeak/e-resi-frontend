import { apiGet } from '../seo/server-fetch';

/** A taken-down listing, as its old link shows it (see api properties/gone.ts). */
export interface GoneListing {
  kind: 'home' | 'rental';
  state: 'archived' | 'paused';
  slug: string; name: string; area: string | null; city: string | null; imageUrl: string | null;
  takenDownAt: string;
  /** The area's own page of homes, when e-resi has one. */
  areaHref?: string | null;
  owner: { name: string; href: string } | null;
  similar: { slug: string; href: string; name: string; area: string | null; imageUrl: string | null; priceFrom: number | null; currency: string; rent: boolean }[];
}

/** What a listing was, if it was taken down; null when there was never one at that address. */
export async function fetchGone(slug: string): Promise<GoneListing | null> {
  const r = await apiGet<GoneListing>(`/properties/gone/${encodeURIComponent(slug)}`, 300);
  return r.status === 'ok' ? r.data : null;
}

/** Search engines should drop these pages; people opening an old link still get help. */
export const goneMetadata = (g: GoneListing) => ({
  title: `${g.name} is ${g.state === 'paused' ? 'not available right now' : 'no longer available'}`,
  robots: { index: false, follow: true },
});
