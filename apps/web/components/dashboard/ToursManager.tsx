'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Film, Loader2, Pencil, Play, Trash2, Upload, View } from 'lucide-react';
import { apiClient } from '../../lib/api/client';
import { followJob } from '../../lib/api/jobs';
import { uploadFile, type UploadProgress } from '../../lib/api/media';
import { revalidateMiniSite } from '../../lib/actions/revalidate-mini-site';
import { filmCover } from '../../lib/media/video';
import { tr } from '../../lib/i18n';
import { cn } from '../../lib/utils';
import { UploadProgressBar } from './UploadProgressBar';

interface FilmScene { id: string; label: string; sublabel?: string | null; category: string; videoUrl: string; thumbnailUrl?: string | null }
interface PhotoScene { id: string; label: string; imageUrl?: string | null; videoUrl?: string | null; thumbnailUrl?: string | null }

const card = 'rounded-3xl border border-[#dadce0] bg-white p-6';
const field = 'w-full rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-[15px] text-[#202124] focus:border-[#1a73e8] focus:outline-none';
const primary = 'inline-flex items-center gap-1.5 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-50';
const icon = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5f6368] transition-colors hover:bg-[#f1f3f4] disabled:opacity-30';

const HOMES = ['Studio', '1 Bedroom', '2 Bedroom', '3 Bedroom', '4 Bedroom', '5 Bedroom', 'Penthouse', 'Maisonette', 'Duplex', 'Townhouse'];
const ROOMS = [
  { key: 'FULL_TOUR', label: 'Full house' }, { key: 'LIVING_ROOM', label: 'Living room' }, { key: 'BEDROOM', label: 'Bedroom' },
  { key: 'BATHROOM', label: 'Bathroom' }, { key: 'KITCHEN', label: 'Kitchen' },
];
const SHOWS = [
  { key: 'property', label: 'The whole development' }, { key: 'air', label: 'From the air' }, { key: 'outside', label: 'From outside' },
  { key: 'home', label: 'One of the homes' }, { key: 'amenity', label: 'An amenity' },
] as const;
type Shows = (typeof SHOWS)[number]['key'];

const say = (e: unknown) => {
  const m = e instanceof Error ? e.message : '';
  return m === 'Upload cancelled' ? '' : m || 'That didn’t work. Please try again.';
};

/** Keeps the list, its order and the visitors' pages together. */
function useScenes<T extends { id: string }>(slug: string, kind: 'cinematic' | 'vr') {
  const qc = useQueryClient();
  const key = ['tours', slug, kind];
  const base = `/properties/${slug}/tours/${kind}`;
  const query = useQuery({ queryKey: key, queryFn: () => apiClient.get<T[]>(base) });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ['tours', slug, kind] });
    void qc.invalidateQueries({ queryKey: ['dash-property', slug] });
    void revalidateMiniSite(slug).catch(() => undefined);
  }, [qc, slug, kind]);
  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try { await fn(); await refresh(); } catch (e) { setError(say(e)); } finally { setBusy(false); }
  };
  const list = query.data ?? [];
  return {
    ...query, list, error, setError, busy, refresh, base,
    move: (i: number, by: number) => act(() => {
      const ids = list.map((s) => s.id);
      const [it] = ids.splice(i, 1);
      ids.splice(i + by, 0, it!);
      return apiClient.patch(`${base}/order`, { ids });
    }),
    rename: (id: string, label: string) => act(() => apiClient.patch(`${base}/${id}`, { label })),
    remove: (id: string) => act(() => apiClient.delete(`${base}/${id}`)),
  };
}

function Row({ scene, cover, note, i, last, busy, href, onMove, onRename, onRemove }: {
  scene: { id: string; label: string }; cover?: string | null; note?: React.ReactNode; i: number; last: boolean; busy: boolean; href: string;
  onMove: (by: number) => void; onRename: (label: string) => void; onRemove: () => void;
}) {
  const [edit, setEdit] = useState<string | null>(null);
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#dadce0] p-2.5 sm:flex-nowrap">
      <Link href={href} target="_blank" aria-label={tr('Open {label}', { label: scene.label })} className="relative flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#202124] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {cover && <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
        <Play size={17} className="relative fill-white drop-shadow" />
      </Link>
      {edit === null ? (
        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium text-[#202124]">{tr(scene.label)}</span><span className="block truncate text-[13px] text-[#5f6368]">{note}</span></span>
      ) : (
        <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); if (edit.trim()) onRename(edit.trim()); setEdit(null); }}>
          <input autoFocus value={edit} onChange={(e) => setEdit(e.target.value)} maxLength={80} aria-label={tr('Name')} className={cn(field, 'py-2')} onKeyDown={(e) => e.key === 'Escape' && setEdit(null)} />
          <button type="submit" className={cn(primary, 'py-2')}>{tr('Save')}</button>
        </form>
      )}
      <span className="ml-auto flex">
        <button type="button" disabled={busy || i === 0} onClick={() => onMove(-1)} aria-label={tr('Move {label} earlier', { label: scene.label })} className={icon}><ArrowUp size={17} /></button>
        <button type="button" disabled={busy || last} onClick={() => onMove(1)} aria-label={tr('Move {label} later', { label: scene.label })} className={icon}><ArrowDown size={17} /></button>
        <button type="button" disabled={busy} onClick={() => setEdit(scene.label)} aria-label={tr('Rename {label}', { label: scene.label })} className={icon}><Pencil size={16} /></button>
        <button type="button" disabled={busy} onClick={() => { if (window.confirm(tr('Remove “{label}”? This can’t be undone.', { label: scene.label }))) onRemove(); }} aria-label={tr('Remove {label}', { label: scene.label })} className={cn(icon, 'hover:bg-[#fce8e6] hover:text-[#c5221f]')}><Trash2 size={16} /></button>
      </span>
    </li>
  );
}

/** Films of the development, its homes and its amenities. */
export function FilmsCard({ slug }: { slug: string }) {
  const s = useScenes<FilmScene>(slug, 'cinematic');
  const [shows, setShows] = useState<Shows>('property');
  const [home, setHome] = useState('2 Bedroom');
  const [room, setRoom] = useState('FULL_TOUR');
  const [amenity, setAmenity] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  /** Films being made ready, by id. The upload is already on the site meanwhile. */
  const [working, setWorking] = useState<Record<string, string>>({});
  const stop = useRef<AbortController | null>(null);
  const pick = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!progress) return undefined;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [progress]);

  const follow = useCallback(async (id: string, jobId: string) => {
    setWorking((w) => ({ ...w, [id]: 'Getting ready' }));
    try {
      await followJob(jobId, (j) => setWorking((w) => ({ ...w, [id]: j.status === 'waiting' ? 'Waiting its turn' : `${j.step}${j.percent !== null ? ` ${j.percent}%` : ''}` })));
    } catch (e) {
      s.setError(say(e));
    } finally {
      setWorking(({ [id]: _done, ...rest }) => rest);
      await s.refresh();
    }
  }, [s]);

  async function add() {
    if (!file) return;
    const where = {
      property: { label: 'Property overview', sublabel: 'Property', category: 'FULL_TOUR' },
      air: { label: 'From the air', sublabel: 'Property', category: 'AERIAL' },
      outside: { label: 'From outside', sublabel: 'Property', category: 'EXTERIOR' },
      home: { label: `${home} · ${ROOMS.find((r) => r.key === room)!.label}`, sublabel: `Unit · ${home}`, category: room },
      amenity: { label: amenity.trim(), sublabel: 'Amenity', category: 'AMENITIES' },
    }[shows];
    s.setError('');
    const control = new AbortController();
    stop.current = control;
    setProgress({ loaded: 0, total: file.size, percent: 0 });
    try {
      const { url } = await uploadFile(file, 'tours', { onProgress: setProgress, signal: control.signal });
      const made = await apiClient.post<FilmScene & { jobId?: string | null }>(s.base, { ...where, videoUrl: url });
      setFile(null);
      setAmenity('');
      await s.refresh();
      if (made.jobId) void follow(made.id, made.jobId);
    } catch (e) {
      s.setError(say(e));
    } finally {
      setProgress(null);
      stop.current = null;
    }
  }

  return (
    <div className={card}>
      <h3 className="flex items-center gap-2 text-[18px] text-[#202124]"><Film size={19} aria-hidden /> {tr('Films')}</h3>
      <p className="mt-1 text-sm text-[#5f6368]">{tr('Visitors move through these by scrolling, at their own pace. Use one slow, steady walk with no cuts. Any film up to 3 GB works: it goes live straight away, and a version that scrolls smoothly replaces it a few minutes later.')}</p>

      <div className="mt-4 grid gap-3 rounded-2xl bg-[#f8f9fa] p-4 sm:grid-cols-2">
        <label className="text-[13px] font-medium text-[#5f6368]">{tr('What it shows')}
          <select value={shows} onChange={(e) => setShows(e.target.value as Shows)} className={cn(field, 'mt-1')}>{SHOWS.map((o) => <option key={o.key} value={o.key}>{tr(o.label)}</option>)}</select></label>
        {shows === 'home' && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-[13px] font-medium text-[#5f6368]">{tr('Which home')}<select value={home} onChange={(e) => setHome(e.target.value)} className={cn(field, 'mt-1')}>{HOMES.map((h) => <option key={h} value={h}>{tr(h)}</option>)}</select></label>
            <label className="text-[13px] font-medium text-[#5f6368]">{tr('Which part')}<select value={room} onChange={(e) => setRoom(e.target.value)} className={cn(field, 'mt-1')}>{ROOMS.map((r) => <option key={r.key} value={r.key}>{tr(r.label)}</option>)}</select></label>
          </div>
        )}
        {shows === 'amenity' && <label className="text-[13px] font-medium text-[#5f6368]">{tr('Amenity name')}<input value={amenity} onChange={(e) => setAmenity(e.target.value)} maxLength={80} placeholder={tr('Rooftop pool, gym, clubhouse…')} className={cn(field, 'mt-1')} /></label>}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="button" disabled={!!progress} onClick={() => pick.current?.click()} className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[14px] font-medium text-[#202124] hover:bg-[#f1f3f4] disabled:opacity-50"><span className="truncate">{file ? file.name : tr('Choose a film')}</span></button>
          <button type="button" disabled={!file || !!progress || (shows === 'amenity' && !amenity.trim())} onClick={() => void add()} className={primary}><Upload size={15} aria-hidden /> {tr('Upload')}</button>
          {shows === 'amenity' && file && !amenity.trim() && <span className="text-[13px] text-[#5f6368]">{tr('Name the amenity first.')}</span>}
          <input ref={pick} type="file" accept="video/*,.mkv" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setFile(f); }} />
        </div>
      </div>
      {progress && <div className="mt-3"><UploadProgressBar progress={progress} fileName={file?.name} label={tr('Uploading')} onCancel={() => stop.current?.abort()} /></div>}
      {s.error && <p role="alert" className="mt-3 rounded-xl bg-[#fce8e6] px-4 py-2.5 text-sm text-[#c5221f]">{tr(s.error)}</p>}

      <div className="mt-4">
        {s.isLoading ? <Loader2 size={18} className="mx-auto my-6 animate-spin text-[#80868b]" />
          : s.isError ? <p className="text-sm text-[#5f6368]">{tr('The films couldn’t be loaded.')} <button type="button" onClick={() => void s.refetch()} className="font-medium text-[#1a73e8]">{tr('Try again')}</button></p>
          : !s.list.length ? <p className="text-sm text-[#5f6368]">{tr('No films yet.')}</p>
          : <ul className="space-y-2">{s.list.map((f, i) => (
              <Row key={f.id} scene={f} cover={filmCover(f)} i={i} last={i === s.list.length - 1} busy={s.busy} href={`/${slug}/tour/cinematic`}
                note={working[f.id] ? <span className="text-[#1967d2]">{tr(working[f.id]!)}</span> : i === 0 ? tr('Plays first') : null}
                onMove={(by) => void s.move(i, by)} onRename={(l) => void s.rename(f.id, l)} onRemove={() => void s.remove(f.id)} />
            ))}</ul>}
      </div>
    </div>
  );
}

/** Wider than this no screen shows any more of it, and the file is slow to open. */
const MAX_WIDE = 8192;

/**
 * A 360° picture is always exactly twice as wide as it is tall. An ordinary
 * photo would be stretched round the visitor and look broken, so it is refused
 * here rather than found out later in a headset.
 */
async function prepare360(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const film = file.type.startsWith('video/');
    const el = film ? document.createElement('video') : new Image();
    await new Promise<void>((ok, no) => {
      const t = setTimeout(() => no(new Error(`${file.name} could not be read.`)), 20_000);
      const done = () => { clearTimeout(t); ok(); };
      if (film) (el as HTMLVideoElement).onloadedmetadata = done; else (el as HTMLImageElement).onload = done;
      el.onerror = () => { clearTimeout(t); no(new Error(`${file.name} could not be read.`)); };
      el.src = url;
    });
    const w = film ? (el as HTMLVideoElement).videoWidth : (el as HTMLImageElement).naturalWidth;
    const h = film ? (el as HTMLVideoElement).videoHeight : (el as HTMLImageElement).naturalHeight;
    if (Math.abs(w / h - 2) > 0.1) throw new Error(`${file.name} is an ordinary ${film ? 'film' : 'photo'}, not a 360° one. Those are exactly twice as wide as they are tall.`);
    if (film || (w <= MAX_WIDE && file.size < 9_000_000)) return file;
    const c = document.createElement('canvas');
    c.width = Math.min(w, MAX_WIDE);
    c.height = Math.round(c.width / 2);
    c.getContext('2d')!.drawImage(el as HTMLImageElement, 0, 0, c.width, c.height);
    let out: Blob | null = null;
    for (const q of [0.88, 0.75, 0.6]) {
      out = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/jpeg', q));
      if (out && out.size < 9_500_000) break;
    }
    if (!out) throw new Error(`${file.name} is too large for this browser to prepare.`);
    return new File([out], `${file.name.replace(/\.\w+$/, '')}.jpg`, { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 360° photos, for homes that have been built and photographed rather than modelled. Staff only. */
export function Photos360Card({ slug }: { slug: string }) {
  const s = useScenes<PhotoScene>(slug, 'vr');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [name, setName] = useState('');
  const stop = useRef<AbortController | null>(null);
  const pick = useRef<HTMLInputElement>(null);

  async function add(files: File[]) {
    s.setError('');
    const control = new AbortController();
    stop.current = control;
    const problems: string[] = [];
    for (const [i, file] of files.entries()) {
      setName(files.length > 1 ? `${file.name} (${i + 1}/${files.length})` : file.name);
      setProgress({ loaded: 0, total: file.size, percent: 0 });
      try {
        const ready = await prepare360(file);
        const { url } = await uploadFile(ready, 'tours', { onProgress: setProgress, signal: control.signal });
        const label = file.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 80) || '360° view';
        await apiClient.post(s.base, { label, ...(ready.type.startsWith('video/') ? { videoUrl: url } : { imageUrl: url }) });
      } catch (e) {
        if (control.signal.aborted) break;
        problems.push(say(e));
      }
    }
    setProgress(null);
    stop.current = null;
    await s.refresh();
    s.setError(problems.join(' '));
  }

  return (
    <div className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 max-w-2xl">
          <h3 className="flex items-center gap-2 text-[18px] text-[#202124]"><View size={19} aria-hidden /> 360° photos</h3>
          <p className="mt-1 text-sm text-[#5f6368]">From a 360° camera such as an Insta360 or Ricoh Theta. They make a VR tour by themselves, and sit beside the 3D model where there is one. Visitors look around on any phone.</p>
        </div>
        <button type="button" disabled={!!progress} onClick={() => pick.current?.click()} className={primary}><Upload size={15} aria-hidden /> Add 360° photos</button>
        <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" multiple hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void add(f); }} />
      </div>
      {progress && <div className="mt-3"><UploadProgressBar progress={progress} fileName={name} label="Uploading" onCancel={() => stop.current?.abort()} /></div>}
      {s.error && <p role="alert" className="mt-3 rounded-xl bg-[#fce8e6] px-4 py-2.5 text-sm text-[#c5221f]">{s.error}</p>}
      {s.list.length > 0 && (
        <ul className="mt-4 space-y-2">{s.list.map((p, i) => (
          <Row key={p.id} scene={p} cover={p.thumbnailUrl || p.imageUrl} i={i} last={i === s.list.length - 1} busy={s.busy} href={`/${slug}/tour/vr`} note={i === 0 ? 'Opens first' : null}
            onMove={(by) => void s.move(i, by)} onRename={(l) => void s.rename(p.id, l)} onRemove={() => void s.remove(p.id)} />
        ))}</ul>
      )}
    </div>
  );
}
