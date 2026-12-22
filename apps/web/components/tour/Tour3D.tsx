'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Box, ChevronDown, Footprints, Headset, LayoutPanelTop, Minus, Pause, Play, Plus, RotateCcw, Ruler, ScanEye, X } from 'lucide-react';
import BuildingScene, { type Mode, type SceneHandle } from './BuildingScene';
import PanoramaScene, { type PanoramaHandle, type PanoramaStop } from './PanoramaScene';
import { FloatButton, ModelStatus, TourFrame, TourMessage } from './TourFrame';
import { TourGuide, type TourGuideHandle } from './TourGuide';
import { twinsApi, type DigitalTwin } from '../../lib/api/twins';
import type { TourData } from '../../lib/tour/data';
import { canDraw3D, place, useModel } from '../../lib/tour/model';
import { deriveRooms } from '../../lib/tour/rooms';
import { onRoute, routesOf, stopsFromRooms, stopsOf, type Stop } from '../../lib/tour/stops';
import { fileUrl } from '../../lib/media/files';
import { cn } from '../../lib/utils';

type View = 'inside' | Mode;

const VIEWS: { key: View; label: string; Icon: typeof Box }[] = [
  { key: 'inside', label: '360°', Icon: ScanEye },
  { key: 'walk', label: 'Walk', Icon: Footprints },
  { key: 'overview', label: 'Overview', Icon: Box },
  { key: 'plan', label: 'Floor plan', Icon: LayoutPanelTop },
];
/** How long a guided tour stays at each stop. */
const DWELL = 6500;

export default function Tour3D({ tour }: { tour: TourData }) {
  const [models, setModels] = useState<DigitalTwin[]>(tour.models);
  const [able, setAble] = useState(true);
  useEffect(() => {
    setAble(canDraw3D());
    // The page is kept for a minute; a model published since then should still show.
    twinsApi.list(tour.slug).then((m) => { if (m.length) setModels(m); }, () => undefined);
  }, [tour.slug]);
  const [pick, setPick] = useState<string | null>(null);
  const model = models.find((m) => m.id === pick) ?? models[0];

  if (!model) return <TourFrame tour={tour} kind="3d"><OldScenes tour={tour} /></TourFrame>;
  return (
    <TourFrame tour={tour} kind="3d">
      {able
        ? <Building key={model.id} tour={tour} model={model} models={models} onPick={setPick} />
        : <TourMessage title="This browser can’t show 3D">Try it in Chrome or Safari, or on another phone or computer. The photos and film work here as usual.</TourMessage>}
    </TourFrame>
  );
}

function Building({ tour, model, models, onPick }: { tour: TourData; model: DigitalTwin; models: DigitalTwin[]; onPick: (id: string) => void }) {
  const placed360 = model.waypoints.some((w) => w.panoramaUrl);
  const [view, setView] = useState<View>(placed360 ? 'inside' : 'walk');
  // The 360° views are pictures. The building itself is only fetched once someone wants to move through it.
  const [wanted, setWanted] = useState(!placed360);
  const state = useModel(wanted ? model.meshUrl : null, model.proxyUrl);
  const placed = useMemo(() => (state.scene ? place(state.scene, model.scale || 1) : null), [state.scene, model.scale]);

  const all = useMemo<Stop[]>(() => {
    if (model.waypoints.length) return stopsOf(model);
    return placed?.interior ? stopsFromRooms(deriveRooms(placed.object)) : [];
  }, [model, placed]);
  const routes = useMemo(() => routesOf(all), [all]);
  const [route, setRoute] = useState<string | null>(null);
  const stops = useMemo(() => onRoute(all, route), [all, route]);

  const [at, setAt] = useState(0);
  const [visit, setVisit] = useState(0);
  const [wandered, setWandered] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [dark, setDark] = useState(false);
  const [measuring, setMeasuring] = useState(false);
  const [lost, setLost] = useState(0);
  const [isLost, setIsLost] = useState(false);
  const [hint, setHint] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  const [touch, setTouch] = useState(false);
  const stick = useRef({ x: 0, y: 0 });
  const scene = useRef<SceneHandle | null>(null);
  const pano = useRef<PanoramaHandle | null>(null);
  const [panoState, setPanoState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const stop = stops[Math.min(at, stops.length - 1)] ?? null;
  const guide = useRef<TourGuideHandle | null>(null);
  /** Once the guide has walked someone, going to a stop walks there rather than fading. */
  const [stroll, setStroll] = useState(false);

  useEffect(() => setTouch(window.matchMedia('(pointer: coarse)').matches), []);
  useEffect(() => { const t = setTimeout(() => setHint(false), 9000); return () => clearTimeout(t); }, [view]);

  const go = useCallback((id: string) => {
    const i = stops.findIndex((s) => s.id === id);
    if (i < 0) return;
    setAt(i);
    setVisit((n) => n + 1);
    setWandered(false);
    setHint(false);
  }, [stops]);

  function change(next: View) {
    if (next !== 'inside') setWanted(true);
    setView(next);
    setMeasuring(false);
    setHint(true);
  }

  const count = stops.length;
  useEffect(() => {
    if (!playing || count < 2) return undefined;
    const t = setTimeout(() => { setAt((i) => (i + 1) % count); setVisit((n) => n + 1); setWandered(false); }, DWELL);
    return () => clearTimeout(t);
  }, [playing, at, visit, count]);

  // Slicing the building open. One storey is shown without its ceiling; a tower starts whole.
  const tall = placed?.size.y ?? 3;
  const opened = placed?.interior ? Math.min(tall, Math.max(1.4, tall * 0.62)) : tall;
  const [cut, setCut] = useState<number | null>(null);
  useEffect(() => setCut(null), [model.id]);
  const height = cut ?? opened;

  const panoramas = useMemo<PanoramaStop[]>(() => stops.filter((s) => s.panoramaUrl).map((s) => ({
    id: s.id, label: s.label, url: s.panoramaUrl!, fromModel: true, pos: s.pos, look: s.look,
  })), [stops]);
  // A stop without its own view yet keeps the last one rather than going blank.
  const lastPano = useRef<PanoramaStop | null>(null);
  const inside = panoramas.find((p) => p.id === stop?.id) ?? lastPano.current ?? panoramas[0] ?? null;
  lastPano.current = inside;

  const mode: Mode = view === 'inside' ? 'walk' : view;
  const title = wandered || !stop ? model.label : stop.label;
  const caption = wandered ? null : stop?.caption;

  return (
    <>
      {view === 'inside' && inside ? (
        <>
          <PanoramaScene stop={inside} others={panoramas} onStop={go} onState={setPanoState} handle={pano} className="!absolute inset-0" />
          {panoState === 'failed' && <p className="absolute left-1/2 top-[76px] z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[14px] font-semibold text-black shadow-md">This view didn’t load. Try another stop.</p>}
        </>
      ) : placed && !isLost ? (
        <BuildingScene key={lost} model={placed} mode={mode} stops={stops} stop={stop} visit={visit} tags={model.tags} cut={mode === 'walk' || height >= tall ? null : height}
          measuring={measuring} stick={stick} handle={scene} className="!absolute inset-0"
          stroll={stroll} onArrive={(id) => guide.current?.arrived(id)} onNear={(id) => guide.current?.near(id)}
          onStop={(id) => { go(id); if (view !== 'walk') change('walk'); }} onWander={() => { setWandered(true); setPlaying(false); setHint(false); guide.current?.wandered(); }}
          onLand={() => { setWandered(true); setPlaying(false); change('walk'); }} onBlink={setDark} onLost={() => setIsLost(true)} />
      ) : null}

      <div aria-hidden className={cn('pointer-events-none absolute inset-0 z-10 bg-black transition-opacity duration-200', dark ? 'opacity-100' : 'opacity-0')} />
      {!isLost && (
        <TourGuide ref={guide} slug={tour.slug} name={tour.name} twinId={model.id} twinLabel={model.label} stops={stops} how="walk"
          hide={view === 'overview' || view === 'plan'}
          measure={model.scaleVerified ? (id) => { const st = stops.find((x) => x.id === id); return st ? scene.current?.measure(st) ?? null : null; } : undefined}
          onBegin={() => { setPlaying(false); setStroll(true); if (view !== 'walk') change('walk'); }}
          onGo={(id, how) => { setPlaying(false); setStroll(how === 'walk'); if (view !== 'walk') change('walk'); go(id); }} />
      )}
      {view !== 'inside' && <ModelStatus state={state} cover={model.posterUrl || tour.cover} name={tour.name} />}
      {isLost && (
        <TourMessage title="The 3D view stopped">
          <p>This device ran short of memory. Close other tabs if it happens again.</p>
          <button type="button" onClick={() => { setIsLost(false); setLost((n) => n + 1); }} className="mt-5 h-12 rounded-full bg-black px-6 font-bold text-white">Open it again</button>
        </TourMessage>
      )}

      {(placed || view === 'inside') && !isLost && (
        <>
          {/* Buttons down the side. */}
          <div className="absolute right-3 top-[124px] z-20 flex flex-col gap-2 sm:right-4 sm:top-[84px]">
            <FloatButton label="Zoom in" className="hidden sm:flex" onClick={() => (view === 'inside' ? pano.current?.zoom(0.8) : scene.current?.zoom(0.8))}><Plus size={20} /></FloatButton>
            <FloatButton label="Zoom out" className="hidden sm:flex" onClick={() => (view === 'inside' ? pano.current?.zoom(1.25) : scene.current?.zoom(1.25))}><Minus size={20} /></FloatButton>
            {view !== 'inside' && <FloatButton label="Start again from here" onClick={() => { scene.current?.reset(); if (stop && view === 'walk') go(stop.id); }}><RotateCcw size={19} /></FloatButton>}
            {view !== 'inside' && model.scaleVerified && <FloatButton label={measuring ? 'Stop measuring' : 'Measure'} on={measuring} onClick={() => setMeasuring((m) => !m)}><Ruler size={19} /></FloatButton>}
            {tour.kinds.includes('vr') && <Link href={`/${tour.slug}/tour/vr`} aria-label="See it in a VR headset" title="See it in a VR headset" className="hidden h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-[0_2px_10px_rgb(0_0_0/0.16)] hover:bg-[#f2f2f2] sm:flex"><Headset size={19} /></Link>}
          </div>

          {(view === 'overview' || view === 'plan') && placed && tall > 2 && (
            <div className="absolute left-3 top-[124px] z-20 w-[210px] rounded-2xl bg-white p-3.5 shadow-[0_2px_10px_rgb(0_0_0/0.16)] sm:left-4 sm:top-[84px]">
              <label className="flex items-center justify-between text-[14px] font-bold text-black">See inside<span className="font-semibold text-[#5c5d63]">{height >= tall ? 'Whole building' : `Cut at ${height.toFixed(1)} m`}</span></label>
              <input type="range" min={0.4} max={tall} step={0.1} value={height} onChange={(e) => setCut(Number(e.target.value))} aria-label="How high to cut the building open" className="mt-2 w-full accent-black" />
              {model.floors.length > 1 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {model.floors.map((f, i) => {
                    // Storeys are taken as equal, which is how the list is entered: names only, from the bottom up.
                    const top = (tall / model.floors.length) * (i + 1) - (i === model.floors.length - 1 ? 0 : 0.35);
                    return <button key={f} type="button" onClick={() => setCut(top)} aria-pressed={Math.abs(height - top) < 0.11} className={cn('h-8 rounded-full px-3 text-[13px] font-bold', Math.abs(height - top) < 0.11 ? 'bg-black text-white' : 'bg-[#f2f2f2] text-black hover:bg-[#e9e9ea]')}>{f}</button>;
                  })}
                </div>
              )}
            </div>
          )}

          {measuring && <p className="absolute left-1/2 top-[76px] z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-black px-4 py-2 text-[14px] font-semibold text-white shadow-md">Tap two points to measure between them</p>}
          {!measuring && hint && (state.full || view === 'inside') && (
            <p className="pointer-events-none absolute left-1/2 top-[76px] z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/75 px-4 py-2 text-[14px] font-semibold text-white">
              {view === 'walk' ? (touch ? 'Drag to look. Tap the floor to walk there.' : 'Drag to look. Click the floor or use W A S D to walk.')
                : view === 'plan' ? 'Drag to move. Tap a floor to stand there.' : view === 'overview' ? 'Drag to turn. Tap a floor to stand there.' : 'Drag to look around.'}
            </p>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/65 to-transparent px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-16 sm:px-4 [&_button]:pointer-events-auto">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0 text-white">
                {models.length > 1 ? (
                  <div className="pointer-events-auto relative mb-1 inline-block">
                    <button type="button" onClick={() => setListOpen((o) => !o)} aria-expanded={listOpen} className="flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-[14px] font-bold text-black">{model.label}<ChevronDown size={16} className={cn('transition-transform', listOpen && 'rotate-180')} aria-hidden /></button>
                    {listOpen && (
                      <div className="absolute bottom-11 left-0 w-[280px] max-w-[80vw] overflow-hidden rounded-2xl bg-white p-1.5 text-black shadow-xl">
                        {models.map((m) => (
                          <button key={m.id} type="button" onClick={() => { setListOpen(false); onPick(m.id); }} className={cn('flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-[#f2f2f2]', m.id === model.id && 'bg-[#f2f2f2]')}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {m.posterUrl ? <img src={m.posterUrl} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover" /> : <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg bg-[#e9e9ea]"><Box size={18} aria-hidden /></span>}
                            <span className="min-w-0 truncate text-[15px] font-bold">{m.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : null}
                <p className="truncate text-[22px] font-bold leading-tight first-letter:uppercase sm:text-[28px]" aria-live="polite">{title}</p>
                {caption && <p className="mt-0.5 max-w-xl text-[15px] leading-snug text-white/90">{caption}</p>}
              </div>
              {view === 'walk' && touch && <Stick value={stick} />}
            </div>

            {stops.length > 0 && (
              <div className="mt-3 flex items-center gap-2">
                {stops.length > 1 && (
                  <button type="button" onClick={() => { if (!playing) { setVisit((n) => n + 1); setWandered(false); } setPlaying((p) => !p); }} aria-label={playing ? 'Pause the guided tour' : 'Play the guided tour'}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fe2c55] text-white hover:bg-[#e9274d]">{playing ? <Pause size={19} className="fill-white" /> : <Play size={19} className="ml-0.5 fill-white" />}</button>
                )}
                <div className="pointer-events-auto flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none]">
                  {stops.map((s, i) => <StopChip key={s.id} stop={s} n={i + 1} on={i === at && !wandered} onClick={() => { setPlaying(false); go(s.id); }} />)}
                </div>
              </div>
            )}

            <div className="mt-3 flex items-center gap-2">
              <div role="tablist" aria-label="How to look at it" className="flex h-12 w-full max-w-[440px] items-center rounded-full bg-white p-1 sm:w-auto">
                {VIEWS.filter((v) => v.key !== 'inside' || panoramas.length > 0).map(({ key, label, Icon }) => (
                  <button key={key} type="button" role="tab" aria-selected={view === key} onClick={() => change(key)}
                    className={cn('flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[13.5px] font-bold transition-colors sm:px-4 sm:text-[15px]', view === key ? 'bg-black text-white' : 'text-black hover:bg-[#f2f2f2]')}>
                    <Icon size={17} aria-hidden className="hidden min-[400px]:block" />{label}
                  </button>
                ))}
              </div>
              {routes.length > 0 && (
                <select value={route ?? ''} aria-label="Which route to follow" onChange={(e) => { setRoute(e.target.value || null); setAt(0); setVisit((n) => n + 1); setWandered(false); }}
                  className="pointer-events-auto hidden h-12 rounded-full border-0 bg-white px-4 text-[15px] font-bold text-black sm:block">
                  <option value="">Full tour</option>{routes.map((r) => <option key={r}>{r}</option>)}
                </select>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}

export function StopChip({ stop, n, on, onClick }: { stop: { id: string; label: string }; n: number; on: boolean; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current;
    // Only the row moves, never the page.
    if (on && el?.parentElement) el.parentElement.scrollTo({ left: el.offsetLeft - el.parentElement.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [on]);
  return (
    <button ref={ref} type="button" onClick={onClick} aria-current={on ? 'true' : undefined}
      className={cn('flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-bold transition-colors', on ? 'bg-white text-black' : 'bg-black/55 text-white hover:bg-black/75')}>
      <span className={on ? 'text-[#5c5d63]' : 'text-white/70'}>{n}</span><span className="first-letter:uppercase">{stop.label}</span>
    </button>
  );
}

/** A thumb stick for walking on a phone. */
function Stick({ value }: { value: React.MutableRefObject<{ x: number; y: number }> }) {
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const held = useRef<number | null>(null);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (held.current !== e.pointerId) return;
    const b = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - b.left - b.width / 2) / (b.width / 2);
    let y = (e.clientY - b.top - b.height / 2) / (b.height / 2);
    const d = Math.hypot(x, y);
    if (d > 1) { x /= d; y /= d; }
    setKnob({ x, y });
    value.current = { x, y: -y };
  };
  const end = () => { held.current = null; setKnob({ x: 0, y: 0 }); value.current = { x: 0, y: 0 }; };
  useEffect(() => () => { value.current = { x: 0, y: 0 }; }, [value]);
  return (
    <div role="presentation" title="Walk" className="pointer-events-auto relative h-24 w-24 shrink-0 touch-none select-none rounded-full border-2 border-white/80 bg-black/30"
      onPointerDown={(e) => { held.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
      <Footprints size={18} aria-hidden className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white/50" />
      <span className="absolute left-1/2 top-1/2 h-11 w-11 rounded-full bg-white shadow-md" style={{ transform: `translate(calc(-50% + ${knob.x * 30}px), calc(-50% + ${knob.y * 30}px))` }} />
    </div>
  );
}

/** Photos and clips from before there was a model. Shown as what they are. */
function OldScenes({ tour }: { tour: TourData }) {
  const scenes = tour.scenes3D.flatMap((s) => s.scenes.map((sc) => ({ ...sc, group: s.label })));
  const [at, setAt] = useState(0);
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [at]);
  const now = scenes[at];
  if (!now) return <TourMessage title="No 3D tour yet">{tour.name} hasn’t been captured in 3D.</TourMessage>;
  return (
    <div className="absolute inset-0 bg-black">
      {bad ? <div className="flex h-full items-center justify-center gap-2 text-[16px] font-semibold text-white"><X size={18} aria-hidden /> This one didn’t load</div>
        : now.videoUrl ? <video key={now.id} src={fileUrl(now.videoUrl)} poster={now.thumbnailUrl || undefined} autoPlay muted loop playsInline controls onError={() => setBad(true)} className="h-full w-full object-contain" />
        // eslint-disable-next-line @next/next/no-img-element
        : <img key={now.id} src={now.imageUrl} alt={now.label} onError={() => setBad(true)} className="h-full w-full object-contain" />}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-16 sm:px-4">
        <p className="text-[14px] font-semibold text-white/85">{now.group}</p>
        <p className="text-[24px] font-bold text-white">{now.label}</p>
        {scenes.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">{scenes.map((s, i) => <StopChip key={s.id} stop={s} n={i + 1} on={i === at} onClick={() => setAt(i)} />)}</div>}
      </div>
    </div>
  );
}
