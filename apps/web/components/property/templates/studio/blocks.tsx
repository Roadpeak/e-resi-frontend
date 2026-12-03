'use client';

import type { ReactNode } from 'react';
import type { Property, RentListing } from '../../../../lib/types';
import type { SectionCopy } from '../../../../lib/branding/theme';
import { StreetViewButtons } from '../../StreetViewButtons';
import { sharedSections, WIDE_SECTIONS } from '../../sections';
import { brandVars, skinFor } from '../../sections/skins';
import { PropertyRentListings } from '../../PropertyRentListings';
import {
  KitConstruction, KitFloorPlans, KitGallery, KitUnits, type KitStyle,
} from '../kit';

/** Props every studio template receives from the page. */
export interface StudioTemplateProps {
  property: Property;
  /** Which template this is, for the sections all of them share. */
  templateKey?: string;
  ctaLabel?: string;
  overlay?: boolean;
  /** Section ids to render, in the developer's order. */
  sections: string[];
  whiteLabel?: boolean;
  sectionCopy?: Record<string, SectionCopy>;
  unitPriceDisplay?: Record<string, string> | null;
  rentListings?: RentListing[];
}

/**
 * The sections whose behaviour is shared — units, floor plans, booking,
 * location, construction, tours — built in a template's own KitStyle.
 * `overview` is left to each template: it is where their signatures live.
 */
export function standardBlocks(
  p: StudioTemplateProps,
  style: KitStyle,
  overrides: Partial<Record<string, ReactNode>> = {},
): Record<string, ReactNode> {
  const { property } = p;
  const copy = (id: string) => p.sectionCopy?.[id] ?? {};
  const where = [property.address?.neighborhood, property.address?.city].filter(Boolean).join(', ');
  const base: Record<string, ReactNode> = {
    gallery: property.galleryImages?.length ? (
      <div className="space-y-5">
        <KitGallery images={property.galleryImages} name={property.name} style={style} copy={copy('gallery')} />
        <StreetViewButtons
          propertyName={property.name}
          photos={property.galleryImages}
          areaPhotos={property.areaPhotos}
          latitude={property.address?.coordinates?.lat}
          longitude={property.address?.coordinates?.lng}
          address={where}
          tone={style.onDark ? 'dark' : 'light'}
        />
      </div>
    ) : null,
    units: property.units?.length || property.unitTypes?.length ? (
      <KitUnits
        units={property.units}
        unitTypes={property.unitTypes}
        currency={property.currency}
        propertySlug={property.slug}
        style={style}
        copy={copy('units')}
        priceDisplay={p.unitPriceDisplay}
      />
    ) : null,
    floorplans: property.floorPlans?.length
      ? <KitFloorPlans floorPlans={property.floorPlans} style={style} copy={copy('floorplans')} />
      : null,
    construction: property.constructionUpdates?.length
      ? <KitConstruction updates={property.constructionUpdates} style={style} copy={copy('construction')} />
      : null,
    rentals: p.rentListings?.length ? <PropertyRentListings listings={p.rentListings} /> : null,
    ...sharedSections({ property, template: p.templateKey ?? 'CLASSIC', copy, ctaLabel: p.ctaLabel }),
  };
  return { ...base, ...overrides };
}

/** Sections that render their own <section id> or span the viewport. */
const SELF_ANCHORED = new Set(['rentals']);
const WIDE = new Set<string>(WIDE_SECTIONS);
const FULL_BLEED = WIDE;

/**
 * Lays out the developer's sections in their order, each wrapped in the
 * template's chrome, with the template's signature pieces slotted in after
 * the section they belong to. A signature piece only appears when its anchor
 * section does, so hiding "Location" also hides what hangs off it.
 */
export function StudioSections({
  templateKey,
  sections,
  blocks,
  after = {},
  wrapClass,
  bleed = [],
}: {
  templateKey?: string;
  sections: string[];
  blocks: Record<string, ReactNode>;
  after?: Partial<Record<string, ReactNode>>;
  /** Classes for the padded wrapper of section i. */
  wrapClass: (id: string, i: number) => string;
  /** Extra ids this template renders full-width without the wrapper. */
  bleed?: string[];
}) {
  const visible = sections.filter((id) => blocks[id] || after[id]);
  const fullBleed = new Set([...FULL_BLEED, ...bleed]);
  const brand = brandVars(skinFor(templateKey));
  return (
    <>
      {visible.map((id, i) => (
        <div key={id} style={WIDE.has(id) ? undefined : brand}>
          {!blocks[id] ? null : fullBleed.has(id) ? (
            <div id={SELF_ANCHORED.has(id) ? undefined : id} className="scroll-mt-24">{blocks[id]}</div>
          ) : (
            <section id={SELF_ANCHORED.has(id) ? undefined : id} className={`scroll-mt-24 ${wrapClass(id, i)}`}>
              <div className="mx-auto max-w-[1240px]">{blocks[id]}</div>
            </section>
          )}
          {after[id] ?? null}
        </div>
      ))}
    </>
  );
}
