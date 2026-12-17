'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Check, House, ImagePlus, Loader2, MapPin, Star, X } from 'lucide-react';
import { landlordApi, type Furnishing, type LandlordListing, type LandlordListingInput } from '../../lib/api/landlord';
import { uploadFile } from '../../lib/api/media';
import { ApiError } from '../../lib/api/client';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { card, input, primary } from '../account/pieces';

const FEATURES = ['Parking', 'Balcony', 'Borehole', 'Backup generator', '24/7 security', 'Lift', 'Gym', 'Swimming pool', 'Garden', 'DSQ', 'Pet friendly', 'Wi-Fi ready', 'CCTV', 'Kids’ play area'];
const FURNISHING: { value: Furnishing; label: string }[] = [{ value: 'UNFURNISHED', label: 'Unfurnished' }, { value: 'SEMI_FURNISHED', label: 'Semi-furnished' }, { value: 'FURNISHED', label: 'Furnished' }];
const label = 'mb-1.5 block text-[14.5px] font-bold';
const chip = (on: boolean) => cn('inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[14.5px] font-semibold transition-colors', on ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]');

/**
 * Listing a home in one page: what it is, where, the essentials, photos and a
 * few words. Used to add a listing and to edit one. Photos upload as they are
 * picked; the first is the cover, and any can be made the cover with a tap.
 */
export function ListingForm({ initial, onSaved }: { initial?: LandlordListing; onSaved: (l: LandlordListing) => void }) {
  const user = useAuthStore((s) => s.user);
  const editing = !!initial;
  const [kind, setKind] = useState<'unit' | 'house'>(initial?.category === 'VILLA' ? 'house' : 'unit');
  const [building, setBuilding] = useState<{ id?: string; name: string }>({ name: initial?.property?.name ?? initial?.buildingName ?? '' });
  const [buildingQ, setBuildingQ] = useState('');
  const [area, setArea] = useState(initial?.neighborhood ?? '');
  const [city, setCity] = useState(initial?.city ?? 'Nairobi');
  const [hideSpot, setHideSpot] = useState(initial?.hideExactLocation ?? true);
  const [beds, setBeds] = useState(initial?.unit?.bedrooms ?? 1);
  const [baths, setBaths] = useState(initial?.unit?.bathrooms ?? 1);
  const [sqm, setSqm] = useState(initial?.unit?.sqm ? String(initial.unit.sqm) : '');
  const [rent, setRent] = useState(initial?.priceFrom ? String(initial.priceFrom) : '');
  const [furnishing, setFurnishing] = useState<Furnishing>(initial?.furnishing ?? 'UNFURNISHED');
  const [from, setFrom] = useState(initial?.availableFrom?.slice(0, 10) ?? '');
  const [lease, setLease] = useState(initial?.minLeaseTerm ?? 12);
  const [about, setAbout] = useState(initial?.description ?? '');
  const [features, setFeatures] = useState<string[]>(initial?.features ?? []);
  const [photos, setPhotos] = useState<string[]>(initial?.images ?? []);
  const [uploading, setUploading] = useState(0);
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const { data: fee } = useQuery({ queryKey: ['landlord-fee'], queryFn: landlordApi.myFee, enabled: !editing });
  const { data: found = [] } = useQuery({
    queryKey: ['landlord-buildings', buildingQ], queryFn: () => landlordApi.buildings(buildingQ),
    enabled: kind === 'unit' && buildingQ.trim().length >= 2 && !building.id,
  });
  useEffect(() => { if (user?.phone && !phone) setPhone(user.phone); }, [user?.phone, phone]);

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setError('');
    const list = [...files].filter((f) => f.type.startsWith('image/')).slice(0, 30 - photos.length);
    setUploading((n) => n + list.length);
    await Promise.all(list.map(async (f) => {
      try {
        const up = await uploadFile(f, 'rentals');
        setPhotos((p) => [...p, up.url]);
      } catch {
        setError('One of the photos could not be uploaded. Try it again.');
      } finally {
        setUploading((n) => n - 1);
      }
    }));
  }

  const rentNumber = Number(rent.replace(/[^\d]/g, ''));
  const ready = area.trim().length >= 2 && rentNumber >= 1000 && photos.length > 0 && !uploading && (editing || phone.replace(/\D/g, '').length >= 9);

  async function save() {
    if (!ready || busy) return;
    setBusy(true); setError('');
    const body: LandlordListingInput = {
      kind, neighborhood: area.trim(), city: city.trim() || 'Nairobi', hideExactLocation: hideSpot,
      ...(kind === 'unit' && (building.id ? { propertyId: building.id } : building.name.trim() ? { buildingName: building.name.trim() } : {})),
      bedrooms: beds, bathrooms: baths, ...(sqm ? { sqm: Number(sqm) } : {}), rent: rentNumber, furnishing,
      ...(from ? { availableFrom: new Date(from).toISOString() } : {}), minLeaseTerm: lease,
      description: about.trim() || undefined, features, images: photos, ...(!editing && { phone: phone.trim() }),
    };
    try {
      const saved = editing
        ? await landlordApi.update(initial!.id, { ...body, kind: undefined, propertyId: undefined, buildingName: undefined, phone: undefined } as never)
        : await landlordApi.create(body);
      onSaved(saved);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'That didn’t save. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {!editing && fee && fee.due > 0 && (
        <p className="rounded-2xl bg-[#fff6e0] px-4 py-3 text-[14.5px] text-[#7a4b00]">
          A one-time listing fee of <b>{fee.currency} {fee.due.toLocaleString()}</b> is paid after you add your home. It goes live as soon as it’s paid. No monthly charge.
        </p>
      )}

      {/* What */}
      {!editing && (
        <section className={cn(card, 'p-5')}>
          <h2 className="text-[18px] font-extrabold">What are you letting?</h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {([['unit', 'A unit in a building', 'An apartment in a block or development', Building2], ['house', 'A standalone house', 'A bungalow, maisonette or townhouse', House]] as const).map(([k, t, s, Icon]) => (
              <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
                className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 text-left transition-colors', kind === k ? 'border-black bg-[var(--s-fill)]' : 'border-[var(--s-hair)] hover:border-black/30')}>
                <Icon size={24} className="mt-0.5 shrink-0" />
                <span><span className="block text-[15.5px] font-bold">{t}</span><span className="block text-[13.5px] text-[var(--s-muted)]">{s}</span></span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Where */}
      <section className={cn(card, 'space-y-4 p-5')}>
        <h2 className="text-[18px] font-extrabold">Where is it?</h2>
        {kind === 'unit' && !editing && (
          <div className="relative">
            <span className={label}>Building</span>
            {building.id ? (
              <p className="flex items-center justify-between gap-2 rounded-xl bg-[var(--s-fill)] px-4 py-3 text-[15px] font-semibold">
                <span className="flex items-center gap-2"><Check size={16} className="text-[#188038]" /> {building.name}</span>
                <button type="button" onClick={() => { setBuilding({ name: '' }); setBuildingQ(''); }} aria-label="Change building" className="cursor-pointer text-[var(--s-muted)] hover:text-black"><X size={17} /></button>
              </p>
            ) : (
              <>
                <input value={building.name} onChange={(e) => { setBuilding({ name: e.target.value }); setBuildingQ(e.target.value); }} placeholder="e.g. Riverside Gardens" className={input} />
                {found.length > 0 && (
                  <ul className="absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-2xl border border-[var(--s-hair)] bg-white shadow-lg">
                    {found.map((b) => (
                      <li key={b.id}>
                        <button type="button" onClick={() => { setBuilding({ id: b.id, name: b.name }); if (!area && b.neighborhood) setArea(b.neighborhood); if (b.city) setCity(b.city); }}
                          className="flex w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left hover:bg-[var(--s-fill)]">
                          <Building2 size={18} className="shrink-0 text-[var(--s-muted)]" />
                          <span className="min-w-0"><span className="block truncate text-[15px] font-semibold">{b.name}</span><span className="block truncate text-[13px] text-[var(--s-muted)]">{[b.neighborhood, b.city].filter(Boolean).join(', ')} · on e-resi</span></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-1.5 text-[13px] text-[var(--s-muted)]">If your building is on e-resi, pick it and its photos and tours show on your listing too.</p>
              </>
            )}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className={label}>Area</span><input value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Kilimani" className={input} /></label>
          <label><span className={label}>Town</span><input value={city} onChange={(e) => setCity(e.target.value)} className={input} /></label>
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={hideSpot} onChange={(e) => setHideSpot(e.target.checked)} className="mt-1 h-5 w-5 accent-black" />
          <span className="text-[14.5px]"><b>Show only the area</b><span className="block text-[13.5px] text-[var(--s-muted)]">Your exact address is shared when a tenant gets in touch.</span></span>
        </label>
      </section>

      {/* The home */}
      <section className={cn(card, 'space-y-4 p-5')}>
        <h2 className="text-[18px] font-extrabold">The home</h2>
        <div>
          <span className={label}>Bedrooms</span>
          <div className="flex flex-wrap gap-2">{[0, 1, 2, 3, 4, 5].map((n) => <button key={n} type="button" onClick={() => setBeds(n)} aria-pressed={beds === n} className={chip(beds === n)}>{n === 0 ? 'Studio' : n === 5 ? '5+' : n}</button>)}</div>
        </div>
        <div>
          <span className={label}>Bathrooms</span>
          <div className="flex flex-wrap gap-2">{[1, 2, 3, 4].map((n) => <button key={n} type="button" onClick={() => setBaths(n)} aria-pressed={baths === n} className={chip(baths === n)}>{n === 4 ? '4+' : n}</button>)}</div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className={label}>Rent a month (KES)</span><input inputMode="numeric" value={rent ? Number(rent.replace(/[^\d]/g, '') || 0).toLocaleString('en-KE') : ''} onChange={(e) => setRent(e.target.value.replace(/[^\d]/g, '').slice(0, 9))} placeholder="e.g. 85,000" className={input} /></label>
          <label><span className={label}>Size in m² <span className="font-normal text-[var(--s-muted)]">(optional)</span></span><input inputMode="numeric" value={sqm} onChange={(e) => setSqm(e.target.value.replace(/[^\d.]/g, '').slice(0, 6))} className={input} /></label>
        </div>
        <div>
          <span className={label}>Furnishing</span>
          <div className="flex flex-wrap gap-2">{FURNISHING.map((f) => <button key={f.value} type="button" onClick={() => setFurnishing(f.value)} aria-pressed={furnishing === f.value} className={chip(furnishing === f.value)}>{f.label}</button>)}</div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className={label}>Available from <span className="font-normal text-[var(--s-muted)]">(blank = now)</span></span><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={input} /></label>
          <label><span className={label}>Shortest lease</span>
            <select value={lease} onChange={(e) => setLease(Number(e.target.value))} className={input}>{[1, 3, 6, 12, 24].map((m) => <option key={m} value={m}>{m} month{m === 1 ? '' : 's'}</option>)}</select>
          </label>
        </div>
      </section>

      {/* Photos */}
      <section className={cn(card, 'p-5')}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[18px] font-extrabold">Photos</h2>
          <span className="text-[13.5px] text-[var(--s-muted)]">{photos.length}/30 · the first is the cover</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <div key={p} className="group relative aspect-square overflow-hidden rounded-xl bg-[var(--s-fill)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-cover" />
              {i === 0
                ? <span className="absolute left-1.5 top-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[11.5px] font-bold text-white">Cover</span>
                : <button type="button" onClick={() => setPhotos((ps) => [p, ...ps.filter((x) => x !== p)])} aria-label="Make this the cover" className="absolute left-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white"><Star size={14} /></button>}
              <button type="button" onClick={() => setPhotos((ps) => ps.filter((x) => x !== p))} aria-label="Remove photo" className="absolute right-1.5 top-1.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white"><X size={15} /></button>
            </div>
          ))}
          {Array.from({ length: uploading }, (_, i) => <div key={`u${i}`} className="flex aspect-square items-center justify-center rounded-xl bg-[var(--s-fill)]"><Loader2 size={20} className="animate-spin text-[var(--s-muted)]" /></div>)}
          {photos.length + uploading < 30 && (
            <button type="button" onClick={() => file.current?.click()} className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[var(--s-line)] text-[13.5px] font-semibold text-[var(--s-muted)] hover:border-black hover:text-black">
              <ImagePlus size={24} /> Add photos
            </button>
          )}
        </div>
        <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { void pick(e.target.files); e.target.value = ''; }} />
        <p className="mt-3 text-[13px] text-[var(--s-muted)]">Bright photos of every room, the kitchen, bathrooms and the view get the most enquiries.</p>
      </section>

      {/* Words */}
      <section className={cn(card, 'space-y-4 p-5')}>
        <h2 className="text-[18px] font-extrabold">About it</h2>
        <div>
          <span className={label}>What it has</span>
          <div className="flex flex-wrap gap-2">
            {FEATURES.map((f) => (
              <button key={f} type="button" onClick={() => setFeatures((x) => (x.includes(f) ? x.filter((y) => y !== f) : [...x, f]))} aria-pressed={features.includes(f)} className={chip(features.includes(f))}>
                {features.includes(f) && <Check size={14} strokeWidth={3} />}{f}
              </button>
            ))}
          </div>
        </div>
        <label className="block"><span className={label}>Description <span className="font-normal text-[var(--s-muted)]">(optional)</span></span>
          <textarea value={about} onChange={(e) => setAbout(e.target.value.slice(0, 4000))} rows={4} placeholder="What makes it a good place to live: light, views, the neighbourhood, water and power, what’s included in the rent." className={cn(input, 'h-auto py-3')} />
        </label>
        {!editing && (
          <label className="block"><span className={label}>Your phone number</span>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value.slice(0, 20))} placeholder="07XX XXX XXX" className={input} />
            <span className="mt-1.5 block text-[13px] text-[var(--s-muted)]">Shown to tenants on your listing once they leave theirs, so you know who’s calling.</span>
          </label>
        )}
      </section>

      {error && <p role="alert" className="rounded-2xl bg-[#fff1f3] px-4 py-3 text-[14px] font-semibold text-[#b3123a]">{error}</p>}
      <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-full bg-white/90 p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)] backdrop-blur">
        <p className="min-w-0 flex-1 truncate pl-4 text-[13.5px] text-[var(--s-muted)]">
          {!photos.length ? 'Add at least one photo' : !area.trim() ? 'Add the area' : rentNumber < 1000 ? 'Add the rent' : uploading ? 'Uploading photos…' : <span className="flex items-center gap-1.5"><MapPin size={14} /> {area}{rentNumber ? ` · KES ${rentNumber.toLocaleString()}` : ''}</span>}
        </p>
        <button type="button" onClick={save} disabled={!ready || busy} className={primary}>
          {busy ? <Loader2 size={17} className="animate-spin" /> : null}{editing ? 'Save changes' : 'List my home'}
        </button>
      </div>
    </div>
  );
}
