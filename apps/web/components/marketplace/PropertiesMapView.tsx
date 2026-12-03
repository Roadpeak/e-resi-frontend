'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import L from 'leaflet';
import { X } from 'lucide-react';
import type { Property } from '../../lib/types';
import { countOf, rangeOf } from '../rent/rent-filter';
import { handover, homesOf, salePrice } from '../sale/sale-filter';
import 'leaflet/dist/leaflet.css';

interface Props {
  properties: Property[];
  /** Property id to fly to and open the popup for — set by "View on map" on a card. */
  focusPropertyId?: string | null;
}

/** Nairobi — the fallback view when nothing has coordinates yet. */
const DEFAULT_CENTER: [number, number] = [-1.2864, 36.8172];
const DEFAULT_ZOOM = 11;

/**
 * The marker is built as an HTML string, so a development name containing
 * `<` or `&` would otherwise break the pin — or inject markup.
 */
function escapeHtml(v: string) {
  return v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** "9.2M", "$175K": short enough to sit on a pin. Shillings go without saying. */
function pinLabel(p: Property) {
  if (!p.priceFrom) return 'Ask';
  const n = p.priceFrom >= 1e6 ? `${Number((p.priceFrom / 1e6).toFixed(1))}M` : `${Math.round(p.priceFrom / 1e3)}K`;
  return p.currency === 'USD' ? `$${n}` : p.currency && p.currency !== 'KES' ? `${p.currency} ${n}` : n;
}

export function PropertiesMapView({ properties, focusPropertyId }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const [selected, setSelected] = useState<Property | null>(null);
  const selectedId = selected?.id;

  // Only properties with real coordinates can be plotted.
  const located = useMemo(
    () =>
      properties.filter(
        (p) =>
          typeof p.address?.coordinates?.lat === 'number' &&
          typeof p.address?.coordinates?.lng === 'number' &&
          p.address.coordinates.lat !== 0 &&
          p.address.coordinates.lng !== 0,
      ),
    [properties],
  );

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: true,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    // The panel can still be laying out when the map is created; Leaflet needs
    // to be told once it has real dimensions or it renders a single tile.
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    /**
     * A second pass once any opening animation has settled.
     *
     * The map now opens inside a panel that arrives on a scale transform.
     * A transform does not change layout size, so the observer above never
     * fires for it, and Leaflet keeps whatever height it measured mid-flight
     * — which showed as a grey band where the top of the map should be.
     */
    const settle = setTimeout(() => map.invalidateSize(), 400);

    return () => {
      clearTimeout(settle);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Sync markers whenever the result set changes.
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markersRef.current.clear();

    located.forEach((property) => {
      const on = property.id === selectedId;
      const icon = L.divIcon({
        className: '',
        html: `<span style="display:inline-flex;align-items:center;height:34px;padding:0 13px;border-radius:999px;
          background:${on ? '#fe2c55' : property.status === 'SOLD_OUT' ? '#6f7076' : '#000'};color:#fff;border:2px solid #fff;
          font:700 14px/1 var(--font-tiktok),Arial,sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.3);
          white-space:nowrap;cursor:pointer;transform:translate(-50%,-50%);">${escapeHtml(pinLabel(property))}</span>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([property.address.coordinates.lat, property.address.coordinates.lng], {
        icon,
        title: property.name,
        alt: `${property.name}, ${pinLabel(property)}`,
        zIndexOffset: on ? 1000 : 0,
      })
        .on('click', () => setSelected(property))
        .addTo(layer);

      markersRef.current.set(property.id, marker);
    });
  }, [located, selectedId]);

  // Frame the results: fit to all pins, or centre on a lone one.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (located.length > 1) {
      const bounds = L.latLngBounds(
        located.map(
          (p) => [p.address.coordinates.lat, p.address.coordinates.lng] as [number, number],
        ),
      );
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 15 });
    } else if (located.length === 1) {
      map.setView([located[0].address.coordinates.lat, located[0].address.coordinates.lng], 14);
    }
  }, [located]);

  // Drop the popup if its property leaves the result set.
  useEffect(() => {
    if (selected && !located.some((p) => p.id === selected.id)) setSelected(null);
  }, [located, selected]);

  // "View on map" — scroll this exact pin into view and open its popup.
  useEffect(() => {
    const map = mapRef.current;
    const el = containerRef.current;
    if (!map || !el || !focusPropertyId) return;
    const property = located.find((p) => p.id === focusPropertyId);
    if (!property) return;

    // A container with no dimensions is either display:hidden or still
    // laying out. flyTo animates against that pixel size, so running it here
    // threw and took the whole page down with a client-side exception —
    // which is what happened on mobile, where this panel is hidden and the
    // fullscreen overlay had only just been mounted.
    let cancelled = false;
    const focus = () => {
      if (cancelled || !mapRef.current || !containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      if (width < 1 || height < 1) return false;
      // Leaflet caches the container size at creation; without this the
      // fly lands off-centre on a panel that has just appeared.
      mapRef.current.invalidateSize();
      mapRef.current.flyTo(
        [property.address.coordinates.lat, property.address.coordinates.lng],
        15,
        { duration: 0.8 },
      );
      setSelected(property);
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return true;
    };

    if (focus() === false) {
      // Not laid out yet — try again on the next frame rather than throwing.
      const raf = requestAnimationFrame(() => { focus(); });
      return () => { cancelled = true; cancelAnimationFrame(raf); };
    }
    return () => { cancelled = true; };
  }, [focusPropertyId, located]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#e8eaed]">
      <div ref={containerRef} className="h-full w-full" />

      {located.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 top-4 z-[500] flex justify-center">
          <span className="rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-medium text-gray-600 shadow-sm">
            No mapped locations for these results
          </span>
        </div>
      )}

      {selected && (
        <div className="absolute inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-[500] mx-auto max-w-[420px] rounded-2xl bg-white p-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.25)]">
          <Link href={`/${selected.slug}`} className="flex items-center gap-3.5 pr-9">
            <span className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-[var(--s-fill)]">
              {selected.heroImageUrl && <Image src={selected.heroImageUrl} alt="" fill className="object-cover" sizes="92px" />}
            </span>
            <span className="min-w-0">
              <span className="block text-[17px] font-bold leading-6">{selected.priceFrom ? `From ${salePrice(selected.priceFrom, selected.currency)}` : 'Price on request'}</span>
              <span className="block truncate text-[15px] font-semibold">{selected.name}</span>
              <span className="block truncate text-[14px] text-[var(--s-muted)]">
                {[selected.address.neighborhood || selected.address.city, countOf(rangeOf(homesOf(selected).map((h) => h.bedrooms), true), 'bed'), handover(selected)].filter(Boolean).join(' · ')}
              </span>
            </span>
          </Link>
          <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="absolute right-1.5 top-1.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-[var(--s-fill)]"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
