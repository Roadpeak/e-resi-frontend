'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, BedDouble, Eye, EyeOff, ImagePlus, Loader2, Pencil, Trash2, Check, X,
} from 'lucide-react';
import { rentListingsApi } from '../../../../../lib/api/rent-listings';
import { ApiError } from '../../../../../lib/api/client';
import { formatPrice, cn } from '../../../../../lib/utils';
import { AreaSearchInput } from '../../../../../components/dashboard/AreaSearchInput';
import { useRentalPaths } from '../../../../../components/dashboard/PropertyBase';
import { ManagedListingBar } from '../../../../../components/admin/ManagedListingBar';
import { RentalStats } from '../../../../../components/dashboard/RentalStats';
import { tr, trIn } from '../../../../../lib/i18n';

const inputCls =
  'w-full rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-[15px] text-[#202124] placeholder-[#80868b] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20';
const labelCls = 'mb-1.5 block text-[13px] font-medium text-[#5f6368]';
const cardCls = 'rounded-3xl border border-[#dadce0] bg-white p-5';

const STATUSES = [
  { key: 'AVAILABLE', label: 'Available', cls: 'bg-[#e6f4ea] text-[#188038]' },
  { key: 'PARTIALLY_AVAILABLE', label: 'Partially available', cls: 'bg-[#fef7e0] text-[#b06000]' },
  { key: 'FULLY_LET', label: 'Fully let', cls: 'bg-[#f1f3f4] text-[#5f6368]' },
  { key: 'ARCHIVED', label: 'Archived', cls: 'bg-[#f1f3f4] text-[#5f6368]' },
];

const FURNISHINGS = ['FURNISHED', 'SEMI_FURNISHED', 'UNFURNISHED'];

/** ISO timestamp → yyyy-mm-dd for a date input, which rejects the full form. */
const toDateInput = (v?: string | null) => (v ? v.slice(0, 10) : '');

export default function EditRentalPage() {
  const { base, developments, admin } = useRentalPaths();
  const { slug } = useParams<{ slug: string }>();
  const queryClient = useQueryClient();

  const { data: listing, isLoading, isError } = useQuery({
    queryKey: ['rent-listing', slug],
    queryFn: () => rentListingsApi.get(slug),
    retry: false,
  });

  const [form, setForm] = useState({
    name: '', tagline: '', description: '', neighborhood: '', city: '',
    priceFrom: '', priceTo: '', minLeaseTerm: '', availableFrom: '',
    furnishing: 'UNFURNISHED', features: '',
  });
  const [uploading, setUploading] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!listing) return;
    setForm({
      name: listing.name ?? '',
      tagline: listing.tagline ?? '',
      description: listing.description ?? '',
      neighborhood: listing.neighborhood ?? '',
      city: listing.city ?? '',
      priceFrom: listing.priceFrom != null ? String(listing.priceFrom) : '',
      priceTo: listing.priceTo != null ? String(listing.priceTo) : '',
      minLeaseTerm: listing.minLeaseTerm != null ? String(listing.minLeaseTerm) : '',
      availableFrom: toDateInput(listing.availableFrom),
      furnishing: listing.furnishing ?? 'UNFURNISHED',
      features: (listing.features ?? []).join(', '),
    });
  }, [listing]);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['rent-listing', slug] });
    queryClient.invalidateQueries({ queryKey: ['rent-listings', 'mine'] });
  }

  const save = useMutation({
    mutationFn: () =>
      rentListingsApi.update(listing!.id, {
        name: form.name.trim() || undefined,
        tagline: form.tagline.trim() || undefined,
        description: form.description.trim() || undefined,
        features: form.features.split(',').map((f) => f.trim()).filter(Boolean),
        neighborhood: form.neighborhood.trim() || undefined,
        city: form.city.trim() || undefined,
        furnishing: form.furnishing,
        // Empty means "leave it alone", not "set to zero" — sending 0 would
        // advertise a free rental.
        priceFrom: form.priceFrom ? Number(form.priceFrom) : undefined,
        priceTo: form.priceTo ? Number(form.priceTo) : undefined,
        minLeaseTerm: form.minLeaseTerm ? Number(form.minLeaseTerm) : undefined,
        // The API expects a full ISO datetime; a date input gives yyyy-mm-dd.
        availableFrom: form.availableFrom
          ? new Date(form.availableFrom).toISOString()
          : undefined,
      }),
    onSuccess: () => {
      invalidate();
      setError('');
      setToast(tr('Changes saved'));
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not save')),
  });

  const changeStatus = useMutation({
    mutationFn: (status: string) => rentListingsApi.setStatus(listing!.id, status),
    onSuccess: (l) => {
      invalidate();
      setError('');
      setToast(tr('Status set to {status}', { status: tr((l.status ?? '').replace(/_/g, ' ').toLowerCase()) }));
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not change status')),
  });

  const toggleLocation = useMutation({
    mutationFn: () => rentListingsApi.update(listing!.id, { hideExactLocation: !listing!.hideExactLocation }),
    onSuccess: (l) => {
      invalidate();
      setToast(l.hideExactLocation ? tr('Exact location is now private') : tr('Exact location is now shown'));
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not save')),
  });

  async function addPhotos(list: FileList | null) {
    if (!list || !listing) return;
    const files = Array.from(list).filter((f) => f.type.startsWith('image/'));
    const existing = (listing.media ?? []).length;
    setError('');
    try {
      for (let i = 0; i < files.length; i++) {
        setUploading(tr('Uploading {i} of {filesCount}…', { i: i + 1, filesCount: files.length }));
        await rentListingsApi.addPhoto(listing.id, files[i], !listing.heroImageUrl && i === 0, existing + i);
      }
      invalidate();
      setToast(tr('{filesCount} photo{s} added', { filesCount: files.length, s: files.length === 1 ? '' : 's' }));
      setTimeout(() => setToast(''), 4000);
    } catch (e) {
      setError(e instanceof ApiError ? tr(e.message) : tr('Could not upload'));
    } finally {
      setUploading('');
    }
  }

  const removePhoto = useMutation({
    mutationFn: (mediaId: string) => rentListingsApi.removePhoto(mediaId),
    onSuccess: () => { invalidate(); },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not remove photo')),
  });

  // One unit type open for editing at a time: rent, available and total.
  const [editingUnit, setEditingUnit] = useState<string | null>(null);
  const [unitForm, setUnitForm] = useState({ pricePerMonth: '', available: '', total: '' });
  const saveUnit = useMutation({
    mutationFn: (unitId: string) => rentListingsApi.updateUnit(listing!.id, unitId, {
      pricePerMonth: unitForm.pricePerMonth ? Number(unitForm.pricePerMonth) : undefined,
      available: unitForm.available !== '' ? Number(unitForm.available) : undefined,
      total: unitForm.total !== '' ? Number(unitForm.total) : undefined,
    }),
    onSuccess: () => {
      invalidate();
      setEditingUnit(null);
      setError('');
      setToast(tr('Unit type updated'));
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not update unit')),
  });

  const removeUnit = useMutation({
    mutationFn: (unitId: string) => rentListingsApi.removeUnit(listing!.id, unitId),
    onSuccess: () => {
      invalidate();
      setError('');
      setToast(tr('Unit type removed'));
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not remove unit')),
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 size={28} className="animate-spin text-[#80868b]" />
      </div>
    );
  }
  if (isError || !listing) {
    return (
      <div className="py-16 text-center">
        <p className="text-[15px] text-[#5f6368]">{tr('This rental listing could not be found.')}</p>
        <Link
          href={`${base}/rentals`}
          className="mt-4 inline-flex items-center gap-1.5 text-[15px] font-medium text-[#1a73e8] hover:text-[#1765cc]"
        >
          <ArrowLeft size={15} /> {tr('All rentals')}
        </Link>
      </div>
    );
  }

  const units = listing.rentUnits ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`${base}/rentals`}
            className="inline-flex items-center gap-1 text-[13px] text-[#5f6368] transition-colors hover:text-[#202124]"
          >
            <ArrowLeft size={16} /> {tr('All rentals')}
          </Link>
          <h1 className="mt-2 text-[26px] font-normal text-[#202124]">{listing.name}</h1>
          <p className="text-[14px] text-[#5f6368]">
            {[listing.neighborhood, listing.city].filter(Boolean).join(', ') || tr('Location not set')}
            {listing.property?.name && <> {tr('· part of {name}', { name: listing.property.name })}</>}
          </p>
        </div>

        <div className="flex gap-2">
          <a
            href={`/rent/${listing.slug}`}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] transition-colors hover:bg-[#f8fbff]"
          >
            <Eye size={15} /> {tr('View live')}
          </a>
          <button
            type="button"
            onClick={() => { setError(''); save.mutate(); }}
            disabled={save.isPending}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-40"
          >
            {save.isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            {tr('Save changes')}
          </button>
        </div>
      </div>

      {toast && <p className="rounded-2xl bg-[#e6f4ea] px-4 py-3 text-[14px] text-[#188038]">{tr(toast)}</p>}
      {error && <p className="rounded-2xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">{tr(error)}</p>}

      {admin && <ManagedListingBar kind="rental" slug={listing.slug} />}

      <RentalStats id={listing.id} />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {/* Details */}
          <section className={cardCls}>
            <h2 className="mb-4 text-[16px] font-medium text-[#202124]">{tr('Listing details')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className={labelCls}>{tr('Listing name')}</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>{tr('Tagline')}</label>
                <input
                  value={form.tagline}
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  placeholder={tr('One line describing these rentals')}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>{tr('Description')}</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={4}
                  placeholder={tr('Layout, light, finishes, what\'s nearby')}
                  className={inputCls}
                />
              </div>
              {!listing.property && (
                <div className="sm:col-span-2">
                  <label className={labelCls}>{tr('Features (comma-separated)')}</label>
                  <input
                    value={form.features}
                    onChange={(e) => setForm({ ...form, features: e.target.value })}
                    placeholder={tr('Parking, Borehole, Backup generator, CCTV')}
                    className={inputCls}
                  />
                </div>
              )}
              <div>
                <label className={labelCls}>{tr('Neighbourhood')}</label>
                <AreaSearchInput
                  value={form.neighborhood}
                  onChange={(neighborhood) => setForm((f) => ({ ...f, neighborhood }))}
                  placeholder={tr('Search e.g. Westlands, Kilimani')}
                  inputClassName={inputCls}
                  onPick={(a) => setForm((f) => ({ ...f, city: a.city ?? f.city }))}
                />
              </div>
              <div>
                <label className={labelCls}>{tr('City')}</label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{tr('Rent from ({currency})', { currency: listing.currency })}</label>
                <input
                  type="number"
                  value={form.priceFrom}
                  onChange={(e) => setForm({ ...form, priceFrom: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{tr('Rent to ({currency})', { currency: listing.currency })}</label>
                <input
                  type="number"
                  value={form.priceTo}
                  onChange={(e) => setForm({ ...form, priceTo: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{tr('Minimum lease (months)')}</label>
                <input
                  type="number"
                  value={form.minLeaseTerm}
                  onChange={(e) => setForm({ ...form, minLeaseTerm: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>{tr('Available from')}</label>
                <input
                  type="date"
                  value={form.availableFrom}
                  onChange={(e) => setForm({ ...form, availableFrom: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>{tr('Furnishing')}</label>
                <select
                  value={form.furnishing}
                  onChange={(e) => setForm({ ...form, furnishing: e.target.value })}
                  className={inputCls}
                >
                  {FURNISHINGS.map((f) => (
                    <option key={f} value={f}>
                      {tr(f.replace(/_/g, ' ').toLowerCase())}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Unit types */}
          <section className={cardCls}>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-medium text-[#202124]">{tr('Photos')}</h2>
              <span className="text-[13px] text-[#5f6368]">{tr(uploading) || tr('{mediaCount} photo{s}', { mediaCount: (listing.media ?? []).length, s: (listing.media ?? []).length === 1 ? '' : 's' })}</span>
            </div>
            <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { void addPhotos(e.target.files); e.target.value = ''; }} />
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {(listing.media ?? []).filter((m) => m.title !== '__logo__').map((m) => (
                <div key={m.id ?? m.url} className="relative aspect-square overflow-hidden rounded-2xl bg-[#f1f3f4]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt="" className="h-full w-full object-cover" />
                  {m.url === listing.heroImageUrl && <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-medium text-[#202124]">{tr('Cover')}</span>}
                  {m.id && (
                    <button type="button" onClick={() => removePhoto.mutate(m.id!)} aria-label={tr('Remove photo')}
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80">
                      <X size={12} />
                    </button>
                  )}
                </div>
              ))}
              <button type="button" onClick={() => fileInput.current?.click()} disabled={!!uploading}
                className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[#dadce0] text-[#5f6368] hover:bg-[#f8f9fa] disabled:opacity-50">
                {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={20} />}
                <span className="text-[12.5px] font-medium">{tr('Add photos')}</span>
              </button>
            </div>
            {listing.property && (listing.media ?? []).length === 0 && (
              <p className="mt-3 text-[13px] text-[#5f6368]">{tr('Without photos of its own, the listing shows the development\'s gallery.')}</p>
            )}
          </section>

          <section className={cardCls}>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-medium text-[#202124]">{tr('Unit types')}</h2>
              <span className="text-[13px] text-[#5f6368]">
                {tr('{unitsCount} type{s}', { unitsCount: units.length, s: units.length === 1 ? '' : 's' })}
              </span>
            </div>

            {units.length === 0 ? (
              <p className="text-[14px] text-[#5f6368]">
                {tr('No unit types on this listing yet — tenants have nothing to enquire about until you add one.')}
              </p>
            ) : (
              <ul className="divide-y divide-[#f1f3f4]">
                {units.map((u, i) => (
                  <li key={u.id ?? i} className="flex flex-wrap items-center gap-3 py-3">
                    <BedDouble size={16} className="shrink-0 text-[#5f6368]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium text-[#202124]">{tr(u.label)}</p>
                      <p className="text-[12px] text-[#5f6368]">
                        {tr('{x}{x2}{x3} · {available} of {u} available', { x: u.bedrooms === 0 ? tr('Studio') : tr('{bedrooms} bed', { bedrooms: u.bedrooms }), x2: u.bathrooms ? ' ' + tr('· {bathrooms} bath', { bathrooms: u.bathrooms }) : '', x3: u.sqm ? ` · ${u.sqm} m²` : '', available: u.available, u: u.total })}
                      </p>
                    </div>
                    <p className="text-[14px] font-medium text-[#202124]">
                      {formatPrice(u.pricePerMonth, u.currency ?? listing.currency)}
                      <span className="text-[12px] font-normal text-[#5f6368]">{tr('/mo')}</span>
                    </p>
                    {u.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          if (editingUnit === u.id) { setEditingUnit(null); return; }
                          setEditingUnit(u.id!);
                          setUnitForm({ pricePerMonth: String(u.pricePerMonth ?? ''), available: String(u.available ?? 0), total: String(u.total ?? 1) });
                        }}
                        title={tr('Edit {label}', { label: tr(u.label) })}
                        aria-expanded={editingUnit === u.id}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5f6368] transition-colors hover:bg-[#f1f3f4] hover:text-[#202124] cursor-pointer"
                      >
                        <Pencil size={14} />
                      </button>
                    )}
                    {u.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          removeUnit.mutate(u.id!);
                        }}
                        disabled={removeUnit.isPending}
                        title={tr('Remove {label}', { label: tr(u.label) })}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#5f6368] transition-colors hover:bg-[#fce8e6] hover:text-[#c5221f] disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    {u.id && editingUnit === u.id && (
                      <div className="mt-1 grid w-full gap-3 rounded-2xl bg-[#f8f9fa] p-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
                        <div>
                          <label className={labelCls}>{tr('Monthly rent ({currency})', { currency: u.currency ?? listing.currency })}</label>
                          <input value={unitForm.pricePerMonth} inputMode="numeric"
                            onChange={(e) => setUnitForm((f) => ({ ...f, pricePerMonth: e.target.value.replace(/[^\d.]/g, '') }))} className={inputCls} />
                        </div>
                        <div>
                          <label className={labelCls}>{tr('Available now')}</label>
                          <input value={unitForm.available} inputMode="numeric"
                            onChange={(e) => setUnitForm((f) => ({ ...f, available: e.target.value.replace(/\D/g, '') }))} className={inputCls} />
                        </div>
                        <div>
                          <label className={labelCls}>{tr('Total units')}</label>
                          <input value={unitForm.total} inputMode="numeric"
                            onChange={(e) => setUnitForm((f) => ({ ...f, total: e.target.value.replace(/\D/g, '') }))} className={inputCls} />
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => saveUnit.mutate(u.id!)} disabled={saveUnit.isPending}
                            className="inline-flex h-[42px] items-center gap-1.5 rounded-full bg-[#1a73e8] px-4 text-[14px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50">
                            {saveUnit.isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} {tr('Save')}
                          </button>
                          <button type="button" onClick={() => setEditingUnit(null)}
                            className="inline-flex h-[42px] items-center rounded-full border border-[#dadce0] bg-white px-4 text-[14px] font-medium text-[#5f6368] hover:bg-[#f1f3f4]">
                            {tr('Cancel')}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-4 border-t border-[#f1f3f4] pt-3 text-[12px] text-[#5f6368]">
              {tr('Use the pencil to change a unit type\'s rent or how many are available. Set available to 0 when the last one is let.')}
            </p>
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Availability status')}</h2>
            <p className="mb-4 text-[13px] text-[#5f6368]">
              {tr('What tenants see on the listing card.')}
            </p>
            <div className="space-y-2">
              {STATUSES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => { setError(''); changeStatus.mutate(s.key); }}
                  disabled={changeStatus.isPending || listing.status === s.key}
                  className={cn(
                    'flex w-full items-center justify-between rounded-2xl border p-3 text-left transition-colors cursor-pointer disabled:cursor-default',
                    listing.status === s.key
                      ? 'border-[#1a73e8] bg-[#e8f0fe]'
                      : 'border-[#dadce0] hover:bg-[#f8f9fa]',
                  )}
                >
                  <span className="text-[14px] text-[#202124]">{trIn('rent', s.label)}</span>
                  {listing.status === s.key && (
                    <span className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-medium', s.cls)}>
                      {tr('current')}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>

          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Exact location')}</h2>
            <p className="mb-3 text-[13px] text-[#5f6368]">
              {listing.hideExactLocation
                ? tr('Private. Tenants see the area only and contact you for the exact spot.')
                : tr('Shown on the listing with a map.')}
            </p>
            <button
              type="button"
              onClick={() => toggleLocation.mutate()}
              disabled={toggleLocation.isPending}
              className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#202124] hover:bg-[#f8f9fa] disabled:opacity-50"
            >
              {listing.hideExactLocation ? <><Eye size={15} /> {tr('Show exact location')}</> : <><EyeOff size={15} /> {tr('Keep exact location private')}</>}
            </button>
          </section>

          <section className={cardCls}>
            <h2 className="mb-4 text-[16px] font-medium text-[#202124]">{tr('Development')}</h2>
            {listing.property ? (
              <>
                <p className="text-[14px] text-[#202124]">{listing.property.name}</p>
                <Link
                  href={`${developments}/${listing.property.slug}`}
                  className="mt-2 inline-block text-[13px] font-medium text-[#1a73e8] hover:underline"
                >
                  {tr('Manage the development')}
                </Link>
              </>
            ) : (
              <p className="text-[14px] text-[#5f6368]">{tr('A standalone home — not part of a development on e-resi.')}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
