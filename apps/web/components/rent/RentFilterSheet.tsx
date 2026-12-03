'use client';

import { useMemo, useState } from 'react';
import type { FurnishingType, RentFilters, RentListing } from '../../lib/types';
import { Chip, FilterSheet, Group, MoneyField } from '../social/FilterSheet';
import { FURNISHING, activeCount, areasOf, filterRentals, rentLabel } from './rent-filter';

const BANDS: [number | undefined, number | undefined][] = [[undefined, 50e3], [50e3, 100e3], [100e3, 200e3], [200e3, 400e3], [400e3, undefined]];

/** Every filter in one sheet: from the bottom on phones, centred on a computer. */
export function RentFilterSheet({ all, value, onClose, onApply }: {
  all: RentListing[]; value: RentFilters; onClose: () => void; onApply: (f: RentFilters) => void;
}) {
  const [draft, setDraft] = useState(value);

  const cities = useMemo(() => [...new Set(all.map((l) => l.address.city).filter(Boolean))], [all]);
  const areas = useMemo(() => areasOf(all.filter((l) => !draft.city || l.address.city === draft.city)), [all, draft.city]);
  // A range typed the wrong way round still means something.
  const flipped = !!draft.priceMin && !!draft.priceMax && draft.priceMin > draft.priceMax;
  const ready = flipped ? { ...draft, priceMin: draft.priceMax, priceMax: draft.priceMin } : draft;
  const n = filterRentals(all, ready).length;
  const set = (patch: Partial<RentFilters>) => setDraft((d) => ({ ...d, ...patch }));

  const chip = (key: string, label: React.ReactNode, on: boolean, pick: () => void) => <Chip key={key} on={on} onClick={pick}>{label}</Chip>;
  const group = (title: string, children: React.ReactNode) => <Group title={title}>{children}</Group>;

  return (
    <FilterSheet onClose={onClose} onClear={() => setDraft({ query: draft.query, sortBy: 'newest' })} canClear={activeCount(draft) > 0}
      onApply={() => onApply(ready)} canApply={n > 0} applyLabel={n === 0 ? 'No homes match' : `Show ${n} home${n === 1 ? '' : 's'}`}>
      {cities.length > 1 && group('City', cities.map((c) => chip(c, c, draft.city === c, () => set({ city: draft.city === c ? undefined : c, neighborhood: undefined }))))}
      {areas.length > 0 && group('Area', areas.slice(0, 24).map((a) => chip(a.name, <>{a.name} <span className="font-normal opacity-60">{a.count}</span></>, draft.neighborhood === a.name, () => set({ neighborhood: draft.neighborhood === a.name ? undefined : a.name }))))}
      <section>
        <h3 className="mb-3 text-[16px] font-bold">Rent per month</h3>
        <div className="flex flex-wrap gap-2">
          {BANDS.map(([min, max]) => {
            const on = draft.priceMin === min && draft.priceMax === max;
            return chip(rentLabel(min, max), rentLabel(min, max), on, () => set({ priceMin: on ? undefined : min, priceMax: on ? undefined : max }));
          })}
        </div>
        <div className="mt-4 flex gap-3"><MoneyField label="From" value={draft.priceMin} onChange={(v) => set({ priceMin: v })} /><MoneyField label="To" value={draft.priceMax} onChange={(v) => set({ priceMax: v })} /></div>
      </section>
      {group('Bedrooms', [0, 1, 2, 3, 4].map((b) => chip(String(b), b === 0 ? 'Studio' : b === 4 ? '4+' : String(b), draft.bedrooms === b, () => set({ bedrooms: draft.bedrooms === b ? undefined : b }))))}
      {group('Furnishing', (Object.keys(FURNISHING) as FurnishingType[]).map((f) => chip(f, FURNISHING[f], draft.furnishing === f, () => set({ furnishing: draft.furnishing === f ? undefined : f }))))}
      {group('Tour it from your phone', [
        chip('cinematic', 'Video tour', !!draft.showCinematicTour, () => set({ showCinematicTour: draft.showCinematicTour ? undefined : true })),
        chip('3d', '3D tour', !!draft.show3DTour, () => set({ show3DTour: draft.show3DTour ? undefined : true })),
      ])}
      {group('Show first', ([['newest', 'Newest'], ['price_asc', 'Lowest rent'], ['price_desc', 'Highest rent']] as const).map(([k, label]) => chip(k, label, (draft.sortBy ?? 'newest') === k, () => set({ sortBy: k }))))}
    </FilterSheet>
  );
}
