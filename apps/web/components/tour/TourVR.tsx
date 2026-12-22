'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Headset, Loader2, Minus, Plus, Smartphone } from 'lucide-react';
import BuildingScene, { type SceneHandle } from './BuildingScene';
import HeadsetScene, { headset, type HeadsetGuide } from './HeadsetScene';
import { TourGuide, type TourGuideHandle } from './TourGuide';
import PanoramaScene, { askToTilt, type PanoramaHandle, type PanoramaStop } from './PanoramaScene';
import { StopChip } from './Tour3D';
import { FloatButton, ModelStatus, TourFrame, TourMessage } from './TourFrame';
import { twinsApi, type DigitalTwin } from '../../lib/api/twins';
import type { TourData } from '../../lib/tour/data';
import { canDraw3D, place, useModel } from '../../lib/tour/model';
import { deriveRooms } from '../../lib/tour/rooms';
import { stopsFromRooms, stopsOf, type Stop } from '../../lib/tour/stops';
import { cn } from '../../lib/utils';

type Support = 'looking' | 'yes' | 'no';

/** A headset can take a few seconds to answer after the page opens, so this keeps asking. */
function useHeadset(): Support {
  const [support, setSupport] = useState<Support>('looking');
  useEffect(() => {
    let live = true;
    const ask = () => {
      const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
      if (!xr) return;
      xr.isSessionSupported('immersive-vr').then((ok) => { if (live) setSupport((s) => (ok ? 'yes' : s === 'looking' ? s : 'no')); }, () => undefined);
    };
    ask();
    const id = setInterval(ask, 700);
    const settle = setTimeout(() => { clearInterval(id); setSupport((s) => (s === 'looking' ? 'no' : s)); }, 4500);
    window.addEventListener('focus', ask);
    return () => { live = false; clearInterval(id); clearTimeout(settle); window.removeEventListener('focus', ask); };
  }, []);
  return support;
}

const WHY: [RegExp, string][] = [
  [/NotSupported/i, 'This browser can’t open a headset. Use the browser inside the headset itself.'],
  [/Security|permission|NotAllowed/i, 'The browser blocked the headset. Allow VR for this page and try again.'],
  [/InvalidState/i, 'A headset session is already running. Close it and try again.'],
];

export default function TourVR({ tour }: { tour: TourData }) {
  const [able, setAble] = useState(true);
  const [models, setModels] = useState<DigitalTwin[]>(tour.models);
  useEffect(() => {
    setAble(canDraw3D());
    twinsApi.list(tour.slug).then((m) => { if (m.length) setModels(m); }, () => undefined);
  }, [tour.slug]);
  const [pick, setPick] = useState<string | null>(null);
  /** A property can have a building to walk and photos to stand in. The building is the better one, so it comes first. */
  const places = useMemo(() => [
    ...models.map((m) => ({ id: m.id, label: m.label, model: m as DigitalTwin | null })),
    ...(tour.scenes360.length ? [{ id: 'photos', label: '360° photos', model: null }] : []),
  ], [models, tour.scenes360.length]);
  const now = places.find((p) => p.id === pick) ?? places[0];

  return (
    <TourFrame tour={tour} kind="vr">
      {!able ? <TourMessage title="This browser can’t show 3D">Open this page in Chrome or Safari, or in the browser inside your headset.</TourMessage>
        : now ? <Inside key={now.id} tour={tour} model={now.model} places={places} current={now.id} onPick={setPick} />
        : <TourMessage title="No VR tour yet">{tour.name} hasn’t been captured for VR.</TourMessage>}
    </TourFrame>
  );
}

function Inside({ tour, model, places, current, onPick }: {
  tour: TourData; model: DigitalTwin | null; places: { id: string; label: string }[]; current: string; onPick: (id: string) => void;
}) {
  const support = useHeadset();
  const state = useModel(model?.meshUrl, model?.proxyUrl);
  const placed = useMemo(() => (state.scene && model ? place(state.scene, model.scale || 1) : null), [state.scene, model]);
  // A separate copy for the headset: one object cannot be in two pictures.
  const worn = useMemo(() => (support === 'yes' && state.full && state.scene && model ? place(state.scene, model.scale || 1) : null), [support, state.full, state.scene, model]);

  const stops = useMemo<Stop[]>(() => {
    if (!model) return [];
    if (model.waypoints.length) return stopsOf(model);
    return placed?.interior ? stopsFromRooms(deriveRooms(placed.object)) : [];
  }, [model, placed]);
  const photos = useMemo<PanoramaStop[]>(() => (model
    ? stops.filter((s) => s.panoramaUrl).map((s) => ({ id: s.id, label: s.label, url: s.panoramaUrl!, fromModel: true, pos: s.pos, look: s.look }))
    : tour.scenes360.map((s) => ({ id: s.id, label: s.label, url: s.videoUrl || s.imageUrl, video: !!s.videoUrl }))), [model, stops, tour.scenes360]);

  // On screen, pictures when every stop has one; otherwise the building itself.
  const asPhotos = !model || (stops.length > 0 && photos.length === stops.length);
  const list: { id: string; label: string }[] = asPhotos ? photos : stops;
  const [at, setAt] = useState(0);
  const [visit, setVisit] = useState(0);
  const [dark, setDark] = useState(false);
  const [tilt, setTilt] = useState(false);
  const [phone, setPhone] = useState(false);
  const [wearing, setWearing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [picture, setPicture] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [open, setOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const pano = useRef<PanoramaHandle | null>(null);
  const scene = useRef<SceneHandle | null>(null);
  const go = useCallback((i: number) => { setAt(i); setVisit((n) => n + 1); }, []);
  const guide = useRef<TourGuideHandle | null>(null);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [said, setSaid] = useState<{ line: string; choices: string[] }>({ line: '', choices: [] });
  const lead = asPhotos ? null : stops.find((s) => s.id === leadId) ?? null;
  const goTo = useCallback((id: string) => { const i = list.findIndex((s) => s.id === id); if (i >= 0) go(i); }, [list, go]);

  useEffect(() => setPhone(window.matchMedia('(pointer: coarse)').matches && 'DeviceOrientationEvent' in window), []);
  useEffect(() => headset.subscribe((s) => setWearing(!!s.session)), []);

  async function enter() {
    setError('');
    setBusy(true);
    try {
      // Nothing may come before this: the tap that allows it is spent by the first wait.
      const session = await headset.enterVR();
      if (!session) setError('The headset didn’t answer. Check it is awake and try again.');
    } catch (e) {
      const text = `${(e as Error)?.name} ${(e as Error)?.message}`;
      setError(WHY.find(([re]) => re.test(text))?.[1] ?? 'The headset didn’t open. Try again.');
    } finally {
      setBusy(false);
    }
  }

  // Standing at a stop by any means (tapping it, a headset button, "take me there") counts as getting there.
  useEffect(() => {
    const id = list[at]?.id;
    if (!id || !visit) return undefined;
    const t = setTimeout(() => guide.current?.arrived(id), asPhotos ? 700 : 400);
    return () => clearTimeout(t);
  }, [at, visit]); // eslint-disable-line react-hooks/exhaustive-deps
  const inHeadset: HeadsetGuide = {
    lead, line: said.line, choices: said.choices,
    onArrive: (id) => guide.current?.arrived(id),
    onPick: (i) => guide.current?.pick(i),
  };

  const ready = model ? !!worn : photos.length > 0;
  const part = state.progress.total ? Math.round((state.progress.loaded / state.progress.total) * 100) : 0;
  const here = list[at];

  return (
    <>
      {asPhotos && photos[at] ? (
        <PanoramaScene stop={photos[at]!} others={photos} onStop={goTo} onState={setPicture} tilt={tilt} handle={pano} className="!absolute inset-0" />
      ) : placed ? (
        <BuildingScene model={placed} mode="walk" stops={stops} stop={stops[at] ?? null} visit={visit} cut={null} onStop={goTo} onBlink={setDark} handle={scene} tags={model?.tags} className="!absolute inset-0"
          lead={lead} onArrive={(id) => guide.current?.arrived(id)} onNear={(id) => guide.current?.near(id)} />
      ) : null}
      <div aria-hidden className={cn('pointer-events-none absolute inset-0 z-10 bg-black transition-opacity duration-200', dark ? 'opacity-100' : 'opacity-0')} />
      {model && !asPhotos && <ModelStatus state={state} cover={model.posterUrl || tour.cover} name={tour.name} />}
      {asPhotos && picture === 'loading' && <p role="status" className="absolute left-1/2 top-[76px] z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-black shadow-md"><Loader2 size={15} className="animate-spin" aria-hidden /> Loading</p>}
      {asPhotos && picture === 'failed' && <p role="alert" className="absolute left-1/2 top-[76px] z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-black shadow-md">This view didn’t load. Try another one.</p>}
      {support === 'yes' && <HeadsetScene model={worn} stops={stops} photos={model ? [] : photos} at={at} onAt={go} guide={inHeadset} />}
      <TourGuide ref={guide} slug={tour.slug} name={tour.name} twinId={model?.id ?? null} twinLabel={model?.label ?? '360° photos'}
        stops={list.map((s) => ({ id: s.id, label: s.label, caption: (s as Stop).caption ?? null }))} how={asPhotos ? 'jump' : 'follow'}
        measure={model?.scaleVerified && !asPhotos ? (id) => { const st = stops.find((x) => x.id === id); return st ? scene.current?.measure(st) ?? null : null; } : undefined}
        onGo={(id) => goTo(id)} onLead={setLeadId} onChoices={(line, choices) => setSaid({ line, choices })} />

      <div className="absolute right-3 top-[72px] z-20 hidden flex-col sm:flex gap-2 sm:right-4 sm:top-[84px]">
        <FloatButton label="Zoom in" onClick={() => (asPhotos ? pano.current?.zoom(0.8) : scene.current?.zoom(0.8))}><Plus size={20} /></FloatButton>
        <FloatButton label="Zoom out" onClick={() => (asPhotos ? pano.current?.zoom(1.25) : scene.current?.zoom(1.25))}><Minus size={20} /></FloatButton>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/70 to-transparent px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-20 sm:px-4 [&_button]:pointer-events-auto">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0 text-white">
            {places.length > 1 && (
              <div className="pointer-events-auto relative mb-1.5 inline-block">
                <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-bold text-black">{places.find((p) => p.id === current)?.label}<ChevronDown size={16} aria-hidden /></button>
                {open && <div className="absolute bottom-11 left-0 w-60 rounded-2xl bg-white p-1.5 shadow-xl">{places.map((p) => <button key={p.id} type="button" onClick={() => onPick(p.id)} className={cn('block h-11 w-full truncate rounded-xl px-3 text-left text-[15px] font-bold text-black hover:bg-[#f2f2f2]', p.id === current && 'bg-[#f2f2f2]')}>{p.label}</button>)}</div>}
              </div>
            )}
            <p className="truncate text-[22px] font-bold leading-tight first-letter:uppercase sm:text-[28px]" aria-live="polite">{here?.label ?? tour.name}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {phone && asPhotos && support !== 'yes' && (
              <button type="button" aria-pressed={tilt} onClick={async () => { if (tilt) return setTilt(false); if (await askToTilt()) setTilt(true); else setError('Your phone didn’t allow it. You can still drag to look around.'); return undefined; }}
                className={cn('flex h-12 items-center gap-2 rounded-full px-5 text-[16px] font-bold', tilt ? 'bg-black text-white' : 'bg-white text-black')}><Smartphone size={19} aria-hidden /> {tilt ? 'Stop following my phone' : 'Look by moving my phone'}</button>
            )}
            {support === 'yes' ? (
              <button type="button" onClick={wearing ? () => void headset.getState().session?.end() : () => void enter()} disabled={busy || !ready}
                className="flex h-12 items-center gap-2 rounded-full bg-[#fe2c55] px-6 text-[16px] font-bold text-white hover:bg-[#e9274d] disabled:opacity-70">
                {busy || !ready ? <Loader2 size={19} className="animate-spin" aria-hidden /> : <Headset size={19} aria-hidden />}
                {wearing ? 'Leave VR' : busy ? 'Opening…' : ready ? 'Enter VR' : `Getting VR ready ${part}%`}
              </button>
            ) : support === 'no' && !phone ? (
              <button type="button" aria-expanded={help} onClick={() => setHelp((h) => !h)} className="flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[16px] font-bold text-black hover:bg-[#f2f2f2]"><Headset size={19} aria-hidden /> Use a headset</button>
            ) : null}
          </div>
        </div>
        {error && <p role="alert" className="mt-3 inline-block rounded-xl bg-white px-3.5 py-2 text-[14px] font-semibold text-[#d81e45]">{error}</p>}
        {wearing && <p className="mt-2 text-[14px] font-semibold text-white">{model ? 'Left stick walks, right stick turns. A or X goes to the next stop, B or Y goes back.' : 'A or X goes to the next photo, B or Y goes back.'}</p>}
        {help && !wearing && (
          <div className="mt-3 max-w-lg rounded-2xl bg-white p-4 text-[15px] text-[#2b2c31]">
            <p className="font-bold text-black">Open this page in the headset’s own browser</p>
            <p className="mt-1">On a Meta Quest, Pico or Apple Vision Pro, go to <span className="font-bold text-black">e-resi.com/{tour.slug}/tour/vr</span> and press Enter VR. A headset plugged into this computer works too, in Chrome or Edge.</p>
          </div>
        )}
        {list.length > 1 && <div className="pointer-events-auto mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">{list.map((s, i) => <StopChip key={s.id} stop={s} n={i + 1} on={i === at} onClick={() => go(i)} />)}</div>}
      </div>
    </>
  );
}
