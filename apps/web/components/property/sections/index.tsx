import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { AmenitiesSection } from './Amenities';
import { BookingSection } from './Booking';
import { ClimateSection } from './Climate';
import { LocationSection } from './Location';
import { hasTours } from './has-tours';
import { ToursSection } from './Tours';

export { hasTours };

/** Ids of the sections made here. They run the full width and bring their own ground and room. */
export const WIDE_SECTIONS = ['tours', 'location', 'insights', 'booking'] as const;

/**
 * The sections every development has, dressed for one template. What they do is
 * the same everywhere; how they look is set in skins.ts.
 */
export function sharedSections({ property, template, copy, ctaLabel }: {
  property: Property; template: string; copy: (id: string) => SectionCopy; ctaLabel?: string;
}): Record<(typeof WIDE_SECTIONS)[number], React.ReactNode> {
  return {
    tours: hasTours(property) ? <ToursSection property={property} template={template} copy={copy('tours')} /> : null,
    location: <LocationSection property={property} template={template} copy={copy('location')} />,
    insights: (
      <>
        <div id="amenities" className="scroll-mt-24"><AmenitiesSection property={property} template={template} copy={copy('insights')} /></div>
        <div id="weather" className="scroll-mt-24"><ClimateSection property={property} template={template} /></div>
      </>
    ),
    booking: <BookingSection property={property} template={template} copy={copy('booking')} ctaLabel={ctaLabel} />,
  };
}
