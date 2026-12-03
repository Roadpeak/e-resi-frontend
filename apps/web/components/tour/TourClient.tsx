'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import { StreetView } from './StreetView';
import { TourFrame } from './TourFrame';
import type { TourData, TourKind } from '../../lib/tour/data';

const Wait = () => <div className="fixed inset-0 z-50 flex items-center justify-center bg-black"><Loader2 size={36} className="animate-spin text-white" /></div>;
// three.js reads the window as it loads, so these can only run in the browser.
const Tour3D = dynamic(() => import('./Tour3D'), { ssr: false, loading: Wait });
const TourVR = dynamic(() => import('./TourVR'), { ssr: false, loading: Wait });
const TourFilm = dynamic(() => import('./TourFilm'), { ssr: false, loading: Wait });

export function TourClient({ tour, kind }: { tour: TourData; kind: TourKind }) {
  if (kind === '3d') return <Tour3D tour={tour} />;
  if (kind === 'vr') return <TourVR tour={tour} />;
  if (kind === 'film') return <TourFilm tour={tour} />;
  return <TourFrame tour={tour} kind="street">{tour.place && <div className="absolute inset-x-0 bottom-0 top-0 bg-white pt-[68px] sm:pt-[76px]"><StreetView {...tour.place} name={tour.name} /></div>}</TourFrame>;
}
