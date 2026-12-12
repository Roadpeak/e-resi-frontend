'use client';

import { useQuery } from '@tanstack/react-query';
import { propertiesApi } from './api/properties';

/**
 * Which live development the guided demo walks through.
 *
 * NEXT_PUBLIC_DEMO_PROPERTY pins one. Otherwise the best-equipped live listing
 * wins: tours count most (they are what most owners have never tried), then
 * home types, floor plans, photos and a hero film. Picked fresh per visit and
 * cached for the session, so a better-stocked listing takes over by itself.
 */
export interface DemoProperty { slug: string; name: string; image: string | null; video: string | null; tours: ('cinematic' | '3d' | 'vr')[] }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

const toursOf = (p: Raw): DemoProperty['tours'] =>
  [p.hasCinematicTour && 'cinematic', p.has3DTour && '3d', p.hasVRTour && 'vr'].filter(Boolean) as DemoProperty['tours'];

const score = (p: Raw) => toursOf(p).length * 6
  + ((p.unitTypes?.length || p.units?.length) ? 4 : 0)
  + (p.floorPlans?.some((f: Raw) => f.imageUrl) ? 2 : 0)
  + Math.min(p.media?.length ?? 0, 12) / 3
  + (p.heroVideoUrl ? 2 : 0)
  + (p.constructionUpdates?.length ? 1 : 0);

async function pick(): Promise<DemoProperty | null> {
  const pinned = process.env.NEXT_PUBLIC_DEMO_PROPERTY;
  const shape = (p: Raw): DemoProperty => ({ slug: p.slug, name: p.name, image: p.heroImageUrl ?? p.media?.[0]?.url ?? null, video: p.heroVideoUrl ?? null, tours: toursOf(p) });
  if (pinned) {
    const p = await propertiesApi.get(pinned).catch(() => null);
    if (p) return shape(p);
  }
  const list = await propertiesApi.list({ limit: 60 });
  const rows: Raw[] = (list.data ?? []).filter((p: Raw) => p.heroImageUrl || p.media?.length);
  // Look closely only at the likeliest few: the list carries tours, the detail the rest.
  const shortlist = [...rows].sort((a, b) => toursOf(b).length - toursOf(a).length).slice(0, 6);
  const details = (await Promise.all(shortlist.map((p) => propertiesApi.get(p.slug).catch(() => null)))).filter(Boolean) as Raw[];
  const best = details.sort((a, b) => score(b) - score(a))[0] ?? rows[0];
  return best ? shape(best) : null;
}

export function useDemoProperty() {
  return useQuery({ queryKey: ['demo-property'], queryFn: pick, staleTime: 30 * 60_000, gcTime: 60 * 60_000 });
}

/** The page the demo drives: the standard design, so the guide always finds its way. */
export const demoPageUrl = (slug: string) => `/${slug}/preview?templateKey=CLASSIC&heroStyle=PHOTOS`;
