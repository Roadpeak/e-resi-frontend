import type { PropertiesQuery } from '../../lib/api/properties';
import type { Property, PropertyCategory, PropertyFilters } from '../../lib/types';
import { formatPrice } from '../../lib/utils';

export const KIND: Record<string, string> = {
  APARTMENT: 'Apartments', VILLA: 'Villas', TOWNHOUSE: 'Townhouses', PENTHOUSE: 'Penthouses', OFFICE: 'Offices', COMMERCIAL: 'Commercial', LAND: 'Land',
};

/** What the API is asked for. "Ready" is worked out from handover dates: published homes are all "active". */
export function saleQuery(f: PropertyFilters, locked?: PropertyCategory): PropertiesQuery {
  return {
    search: f.query, category: locked ?? f.category, city: f.city, neighborhood: f.neighborhood,
    ...(f.status === 'ACTIVE' ? { ready: true } : { status: f.status }),
    priceMin: f.priceMin, priceMax: f.priceMax, bedrooms: f.bedrooms, has3DTour: f.has3DTour, hasVRTour: f.hasVRTour, sortBy: f.sortBy,
  };
}

/** One listing is a whole building or estate, so counts say so. */
export const places = (n: number) => `${n} development${n === 1 ? '' : 's'}`;

/** How many filters are on, leaving out the search box and the order. */
export const activeCount = (f: PropertyFilters, locked?: string) =>
  [!locked && f.category, f.status, f.city, f.neighborhood, f.priceMin || f.priceMax, f.bedrooms, f.has3DTour, f.hasVRTour].filter(Boolean).length;

/** "KES 9.2M", "KES 6M". */
export const salePrice = (amount: number, currency: string) => formatPrice(amount, currency).replace('.0M', 'M');

/** "Ready Dec 2029", "Ready now", "Off plan", or nothing when nobody has said. */
export function handover(p: Pick<Property, 'completionDate' | 'status'>): string | null {
  const d = p.completionDate ? new Date(p.completionDate) : null;
  if (d && !Number.isNaN(d.getTime())) {
    return d.getTime() > Date.now() ? `Ready ${d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }).replace('Sept', 'Sep')}` : 'Ready now';
  }
  return p.status === 'OFF_PLAN' ? 'Off plan' : null;
}

/** The sizes on offer, from whichever list the endpoint sent. */
export const homesOf = (p: Property) => (p.homes?.length ? p.homes : p.unitTypes?.length ? p.unitTypes : p.units ?? []);

/** "1.2 km away". Positions are rounded, so nothing finer than 100 metres. */
export const away = (km?: number | null) => (km == null ? null : `${km < 10 ? Math.max(0.1, km).toFixed(1) : Math.round(km)} km away`);
