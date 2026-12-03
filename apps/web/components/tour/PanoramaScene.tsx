'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Spot } from './Spot';
import { fileUrl } from '../../lib/media/files';
import { heading } from '../../lib/tour/stops';

/** Somewhere to stand inside a 360° picture or film. */
export interface PanoramaStop {
  id: string;
  label: string;
  url: string;
  video?: boolean;
  /**
   * Views we take from a model run the opposite way round from a camera's: one
   * shown as the other puts every room in a mirror.
   */
  fromModel?: boolean;
  pos?: [number, number, number] | null;
  look?: [number, number, number] | null;
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Cameras shoot far wider than a phone's graphics can take; a picture too big shows as plain black. */
async function texture(url: string, max: number): Promise<THREE.Texture> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('picture')); img.src = url; });
  let source: HTMLImageElement | HTMLCanvasElement = img;
  if (img.naturalWidth > max) {
    source = document.createElement('canvas');
    source.width = max;
    source.height = Math.round((img.naturalHeight * max) / img.naturalWidth);
    source.getContext('2d')!.drawImage(img, 0, 0, source.width, source.height);
  }
  const t = new THREE.Texture(source);
  t.needsUpdate = true;
  return t;
}

function film(url: string): THREE.VideoTexture {
  const el = document.createElement('video');
  Object.assign(el, { src: url, crossOrigin: 'anonymous', loop: true, muted: true, playsInline: true });
  void el.play().catch(() => undefined);
  return new THREE.VideoTexture(el);
}

/** Shared with the headset view, which needs the same pictures. */
export function usePanorama(stop: PanoramaStop | null, onState?: (s: 'loading' | 'ready' | 'failed') => void) {
  const gl = useThree((s) => s.gl);
  const [shown, setShown] = useState<{ stop: PanoramaStop; map: THREE.Texture } | null>(null);
  const report = useRef(onState);
  report.current = onState;
  useEffect(() => {
    if (!stop) return undefined;
    let gone = false;
    const url = fileUrl(stop.url);
    report.current?.('loading');
    (stop.video ? Promise.resolve(film(url)) : texture(url, Math.min(8192, gl.capabilities.maxTextureSize))).then((map) => {
      map.colorSpace = THREE.SRGBColorSpace;
      map.minFilter = THREE.LinearFilter;
      map.generateMipmaps = false;
      if (gone) return map.dispose();
      setShown({ stop, map });
      report.current?.('ready');
      return undefined;
    }).catch(() => { if (!gone) report.current?.('failed'); });
    return () => { gone = true; };
  }, [stop, gl]);
  return shown;
}

/**
 * The inside of a ball with the picture on it, turned so that the direction a
 * view was taken in matches the direction on screen.
 */
export function Ball({ map, fromModel, opacity = 1, order = 0 }: { map: THREE.Texture; fromModel?: boolean; opacity?: number; order?: number }) {
  return (
    <mesh renderOrder={order} rotation={[0, -Math.PI / 2, 0]} scale={fromModel ? [1, 1, 1] : [1, 1, -1]}>
      <sphereGeometry args={[20, 64, 40]} />
      <meshBasicMaterial map={map} side={THREE.BackSide} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

export interface PanoramaHandle { zoom: (by: number) => void }

/**
 * Look around by moving the phone. Added to whatever was dragged, so the two
 * never fight. Iphones only allow it from a tap, which is why asking is separate.
 */
export async function askToTilt(): Promise<boolean> {
  const D = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
  if (!D) return false;
  if (!D.requestPermission) return true;
  return D.requestPermission().then((r) => r === 'granted', () => false);
}

function Look({ stop, tilt, handle }: { stop: PanoramaStop; tilt: boolean; handle?: MutableRefObject<PanoramaHandle | null> }) {
  const { gl, camera: any } = useThree();
  const camera = any as THREE.PerspectiveCamera;
  const s = useRef({ yaw: 0, pitch: 0, fov: 75, nYaw: 0, nPitch: 0, nFov: 75, touched: false }).current;
  const phone = useRef<THREE.Quaternion | null>(null);

  // Face what the stop says to face.
  useEffect(() => {
    const h = stop.pos && stop.look ? heading(stop.pos, stop.look) : { yaw: Math.PI, pitch: 0 };
    s.yaw = h.yaw;
    s.pitch = h.pitch * 0.6;
    s.nYaw = s.yaw;
    s.nPitch = s.pitch;
  }, [stop, s]);

  useEffect(() => {
    phone.current = null;
    if (!tilt) return undefined;
    const e = new THREE.Euler();
    const base = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
    const turn = new THREE.Quaternion();
    const Z = new THREE.Vector3(0, 0, 1);
    let first: number | null = null;
    const on = (ev: DeviceOrientationEvent) => {
      if (ev.alpha === null) return;
      const r = THREE.MathUtils.degToRad;
      const q = new THREE.Quaternion().setFromEuler(e.set(r(ev.beta ?? 0), r(ev.alpha), -r(ev.gamma ?? 0), 'YXZ'))
        .multiply(base).multiply(turn.setFromAxisAngle(Z, -r(window.screen.orientation?.angle ?? 0)));
      // Whichever way the phone points when this starts is straight ahead.
      const yaw = new THREE.Euler().setFromQuaternion(q, 'YXZ').y;
      first ??= yaw;
      phone.current = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -first).multiply(q);
      s.pitch = 0;
    };
    window.addEventListener('deviceorientation', on);
    return () => window.removeEventListener('deviceorientation', on);
  }, [tilt, s]);

  useEffect(() => {
    const el = gl.domElement;
    const down = new Map<number, { x: number; y: number }>();
    let spread = 0;
    const zoom = (by: number) => { s.fov = clamp(s.fov * by, 30, 90); };
    if (handle) handle.current = { zoom };
    const onDown = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); down.set(e.pointerId, { x: e.clientX, y: e.clientY }); spread = 0; s.touched = true; };
    const onMove = (e: PointerEvent) => {
      const last = down.get(e.pointerId);
      if (!last) return;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (down.size >= 2) {
        const [a, b] = [...down.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (spread && now) zoom(spread / now);
        spread = now;
        return;
      }
      const k = (s.fov / 75) * (e.pointerType === 'touch' ? 0.0052 : 0.0038);
      s.yaw += (e.clientX - last.x) * k;
      if (!phone.current) s.pitch = clamp(s.pitch + (e.clientY - last.y) * k, -1.35, 1.35);
    };
    const onUp = (e: PointerEvent) => { down.delete(e.pointerId); spread = 0; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * 0.0016)); };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      if (handle) handle.current = null;
    };
  }, [gl, s, handle]);

  const e = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);
  const still = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-Math.min(dt, 0.05) * 14);
    // A slow turn until it is touched, so it is plain that this is a place to look around.
    if (!s.touched && !phone.current && !still) s.yaw -= Math.min(dt, 0.05) * 0.035;
    s.nYaw += (s.yaw - s.nYaw) * k;
    s.nPitch += (s.pitch - s.nPitch) * k;
    s.nFov += (s.fov - s.nFov) * k;
    camera.quaternion.setFromEuler(e.set(phone.current ? 0 : s.nPitch, s.nYaw, 0, 'YXZ'));
    if (phone.current) camera.quaternion.multiply(phone.current);
    if (Math.abs(camera.fov - s.nFov) > 0.01) { camera.fov = s.nFov; camera.updateProjectionMatrix(); }
  });
  return null;
}

/** The picture now, and the one before it while it fades away. */
function Pictures({ stop, onState }: { stop: PanoramaStop; onState?: (s: 'loading' | 'ready' | 'failed') => void }) {
  const shown = usePanorama(stop, onState);
  const [old, setOld] = useState<typeof shown>(null);
  const last = useRef<typeof shown>(null);
  const [fade, setFade] = useState(1);

  // The change starts when the new picture is here, not when it is asked for:
  // fading towards one still on its way faded to nothing and then jumped.
  useEffect(() => {
    if (!shown || last.current === shown) return;
    const prev = last.current;
    last.current = shown;
    setOld(prev);
    setFade(prev ? 0 : 1);
  }, [shown]);

  useFrame((_, dt) => {
    if (fade >= 1) return;
    const next = Math.min(1, fade + dt / 0.6);
    setFade(next);
    if (next === 1) setOld((o) => { drop(o?.map); return null; });
  });
  useEffect(() => () => drop(last.current?.map), []);

  return (
    <>
      {old && <Ball map={old.map} fromModel={old.stop.fromModel} />}
      {shown && <Ball key={shown.stop.id} map={shown.map} fromModel={shown.stop.fromModel} opacity={fade} order={1} />}
    </>
  );
}

function drop(map?: THREE.Texture) {
  if (!map) return;
  const el = (map as THREE.VideoTexture).isVideoTexture ? (map.image as HTMLVideoElement) : null;
  if (el) { el.pause(); el.removeAttribute('src'); el.load(); }
  map.dispose();
}

export default function PanoramaScene({ stop, others = [], onStop, onState, tilt = false, handle, className }: {
  stop: PanoramaStop;
  /** Other places that can be gone to from here. Only those with a position can be pointed at. */
  others?: PanoramaStop[];
  onStop?: (id: string) => void;
  onState?: (s: 'loading' | 'ready' | 'failed') => void;
  tilt?: boolean;
  handle?: MutableRefObject<PanoramaHandle | null>;
  className?: string;
}) {
  const near = useCallback(() => {
    if (!stop.pos) return [];
    const [x, y, z] = stop.pos;
    return others.filter((o) => o.id !== stop.id && o.pos).map((o) => {
      const way = new THREE.Vector3(o.pos![0] - x, o.pos![1] - y, o.pos![2] - z);
      return { o, way, far: way.length() };
    }).filter((w) => w.far > 0.5).sort((a, b) => a.far - b.far).slice(0, 5);
  }, [stop, others])();

  return (
    <Canvas className={className} dpr={[1, 2]} camera={{ fov: 75, near: 0.1, far: 60, position: [0, 0, 0] }} style={{ touchAction: 'none', cursor: 'grab' }}>
      <Look stop={stop} tilt={tilt} handle={handle} />
      <Pictures stop={stop} onState={onState} />
      {near.map(({ o, way, far }) => {
        // On the floor for what is close, up towards eye level for what is far, as it would look.
        const at = way.clone().setY(0).normalize().multiplyScalar(6);
        at.y = -6 * Math.tan(Math.atan2(1.3, Math.max(2, far)));
        return (
          <Spot key={o.id} at={at}>
            <button type="button" onClick={() => onStop?.(o.id)}
              className="flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-white/95 pl-2 pr-3.5 text-[14px] font-bold text-black shadow-md transition-transform hover:scale-105">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black"><span className="h-2 w-2 rounded-full bg-white" /></span>
              {o.label}
            </button>
          </Spot>
        );
      })}
    </Canvas>
  );
}
