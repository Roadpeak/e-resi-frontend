'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcon } from '../dashboard/MaterialIcon';
import { formatBytes } from '../dashboard/UploadProgressBar';
import { twinsApi, type DigitalTwin, type ModelJobResult, type TwinKind } from '../../lib/api/twins';
import { uploadFile } from '../../lib/api/media';
import { followJob } from '../../lib/api/jobs';
import { revalidateMiniSite } from '../../lib/actions/revalidate-mini-site';
import { cn } from '../../lib/utils';

// three.js only runs in the browser.
const TourStudio = dynamic(() => import('./TourStudio').then((m) => m.TourStudio), {
  ssr: false, loading: () => <div className="flex h-60 items-center justify-center rounded-3xl border border-[#dadce0] bg-white"><MaterialIcon name="progress_activity" size={26} className="animate-spin text-[#80868b]" /></div>,
});

const card = 'rounded-3xl border border-[#dadce0] bg-white p-5';
const field = 'h-10 w-full rounded-xl border border-[#dadce0] bg-white px-3 text-[14px] text-[#202124] outline-none focus:border-[#1a73e8]';
const primary = 'inline-flex h-10 items-center gap-2 rounded-xl bg-[#1a73e8] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-40';
const plain = 'inline-flex h-10 items-center gap-2 rounded-xl border border-[#dadce0] bg-white px-4 text-[14px] font-medium text-[#202124] transition-colors hover:bg-[#f1f3f4] disabled:opacity-40';

const KINDS: { key: TwinKind; label: string; icon: string }[] = [
  { key: 'BUILDING', label: 'Whole building', icon: 'apartment' }, { key: 'UNIT', label: 'Home or unit', icon: 'door_front' },
  { key: 'AMENITY', label: 'Amenity', icon: 'pool' }, { key: 'ROOM', label: 'One room', icon: 'chair' },
];

/** Over this, a phone on mobile data waits too long. */
const HEAVY = 10 * 1048576;

/** The first four bytes of every .glb. A wrong file is caught before it is sent, not after. */
export async function isGlb(file: File) {
  return new TextDecoder().decode(await file.slice(0, 4).arrayBuffer()) === 'glTF';
}

interface Work { title: string; step: string; percent: number | null; cancel?: () => void }

/** A development's 3D models: the 3D tour on screen, and the VR tour in a headset. */
export function DigitalTwinManager({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const { data: twins = [], isLoading, isError, refetch } = useQuery({ queryKey: ['admin-twin', slug], queryFn: () => twinsApi.list(slug) });
  const [selected, setSelected] = useState<string | null>(null);
  const twin = twins.find((t) => t.id === selected) ?? twins[0] ?? null;
  const [adding, setAdding] = useState(false);
  const [work, setWork] = useState<Work | null>(null);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ModelJobResult | null>(null);
  const replace = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: ['admin-twin', slug] });
    void qc.invalidateQueries({ queryKey: ['admin-property', slug] });
    // The visitors' pages are kept for a minute; show the change now.
    void revalidateMiniSite(slug).catch(() => undefined);
  }, [qc, slug]);

  // A half-sent model would be lost if the page closed.
  useEffect(() => {
    if (!work?.cancel) return undefined;
    const stay = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', stay);
    return () => window.removeEventListener('beforeunload', stay);
  }, [work?.cancel]);

  async function publish(file: File, to: { twinId: string } | { label: string; twinKind: TwinKind }) {
    setError('');
    setResult(null);
    if (!(await isGlb(file))) { setError('That isn’t a .glb file. Export the model as glTF Binary (.glb) and choose it again.'); return; }
    const stop = new AbortController();
    const title = `Uploading ${file.name}`;
    setWork({ title, step: `0 of ${formatBytes(file.size)}`, percent: 0, cancel: () => stop.abort() });
    try {
      const { url } = await uploadFile(new File([file], file.name.toLowerCase().endsWith('.glb') ? file.name : `${file.name}.glb`, { type: 'model/gltf-binary' }), 'tours', {
        signal: stop.signal,
        onProgress: (p) => setWork({ title, step: `${formatBytes(p.loaded)} of ${formatBytes(p.total)}`, percent: p.percent, cancel: () => stop.abort() }),
      });
      setWork({ title: 'Making it load fast', step: 'Checking the model', percent: null });
      const { jobId } = await twinsApi.publish(slug, { url, ...to });
      const done = await followJob<ModelJobResult>(jobId, (j) => setWork({ title: 'Making it load fast', step: j.step, percent: j.percent }));
      setResult(done);
      setSelected(done.twinId);
      setAdding(false);
      await refresh();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'The upload didn’t work. Please try again.';
      if (message !== 'Upload cancelled') setError(message);
    } finally {
      setWork(null);
    }
  }

  async function shrink(t: DigitalTwin) {
    setError('');
    setResult(null);
    setWork({ title: 'Making it load fast', step: 'Starting', percent: null });
    try {
      const { jobId } = await twinsApi.shrink(t.id, slug);
      setResult(await followJob<ModelJobResult>(jobId, (j) => setWork({ title: 'Making it load fast', step: j.step, percent: j.percent })));
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Please try again.');
    } finally {
      setWork(null);
    }
  }

  async function act(fn: () => Promise<unknown>) {
    setError('');
    try { await fn(); await refresh(); return true; } catch (e) { setError(e instanceof Error ? e.message : 'That didn’t work. Please try again.'); return false; }
  }

  if (isLoading) return <div className="flex h-40 items-center justify-center"><MaterialIcon name="progress_activity" size={26} className="animate-spin text-[#80868b]" /></div>;
  if (isError) return <div className={cn(card, 'text-center text-[14px] text-[#5f6368]')}>The 3D models couldn’t be loaded. <button type="button" onClick={() => void refetch()} className="font-medium text-[#1a73e8]">Try again</button></div>;

  return (
    <div className="space-y-4">
      {work && (
        <div role="status" className={card}>
          <div className="flex items-center gap-3">
            <MaterialIcon name="progress_activity" size={22} className="animate-spin text-[#1a73e8]" />
            <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-medium text-[#202124]">{work.title}</p><p className="text-[13px] text-[#5f6368]">{work.step}{work.percent !== null && ` · ${work.percent}%`}</p></div>
            {work.cancel && <button type="button" onClick={work.cancel} className={plain}>Cancel</button>}
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e8eaed]"><div className={cn('h-full rounded-full bg-[#1a73e8] transition-[width]', work.percent === null && 'animate-pulse')} style={{ width: `${work.percent ?? 30}%` }} /></div>
        </div>
      )}
      {error && <p role="alert" className="rounded-2xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">{error}</p>}
      {result && (
        <div role="status" className="rounded-2xl bg-[#e6f4ea] px-4 py-3 text-[14px] text-[#137333]">
          <p className="font-medium">The model is live{result.bytes < result.bytesBefore ? `: ${formatBytes(result.bytesBefore)} made into ${formatBytes(result.bytes)}` : ` at ${formatBytes(result.bytes)}`}.</p>
          {result.warnings.map((w) => <p key={w} className="mt-1 text-[#8a4b00]">{w}</p>)}
        </div>
      )}

      {twins.length > 0 && (
        <div className={cn(card, 'p-3')}>
          <div className="flex gap-2 overflow-x-auto">
            {twins.map((t) => (
              <button key={t.id} type="button" onClick={() => { setSelected(t.id); setAdding(false); setResult(null); }} aria-pressed={t.id === twin?.id && !adding}
                className={cn('flex shrink-0 items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left transition-colors', t.id === twin?.id && !adding ? 'border-[#1a73e8] bg-[#e8f0fe]' : 'border-[#dadce0] hover:bg-[#f8f9fa]')}>
                <MaterialIcon name={KINDS.find((k) => k.key === t.kind)?.icon ?? 'view_in_ar'} size={19} className="text-[#5f6368]" />
                <span><span className="block max-w-[200px] truncate text-[14px] font-medium text-[#202124]">{t.label}</span><span className="block text-[12px] text-[#5f6368]">{t.isPrimary && twins.length > 1 ? 'Opens first' : `${t.waypoints.length} ${t.waypoints.length === 1 ? 'stop' : 'stops'}`}</span></span>
              </button>
            ))}
            <button type="button" onClick={() => setAdding(true)} disabled={!!work} aria-pressed={adding} className={cn('flex shrink-0 items-center gap-2 rounded-2xl border border-dashed px-4 py-2.5 text-[14px] font-medium text-[#1a73e8] disabled:opacity-40', adding ? 'border-[#1a73e8] bg-[#e8f0fe]' : 'border-[#dadce0] hover:bg-[#f8fbff]')}><MaterialIcon name="add" size={19} /> Add a model</button>
          </div>
        </div>
      )}

      {(adding || !twin) && <AddModel first={!twins.length} busy={!!work} onAdd={(file, label, twinKind) => void publish(file, { label, twinKind })} />}

      {twin && !adding && (
        <>
          <div className={card}>
            <div className="flex flex-wrap items-start gap-4">
              <Cover twin={twin} onSave={(posterUrl) => act(() => twinsApi.update(twin.id, slug, { posterUrl }))} />
              <div className="min-w-[200px] flex-1">
                <h2 className="text-[18px] font-medium text-[#202124]">{twin.label}</h2>
                <p className="mt-0.5 text-[14px] text-[#5f6368]">{twin.fileSizeBytes ? formatBytes(twin.fileSizeBytes) : 'Size unknown'}{twin.triangles ? ` · ${twin.triangles.toLocaleString()} triangles` : ''}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/${slug}/tour/3d`} target="_blank" className={plain}><MaterialIcon name="open_in_new" size={17} /> See the 3D tour</Link>
                  <Link href={`/${slug}/tour/vr`} target="_blank" className={plain}>See it in VR</Link>
                  <button type="button" disabled={!!work} onClick={() => replace.current?.click()} className={plain}>Replace the file</button>
                  {!twin.isPrimary && <button type="button" onClick={() => void act(() => twinsApi.update(twin.id, slug, { isPrimary: true }))} className={plain}>Open this one first</button>}
                  <button type="button" disabled={!!work} className={cn(plain, 'text-[#c5221f] hover:bg-[#fce8e6]')} onClick={() => { if (window.confirm(`Remove “${twin.label}”? Its stops, pins and 360° views go with it.`)) void act(() => twinsApi.remove(twin.id, slug)).then((ok) => ok && setSelected(null)); }}>Remove</button>
                </div>
                <input ref={replace} type="file" accept=".glb,model/gltf-binary" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void publish(f, { twinId: twin.id }); }} />
              </div>
            </div>
            {!!twin.fileSizeBytes && twin.fileSizeBytes > HEAVY && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#fef7e0] px-4 py-3">
                <p className="text-[14px] text-[#5c3c00]">At {formatBytes(twin.fileSizeBytes)} this is a long wait on a phone. It can usually be made many times smaller with no change you can see.</p>
                <button type="button" onClick={() => void shrink(twin)} disabled={!!work} className={primary}>Make it load faster</button>
              </div>
            )}
          </div>

          <TourStudio key={`${twin.id}-${twin.meshUrl}`} slug={slug} twin={twin} onChanged={refresh} />
          <Settings key={`s-${twin.id}`} twin={twin} onSave={(body) => act(() => twinsApi.update(twin.id, slug, body))} />
        </>
      )}
    </div>
  );
}

function AddModel({ first, busy, onAdd }: { first: boolean; busy: boolean; onAdd: (file: File, label: string, kind: TwinKind) => void }) {
  const [label, setLabel] = useState('');
  const [kind, setKind] = useState<TwinKind>('BUILDING');
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  return (
    <div className={card}>
      <h2 className="text-[18px] font-medium text-[#202124]">{first ? 'Add a 3D model' : 'Add another model'}</h2>
      <p className="mt-1 max-w-2xl text-[14px] text-[#5f6368]">A .glb file from the architect’s model or a scan, of any size up to 3 GB. It is made smaller for you, then becomes both the 3D tour and the VR tour.</p>
      <button type="button" disabled={busy} onClick={() => pick.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) setFile(f); }}
        className={cn('mt-4 flex w-full flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-9 text-center transition-colors disabled:opacity-40', over ? 'border-[#1a73e8] bg-[#f8fbff]' : 'border-[#dadce0] bg-[#f8f9fa] hover:border-[#1a73e8]')}>
        <MaterialIcon name="view_in_ar" size={30} className="text-[#1a73e8]" />
        <span className="text-[15px] font-medium text-[#202124]">{file ? file.name : 'Choose a .glb file'}</span>
        <span className="text-[13px] text-[#5f6368]">{file ? `${formatBytes(file.size)} · choose another` : 'or drop it here'}</span>
      </button>
      <input ref={pick} type="file" accept=".glb,model/gltf-binary" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setFile(f); }} />
      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:items-end">
        <label className="text-[13px] text-[#5f6368]">What visitors see it called<input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} placeholder={kind === 'BUILDING' ? 'Full building' : '2 bedroom show unit'} className={cn(field, 'mt-1')} /></label>
        <label className="text-[13px] text-[#5f6368]">What it is<select value={kind} onChange={(e) => setKind(e.target.value as TwinKind)} className={cn(field, 'mt-1')}>{KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select></label>
        <button type="button" disabled={!file || busy} onClick={() => file && onAdd(file, label.trim() || KINDS.find((k) => k.key === kind)!.label, kind)} className={primary}><MaterialIcon name="upload" size={18} /> Upload</button>
      </div>
    </div>
  );
}

/** The picture shown while the model loads, and on its tile when there are several. */
function Cover({ twin, onSave }: { twin: DigitalTwin; onSave: (url: string) => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pick = useRef<HTMLInputElement>(null);
  return (
    <div className="w-[176px]">
      <button type="button" onClick={() => pick.current?.click()} disabled={busy} aria-label={twin.posterUrl ? 'Change the cover picture' : 'Add a cover picture'} className="relative flex h-[108px] w-full items-center justify-center overflow-hidden rounded-2xl border border-[#dadce0] bg-[#f1f3f4] text-[13px] text-[#5f6368]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {twin.posterUrl ? <img src={twin.posterUrl} alt="" className="h-full w-full object-cover" /> : 'Add a cover picture'}
        {busy && <span className="absolute inset-0 flex items-center justify-center bg-white/70"><MaterialIcon name="progress_activity" size={22} className="animate-spin text-[#1a73e8]" /></span>}
      </button>
      {twin.posterUrl && !busy && <button type="button" onClick={() => void onSave('')} className="mt-1 h-8 text-[13px] text-[#5f6368] underline">Remove cover</button>}
      {error && <p className="mt-1 text-[12.5px] text-[#c5221f]">{error}</p>}
      <input ref={pick} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setError('');
        setBusy(true);
        try { await onSave((await uploadFile(f, 'tours')).url); } catch (err) { setError(err instanceof Error ? err.message : 'Upload failed'); } finally { setBusy(false); }
      }} />
    </div>
  );
}

function Settings({ twin, onSave }: { twin: DigitalTwin; onSave: (body: Parameters<typeof twinsApi.update>[2]) => Promise<boolean> }) {
  const [f, setF] = useState({ label: twin.label, kind: twin.kind, floors: twin.floors.join(', '), scale: String(twin.scale), scaleVerified: twin.scaleVerified });
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const scale = Number(f.scale);
  const bad = !Number.isFinite(scale) || scale < 0.0001;
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setState('idle'); };
  return (
    <form className={card} onSubmit={async (e) => {
      e.preventDefault();
      if (bad || !f.label.trim()) return;
      setState('saving');
      setState(await onSave({ label: f.label.trim(), kind: f.kind, floors: f.floors.split(',').map((x) => x.trim()).filter(Boolean), scale, scaleVerified: f.scaleVerified }) ? 'saved' : 'idle');
    }}>
      <h2 className="text-[16px] font-medium text-[#202124]">Settings</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-[13px] text-[#5f6368]">Name visitors see<input value={f.label} onChange={(e) => set({ label: e.target.value })} maxLength={80} required className={cn(field, 'mt-1')} /></label>
        <label className="text-[13px] text-[#5f6368]">What it is<select value={f.kind} onChange={(e) => set({ kind: e.target.value as TwinKind })} className={cn(field, 'mt-1')}>{KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}</select></label>
        <label className="text-[13px] text-[#5f6368]">Storeys, from the bottom up, with commas<input value={f.floors} onChange={(e) => set({ floors: e.target.value })} placeholder="Ground, First, Rooftop" className={cn(field, 'mt-1')} /></label>
        <label className="text-[13px] text-[#5f6368]">Metres in one unit of the model (usually 1)<input value={f.scale} onChange={(e) => set({ scale: e.target.value })} inputMode="decimal" aria-invalid={bad} className={cn(field, 'mt-1', bad && 'border-[#c5221f]')} /></label>
      </div>
      <label className="mt-3 flex items-start gap-2.5">
        <input type="checkbox" checked={f.scaleVerified} onChange={(e) => set({ scaleVerified: e.target.checked })} className="mt-0.5 h-4 w-4 accent-[#1a73e8]" />
        <span><span className="block text-[14px] text-[#202124]">I have checked its size against a real measurement</span><span className="block text-[13px] text-[#5f6368]">Visitors can only measure rooms once this is ticked, so nobody is given a wrong number.</span></span>
      </label>
      <button type="submit" disabled={state === 'saving' || bad || !f.label.trim()} className={cn(primary, 'mt-4')}>{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : 'Save settings'}</button>
    </form>
  );
}
