'use client';

import { useMemo, useState } from 'react';
import { useProperties } from '../../lib/api/queries';
import type { Property, PropertyCategory, PropertyFilters } from '../../lib/types';
import { areasOf, rentLabel } from '../rent/rent-filter';
import { Chip, FilterSheet, Group, MoneyField } from '../social/FilterSheet';
import { KIND, activeCount, places, saleQuery } from './sale-filter';

const BANDS: [number | undefined, number | undefined][] = [[undefined, 8e6], [8e6, 12e6], [12e6, 20e6], [20e6, 50e6], [50e6, undefined]];

/** Every filter for homes for sale, with how many there are before you apply. */
export function SaleFilterSheet({ all, value, locked, nearest, onClose, onApply }: {
  all: Property[]; value: PropertyFilters; locked?: PropertyCategory; nearest: boolean; onClose: () => void; onApply: (f: PropertyFilters) => void;
}) {
  const [draft, setDraft] = useState(value);
  const set = (patch: Partial<PropertyFilters>) => setDraft((d) => ({ ...d, ...patch }));
  const cities = useMemo(() => [...new Set(all.map((p) => p.address.city).filter(Boolean))], [all]);
  const areas = useMemo(() => areasOf(all.filter((p) => !draft.city || p.address.city === draft.city)), [all, draft.city]);
  const kinds = useMemo(() => [...new Set(all.map((p) => p.category))], [all]);
  // A range typed the wrong way round still means something.
  const flipped = !!draft.priceMin && !!draft.priceMax && draft.priceMin > draft.priceMax;
  const ready = flipped ? { ...draft, priceMin: draft.priceMax, priceMax: draft.priceMin } : draft;
  const { data, isPlaceholderData } = useProperties({ ...saleQuery(ready, locked), sortBy: undefined, limit: 1 }, { keep: true });
  const n = isPlaceholderData ? undefined : data?.total;

  return (
    <FilterSheet onClose={onClose} canClear={activeCount(draft, locked) > 0} onClear={() => setDraft({ query: draft.query, sortBy: 'featured' })}
      onApply={() => onApply(ready)} canApply={n !== 0} applyLabel={n === undefined ? 'Show results' : n === 0 ? 'Nothing matches' : `Show ${places(n)}`}>
      {cities.length > 1 && <Group title="City">{cities.map((c) => <Chip key={c} on={draft.city === c} onClick={() => set({ city: draft.city === c ? undefined : c, neighborhood: undefined })}>{c}</Chip>)}</Group>}
      {areas.length > 0 && <Group title="Area">{areas.slice(0, 24).map((a) => <Chip key={a.name} on={draft.neighborhood === a.name} onClick={() => set({ neighborhood: draft.neighborhood === a.name ? undefined : a.name })}>{a.name} <span className="font-normal opacity-60">{a.count}</span></Chip>)}</Group>}
      {!locked && kinds.length > 1 && <Group title="Type">{kinds.map((k) => <Chip key={k} on={draft.category === k} onClick={() => set({ category: draft.category === k ? undefined : k })}>{KIND[k] ?? k}</Chip>)}</Group>}
      <section>
        <h3 className="mb-3 text-[16px] font-bold">Starting price</h3>
        <div className="flex flex-wrap gap-2">
          {BANDS.map(([min, max]) => {
            const on = draft.priceMin === min && draft.priceMax === max;
            return <Chip key={rentLabel(min, max)} on={on} onClick={() => set({ priceMin: on ? undefined : min, priceMax: on ? undefined : max })}>{rentLabel(min, max)}</Chip>;
          })}
        </div>
        <div className="mt-4 flex gap-3">
          <MoneyField label="From" digits={11} value={draft.priceMin} onChange={(v) => set({ priceMin: v })} />
          <MoneyField label="To" digits={11} value={draft.priceMax} onChange={(v) => set({ priceMax: v })} />
        </div>
      </section>
      <Group title="Bedrooms">{[1, 2, 3, 4].map((b) => <Chip key={b} on={draft.bedrooms === b} onClick={() => set({ bedrooms: draft.bedrooms === b ? undefined : b })}>{b}+</Chip>)}</Group>
      <Group title="When you can move in">
        <Chip on={draft.status === 'ACTIVE'} onClick={() => set({ status: draft.status === 'ACTIVE' ? undefined : 'ACTIVE' })}>Ready now</Chip>
        <Chip on={draft.status === 'OFF_PLAN'} onClick={() => set({ status: draft.status === 'OFF_PLAN' ? undefined : 'OFF_PLAN' })}>Off plan</Chip>
        <Chip on={draft.status === 'SOLD_OUT'} onClick={() => set({ status: draft.status === 'SOLD_OUT' ? undefined : 'SOLD_OUT' })}>Sold out</Chip>
      </Group>
      <Group title="Tour it from your phone">
        <Chip on={!!draft.has3DTour} onClick={() => set({ has3DTour: draft.has3DTour ? undefined : true })}>3D tour</Chip>
        <Chip on={!!draft.hasVRTour} onClick={() => set({ hasVRTour: draft.hasVRTour ? undefined : true })}>VR tour</Chip>
      </Group>
      <Group title="Show first">
        {([['featured', nearest ? 'Nearest' : 'A mix'], ['newest', 'Newest'], ['price_asc', 'Lowest price'], ['price_desc', 'Highest price']] as const)
          .map(([k, label]) => <Chip key={k} on={(draft.sortBy ?? 'featured') === k} onClick={() => set({ sortBy: k })}>{label}</Chip>)}
      </Group>
    </FilterSheet>
  );
}
