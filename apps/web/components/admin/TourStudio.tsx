'use client';

import { useMemo, useRef, useState } from 'react';
import BuildingScene, { type Mode, type SceneHandle } from '../tour/BuildingScene';
import { ModelStatus } from '../tour/TourFrame';
import { MaterialIcon } from '../dashboard/MaterialIcon';
import { twinsApi, type DigitalTwin, type TwinWaypoint } from '../../lib/api/twins';
import { followJob } from '../../lib/api/jobs';
import { uploadFile } from '../../lib/api/media';
import { place, useModel } from '../../lib/tour/model';
import { stopsOf } from '../../lib/tour/stops';
import { cn } from '../../lib/utils';

const input = 'h-10 w-full rounded-xl border border-[#dadce0] bg-white px-3 text-[14px] text-[#202124] outline-none focus:border-[#1a73e8]';
const primary = 'inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1a73e8] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-40';
const plain = 'inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#dadce0] bg-white px-3 text-[13px] font-medium text-[#202124] transition-colors hover:bg-[#f1f3f4] disabled:opacity-40';
const icon = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#5f6368] transition-colors hover:bg-[#f1f3f4] disabled:opacity-30';

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Building the tour by standing in the model.
 *
 * It is the visitors' own viewer, so what is placed here is exactly what they
 * get: the same walking, the same walls, the same eye height. Where you stand
 * and what you are looking at become the stop.
 */
export function TourStudio({ slug, twin, onChanged }: { slug: string; twin: DigitalTwin; onChanged: () => Promise<unknown> | void }) {
  const state = useModel(twin.meshUrl, twin.proxyUrl);
  const model = useMemo(() => (state.scene ? place(state.scene, twin.scale || 1) : null), [state.scene, twin.scale]);
  const stops = useMemo(() => stopsOf(twin), [twin]);
  const ordered = useMemo(() => [...twin.waypoints].sort((a, b) => a.order - b.order), [twin.waypoints]);

  const scene = useRef<SceneHandle | null>(null);
  const [mode, setMode] = useState<Mode>(stops.length ? 'walk' : 'overview');
  const [chosen, setChosen] = useState<string | null>(null);
  const [visit, setVisit] = useState(0);
  const [tab, setTab] = useState<'stops' | 'pins'>('stops');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [said, setSaid] = useState('');
  const [error, setError] = useState('');
  const [baking, setBaking] = useState<{ step: string; percent: number | null } | null>(null);

  const stop = stops.find((s) => s.id === chosen) ?? null;
  const tall = model?.size.y ?? 3;
  const cut = mode === 'walk' || !model?.interior ? null : Math.min(tall, Math.max(1.4, tall * 0.62));
  const missing = ordered.filter((w) => !w.panoramaUrl).length;
  const routes = [...new Set(ordered.map((w) => w.route).filter((r): r is string => !!r))];

  async function run(what: string, work: () => Promise<string | void>) {
    setBusy(what);
    setError('');
    setSaid('');
    try {
      const done = await work();
      await onChanged();
      if (done) setSaid(done);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Please try again.');
      return false;
    } finally {
      setBusy('');
    }
  }

  const standing = () => {
    const p = scene.current?.pose();
    if (!p) return null;
    return { posX: round(p.pos.x), posY: round(p.pos.y), posZ: round(p.pos.z), lookX: round(p.look.x), lookY: round(p.look.y), lookZ: round(p.look.z) };
  };

  async function addStop() {
    const at = standing();
    if (!at || !name.trim()) return;
    if (await run('add', async () => {
      const made = await twinsApi.addWaypoint(twin.id, slug, { label: name.trim(), caption: note.trim() || undefined, order: ordered.length, ...at });
      setChosen(made.id);
      return `“${name.trim()}” is now a stop.`;
    })) { setName(''); setNote(''); }
  }

  async function addPin() {
    const hit = scene.current?.pose()?.hit;
    if (!name.trim()) return;
    if (!hit) { setError('Nothing is under the ring. Point it at the thing you are naming.'); return; }
    if (await run('add', async () => {
      await twinsApi.addTag(twin.id, slug, { title: name.trim(), body: note.trim() || undefined, posX: round(hit.x), posY: round(hit.y), posZ: round(hit.z) });
      return `Pinned “${name.trim()}”.`;
    })) { setName(''); setNote(''); }
  }

  async function move(i: number, by: number) {
    const next = [...ordered];
    const [it] = next.splice(i, 1);
    next.splice(i + by, 0, it!);
    await run('order', () => twinsApi.reorderWaypoints(twin.id, slug, next.map((w) => w.id)).then(() => undefined));
  }

  async function bake() {
    setError('');
    setSaid('');
    setBaking({ step: 'Starting', percent: null });
    try {
      const started = await twinsApi.bakePanoramas(twin.id, slug, { stale: true });
      if (started.jobId) {
        let seen = '';
        const r = await followJob<{ baked: number }>(started.jobId, (j) => {
          setBaking({ step: j.step, percent: j.percent });
          // Each view is saved as it is made, so the list keeps up.
          if (j.step !== seen) { seen = j.step; void onChanged(); }
        });
        setSaid(`${r.baked} 360° ${r.baked === 1 ? 'view is' : 'views are'} live.`);
      } else setSaid(started.message ?? '');
      await onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The views could not be made.');
    } finally {
      setBaking(null);
    }
  }

  async function cover() {
    await run('cover', async () => {
      const shot = await scene.current?.snapshot();
      if (!shot) throw new Error('The picture could not be taken. Please try again.');
      const { url } = await uploadFile(new File([shot], 'cover.jpg', { type: 'image/jpeg' }), 'tours');
      await twinsApi.update(twin.id, slug, { posterUrl: url });
      return 'This view is now the cover.';
    });
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-[#dadce0] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-[16px] font-medium text-[#202124]">Stops and pins</h2>
          <p className="mt-0.5 text-[13px] text-[#5f6368]">Stand where a visitor should stand, look at what they should see, then add it.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => void cover()} disabled={!model || !!busy} className={plain}><MaterialIcon name="photo_camera" size={16} /> Use this view as the cover</button>
          <button type="button" onClick={() => void bake()} disabled={!!baking || !ordered.length || !missing} className={cn(primary, 'h-9 text-[13px]')}
            title="A sharp 360° picture from every stop. Visitors start with these, because they open at once.">
            <MaterialIcon name="panorama_photosphere" size={16} /> {baking ? 'Making 360° views…' : missing || !ordered.length ? `Make 360° views${missing ? ` (${missing})` : ''}` : 'All 360° views made'}
          </button>
        </div>
      </div>

      {baking && (
        <div role="status" className="border-t border-[#e8eaed] bg-[#e8f0fe] px-5 py-3 text-[13px] text-[#1967d2]">
          {baking.step}. This takes up to half a minute a stop, and carries on if you leave the page.
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><div className="h-full bg-[#1a73e8] transition-[width]" style={{ width: `${baking.percent ?? 4}%` }} /></div>
        </div>
      )}
      {said && <p role="status" className="border-t border-[#e8eaed] bg-[#e6f4ea] px-5 py-2.5 text-[13px] text-[#137333]">{said}</p>}
      {error && <p role="alert" className="border-t border-[#e8eaed] bg-[#fce8e6] px-5 py-2.5 text-[13px] text-[#c5221f]">{error}</p>}

      <div className="grid border-t border-[#e8eaed] lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="social relative h-[460px] overflow-hidden !bg-[#dfe6ec] lg:h-[620px]">
          {model && (
            <BuildingScene model={model} mode={mode} stops={stops} stop={stop} visit={visit} tags={twin.tags} cut={cut} handle={scene} className="!absolute inset-0"
              onStop={(id) => { setChosen(id); setVisit((n) => n + 1); setMode('walk'); }} onLand={() => setMode('walk')} />
          )}
          <ModelStatus state={state} cover={twin.posterUrl} name="the model" compact />
          {mode === 'walk' && model && <span aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 -ml-3 -mt-3 h-6 w-6 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgb(0_0_0/0.45)]" />}
          <div className="absolute left-3 top-3 z-20 flex rounded-full bg-white p-1 shadow-md">
            {([['walk', 'Walk'], ['overview', 'Overview'], ['plan', 'Floor plan']] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)} className={cn('h-8 rounded-full px-3 text-[13px] font-bold', mode === k ? 'bg-[#1a73e8] text-white' : 'text-[#202124] hover:bg-[#f1f3f4]')}>{l}</button>
            ))}
          </div>
          <p className="pointer-events-none absolute bottom-3 left-1/2 z-20 w-max max-w-[92%] -translate-x-1/2 rounded-full bg-black/75 px-4 py-1.5 text-center text-[13px] font-semibold text-white">
            {mode === 'walk' ? 'Drag to look. Click the floor or use W A S D to walk.' : 'Click any floor to stand there.'}
          </p>
        </div>

        <div className="border-t border-[#e8eaed] p-4 lg:max-h-[620px] lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className="flex rounded-full bg-[#f1f3f4] p-1">
            {([['stops', `Stops (${ordered.length})`], ['pins', `Pins (${twin.tags.length})`]] as const).map(([k, l]) => (
              <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setName(''); setNote(''); setError(''); }} className={cn('h-9 flex-1 rounded-full text-[14px] font-medium', tab === k ? 'bg-white text-[#202124] shadow-sm' : 'text-[#5f6368]')}>{l}</button>
            ))}
          </div>

          <form className="mt-3 rounded-2xl bg-[#f8f9fa] p-3.5" onSubmit={(e) => { e.preventDefault(); void (tab === 'stops' ? addStop() : addPin()); }}>
            <label className="block text-[13px] text-[#5f6368]">{tab === 'stops' ? 'New stop where you are standing' : 'New pin on what the ring is pointing at'}
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={tab === 'stops' ? 'Living room' : 'Quartz worktop'} className={cn(input, 'mt-1')} /></label>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="A line about it (optional)" aria-label="A line about it" className={cn(input, 'mt-2')} />
            <button type="submit" disabled={!name.trim() || !model || !!busy || mode !== 'walk'} className={cn(primary, 'mt-2 w-full')}>{busy === 'add' ? 'Adding…' : tab === 'stops' ? 'Add stop here' : 'Add pin'}</button>
            {mode !== 'walk' && <p className="mt-2 text-[12.5px] text-[#5f6368]">Click a floor first, so you are standing somewhere.</p>}
          </form>

          {tab === 'stops' ? (
            <ul className="mt-3 space-y-1.5">
              {ordered.map((w, i) => (
                <li key={w.id} className={cn('rounded-2xl border p-2', w.id === chosen ? 'border-[#1a73e8] bg-[#f8fbff]' : 'border-[#dadce0]')}>
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => { setChosen(w.id); setVisit((n) => n + 1); setMode('walk'); }} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 text-left">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f1f3f4] text-[13px] font-medium tabular-nums text-[#5f6368]">{i + 1}</span>
                      <span className="min-w-0"><span className="block truncate text-[14px] text-[#202124]">{w.label}</span><span className="block truncate text-[12px] text-[#5f6368]">{w.panoramaUrl ? '360° view ready' : 'No 360° view yet'}{w.route ? ` · ${w.route}` : ''}</span></span>
                    </button>
                    <button type="button" onClick={() => void move(i, -1)} disabled={!i || !!busy} aria-label={`Move ${w.label} earlier`} className={icon}><MaterialIcon name="arrow_upward" size={17} /></button>
                    <button type="button" onClick={() => void move(i, 1)} disabled={i === ordered.length - 1 || !!busy} aria-label={`Move ${w.label} later`} className={icon}><MaterialIcon name="arrow_downward" size={17} /></button>
                  </div>
                  {w.id === chosen && (
                    <StopEditor key={w.id} stop={w} floors={twin.floors} routes={routes} busy={!!busy}
                      onSave={(body) => run('save', () => twinsApi.updateWaypoint(slug, w.id, body).then(() => 'Saved.'))}
                      onAim={() => { const at = standing(); if (at) void run('aim', () => twinsApi.updateWaypoint(slug, w.id, { lookX: round(w.posX + at.lookX - at.posX), lookY: round(w.posY + at.lookY - at.posY), lookZ: round(w.posZ + at.lookZ - at.posZ) }).then(() => `“${w.label}” now faces this way.`)); }}
                      onMove={() => { const at = standing(); if (at) void run('move', () => twinsApi.updateWaypoint(slug, w.id, at).then(() => `“${w.label}” moved here. Make its 360° view again.`)); }}
                      onRemove={() => { if (window.confirm(`Remove the stop “${w.label}”?`)) void run('remove', () => twinsApi.removeWaypoint(slug, w.id).then(() => { setChosen(null); return 'Removed.'; })); }} />
                  )}
                </li>
              ))}
              {!ordered.length && <li className="rounded-2xl bg-[#f8f9fa] p-3.5 text-[13px] text-[#5f6368]">No stops yet. Visitors can still walk around, but there is no guided tour and no 360° view until you add some.</li>}
            </ul>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {twin.tags.map((t) => (
                <li key={t.id} className="flex items-center gap-2.5 rounded-2xl border border-[#dadce0] p-2 pl-3">
                  <MaterialIcon name="place" size={18} className="shrink-0 text-[#1a73e8]" />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] text-[#202124]">{t.title}</span>{t.body && <span className="block truncate text-[12px] text-[#5f6368]">{t.body}</span>}</span>
                  <button type="button" disabled={!!busy} aria-label={`Remove ${t.title}`} className={icon} onClick={() => { if (window.confirm(`Remove the pin “${t.title}”?`)) void run('remove', () => twinsApi.removeTag(slug, t.id).then(() => 'Removed.')); }}><MaterialIcon name="delete" size={17} /></button>
                </li>
              ))}
              {!twin.tags.length && <li className="rounded-2xl bg-[#f8f9fa] p-3.5 text-[13px] text-[#5f6368]">No pins yet. Use them for things worth naming: a finish, a fitting, a view.</li>}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StopEditor({ stop, floors, routes, busy, onSave, onAim, onMove, onRemove }: {
  stop: TwinWaypoint; floors: string[]; routes: string[]; busy: boolean;
  onSave: (body: { label: string; caption: string; route: string; floor: number }) => void; onAim: () => void; onMove: () => void; onRemove: () => void;
}) {
  const [f, setF] = useState({ label: stop.label, caption: stop.caption ?? '', route: stop.route ?? '', floor: stop.floor });
  const changed = f.label !== stop.label || f.caption !== (stop.caption ?? '') || f.route !== (stop.route ?? '') || f.floor !== stop.floor;
  return (
    <form className="mt-1.5 space-y-2 p-1" onSubmit={(e) => { e.preventDefault(); if (f.label.trim()) onSave({ ...f, label: f.label.trim(), caption: f.caption.trim(), route: f.route.trim() }); }}>
      <input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} maxLength={80} aria-label="Name" className={input} />
      <input value={f.caption} onChange={(e) => setF({ ...f, caption: e.target.value })} maxLength={300} placeholder="A line about it (optional)" aria-label="A line about it" className={input} />
      <input value={f.route} onChange={(e) => setF({ ...f, route: e.target.value })} maxLength={60} list="tour-routes" placeholder="Route, e.g. Amenities (blank: in every route)" aria-label="Route" className={input} />
      <datalist id="tour-routes">{routes.map((r) => <option key={r} value={r} />)}</datalist>
      {floors.length > 1 && <select value={f.floor} onChange={(e) => setF({ ...f, floor: Number(e.target.value) })} aria-label="Storey" className={input}>{floors.map((n, i) => <option key={n} value={i}>{n}</option>)}</select>}
      <div className="flex flex-wrap gap-1.5">
        <button type="submit" disabled={busy || !changed || !f.label.trim()} className={cn(primary, 'h-9 text-[13px]')}>Save</button>
        <button type="button" disabled={busy} onClick={onAim} title="Keep the place, and face what you are looking at now" className={plain}>Face this way</button>
        <button type="button" disabled={busy} onClick={onMove} title="Move the stop to where you are standing now" className={plain}>Move here</button>
        <button type="button" disabled={busy} onClick={onRemove} className={cn(plain, 'text-[#c5221f] hover:bg-[#fce8e6]')}>Remove</button>
      </div>
    </form>
  );
}
