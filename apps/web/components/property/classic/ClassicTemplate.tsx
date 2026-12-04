'use client';

import type { Property, RentListing } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { sharedSections, WIDE_SECTIONS } from '../sections';
import { ClassicFooter } from './ClassicFooter';
import { ClassicHero } from './ClassicHero';
import { ClassicNav, PhoneBar } from './ClassicNav';
import { homeTypes, photosOf, type ClassicBranding } from './data';
import { Homes } from './Homes';
import { Plans, Progress, Rentals } from './More';
import { Overview } from './Overview';
import { Photos } from './Photos';
import { wrap } from './ui';

/** Sections that bring their own ground and room. */
const WIDE = new Set<string>(WIDE_SECTIONS);

/**
 * The page every development has until its owner picks another design.
 *
 * It has to look good with whatever there is: one photo or forty, one kind of home
 * or a whole tower, no description at all. So it is white and black with the photos
 * as the only colour, nothing is written on top of them, and a part with nothing to
 * show is left out. A colour the developer picks takes over the buttons.
 *
 * Used by the public page and by the dashboard's preview, so they cannot differ.
 */
export function ClassicTemplate({ property, branding: b, rentListings = [], preview }: { property: Property; branding: ClassicBranding; rentListings?: RentListing[]; preview?: boolean }) {
  const copy = (id: string) => b.sectionCopy?.[id] ?? {};
  const photosFirst = !['CINEMATIC', 'SPLIT', 'MINIMAL'].includes(b.heroStyle);
  const blocks: Record<string, React.ReactNode> = {
    overview: <Overview property={property} copy={copy('overview')} ctaLabel={b.ctaLabel} />,
    // Up to three photos are all in view at the top already.
    gallery: photosOf(property).length > (photosFirst ? 3 : 1) ? <Photos property={property} copy={copy('gallery')} openedWithPhotos={photosFirst} /> : null,
    floorplans: property.floorPlans?.some((f) => f.imageUrl) ? <Plans plans={property.floorPlans} name={property.name} copy={copy('floorplans')} /> : null,
    units: homeTypes(property).length ? <Homes property={property} copy={copy('units')} prices={b.unitPriceDisplay} /> : null,
    rentals: rentListings.some((l) => l.units?.length) ? <Rentals listings={rentListings} photo={property.heroImageUrl} copy={copy('rentals')} /> : null,
    construction: property.constructionUpdates?.length ? <Progress updates={property.constructionUpdates} name={property.name} copy={copy('construction')} /> : null,
    ...sharedSections({ property, template: 'CLASSIC', copy, ctaLabel: b.ctaLabel }),
  };
  const shown = b.sections.filter((id) => blocks[id]);

  return (
    <div
      id="top"
      className="min-h-screen bg-white text-[#141414]"
      style={{
        '--brand': 'var(--brand-custom, #141414)', '--brand-on': 'var(--brand-custom-on, #ffffff)',
      } as React.CSSProperties}
    >
      <ClassicNav property={property} ctaLabel={b.ctaLabel} navbarStyle={b.navbarStyle} navbar={b.navbar} sections={shown} preview={preview} />
      <ClassicHero property={property} heroStyle={b.heroStyle} ctaLabel={b.ctaLabel} overlay={b.heroOverlay} />
      {shown.map((id) => (WIDE.has(id)
        ? <div key={id} id={id} className="scroll-mt-16">{blocks[id]}</div>
        : <section key={id} id={id} className={cn('scroll-mt-16 py-12 sm:py-20', id !== 'gallery' && wrap)}>{blocks[id]}</section>))}
      <ClassicFooter property={property} sections={shown} whiteLabel={b.whiteLabel} />
      <PhoneBar property={property} ctaLabel={b.ctaLabel} />
    </div>
  );
}
