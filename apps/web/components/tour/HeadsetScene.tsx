'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { createXRStore, useXR, useXRInputSourceState, XR, XROrigin } from '@react-three/xr';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { Ball, usePanorama, type PanoramaStop } from './PanoramaScene';
import { GuidePath } from './GuidePath';
import { VrGuidePanel } from './VrGuidePanel';
import type { Placed } from '../../lib/tour/model';
import { EYE, heading, type Stop } from '../../lib/tour/stops';

/** Slow enough to read as walking. Faster than this makes people ill. */
const SPEED = 1.6;
/** Turning jumps in steps for the same reason. */
const TURN = THREE.MathUtils.degToRad(30);

/** ?xr=emulate stands in a Quest 3, for checking the headset path without one. Never on otherwise. */
const pretend = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('xr') === 'emulate';

export const headset = createXRStore({
  emulate: pretend ? 'metaQuest3' : false,
  offerSession: false,
  hand: true,
  controller: true,
  frameRate: 'high',
  foveation: 0.2,
});
if (pretend) (window as unknown as { __headset?: unknown }).__headset = headset;

type V = { x: number; z: number };

/** Presses, not holds: one push is one step through the tour. */
function useButtons(onNext: () => void, onPrev: () => void, sticks: boolean) {
  const left = useXRInputSourceState('controller', 'left');
  const right = useXRInputSourceState('controller', 'right');
  const held = useRef(false);
  useFrame(() => {
    const l = left?.gamepad;
    const r = right?.gamepad;
    const side = sticks ? (r?.['xr-standard-thumbstick']?.xAxis ?? 0) || (l?.['xr-standard-thumbstick']?.xAxis ?? 0) : 0;
    const next = r?.['a-button']?.state === 'pressed' || l?.['x-button']?.state === 'pressed' || side > 0.7;
    const prev = r?.['b-button']?.state === 'pressed' || l?.['y-button']?.state === 'pressed' || side < -0.7;
    if ((next || prev) && !held.current) (next ? onNext : onPrev)();
    held.current = next || prev;
  });
  return { left, right };
}

/** The name of where you are, for a moment, a comfortable distance ahead. */
function Sign({ text }: { text: string }) {
  const camera = useThree((s) => s.camera);
  const ref = useRef<THREE.Sprite>(null);
  const born = useRef(0);
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 200;
    const x = c.getContext('2d')!;
    x.font = '700 84px Arial, sans-serif';
    const w = Math.min(1000, x.measureText(text).width + 120);
    x.fillStyle = 'rgba(0,0,0,0.78)';
    x.beginPath();
    x.roundRect((1024 - w) / 2, 20, w, 160, 80);
    x.fill();
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 512, 104, 900);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text]);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(() => { born.current = performance.now(); }, [text]);
  useFrame(() => {
    const el = ref.current;
    if (!el) return;
    const age = performance.now() - born.current;
    el.visible = age < 4500;
    (el.material as THREE.SpriteMaterial).opacity = Math.min(1, (4500 - age) / 700);
    const dir = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    camera.getWorldPosition(el.position).addScaledVector(dir, 2.2);
    el.position.y -= 0.42;
  });
  return <sprite ref={ref} renderOrder={20} scale={[1.5, 0.293, 1]}><spriteMaterial map={map} transparent depthTest={false} /></sprite>;
}

/** The smart audio guide's part in a headset: where to lead, and what it says with its choices. */
export interface HeadsetGuide { lead: Stop | null; line: string; choices: string[]; onArrive: (id: string) => void; onPick: (i: number) => void }

function Building({ model, stops, at, onAt, guide }: { model: Placed; stops: Stop[]; at: number; onAt: (i: number) => void; guide?: HeadsetGuide }) {
  const { gl, scene } = useThree();
  const camera = useThree((s) => s.camera);
  const rig = useRef<THREE.Group>(null);
  const session = useXR((s) => s.session);
  const n = stops.length;
  const step = useCallback((by: number) => { if (n) onAt((at + by + n) % n); }, [at, n, onAt]);
  const { left, right } = useButtons(() => step(1), () => step(-1), false);
  const turned = useRef(false);

  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const made = maker.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = made.texture;
    scene.background = new THREE.Color('#dfe6ec');
    model.object.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      (m.geometry as { boundsTree?: MeshBVH }).boundsTree ??= new MeshBVH(m.geometry, { indirect: true } as ConstructorParameters<typeof MeshBVH>[1]);
      m.raycast = acceleratedRaycast;
    });
    return () => { scene.environment = null; scene.background = null; made.dispose(); maker.dispose(); };
  }, [gl, scene, model]);

  const ray = useMemo(() => { const r = new THREE.Raycaster(); (r as { firstHitOnly?: boolean }).firstHitOnly = true; return r; }, []);
  const hit = useCallback((from: THREE.Vector3, dir: THREE.Vector3, far: number) => {
    ray.set(from, dir);
    ray.far = far;
    return ray.intersectObject(model.object, true)[0] ?? null;
  }, [ray, model]);

  // Stand at the stop, facing what it faces. The floor is ours to set; the height of the eyes is the wearer's.
  useEffect(() => {
    const el = rig.current;
    if (!el) return;
    const stop = stops[at];
    if (stop) {
      el.position.set(stop.pos[0], stop.pos[1] - EYE, stop.pos[2]);
      el.rotation.y = heading(stop.pos, stop.look).yaw;
    } else {
      el.position.set(0, 0, model.interior ? 0 : model.size.z / 2 + Math.max(6, Math.min(30, model.size.y * 0.6)));
      el.rotation.y = 0;
    }
  }, [stops, at, model, session]);

  useFrame((_, frame) => {
    const el = rig.current;
    if (!el || !session) return;
    const dt = Math.min(frame, 0.05);
    const stick = left?.gamepad?.['xr-standard-thumbstick'];
    const x = stick?.xAxis ?? 0;
    const y = stick?.yAxis ?? 0;
    const push = Math.min(1, Math.hypot(x, y));
    if (push > 0.15) {
      const ahead = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
      const dir = ahead.clone().multiplyScalar(-y).addScaledVector(new THREE.Vector3(-ahead.z, 0, ahead.x), x).normalize();
      const head = camera.getWorldPosition(new THREE.Vector3());
      const far = push * SPEED * dt;
      const clear = [0.5, 1.35].every((h) => !hit(new THREE.Vector3(head.x, el.position.y + h, head.z), dir, far + 0.3));
      const floor = hit(new THREE.Vector3(head.x + dir.x * far, el.position.y + 0.9, head.z + dir.z * far), new THREE.Vector3(0, -1, 0), 3);
      const level = floor?.point.y ?? el.position.y;
      if (clear && level - el.position.y < 0.36 && (floor || !model.interior)) {
        el.position.addScaledVector(dir, far);
        el.position.y = level;
      }
    }
    const t = right?.gamepad?.['xr-standard-thumbstick']?.xAxis ?? 0;
    if (Math.abs(t) > 0.7) {
      if (!turned.current) {
        // Round the wearer's own head, which is seldom in the middle of their play space.
        const head = camera.getWorldPosition(new THREE.Vector3());
        const by = -Math.sign(t) * TURN;
        const off: V = { x: el.position.x - head.x, z: el.position.z - head.z };
        el.position.x = head.x + off.x * Math.cos(by) + off.z * Math.sin(by);
        el.position.z = head.z - off.x * Math.sin(by) + off.z * Math.cos(by);
        el.rotation.y += by;
      }
      turned.current = true;
    } else turned.current = false;
  });

  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b3a8', 0.8]} />
      <directionalLight position={[6, 12, 8]} intensity={1.2} />
      <primitive object={model.object} />
      <XROrigin ref={rig} />
      {session && stops[at] && !guide?.line && <Sign text={stops[at]!.label} />}
      {session && guide?.lead && <GuidePath object={model.object} target={guide.lead} onArrive={guide.onArrive} />}
      {session && guide?.line && <VrGuidePanel line={guide.line} choices={guide.choices} onPick={guide.onPick} />}
    </>
  );
}

function Photos({ stops, at, onAt, guide }: { stops: PanoramaStop[]; at: number; onAt: (i: number) => void; guide?: HeadsetGuide }) {
  const camera = useThree((s) => s.camera);
  const session = useXR((s) => s.session);
  const n = stops.length;
  const step = (by: number) => onAt((at + by + n) % n);
  useButtons(() => step(1), () => step(-1), true);
  const stop = stops[at] ?? null;
  const shown = usePanorama(stop);
  const ball = useRef<THREE.Group>(null);
  // The picture stays centred on the wearer's head: it was taken from one point and only looks right from it.
  useFrame(() => { if (ball.current) camera.getWorldPosition(ball.current.position); });
  const face = stop?.pos && stop.look ? heading(stop.pos, stop.look).yaw : Math.PI;
  return (
    <>
      <XROrigin rotation={[0, face, 0]} />
      <group ref={ball}>{shown && <Ball map={shown.map} fromModel={shown.stop.fromModel} />}</group>
      {session && stop && n > 1 && !guide?.line && <Sign text={stop.label} />}
      {session && guide?.line && <VrGuidePanel line={guide.line} choices={guide.choices} onPick={guide.onPick} />}
    </>
  );
}

/**
 * What the headset shows.
 *
 * On the page from the start but unseen: a browser only opens a headset from
 * the tap itself and onto a canvas that already exists, so there is no time to
 * make one then.
 */
export default function HeadsetScene({ model, stops, photos, at, onAt, guide }: {
  model: Placed | null; stops: Stop[]; photos: PanoramaStop[]; at: number; onAt: (i: number) => void; guide?: HeadsetGuide;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <div aria-hidden className="pointer-events-none absolute left-0 top-0 h-px w-px overflow-hidden opacity-0">
      <Canvas camera={{ fov: 70, near: 0.05, far: 1000 }} gl={{ antialias: true, powerPreference: 'high-performance' }} frameloop="demand">
        {ready && (
          <XR store={headset}>
            {model ? <Building model={model} stops={stops} at={at} onAt={onAt} guide={guide} /> : photos.length ? <Photos stops={photos} at={at} onAt={onAt} guide={guide} /> : null}
          </XR>
        )}
      </Canvas>
    </div>
  );
}
