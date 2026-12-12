import { agentVerified, developerVerified } from '../../social/VerifiedBadge';
import type { resolveBranding } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { typeSize } from '../../../lib/api/unit-types';
import { formatPrice } from '../../../lib/utils';
import { groupUnitsByType, priceDisplayFor, typePriceLabel, typeSizeLabel } from '../../../lib/units/unit-types';
import { ownerLabel } from '../../../lib/owner-role';

/** Every photo once, the main one first. */
export const photosOf = (p: Property) => [...new Set([p.heroImageUrl, ...(p.galleryImages ?? [])].filter(Boolean))] as string[];

export const placeOf = (p: Property) => [p.address?.neighborhood?.replace(/ ward$/i, ''), p.address?.city].filter(Boolean).join(', ');

const numbers = (xs: (number | null | undefined)[]) => xs.filter((n): n is number => typeof n === 'number' && Number.isFinite(n));
const span = (xs: number[], say: (n: number) => string = String) => {
  const lo = Math.min(...xs);
  const hi = Math.max(...xs);
  return lo === hi ? say(lo) : `${say(lo)} to ${say(hi)}`;
};

/** The few numbers a buyer wants first. Only those this development really has. */
export function factsOf(p: Property): { value: string; label: string }[] {
  const homes = [...(p.units ?? []), ...(p.unitTypes ?? [])];
  const beds = numbers((homes.length ? homes : p.floorPlans ?? []).map((h) => h.bedrooms));
  const sizes = numbers((homes.length ? homes : p.floorPlans ?? []).map((h) => h.sqm)).filter((n) => n > 0);
  const done = p.completionDate ? new Date(p.completionDate) : null;
  return [
    ...(beds.length ? [{ value: span(beds, (n) => (n === 0 ? 'Studio' : `${n}`)), label: Math.max(...beds) === 1 && Math.min(...beds) === 1 ? 'Bedroom' : 'Bedrooms' }] : []),
    ...(sizes.length ? [{ value: `${span(sizes)} m²`, label: 'Home size' }] : []),
    ...(done && !Number.isNaN(done.getTime()) ? [{ value: done.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }), label: done.getTime() > Date.now() ? 'Ready in' : 'Completed' }] : []),
    ...(p.availableUnits > 0 ? [{ value: `${p.availableUnits}`, label: p.totalUnits > p.availableUnits ? `Homes left of ${p.totalUnits}` : p.availableUnits === 1 ? 'Home for sale' : 'Homes for sale' }] : []),
  ];
}

/** One kind of home: declared by the developer, or worked out from the units. */
export interface HomeType {
  key: string;
  name: string;
  bedrooms: number;
  bathrooms?: number;
  size: string | null;
  price: string | null;
  image?: string;
  left: number;
  total: number;
  about?: string | null;
  features: string[];
  /** Its own page. Kinds worked out from units have none: they open the list of units. */
  href?: string;
  unitIds: string[];
}

export function homeTypes(p: Property, prices?: Record<string, string> | null): HomeType[] {
  const declared = p.unitTypes ?? [];
  const cur = p.currency || 'KES';
  const loose = declared.length ? (p.units ?? []).filter((u) => !u.unitTypeId) : p.units ?? [];
  return [
    ...declared.map((t): HomeType => ({
      key: `type:${t.id}`, name: t.name, bedrooms: t.bedrooms, bathrooms: t.bathrooms, size: typeSize(t),
      price: priceDisplayFor(`type:${t.id}`, prices) === 'hidden' || !t.priceFrom ? null : `${t.priceTo && t.priceTo !== t.priceFrom ? 'From ' : ''}${formatPrice(t.priceFrom, cur)}`,
      image: t.coverImageUrl || t.media?.find((m) => m.type === 'PHOTO')?.url || t.floorPlanUrl || undefined,
      left: t.counts.available, total: t.counts.total, about: t.description, features: t.features ?? [],
      href: `/${p.slug}/types/${t.id}`, unitIds: (p.units ?? []).filter((u) => u.unitTypeId === t.id).map((u) => u.id),
    })),
    ...groupUnitsByType(loose, cur).map((t): HomeType => ({
      key: t.key, name: t.label, bedrooms: t.bedrooms, bathrooms: t.bathrooms, size: typeSizeLabel(t), price: typePriceLabel(t, priceDisplayFor(t.key, prices)),
      image: p.floorPlans?.find((f) => f.imageUrl && t.units.some((u) => u.floorPlanId === f.id))?.imageUrl,
      left: t.availableCount, total: t.units.length, features: [], unitIds: t.units.map((u) => u.id),
    })),
  ];
}

/** Who answers: the agent who listed it, or the developer. */
export function sellerOf(p: Property) {
  const a = p.listedByAgent;
  if (a) return { verified: agentVerified(a), name: a.displayName, image: a.photoUrl ?? a.logoUrl ?? null, role: a.kind === 'AGENCY' ? 'Agency selling this property' : 'Agent selling this property', href: `/agents/${a.id}` };
  const d = p.developer;
  return d?.name ? { verified: developerVerified(d), name: d.name, image: d.logoUrl ?? null, role: ownerLabel(d).seller, href: d.id ? `/developers/${d.id}` : null } : null;
}

type Resolved = ReturnType<typeof resolveBranding>;
export type ClassicBranding = Pick<Resolved, 'sections' | 'ctaLabel' | 'heroStyle' | 'heroOverlay' | 'navbarStyle' | 'navbar' | 'sectionCopy' | 'unitPriceDisplay' | 'whiteLabel'>;

/** What the page needs of the branding. The whole of it holds a function, which cannot be handed to the browser. */
export const forClassic = ({ sections, ctaLabel, heroStyle, heroOverlay, navbarStyle, navbar, sectionCopy, unitPriceDisplay, whiteLabel }: Resolved): ClassicBranding => ({ sections, ctaLabel, heroStyle, heroOverlay, navbarStyle, navbar, sectionCopy, unitPriceDisplay, whiteLabel });
