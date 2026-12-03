import type { FurnishingType, RentFilters, RentListing } from '../../lib/types';

export const FURNISHING: Record<FurnishingType, string> = { furnished: 'Furnished', semi_furnished: 'Semi-furnished', unfurnished: 'Unfurnished' };

export const formatRent = (price: number, currency: string) => `${currency} ${Math.round(price).toLocaleString('en-KE')}`;

/** "1–3", "Studio", "2", or null when the listing has no units yet. */
export function rangeOf(nums: number[], studio = false): string | null {
  const n = nums.filter((x) => Number.isFinite(x) && (studio || x > 0));
  if (!n.length) return null;
  const lo = Math.min(...n);
  const hi = Math.max(...n);
  const one = (v: number) => (studio && v === 0 ? 'Studio' : String(v));
  return lo === hi ? one(lo) : `${one(lo)}–${hi}`;
}

/** "2 beds", "Studio", "1–3 baths". */
export function countOf(range: string | null, word: string) {
  if (!range || range === 'Studio') return range;
  return `${range} ${word}${range === '1' ? '' : 's'}`;
}

/** Narrowed by everything but the typed search, which the server handles. */
export function filterRentals(listings: RentListing[], f: RentFilters): RentListing[] {
  const out = listings.filter((l) => {
    if (f.city && l.address.city !== f.city) return false;
    if (f.neighborhood && l.address.neighborhood !== f.neighborhood) return false;
    if (f.furnishing && l.furnishing !== f.furnishing && !l.units.some((u) => u.furnishing === f.furnishing)) return false;
    // "On request" has no price to compare.
    if ((f.priceMin || f.priceMax) && !l.priceFrom) return false;
    if (f.priceMin && Math.max(l.priceTo, l.priceFrom) < f.priceMin) return false;
    if (f.priceMax && l.priceFrom > f.priceMax) return false;
    if (f.bedrooms !== undefined && !l.units.some((u) => (f.bedrooms! >= 4 ? u.bedrooms >= 4 : u.bedrooms === f.bedrooms))) return false;
    if (f.show3DTour && !l.show3DTour) return false;
    if (f.showCinematicTour && !l.showCinematicTour) return false;
    return true;
  });
  // Whatever the order, homes nobody can take any more come last.
  const gone = (l: RentListing) => Number(l.status === 'fully_let');
  const price = (l: RentListing) => l.priceFrom || Infinity;
  if (f.sortBy === 'price_asc') return out.sort((a, b) => gone(a) - gone(b) || price(a) - price(b));
  if (f.sortBy === 'price_desc') return out.sort((a, b) => gone(a) - gone(b) || b.priceFrom - a.priceFrom);
  return out.sort((a, b) => gone(a) - gone(b) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/** Areas with homes in them, the fullest first, each with a photo of one. */
export function areasOf(listings: { address: { neighborhood?: string; city: string }; heroImageUrl: string }[]) {
  const found = new Map<string, { name: string; count: number; image: string }>();
  for (const l of listings) {
    const name = l.address.neighborhood || l.address.city;
    if (!name) continue;
    const hit = found.get(name);
    if (hit) { hit.count += 1; hit.image ||= l.heroImageUrl; } else found.set(name, { name, count: 1, image: l.heroImageUrl });
  }
  return [...found.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** How many filters are on, leaving out the search box and the order. */
export const activeCount = (f: RentFilters) =>
  [f.city, f.neighborhood, f.furnishing, f.priceMin || f.priceMax, f.show3DTour, f.showCinematicTour].filter(Boolean).length + (f.bedrooms === undefined ? 0 : 1);

const short = (n: number) => (n >= 1_000_000 ? `${Number((n / 1_000_000).toFixed(1))}M` : n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));
export function rentLabel(min?: number, max?: number) {
  if (!min && !max) return 'Price';
  if (!min) return `Up to ${short(max!)}`;
  return max ? `${short(min)} – ${short(max)}` : `${short(min)}+`;
}
