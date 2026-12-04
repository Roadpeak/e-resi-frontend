'use client';

import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cdnImage } from '../../../lib/media/cdn';
import type { SectionCopy } from '../../../lib/branding/theme';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';
import { PropertyMediaLightbox } from '../PropertyMediaLightbox';
import { StreetViewButtons } from '../StreetViewButtons';
import { photosOf, placeOf } from './data';
import { Heading, wrap } from './ui';

/** Every photo at its own shape, in one long row to slide through. */
export function Photos({ property, copy, openedWithPhotos }: { property: Property; copy?: SectionCopy; /** The top of the page already showed the first three. */ openedWithPhotos: boolean }) {
  const all = photosOf(property);
  const [open, setOpen] = useState<number | null>(null);
  const row = useRef<HTMLDivElement>(null);
  if (all.length < 2) return null;
  // The ones not seen yet come first.
  const order = all.map((url, i) => ({ url, i }));
  const list = openedWithPhotos && all.length > 4 ? [...order.slice(3), ...order.slice(0, 3)] : order;
  const slide = (by: number) => row.current?.scrollBy({ left: by * row.current.clientWidth * 0.7, behavior: 'smooth' });
  const arrow = 'hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#dcdcd9] transition-colors hover:border-[#141414] sm:flex';
  const at = property.address?.coordinates;

  return (
    <div>
      <div className={wrap}>
        <Heading text="Have a look around" copy={copy}>
          <div className="flex flex-wrap items-center gap-2">
            <StreetViewButtons propertyName={property.name} photos={all} areaPhotos={property.areaPhotos} latitude={at?.lat} longitude={at?.lng} address={placeOf(property)} />
            <button type="button" aria-label="Earlier photos" onClick={() => slide(-1)} className={cn(arrow, 'ml-2')}><ChevronLeft size={20} /></button>
            <button type="button" aria-label="More photos" onClick={() => slide(1)} className={arrow}><ChevronRight size={20} /></button>
          </div>
        </Heading>
      </div>
      <div ref={row} className="scrollbar-hide flex gap-2.5 overflow-x-auto px-5 sm:gap-3 sm:px-[max(40px,calc((100vw-1360px)/2))]">
        {list.map(({ url, i }) => (
          <button key={url} type="button" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1} of ${all.length}`} className="group h-[300px] min-w-[200px] max-w-[88vw] shrink-0 cursor-pointer overflow-hidden rounded-[20px] bg-[#f3f3f1] sm:h-[480px] sm:min-w-[280px] sm:rounded-[24px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cdnImage(url, 1000, 520, 'fit')} alt={`${property.name}, photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]" />
          </button>
        ))}
      </div>
      <PropertyMediaLightbox open={open !== null} onClose={() => setOpen(null)} startAt={open ?? 0} propertyName={property.name} photos={all.map((url) => ({ id: url, url }))}
        areaPhotos={property.areaPhotos ?? []} latitude={at?.lat} longitude={at?.lng} address={placeOf(property)} />
    </div>
  );
}
