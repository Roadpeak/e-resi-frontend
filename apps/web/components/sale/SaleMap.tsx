'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { X } from 'lucide-react';
import type { Property } from '../../lib/types';
import { places } from './sale-filter';

// Leaflet touches window on import, so it stays out of the server bundle.
const PropertiesMapView = dynamic(() => import('../marketplace/PropertiesMapView').then((m) => m.PropertiesMapView), { ssr: false, loading: () => <div className="h-full w-full bg-[var(--s-fill)]" /> });

/** Every home that matches, on a map: the whole screen on phones, a large window on a computer. */
export function SaleMap({ properties, focusId, onClose }: { properties: Property[]; focusId: string | null; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    return () => { document.body.style.overflow = overflow; back?.focus?.({ preventScroll: true }); };
  }, []);
  return createPortal(
    <div className="social fixed inset-0 z-[70] flex items-center justify-center !bg-transparent" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/50" />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="sale-map-title"
        className="relative flex h-full w-full flex-col overflow-hidden bg-white outline-none lg:h-[86vh] lg:w-[min(1200px,92vw)] lg:rounded-3xl">
        <header className="flex shrink-0 items-center justify-between px-4 py-2.5 lg:px-6 lg:py-3.5">
          <h2 id="sale-map-title" className="text-[18px] lg:text-[20px]">{places(properties.length)} on the map</h2>
          <button type="button" onClick={onClose} aria-label="Close map" className="-mr-1 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><X size={22} /></button>
        </header>
        <div className="relative min-h-0 flex-1" data-lenis-prevent><PropertiesMapView properties={properties} focusPropertyId={focusId} /></div>
      </div>
    </div>,
    document.body,
  );
}
