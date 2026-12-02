'use client';

import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Upload, X } from 'lucide-react';
import {
  SERVICES, SERVICE_CATEGORIES, type ServiceCategory, fmtUsd, LISTING_CURRENCIES,
} from '../../lib/onboarding/catalog';
import { propertiesApi } from '../../lib/api/properties';
import { useDevelopmentStore, type NearbyPlace, type UploadedAsset } from '../../lib/stores/development.store';
import { uploadFile, type UploadFolder } from '../../lib/api/media';
import { DEVELOPMENT_TYPES, findDevelopmentType } from '../../lib/onboarding/development-types';
import {
  Checkbox, ChipGroup, Field, FieldGrid, SectionCard, Select, TextArea, TextInput,
} from '../onboarding/ui';
import { ImageUpload } from '../dashboard/ImageUpload';
import { UnitLayoutsField, layoutTotal } from './UnitLayoutsField';
import { DetectLocationButton } from '../dashboard/DetectLocationButton';
import { AreaSearchInput } from '../dashboard/AreaSearchInput';
import { tr } from '../../lib/i18n';

// ── Development creation · Step 1: Development details ───────────────────────

const CATEGORIES = ['Residential', 'Commercial', 'Mixed-use', 'Holiday / short-stay'];
const STATUSES = ['Off-plan', 'Under construction', 'Nearing completion', 'Completed'];
const AMENITIES = ['Swimming pool', 'Gym', 'Clubhouse', 'Playground', 'Rooftop terrace', 'Co-working space', 'Backup generator', 'Borehole', 'Elevator', 'Landscaped gardens'];
const LAND_FEATURES = ['Title deed ready', 'Perimeter wall', 'Graded access road', 'Water connection', 'Power connection', 'Subdivided plots'];
const SECURITY = ['24/7 guards', 'CCTV', 'Electric fence', 'Access control', 'Intercom', 'Gated compound'];
const UTILITIES = ['Mains water', 'Borehole water', 'Solar hot water', 'Fibre internet', 'Underground power', 'Sewer connection'];
const PAYMENT_PLANS = ['Cash', 'Installments during construction', 'Mortgage', 'Rent-to-own', 'Off-plan deposit + completion'];

interface NearbySuggestion {
  name: string;
  type: string;
  distance: string;
  distanceMetres: number;
}

/** Accepts "-1.2673, 36.8065"; returns null unless both halves are valid. */
function parseLatLng(raw: string): { lat: number; lng: number } | null {
  const [lat, lng] = (raw ?? '').split(',').map((v) => Number.parseFloat(v.trim()));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/** Backend AmenityType values, with the labels developers actually use. */
const NEARBY_TYPES: { value: string; label: string }[] = [
  { value: 'SCHOOL', label: 'School' },
  { value: 'HOSPITAL', label: 'Hospital / clinic' },
  { value: 'MALL', label: 'Mall / shopping' },
  { value: 'SUPERMARKET', label: 'Supermarket' },
  { value: 'TRANSPORT', label: 'Transport / bus stop' },
  { value: 'RESTAURANT', label: 'Restaurant' },
  { value: 'PARK', label: 'Park / green space' },
  { value: 'BANK', label: 'Bank / ATM' },
  { value: 'GYM', label: 'Gym' },
  { value: 'HOTEL', label: 'Hotel' },
  { value: 'AIRPORT', label: 'Airport' },
];

/**
 * The "Nearby" list on the property page — schools, hospitals, malls and
 * transport links with their distances. Free-text distance rather than a
 * number, because developers quote these as "0.5 km", "5 min drive" or
 * "walking distance" and the listing shows the string verbatim.
 */
function NearbyPlacesField({
  places,
  onChange,
  coordinates,
}: {
  places: NearbyPlace[];
  onChange: (places: NearbyPlace[]) => void;
  /** "lat, lng" from the location fields — suggestions need a point to search from. */
  coordinates: string;
}) {
  const [finding, setFinding] = useState(false);
  const [findError, setFindError] = useState('');
  const [suggestions, setSuggestions] = useState<NearbySuggestion[] | null>(null);

  function update(i: number, patch: Partial<NearbyPlace>) {
    onChange(places.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));
  }

  const point = parseLatLng(coordinates);

  async function findNearby() {
    if (!point) return;
    setFindError('');
    setFinding(true);
    setSuggestions(null);
    try {
      const found = await propertiesApi.nearbySuggestions(point.lat, point.lng, 3000);
      // Anything already in the list is not offered again.
      const existing = new Set(places.map((p) => p.name.trim().toLowerCase()));
      const fresh = found.filter((s) => !existing.has(s.name.toLowerCase()));
      setSuggestions(fresh);
      // The closest few go straight into the list; the rest are opt-in, since
      // OSM returns the occasional junk entry. Ticking IS adding: a separate
      // "Add selected" step meant ticked places were silently dropped when
      // the developer moved on without pressing it.
      const closest = fresh.slice(0, 6);
      if (closest.length) onChange([...places, ...closest.map((x) => ({ name: x.name, type: x.type, distance: x.distance }))]);
      if (!fresh.length) setFindError(tr('No new places found around this point.'));
    } catch {
      setFindError(tr('Could not fetch suggestions. Add places manually below.'));
    } finally {
      setFinding(false);
    }
  }

  const inList = (name: string) => places.some((p) => p.name.trim().toLowerCase() === name.toLowerCase());
  function toggleSuggestion(sg: NearbySuggestion, on: boolean) {
    if (on && !inList(sg.name)) onChange([...places, { name: sg.name, type: sg.type, distance: sg.distance }]);
    if (!on) onChange(places.filter((p) => p.name.trim().toLowerCase() !== sg.name.toLowerCase()));
  }

  return (
    <Field
      label={tr('Nearby places')}
      hint={tr('Landmarks around the development that it does not own — schools, hospitals, malls, transport. Shown under “Nearby” with their distance.')}
    >
      {/* Suggestions come from OpenStreetMap around the pin. They are always
          reviewed before being added — OSM contains unnamed and mislabelled
          entries, and the distances are straight-line, not by road. */}
      <div className="mb-3">
        <button
          type="button"
          onClick={findNearby}
          disabled={!point || finding}
          title={point ? undefined : tr('Set the GPS coordinates above first')}
          className="rounded-full border border-gray-200 px-3.5 py-1.5 text-[14px] font-medium text-[#4A80F5] hover:bg-[#F6F9FF] transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        >
          {finding ? tr('Searching…') : tr('Find nearby amenities')}
        </button>
        {!point && (
          <span className="ml-2 text-[13px] text-gray-400">
            {tr('Set GPS coordinates above to search')}
          </span>
        )}
        {findError && <p className="mt-2 text-[13px] text-[#b06000]">{tr(findError)}</p>}
      </div>

      {suggestions && suggestions.length > 0 && (
        <div className="mb-3 rounded-2xl border border-gray-200 bg-[#F8FAFF] p-3">
          <p className="mb-2 text-[13px] text-gray-600">
            {tr('Found {suggestionsCount} nearby. The closest are already added below — tick or untick to change the list. Distances are straight-line.', { suggestionsCount: suggestions.length })}
          </p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {suggestions.map((s) => (
              <label key={`${s.name}-${s.distanceMetres}`} className="flex items-center gap-2 text-[14px] text-gray-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inList(s.name)}
                  onChange={(e) => toggleSuggestion(s, e.target.checked)}
                  className="h-4 w-4 shrink-0 rounded border-gray-300"
                />
                <span className="min-w-0 flex-1 truncate">{s.name}</span>
                <span className="shrink-0 text-[13px] text-gray-400">{tr(s.distance)}</span>
              </label>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setSuggestions(null)}
              className="rounded-full bg-[#4A80F5] px-3.5 py-1.5 text-[14px] font-medium text-white hover:bg-[#3457E0] transition-colors cursor-pointer"
            >
              {tr('Done')}
            </button>
          </div>
        </div>
      )}
      <div className="grid gap-2">
        {places.map((place, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <input
              value={place.name}
              onChange={(e) => update(i, { name: e.target.value })}
              placeholder={tr('Kileleshwa Primary School')}
              className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-[15px] text-gray-900 placeholder-gray-400 focus:border-[#4A80F5] focus:outline-none"
            />
            <select
              value={place.type}
              onChange={(e) => update(i, { type: e.target.value })}
              className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[15px] text-gray-900 focus:border-[#4A80F5] focus:outline-none"
              aria-label={tr('Place type')}
            >
              {NEARBY_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{tr(t.label)}</option>
              ))}
            </select>
            <input
              value={place.distance}
              onChange={(e) => update(i, { distance: e.target.value })}
              placeholder={tr('0.5 km')}
              className="w-28 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-[15px] text-gray-900 placeholder-gray-400 focus:border-[#4A80F5] focus:outline-none"
              aria-label={tr('Distance')}
            />
            <button
              type="button"
              onClick={() => onChange(places.filter((_, idx) => idx !== i))}
              className="rounded-lg px-2 py-2 text-[13px] font-medium text-gray-400 hover:text-red-600 transition-colors cursor-pointer"
              aria-label={tr('Remove {place}', { place: place.name || tr('place') })}
            >
              {tr('Remove')}
            </button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange([...places, { name: '', type: 'SCHOOL', distance: '' }])}
          className="w-fit rounded-full border border-gray-200 px-3.5 py-1.5 text-[14px] font-medium text-[#4A80F5] hover:bg-[#F6F9FF] transition-colors cursor-pointer"
        >
          {tr('+ Add nearby place')}
        </button>
      </div>
    </Field>
  );
}

export function StepDevelopment() {
  const { development: dev, patchDevelopment: patch } = useDevelopmentStore();
  const devType = findDevelopmentType(dev.type);

  return (
    <div className="grid gap-6">
      {/* Type first: it decides production pricing, which marketplace pages
          this development appears on, and which fields below are relevant. */}
      <SectionCard title={tr('What are you listing?')}>
        <p className="-mt-1 mb-3 text-[13px] text-[#5f6368]">
          {tr('This sets how your development is priced for production and where buyers find it.')}
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {DEVELOPMENT_TYPES.map((t) => {
            const active = dev.type === t.label;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => {
                  // Unit types are per-type lists; keep only ones still offered.
                  const stillValid = (dev.unitTypes ?? []).filter((u) => t.unitTypes.includes(u));
                  patch({ type: t.label, unitTypes: stillValid });
                }}
                className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1a73e8] bg-[#e8f0fe]'
                    : 'border-[#dadce0] bg-white hover:bg-[#f8f9fa]'
                }`}
              >
                <span className={`block text-[15px] font-medium ${active ? 'text-[#1a73e8]' : 'text-[#202124]'}`}>
                  {tr(t.label)}
                </span>
                <span className="mt-0.5 block text-[13px] text-[#5f6368]">{tr(t.hint)}</span>
              </button>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title={tr('General information')}>
        <FieldGrid>
          <Field label={tr('Development name')} required>
            <TextInput value={dev.name} onChange={(e) => patch({ name: e.target.value })} placeholder={tr('The Pearl Residences')} />
          </Field>
          <Field label={tr('Category')}>
            <Select options={CATEGORIES} value={dev.category} onChange={(e) => patch({ category: e.target.value })} />
          </Field>
          <Field label={tr('Status')} required>
            <Select options={STATUSES} value={dev.status} onChange={(e) => patch({ status: e.target.value })} />
          </Field>
          {/* Land has no build to complete. */}
          {devType?.built !== false && (
            <Field label={tr('Expected completion date')}>
              <TextInput type="month" value={dev.expectedCompletion} onChange={(e) => patch({ expectedCompletion: e.target.value })} />
            </Field>
          )}
        </FieldGrid>
        <ImageUpload
          value={dev.heroImageUrl}
          onChange={(heroImageUrl) => patch({ heroImageUrl })}
          label={tr('Cover photo')}
          hint={tr('The face of this development — shown everywhere it appears')}
        />
      </SectionCard>

      <SectionCard title={tr('Location')}>
        <DetectLocationButton
          className="mb-4"
          onDetected={(loc) => {
            // Only overwrite a field when detection actually produced a value.
            patch({
              gpsCoordinates: `${loc.latitude.toFixed(6)}, ${loc.longitude.toFixed(6)}`,
              ...(loc.neighborhood ? { area: loc.neighborhood } : {}),
              ...(loc.city ? { city: loc.city } : {}),
              ...(loc.county ? { county: loc.county } : {}),
              ...(loc.country ? { country: loc.country } : {}),
            });
          }}
        />
        <FieldGrid>
          <Field label={tr('Country')} required>
            <TextInput value={dev.country} onChange={(e) => patch({ country: e.target.value })} />
          </Field>
          <Field label={tr('County / state')} required>
            <TextInput value={dev.county} onChange={(e) => patch({ county: e.target.value })} placeholder={tr('Nairobi County')} />
          </Field>
          <Field label={tr('City')} required>
            <TextInput value={dev.city} onChange={(e) => patch({ city: e.target.value })} />
          </Field>
          <Field label={tr('Area / neighbourhood')} required>
            <AreaSearchInput
              value={dev.area}
              onChange={(area) => patch({ area })}
              placeholder={tr('Search e.g. Westlands, Kilimani')}
              onPick={(a) => {
                const coords = `${a.latitude.toFixed(6)}, ${a.longitude.toFixed(6)}`;
                patch({
                  ...(a.city ? { city: a.city } : {}),
                  ...(a.county ? { county: a.county } : {}),
                  ...(a.country ? { country: a.country } : {}),
                  // Area-level, so it never replaces a pin the developer set.
                  ...(dev.gpsCoordinates ? {} : { gpsCoordinates: coords }),
                  ...(dev.mapsPin ? {} : { mapsPin: `https://www.google.com/maps?q=${a.latitude},${a.longitude}` }),
                });
              }}
            />
          </Field>
          <Field label={tr('Google Maps pin')} hint={tr('Paste a share link')}>
            <TextInput type="url" value={dev.mapsPin} onChange={(e) => patch({ mapsPin: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
          </Field>
          <Field label={tr('GPS coordinates')} hint={tr('lat, lng — optional')}>
            <TextInput value={dev.gpsCoordinates} onChange={(e) => patch({ gpsCoordinates: e.target.value })} placeholder="-1.2673, 36.8065" />
          </Field>
        </FieldGrid>

        <NearbyPlacesField
          places={dev.nearbyPlaces ?? []}
          onChange={(nearbyPlaces) => patch({ nearbyPlaces })}
          coordinates={dev.gpsCoordinates}
        />
      </SectionCard>

      <SectionCard title={devType?.built === false ? tr('Plot information') : tr('Property information')}>
        <FieldGrid cols={3}>
          <Field
            label={tr(devType?.unitCountLabel) ?? tr('Number of units')}
            required
            hint={(dev.unitLayouts ?? []).length ? tr('Totalled from your unit types') : undefined}
          >
            <TextInput type="number" min={1} value={dev.numberOfUnits}
              readOnly={(dev.unitLayouts ?? []).length > 0}
              onChange={(e) => patch({ numberOfUnits: e.target.value })} />
          </Field>
          {/* Bedroom/bathroom counts only mean something for homes. */}
          {devType?.residential !== false && (
            <>
              <Field label={tr('Bedrooms')} hint="e.g. 1 – 4">
                <TextInput value={dev.bedrooms} onChange={(e) => patch({ bedrooms: e.target.value })} />
              </Field>
              <Field label={tr('Bathrooms')}>
                <TextInput value={dev.bathrooms} onChange={(e) => patch({ bathrooms: e.target.value })} />
              </Field>
            </>
          )}
        </FieldGrid>
        <Field
          label={devType?.built === false ? tr('Plot sizes & availability') : tr('Unit types & availability')}
          hint={tr('Each layout once, with how many are available, reserved and sold')}
        >
          <UnitLayoutsField
            layouts={dev.unitLayouts ?? []}
            presets={devType?.unitTypes ?? []}
            currency={dev.currency || 'KES'}
            plots={devType?.built === false}
            onChange={(unitLayouts) => {
              const total = unitLayouts.reduce((n, l) => n + layoutTotal(l), 0);
              patch({
                unitLayouts,
                // Tags and the unit count follow the layouts, so the two
                // can't disagree.
                unitTypes: [...new Set(unitLayouts.map((l) => l.name.trim()).filter(Boolean))],
                ...(unitLayouts.length ? { numberOfUnits: total ? String(total) : '' } : {}),
              });
            }}
          />
        </Field>
        {devType?.built !== false && (
          <Field label={tr('Parking')} hint={tr('e.g. 2 slots per unit + visitor parking')}>
            <TextInput value={dev.parking} onChange={(e) => patch({ parking: e.target.value })} />
          </Field>
        )}
        {/* On-site only. Nearby landmarks are a separate field in Location. */}
        <Field
          label={devType?.built === false ? tr('Site features') : tr('On-site amenities')}
          hint={
            devType?.built === false
              ? tr('What the site itself has')
              : tr('Facilities inside the development. Nearby schools, malls and transport go under Location.')
          }
        >
          <ChipGroup
            options={devType?.built === false ? LAND_FEATURES : AMENITIES}
            value={dev.amenities}
            onChange={(amenities) => patch({ amenities })}
          />
        </Field>
        <Field label={tr('Security features')}>
          <ChipGroup options={SECURITY} value={dev.securityFeatures} onChange={(securityFeatures) => patch({ securityFeatures })} />
        </Field>
        <Field label={tr('Utilities')}>
          <ChipGroup options={UTILITIES} value={dev.utilities} onChange={(utilities) => patch({ utilities })} />
        </Field>
      </SectionCard>

      <SectionCard title={tr('Pricing')}>
        <FieldGrid>
          <Field
            label={tr('Currency')}
            required
            hint={tr('What buyers see on your listing. Your own billing is unaffected.')}
          >
            <Select
              value={dev.currency}
              onChange={(e) => patch({ currency: e.target.value })}
              options={LISTING_CURRENCIES.map((c) => c.code)}
            />
          </Field>
          <Field label={tr('Starting price')} required hint={tr('Lowest unit price')}>
            <TextInput
              value={dev.startingPrice}
              onChange={(e) => patch({ startingPrice: e.target.value })}
              placeholder={dev.currency === 'USD' ? '65,000' : '8,500,000'}
            />
          </Field>
          <Field label={tr('Price range')}>
            <TextInput
              value={dev.priceRange}
              onChange={(e) => patch({ priceRange: e.target.value })}
              placeholder={dev.currency === 'USD' ? '65K – 190K' : '8.5M – 24M'}
            />
          </Field>
        </FieldGrid>
        <Field label={tr('Payment plans')}>
          <ChipGroup options={PAYMENT_PLANS} value={dev.paymentPlans} onChange={(paymentPlans) => patch({ paymentPlans })} />
        </Field>
        <Field label={tr('Mortgage options')} hint={tr('Partner banks, financing notes')}>
          <TextInput value={dev.mortgageOptions} onChange={(e) => patch({ mortgageOptions: e.target.value })} />
        </Field>
      </SectionCard>

      <SectionCard title={tr('Description')}>
        <Field label={tr('Short description')} hint={tr('Shown in search results — max 160 characters')}>
          <TextInput maxLength={160} value={dev.shortDescription} onChange={(e) => patch({ shortDescription: e.target.value })} />
        </Field>
        <Field label={tr('Full marketing description')}>
          <TextArea rows={6} value={dev.fullDescription} onChange={(e) => patch({ fullDescription: e.target.value })} placeholder={tr('Tell the full story of the development — location advantages, finishes, lifestyle…')} />
        </Field>
      </SectionCard>
    </div>
  );
}

// ── Development creation · Step 2: Media & production services ───────────────

const UPLOAD_KINDS = [
  { key: 'images', label: 'Images', hint: 'Up to 40 photos, JPG/PNG, max 15 MB each', accept: 'image/*' },
  { key: 'videos', label: 'Videos', hint: 'Up to 5 videos, MP4/MOV, max 2 GB each', accept: 'video/*' },
  { key: 'floorPlans', label: 'Floor plans', hint: 'Up to 15 files, PDF or image', accept: '.pdf,image/*' },
  { key: 'brochures', label: 'Brochures', hint: 'Up to 5 PDFs, max 50 MB each', accept: '.pdf' },
  { key: 'pdfs', label: 'Other PDFs', hint: 'Price lists, spec sheets — up to 10 files', accept: '.pdf' },
  { key: 'logos', label: 'Logos', hint: 'Development logo & lockups, PNG/SVG', accept: 'image/*' },
];

/** Storage folder per upload kind. */
const UPLOAD_FOLDER: Record<string, UploadFolder> = {
  images: 'properties', videos: 'tours', floorPlans: 'documents',
  brochures: 'documents', pdfs: 'documents', logos: 'logos',
};

/**
 * Uploads each picked file to storage straight away and keeps its URL, so
 * the files exist when the development is created and can be attached to it.
 */
function WizardUploader({
  kind, accept, files, onChange,
}: {
  kind: string;
  accept: string;
  files: UploadedAsset[];
  onChange: (files: UploadedAsset[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState('');
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState('');

  async function onPick(list: FileList | null) {
    const picked = Array.from(list ?? []);
    if (!picked.length) return;
    setError('');
    let current = files;
    for (const [i, file] of picked.entries()) {
      setBusy(`${file.name}${picked.length > 1 ? ` (${i + 1}/${picked.length})` : ''}`);
      setPercent(0);
      try {
        const up = await uploadFile(file, UPLOAD_FOLDER[kind] ?? 'properties', { onProgress: (p) => setPercent(p.percent) });
        current = [...current, { name: file.name, url: up.url }];
        onChange(current);
      } catch (e) {
        setError(`${file.name}: ${e instanceof Error ? tr(e.message) : tr('upload failed')}`);
      }
    }
    setBusy('');
    if (inputRef.current) inputRef.current.value = '';
  }

  return (
    <div className="space-y-2">
      <input ref={inputRef} type="file" accept={accept} multiple={kind !== 'logos'} className="hidden" onChange={(e) => onPick(e.target.files)} />
      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((f, i) => (
            <li key={`${f.url}-${i}`} className="flex items-center gap-2 rounded-xl border border-[#4A80F5]/30 bg-[#F6F9FF] px-3 py-2">
              {/^image\//.test(accept) || accept.includes('image') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.url} alt="" className="h-8 w-8 shrink-0 rounded-md object-cover" onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />
              ) : null}
              <span className="min-w-0 flex-1 truncate text-sm text-[#2E5BD7]">{f.name}</span>
              <button type="button" aria-label={tr('Remove {f}', { f: f.name })} onClick={() => onChange(files.filter((_, j) => j !== i))}
                className="text-[#2E5BD7]/60 hover:text-[#2E5BD7]"><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      {busy ? (
        <div className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5">
          <p className="truncate text-xs text-gray-500">{tr('Uploading {busy}…', { busy: tr(busy) })}</p>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-gray-200">
            <div className="h-full rounded-full bg-[#4A80F5] transition-all" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ) : (kind !== 'logos' || files.length === 0) && (
        <button type="button" onClick={() => inputRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-3.5 py-3 text-sm text-gray-500 transition-colors hover:border-[#4A80F5] hover:text-[#4A80F5]">
          <Upload size={15} /> {files.length ? tr('Add more') : kind === 'logos' ? tr('Choose logo') : tr('Choose files')}
        </button>
      )}
      {error && <p className="text-xs text-[#c5221f]">{tr(error)}</p>}
    </div>
  );
}

/** `mediaOnly`: no production services, for listings the e-resi team runs. */
export function StepServices({ mediaOnly = false }: { mediaOnly?: boolean }) {
  const { development: dev, media, patchMedia, toggleService, patchService } = useDevelopmentStore();
  const categories = Object.keys(SERVICE_CATEGORIES) as ServiceCategory[];
  const devType = findDevelopmentType(dev.type);

  return (
    <div className="grid gap-6">
      <SectionCard
        title={tr('Your media')}
        subtitle={tr('Already have professional media for this development? Upload it here.')}
      >
        <Checkbox
          checked={media.hasOwnMedia}
          onChange={(hasOwnMedia) => patchMedia({ hasOwnMedia })}
          label={tr('I already have professional media')}
          sublabel={tr('Tick to upload your own images, videos, floor plans, brochures and logos')}
        />
        <AnimatePresence initial={false}>
          {media.hasOwnMedia && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <div className="grid gap-5 sm:grid-cols-2 pt-2">
                {UPLOAD_KINDS.map((kind) => (
                  <Field key={kind.key} label={tr(kind.label)} hint={tr(kind.hint)}>
                    <WizardUploader
                      kind={kind.key}
                      accept={kind.accept}
                      files={media.uploads[kind.key] ?? []}
                      onChange={(files) => patchMedia({ uploads: { ...useDevelopmentStore.getState().media.uploads, [kind.key]: files } })}
                    />
                  </Field>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </SectionCard>

      {!mediaOnly && <SectionCard
        title={tr('Production services')}
        subtitle={
          devType
            ? tr('Pick exactly the services you need — priced for {label}, per service, no bundles.', { label: tr(devType.label.toLowerCase()) })
            : tr('Pick exactly the services you need — pricing is calculated per service, no bundles.')
        }
      >
        <div className="grid gap-8">
          {categories.map((cat) => (
            <div key={cat}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                {tr(SERVICE_CATEGORIES[cat])}
              </h4>
              <div className="grid gap-3">
                {SERVICES.filter((s) => s.category === cat).map((service) => {
                  const selection = media.services[service.id];
                  const selected = Boolean(selection);
                  return (
                    <div
                      key={service.id}
                      className={
                        selected
                          ? 'rounded-xl border border-[#4A80F5]/50 bg-[#F6F9FF] p-4 transition-colors'
                          : 'rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-gray-300'
                      }
                    >
                      <div className="flex items-start justify-between gap-4">
                        <Checkbox
                          checked={selected}
                          onChange={() => toggleService(service.id)}
                          label={tr(service.label)}
                          sublabel={tr(service.description)}
                        />
                        <span className="shrink-0 text-sm font-semibold text-gray-900 tabular-nums">
                          {fmtUsd(service.price)}
                        </span>
                      </div>
                      <AnimatePresence initial={false}>
                        {selected && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-4 grid gap-4 border-t border-[#4A80F5]/15 pt-4 sm:grid-cols-3">
                              <Field label={tr('Preferred date')}>
                                <TextInput
                                  type="date"
                                  value={selection?.preferredDate ?? ''}
                                  onChange={(e) => patchService(service.id, { preferredDate: e.target.value })}
                                />
                              </Field>
                              <Field label={tr('Special instructions')}>
                                <TextInput
                                  value={selection?.instructions ?? ''}
                                  onChange={(e) => patchService(service.id, { instructions: e.target.value })}
                                  placeholder={tr('Anything the crew should know')}
                                />
                              </Field>
                              <Field label={tr('Property access info')}>
                                <TextInput
                                  value={selection?.accessInfo ?? ''}
                                  onChange={(e) => patchService(service.id, { accessInfo: e.target.value })}
                                  placeholder={tr('Gate contact, key location…')}
                                />
                              </Field>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </SectionCard>}
    </div>
  );
}
