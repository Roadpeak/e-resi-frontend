'use client';

import { useState } from 'react';
import Link from 'next/link';
import { partnershipsApi } from '../../../../../lib/api/partnerships';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, DoorOpen, Home, Loader2,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { cn, formatPrice } from '../../../../../lib/utils';
import { apiClient, ApiError } from '../../../../../lib/api/client';
import { useMyProperties } from '../../../../../lib/api/queries';
import { useRentalPaths } from '../../../../../components/dashboard/PropertyBase';
import { managedListingsApi } from '../../../../../lib/api/managed-listings';
import { StandaloneRentalForm } from '../../../../../components/dashboard/StandaloneRentalForm';
import { tr } from '../../../../../lib/i18n';

interface PropertyUnit {
  id: string;
  /** Set when this row is a unit type rather than one physical unit. */
  typeId?: string;
  defaultTotal?: number;
  name: string;
  floor?: number | null;
  bedrooms: number;
  bathrooms?: number | null;
  sqm?: number | null;
  price: number;
  status: string;
}

interface UnitSelection {
  rent: string;
  furnishing: 'FURNISHED' | 'SEMI_FURNISHED' | 'UNFURNISHED';
  total: string;
  /** Layout being let — drives which unit-type videos a tenant sees. */
  unitType: string;
  showCinematicTour: boolean;
  show3DTour: boolean;
  showVRTour: boolean;
}

/** Layouts a unit can be let as — matches the media manager's unit types. */
const UNIT_TYPES = [
  'Studio', '1 Bedroom', '2 Bedroom', '3 Bedroom', '4 Bedroom',
  '5 Bedroom', 'Penthouse', 'Maisonette', 'Duplex', 'Townhouse',
] as const;

/** Best-guess layout from a unit's bedroom count. */
function defaultUnitType(bedrooms?: number | null): string {
  if (bedrooms === 0) return 'Studio';
  if (bedrooms && bedrooms >= 1 && bedrooms <= 5) return `${bedrooms} Bedroom`;
  return '2 Bedroom';
}

const FURNISHING = [
  { value: 'UNFURNISHED', label: 'Unfurnished' },
  { value: 'SEMI_FURNISHED', label: 'Semi-furnished' },
  { value: 'FURNISHED', label: 'Furnished' },
] as const;

const inputCls =
  'w-full rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-[15px] text-[#202124] placeholder-[#80868b] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20';
const labelCls = 'mb-1.5 block text-[13px] font-medium text-[#5f6368]';

export default function NewRentListingPage() {
  const { base, developments, newDevelopment, admin } = useRentalPaths();
  const { data: propertiesData, isLoading } = useMyProperties({ limit: 50 });
  // Agents can also let developments a developer assigned to them for letting.
  const { data: assigned } = useQuery({
    queryKey: ['agent', 'assignments', 'rent'],
    queryFn: () => partnershipsApi.myAssignments({ limit: 50 }),
    enabled: base === '/agent',
  });
  const properties = [
    ...(propertiesData?.items ?? []),
    ...(assigned?.data ?? [])
      .filter((a) => a.kind === 'RENT' && !(propertiesData?.items ?? []).some((p) => p.id === a.property.id))
      .map((a) => ({
        id: a.property.id, slug: a.property.slug, name: a.property.name,
        heroImageUrl: a.property.heroImageUrl ?? undefined,
        address: { city: a.property.city },
      })),
  ];

  // Two ways to list: one home on its own (BuyRentKenya-style, with its own
  // photos and a private exact location), or units inside a development.
  const [mode, setMode] = useState<'standalone' | 'development' | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, UnitSelection>>({});
  const [listingName, setListingName] = useState('');
  const [minLease, setMinLease] = useState('12');
  const [availableFrom, setAvailableFrom] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [createdCount, setCreatedCount] = useState(0);

  const selectedProperty = properties.find((p) => p.slug === selectedSlug);

  // full unit inventory for the chosen property
  const { data: detail, isLoading: unitsLoading } = useQuery({
    queryKey: ['dash-property', selectedSlug],
    queryFn: () => apiClient.get<{
      units: PropertyUnit[];
      unitTypes?: {
        id: string; name: string; bedrooms: number; bathrooms: number; sqm?: number | null;
        priceFrom?: number | null; counts: { available: number; total: number };
      }[];
      heroImageUrl?: string | null;
      neighborhood?: string | null;
      city?: string | null;
      currency: string;
    }>(`/properties/${selectedSlug}`),
    enabled: !!selectedSlug,
  });
  // Unit types first — one row lets a whole layout ("3 Bedroom · 200 sqft,
  // 12 available") instead of ticking twelve identical units.
  const units: PropertyUnit[] = [
    ...(detail?.unitTypes ?? []).map((t) => ({
      id: `type:${t.id}`, typeId: t.id, name: t.name, floor: null,
      bedrooms: t.bedrooms, bathrooms: t.bathrooms, sqm: t.sqm ?? null,
      price: t.priceFrom ?? 0, status: 'AVAILABLE', defaultTotal: t.counts.available || 1,
    })),
    ...(detail?.units ?? []),
  ];

  function pickProperty(slug: string, name: string) {
    setSelectedSlug(slug);
    setSelections({});
    setListingName(`${name} Rentals`);
    setError('');
  }

  function toggleUnit(unit: PropertyUnit) {
    setSelections((prev) => {
      const next = { ...prev };
      if (next[unit.id]) delete next[unit.id];
      else
        next[unit.id] = {
          rent: '',
          furnishing: 'UNFURNISHED',
          total: String(unit.defaultTotal ?? 1),
          unitType: defaultUnitType(unit.bedrooms),
          showCinematicTour: false,
          show3DTour: false,
          showVRTour: false,
        };
      return next;
    });
  }

  const chosen = units.filter((u) => selections[u.id]);

  async function handleSubmit() {
    setError('');
    if (!selectedProperty || !detail) return;
    if (chosen.length === 0) return setError(tr('Select at least one unit to list for rent.'));
    for (const u of chosen) {
      const rent = Number.parseFloat(selections[u.id].rent);
      if (!Number.isFinite(rent) || rent <= 0) {
        return setError(tr('Set a monthly rent for {u}.', { u: u.name }));
      }
    }

    setSubmitting(true);
    try {
      const rents = chosen.map((u) => Number.parseFloat(selections[u.id].rent));
      const listing = await apiClient.post<{ id: string; slug: string; managed?: { id: string } }>('/rent-listings', {
        propertySlug: selectedProperty.slug,
        name: listingName.trim() || `${selectedProperty.name} Rentals`,
        tagline: `Rental units at ${selectedProperty.name}`,
        neighborhood: detail.neighborhood ?? undefined,
        city: detail.city ?? undefined,
        heroImageUrl: detail.heroImageUrl ?? undefined,
        priceFrom: Math.min(...rents),
        priceTo: Math.max(...rents),
        minLeaseTerm: Number.parseInt(minLease, 10),
        availableFrom: availableFrom ? new Date(availableFrom).toISOString() : undefined,
      });

      for (const u of chosen) {
        const sel = selections[u.id];
        await apiClient.post(`/rent-listings/${listing.id}/units`, {
          label: u.name,
          // links the offer to the physical unit so it can be reserved
          unitId: u.typeId ? undefined : u.id,
          unitType: sel.unitType,
          showCinematicTour: sel.showCinematicTour,
          show3DTour: sel.show3DTour,
          showVRTour: sel.showVRTour,
          // carried from the property unit so tenants see "A12, 10th floor"
          floor: u.floor ?? undefined,
          bedrooms: u.bedrooms ?? 1,
          bathrooms: u.bathrooms ?? 1,
          sqm: u.sqm ?? undefined,
          pricePerMonth: Number.parseFloat(sel.rent),
          available: Number.parseInt(sel.total, 10) || 1,
          total: Number.parseInt(sel.total, 10) || 1,
          furnishing: sel.furnishing,
        });
      }
      // Emails the developer. If it fails the API retries it by itself.
      if (listing.managed) await managedListingsApi.publish(listing.managed.id).catch(() => undefined);
      setCreatedCount(chosen.length);
      setCreatedSlug(listing.slug);
    } catch (err) {
      setError(err instanceof ApiError ? tr(err.message) : tr('Could not create the rent listing.'));
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success ──
  if (createdSlug) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#e6f4ea]">
          <CheckCircle2 size={32} className="text-[#188038]" />
        </div>
        <h1 className="text-[26px] sm:text-[28px] font-normal text-[#202124]">{tr('Rent listing published')}</h1>
        <p className="mx-auto mt-3 max-w-md text-base text-[#5f6368]">
          {tr('{createdCount} unit type{s} listed — tenants can now inquire and book viewings.', { createdCount, s: createdCount === 1 ? '' : 's' })}
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link
            href={`/rent/${createdSlug}`}
            target="_blank"
            className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] transition-colors"
          >
            {tr('View live listing')} <ArrowRight size={15} />
          </Link>
          <Link
            href={`${base}/rentals`}
            className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] transition-colors"
          >
            {tr('Back to rentals')}
          </Link>
        </div>
      </div>
    );
  }

  const modes = [
    {
      key: 'standalone' as const, icon: Home, title: tr('A single home'),
      body: tr('One apartment or house with its own photos. Keep the exact location private until tenants contact you.'),
    },
    {
      key: 'development' as const, icon: Building2, title: tr('Units in a development'),
      body: admin ? tr('Offer unit types from a development we run, with its tours and gallery.') : tr('Offer unit types from one of your developments, with its tours and gallery.'),
    },
  ];

  return (
    <div className="mx-auto max-w-4xl">
      <Link href={`${base}/rentals`} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#1a73e8] hover:text-[#1765cc]">
        <ArrowLeft size={14} /> {tr('Rentals')}
      </Link>
      <h1 className="mt-3 text-[26px] sm:text-[28px] font-normal text-[#202124]">{tr('List a rental')}</h1>
      <p className="mt-1 text-base text-[#5f6368]">
        {mode === 'development'
          ? admin ? tr('Pick a development we run, choose which units to offer and set the monthly rent. It uses the developer contact already on it.')
          : tr('Pick one of your developments, choose which units to offer, set the monthly rent — done.')
          : admin ? tr('One home for a landlord looking for a tenant, or units in a development we run.')
          : tr('List one home on its own, or offer units from a development.')}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {modes.map((m) => {
          const active = mode === m.key;
          return (
            <button key={m.key} type="button" onClick={() => setMode(m.key)}
              className={cn(
                'flex items-start gap-3 rounded-3xl border p-4 text-left transition-all cursor-pointer',
                active ? 'border-[#1a73e8] ring-1 ring-[#1a73e8] bg-[#e8f0fe]/40' : 'border-[#dadce0] bg-white hover:bg-[#f8f9fa]',
              )}>
              <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', active ? 'picked bg-[#1a73e8] text-white' : 'bg-[#f1f3f4] text-[#5f6368]')}>
                <m.icon size={18} />
              </span>
              <span>
                <span className="block text-[15px] font-medium text-[#202124]">{tr(m.title)}</span>
                <span className="mt-0.5 block text-[13px] text-[#5f6368]">{tr(m.body)}</span>
              </span>
            </button>
          );
        })}
      </div>

      {mode === 'standalone' && <StandaloneRentalForm base={base} admin={admin} />}

      {mode === 'development' && (<>

      {/* ── Step 1: property ── */}
      <div className="mt-8">
        <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-[#5f6368]">{tr('1 · Select property')}</p>
        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <Loader2 size={22} className="animate-spin text-[#80868b]" />
          </div>
        ) : properties.length === 0 ? (
          <div className="mt-3 rounded-3xl border border-dashed border-[#dadce0] p-8 text-center">
            <p className="text-base text-[#5f6368]">{admin ? tr('No developments are run by us yet.') : tr('You have no developments yet.')}</p>
            <Link href={newDevelopment} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] transition-colors">
              {tr('Add a development')} <ArrowRight size={14} />
            </Link>
          </div>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {properties.map((p) => {
              const active = selectedSlug === p.slug;
              return (
                <button
                  key={p.id}
                  onClick={() => pickProperty(p.slug, p.name)}
                  className={cn(
                    'relative flex items-center gap-3 rounded-3xl border p-4 text-left transition-all cursor-pointer',
                    active
                      ? 'border-[#1a73e8] ring-1 ring-[#1a73e8] bg-[#e8f0fe]/40'
                      : 'border-[#dadce0] bg-white hover:bg-[#f8f9fa]',
                  )}
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#f1f3f4]">
                    {p.heroImageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.heroImageUrl} alt={p.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#80868b]">
                        <Building2 size={18} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-[#202124]">{p.name}</p>
                    <p className="truncate text-[13px] text-[#5f6368]">{p.address?.city || '—'}</p>
                  </div>
                  {active && (
                    <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#1a73e8] text-white">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Step 2: units ── */}
      <AnimatePresence>
        {selectedSlug && (
          <motion.div
            key={selectedSlug}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-8"
          >
            <p className="text-[13px] font-medium uppercase tracking-[0.08em] text-[#5f6368]">{tr('2 · Choose units & set rent')}</p>

            {unitsLoading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 size={22} className="animate-spin text-[#80868b]" />
              </div>
            ) : units.length === 0 ? (
              <div className="mt-3 rounded-3xl border border-dashed border-[#dadce0] p-8 text-center">
                <DoorOpen size={20} className="mx-auto text-[#80868b]" />
                <p className="mt-2 text-base text-[#5f6368]">
                  {tr('{selectedProperty} has no units yet — add them first, then list them for rent.', { selectedProperty: selectedProperty?.name })}
                </p>
                <Link
                  href={`${developments}/${selectedSlug}/units`}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] transition-colors"
                >
                  {tr('Add units')} <ArrowRight size={14} />
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-3 overflow-hidden rounded-3xl border border-[#dadce0] bg-white">
                  <ul className="divide-y divide-[#f1f3f4]">
                    {units.map((u) => {
                      const sel = selections[u.id];
                      return (
                        <li key={u.id} className="px-5 py-4">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              onClick={() => toggleUnit(u)}
                              aria-label={tr('Select {u}', { u: u.name })}
                              className={cn(
                                'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer',
                                sel ? 'picked border-[#1a73e8] bg-[#1a73e8] text-white' : 'border-[#dadce0] bg-white hover:border-[#80868b]',
                              )}
                            >
                              {sel && <Check size={12} strokeWidth={3} />}
                            </button>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[15px] font-medium text-[#202124]">{u.name}</p>
                              <p className="text-[13px] text-[#5f6368]">
                                {[
                                  u.bedrooms ? tr('{bedrooms} bed', { bedrooms: u.bedrooms }) : null,
                                  u.bathrooms ? tr('{bathrooms} bath', { bathrooms: u.bathrooms }) : null,
                                  u.sqm ? `${u.sqm} m²` : null,
                                  u.typeId
                                    ? tr('unit type · {total} available', { total: u.defaultTotal ?? 0 })
                                    : tr('sale price {price}', { price: formatPrice(u.price, detail?.currency ?? 'KES') }),
                                ].filter(Boolean).join(' · ')}
                              </p>
                            </div>
                          </div>
                          <AnimatePresence>
                            {sel && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-3 grid gap-3 pl-8 sm:grid-cols-3">
                                  <div>
                                    <label className={labelCls}>{tr('Monthly rent ({currency})', { currency: detail?.currency ?? tr('KES') })}</label>
                                    <input
                                      value={sel.rent}
                                      onChange={(e) => setSelections((prev) => ({ ...prev, [u.id]: { ...prev[u.id], rent: e.target.value.replace(/[^\d.]/g, '') } }))}
                                      inputMode="numeric"
                                      placeholder="85000"
                                      className={inputCls}
                                    />
                                  </div>
                                  <div>
                                    <label className={labelCls}>{tr('Furnishing')}</label>
                                    <select
                                      value={sel.furnishing}
                                      onChange={(e) => setSelections((prev) => ({ ...prev, [u.id]: { ...prev[u.id], furnishing: e.target.value as UnitSelection['furnishing'] } }))}
                                      className={inputCls}
                                    >
                                      {FURNISHING.map((f) => (
                                        <option key={f.value} value={f.value}>{tr(f.label)}</option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <label className={labelCls}>{tr('Units available')}</label>
                                    <input
                                      value={sel.total}
                                      onChange={(e) => setSelections((prev) => ({ ...prev, [u.id]: { ...prev[u.id], total: e.target.value.replace(/\D/g, '') } }))}
                                      inputMode="numeric"
                                      placeholder="1"
                                      className={inputCls}
                                    />
                                  </div>
                                  <div>
                                    <label className={labelCls}>{tr('Unit type')}</label>
                                    <select
                                      value={sel.unitType}
                                      onChange={(e) => setSelections((prev) => ({ ...prev, [u.id]: { ...prev[u.id], unitType: e.target.value } }))}
                                      className={inputCls}
                                    >
                                      {UNIT_TYPES.map((t) => (
                                        <option key={t} value={t}>{tr(t)}</option>
                                      ))}
                                    </select>
                                  </div>
                                </div>

                                {/* Which of the property's tours a tenant sees for this unit type */}
                                <div className="mt-3 pl-8">
                                  <label className={labelCls}>{tr('Show tours for this unit type')}</label>
                                  <div className="flex flex-wrap gap-2">
                                    {([
                                      ['showCinematicTour', 'Cinematic'],
                                      ['show3DTour', '3D tour'],
                                      ['showVRTour', 'VR / 360°'],
                                    ] as const).map(([key, label]) => (
                                      <button
                                        key={key}
                                        type="button"
                                        onClick={() => setSelections((prev) => ({ ...prev, [u.id]: { ...prev[u.id], [key]: !prev[u.id][key] } }))}
                                        className={cn(
                                          'rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
                                          sel[key]
                                            ? 'picked bg-[#1a73e8] text-white'
                                            : 'border border-[#dadce0] bg-white text-[#5f6368] hover:bg-[#f1f3f4]',
                                        )}
                                      >
                                        {tr(label)}
                                      </button>
                                    ))}
                                  </div>
                                  <p className="mt-1.5 text-[12px] text-[#80868b]">
                                    {tr('Uses the videos uploaded for {unitType} on the property page.', { unitType: tr(sel.unitType) })}
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* listing settings */}
                <div className="mt-4 rounded-3xl border border-[#dadce0] bg-white p-5">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div>
                      <label className={labelCls}>{tr('Listing name')}</label>
                      <input value={listingName} onChange={(e) => setListingName(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls}>{tr('Minimum lease')}</label>
                      <select value={minLease} onChange={(e) => setMinLease(e.target.value)} className={inputCls}>
                        {['1', '3', '6', '12', '24'].map((m) => (
                          <option key={m} value={m}>{tr('{m} month{s}', { m: tr(m), s: m === '1' ? '' : 's' })}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>{tr('Available from')}</label>
                      <input type="date" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} className={inputCls} />
                    </div>
                  </div>
                </div>

                {error && <p className="mt-4 rounded-xl bg-[#fce8e6] px-4 py-2.5 text-sm text-[#c5221f]">{tr(error)}</p>}

                <div className="mt-6 flex items-center justify-between">
                  <p className="text-sm text-[#5f6368]">
                    {tr('{chosenCount} unit type{s} selected', { chosenCount: chosen.length, s: chosen.length === 1 ? '' : 's' })}
                  </p>
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || chosen.length === 0}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-6 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
                  >
                    {submitting ? (
                      <>{tr('Publishing')} <Loader2 size={15} className="animate-spin" /></>
                    ) : (
                      <>{tr('Publish rent listing')} <ArrowRight size={15} /></>
                    )}
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      </>)}
    </div>
  );
}
