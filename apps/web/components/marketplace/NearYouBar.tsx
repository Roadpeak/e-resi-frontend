'use client';

import { Loader2, LocateFixed, MapPin } from 'lucide-react';
import { useVisitorLocation } from '../../lib/stores/visitor-location.store';
import type { NearMeta } from '../../lib/api/properties';

const PROBLEMS = {
  blocked: 'Location is blocked for this site. Allow it in your browser’s site settings, then try again.',
  declined: 'We need your permission to find homes near you.',
  unavailable: 'We couldn’t find your exact location. Check that location is on, or choose an area in the filters.',
} as const;

/** Says which homes come first and why, and lets the visitor change it. */
export function NearYouBar({ near, sorted, onShowNearest }: {
  /** How the list on screen was ordered, from the API. */
  near: NearMeta | null;
  /** The visitor chose another order, such as price. */
  sorted: boolean;
  onShowNearest: () => void;
}) {
  const { position, locating, problem, locate, stop } = useVisitorLocation();
  const pill = 'inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full text-[15px] font-bold text-black hover:opacity-70 disabled:cursor-default disabled:opacity-50';

  if (!sorted && near?.exact) {
    return (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-[var(--s-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <MapPin size={16} className="shrink-0 text-black" />
          {near.area ? `Nearest first, around ${near.area}` : 'Nearest to you first'}
        </span>
        <button type="button" onClick={stop} className="cursor-pointer py-1 font-bold text-black hover:opacity-70">
          Stop using my location
        </button>
      </p>
    );
  }

  const text = problem ? PROBLEMS[problem]
    : sorted || locating ? null
      : position?.exact ? 'We don’t have homes near you yet, so here is everything.'
        : near && position?.city ? `Showing homes around ${position.city} first`
          : null;

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <button
        type="button"
        disabled={locating}
        className={pill}
        onClick={() => { onShowNearest(); if (!position?.exact || !sorted) locate(); }}
      >
        {locating ? <Loader2 size={17} className="animate-spin" /> : <LocateFixed size={17} />}
        {locating ? 'Finding homes near you' : 'Near me'}
      </button>
      {text && <p role="status" className="text-[14.5px] text-[var(--s-muted)]">{text}</p>}
    </div>
  );
}
