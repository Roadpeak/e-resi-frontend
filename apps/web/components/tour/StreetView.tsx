'use client';

import { useState } from 'react';
import { ExternalLink, Map, PersonStanding, Satellite } from 'lucide-react';
import { cn } from '../../lib/utils';

type Look = 'street' | 'map' | 'satellite';

const LOOKS: { key: Look; label: string; Icon: typeof Map }[] = [
  { key: 'street', label: 'Street view', Icon: PersonStanding },
  { key: 'map', label: 'Map', Icon: Map },
  { key: 'satellite', label: 'From above', Icon: Satellite },
];

/** Steps away to try, in metres north and east: near first, then further out. */
const NEARBY = [[0, 0], [70, 0], [0, 70], [-70, 0], [0, -70], [100, 100], [-100, 100], [-100, -100], [100, -100]] as const;

/**
 * The road outside, from Google, with the map and the view from above beside it.
 *
 * Google has not driven every street, and does not tell a page when there is
 * nothing to show: the box is simply empty. "Look nearby" moves along to the next
 * road over, the map and the view from above are always one tap away, and Google
 * Maps itself opens with the same spot.
 */
export function StreetView({ latitude, longitude, name, first = 'street', zoom = 16 }: {
  latitude: number; longitude: number; name: string; first?: Look; zoom?: number;
}) {
  const [look, setLook] = useState<Look>(first);
  const [step, setStep] = useState(0);
  const here = `${latitude},${longitude}`;
  const [north, east] = NEARBY[step]!;
  const road = `${(latitude + north / 111320).toFixed(6)},${(longitude + east / (111320 * Math.cos((latitude * Math.PI) / 180))).toFixed(6)}`;
  const src: Record<Look, string> = {
    street: `https://www.google.com/maps?layer=c&cbll=${road}&cbp=11,0,0,0,0&output=svembed`,
    map: `https://maps.google.com/maps?q=${here}&z=${zoom}&output=embed`,
    satellite: `https://maps.google.com/maps?q=${here}&z=${zoom + 2}&t=k&output=embed`,
  };
  const open = look === 'street'
    ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${road}`
    : `https://www.google.com/maps/search/?api=1&query=${here}`;
  return (
    <div className="flex h-full w-full flex-col bg-white">
      <iframe key={`${look}${step}`} src={src[look]} title={`${LOOKS.find((l) => l.key === look)!.label} of ${name}`} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade"
        allow="accelerometer; gyroscope; fullscreen" className="min-h-0 w-full flex-1 border-0 bg-[#e9e9ea]" />
      <div className="flex shrink-0 flex-col items-center gap-x-4 gap-y-1.5 p-2.5 pb-[max(10px,env(safe-area-inset-bottom))] md:flex-row-reverse md:justify-center">
        {look === 'street' && (
          <p className="flex items-center gap-1 text-[14px] font-semibold text-[#2b2c31]">
            {step ? 'This is a road nearby.' : 'No picture here?'}
            <button type="button" onClick={() => setStep((n) => (n + 1) % NEARBY.length)} className="ml-1 h-9 rounded-full bg-[#f2f2f2] px-3.5 font-bold text-black hover:bg-[#e9e9ea]">{step ? 'Another' : 'Look nearby'}</button>
          </p>
        )}
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="What to show" className="flex h-12 items-center rounded-full bg-[#f2f2f2] p-1">
            {LOOKS.map(({ key, label, Icon }) => (
              <button key={key} type="button" role="tab" aria-selected={look === key} onClick={() => setLook(key)} className={cn('flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[14px] font-bold transition-colors sm:px-4 sm:text-[15px]', look === key ? 'bg-black text-white' : 'text-black hover:bg-[#e4e4e6]')}>
                <Icon size={17} aria-hidden className="hidden min-[400px]:block" />{label}
              </button>
            ))}
          </div>
          <a href={open} target="_blank" rel="noreferrer" aria-label="Open in Google Maps" title="Open in Google Maps" className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f2f2f2] text-black hover:bg-[#e4e4e6]"><ExternalLink size={19} /></a>
        </div>
      </div>
    </div>
  );
}
