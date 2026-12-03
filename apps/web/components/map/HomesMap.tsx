'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import maplibregl from 'maplibre-gl';
import type { Property } from '../../lib/types';
import { countOf, rangeOf } from '../rent/rent-filter';
import { handover, homesOf, salePrice } from '../sale/sale-filter';
import { PLAIN, mapStyle } from './map-style';

/** Nairobi, when nothing has a place yet. */
const START: [number, number] = [36.8172, -1.2864];

/** "9.2M", "$175K": short enough to sit on a tag. Shillings go without saying. */
function tagLabel(p: Property) {
  if (!p.priceFrom) return 'Ask';
  const n = p.priceFrom >= 1e6 ? `${Number((p.priceFrom / 1e6).toFixed(1))}M` : `${Math.round(p.priceFrom / 1e3)}K`;
  return p.currency === 'USD' ? `$${n}` : p.currency && p.currency !== 'KES' ? `${p.currency} ${n}` : n;
}

const at = (p: Property): [number, number] => [p.address.coordinates.lng, p.address.coordinates.lat];

interface Tag { home: Property; marker: maplibregl.Marker; el: HTMLButtonElement; text: string }

/** Homes for sale as price tags on a map. Where tags would cover each other, some shrink to dots until you zoom in. */
export function HomesMap({ properties, focusId, inPage = false }: {
  properties: Property[];
  /** Opens at this home. */
  focusId?: string | null;
  /** Sits in a scrolling page: one finger scrolls past it, two move the map. */
  inPage?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const tags = useRef<Tag[]>([]);
  const chosen = useRef<string | null>(null);
  const [selected, setSelected] = useState<Property | null>(null);
  const [failed, setFailed] = useState(false);
  const located = useMemo(() => properties.filter((p) => p.address?.coordinates?.lat && p.address.coordinates.lng), [properties]);

  /** Tags keep their price where there is room for it, the chosen one first. */
  const arrange = useRef(() => {
    const m = map.current;
    if (!m) return;
    const placed: [number, number, number][] = [];
    const order = [...tags.current].sort((a, b) => Number(b.home.id === chosen.current) - Number(a.home.id === chosen.current));
    order.forEach(({ home, el, text }, i) => {
      const { x, y } = m.project(at(home));
      const half = (text.length * 8.5 + 28) / 2;
      const room = placed.every(([px, py, ph]) => Math.abs(px - x) > half + ph + 2 || Math.abs(py - y) > 36);
      const on = home.id === chosen.current;
      if (room) placed.push([x, y, half]);
      el.dataset.dot = String(!room);
      el.dataset.on = String(on);
      el.style.zIndex = on ? '1000' : room ? String(500 - i) : '1';
    });
  });

  useEffect(() => {
    let gone = false;
    let seen: ResizeObserver | undefined;
    void mapStyle().then((style) => {
      if (gone || !box.current) return;
      try {
        const m = new maplibregl.Map({
          container: box.current, style, center: START, zoom: 11, minZoom: 5, maxZoom: 18, dragRotate: false, pitchWithRotate: false,
          cooperativeGestures: inPage, attributionControl: { compact: true }, fadeDuration: 150,
        });
        m.touchZoomRotate.disableRotation();
        m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
        m.on('move', () => arrange.current());
        // Nothing drawn after a while, or a style it refuses: plain streets beat an empty page.
        let drawn = false;
        const plain = () => { if (!drawn && map.current === m) { drawn = true; m.setStyle(PLAIN); } };
        const wait = setTimeout(plain, 12_000);
        m.once('load', () => { drawn = true; clearTimeout(wait); });
        m.on('error', () => { if (!m.style?.stylesheet) plain(); });
        m.once('remove', () => clearTimeout(wait));
        map.current = m;
        seen = new ResizeObserver(() => m.resize());
        seen.observe(box.current);
        setStarted(true);
      } catch {
        // Very old phones and locked-down browsers cannot draw it.
        setFailed(true);
      }
    });
    return () => { gone = true; seen?.disconnect(); map.current?.remove(); map.current = null; };
  }, [inPage]);
  const [started, setStarted] = useState(false);

  // One tag per home, and all of them in view.
  useEffect(() => {
    const m = map.current;
    if (!m || !started) return;
    tags.current = located.map((home) => {
      const el = document.createElement('button');
      const text = tagLabel(home);
      el.type = 'button';
      el.className = 'home-tag';
      el.dataset.sold = String(home.status === 'SOLD_OUT');
      el.setAttribute('aria-label', `${home.name}, ${text}`);
      const face = document.createElement('span');
      face.textContent = text;
      el.append(face);
      el.addEventListener('click', (e) => { e.stopPropagation(); setSelected(home); });
      return { home, el, text, marker: new maplibregl.Marker({ element: el }).setLngLat(at(home)).addTo(m) };
    });
    const focus = located.find((p) => p.id === focusId);
    if (focus) { m.jumpTo({ center: at(focus), zoom: 15 }); setSelected(focus); }
    else if (located.length > 1) {
      const all = located.reduce((b, p) => b.extend(at(p)), new maplibregl.LngLatBounds(at(located[0]), at(located[0])));
      m.fitBounds(all, { padding: 60, maxZoom: 15, duration: 0 });
    } else if (located.length === 1) m.jumpTo({ center: at(located[0]), zoom: 14.5 });
    arrange.current();
    return () => { tags.current.forEach((t) => t.marker.remove()); tags.current = []; };
  }, [located, started, focusId]);

  useEffect(() => { chosen.current = selected?.id ?? null; arrange.current(); }, [selected]);
  useEffect(() => { setSelected((s) => (s && located.some((p) => p.id === s.id) ? s : null)); }, [located]);

  return (
    <div className="relative isolate h-full w-full overflow-hidden bg-[#f3f4f6]">
      <div ref={box} className="isolate h-full w-full" />
      {(failed || (started && located.length === 0)) && (
        <p className="pointer-events-none absolute inset-x-0 top-5 mx-auto w-fit rounded-full bg-white px-4 py-2 text-[14.5px] font-semibold shadow-md">{failed ? 'The map cannot be shown in this browser' : 'No homes to show on the map'}</p>
      )}
      {selected && (
        <div className="absolute inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-10 mx-auto max-w-[420px] rounded-2xl bg-white p-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.25)]">
          <Link href={`/${selected.slug}`} className="flex items-center gap-3.5 pr-9">
            <span className="relative h-[92px] w-[92px] shrink-0 overflow-hidden rounded-xl bg-[var(--s-fill)]">
              {selected.heroImageUrl && <Image src={selected.heroImageUrl} alt="" fill className="object-cover" sizes="92px" />}
            </span>
            <span className="min-w-0">
              <span className="block text-[17px] font-bold leading-6">{selected.priceFrom ? `From ${salePrice(selected.priceFrom, selected.currency)}` : 'Price on request'}</span>
              <span className="block truncate text-[15px] font-semibold">{selected.name}</span>
              <span className="block truncate text-[14px] text-[var(--s-muted)]">{[selected.address.neighborhood || selected.address.city, countOf(rangeOf(homesOf(selected).map((h) => h.bedrooms), true), 'bed')].filter(Boolean).join(' · ')}</span>
              <span className="block truncate text-[14px] text-[var(--s-muted)]">{handover(selected)}</span>
            </span>
          </Link>
          <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="absolute right-1.5 top-1.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full hover:bg-[var(--s-fill)]"><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
