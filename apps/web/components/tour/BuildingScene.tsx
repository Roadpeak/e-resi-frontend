'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { acceleratedRaycast, MeshBVH } from 'three-mesh-bvh';
import { Spot } from './Spot';
import { GuidePath } from './GuidePath';
import { along, findPath, measureRoom, pathLength } from '../../lib/tour/path';
import type { TwinTag } from '../../lib/api/twins';
import type { Placed } from '../../lib/tour/model';
import { EYE, heading, type Stop } from '../../lib/tour/stops';
import { cn } from '../../lib/utils';

export type Mode = 'walk' | 'overview' | 'plan';

/** What the buttons around the picture can ask the camera to do. */
export interface SceneHandle {
  zoom: (by: number) => void;
  reset: () => void;
  /** Where the visitor is standing and what is in the middle of the view. Null before the first frame. */
  pose: () => { pos: THREE.Vector3; look: THREE.Vector3; hit: THREE.Vector3 | null } | null;
  /** A picture of what is on screen. */
  snapshot: () => Promise<Blob | null>;
  /** Rough wall-to-wall size of the room at a stop, in metres. Null in open space. */
  measure: (stop: Stop) => { w: number; l: number } | null;
}

interface Props {
  model: Placed;
  mode: Mode;
  stops: Stop[];
  /** The stop to stand at. Going to one again (a new `visit`) returns to it. */
  stop: Stop | null;
  visit: number;
  tags?: TwinTag[];
  /** Slices the building open at this height, in metres. */
  cut: number | null;
  measuring?: boolean;
  /** Push from the on-screen stick: x right, y forward, each -1 to 1. */
  stick?: MutableRefObject<{ x: number; y: number }>;
  onStop?: (id: string) => void;
  /** The visitor has moved off by themselves. */
  onWander?: () => void;
  /** From above, they tapped a floor to stand on. They are already there: show it. */
  onLand?: () => void;
  /** True for a moment while the camera jumps somewhere a person could not walk straight to. */
  onBlink?: (dark: boolean) => void;
  onLost?: () => void;
  /** Going to a stop walks there along the floor, as the guide does, rather than gliding or fading. */
  stroll?: boolean;
  /** Standing at the stop after going to it (walked, glided or faded). */
  onArrive?: (id: string) => void;
  /** A stop to lead the visitor to: steps on the floor and a beacon, while they walk. */
  lead?: Stop | null;
  /** The stop whose room the visitor is standing in, as they walk about. */
  onNear?: (id: string | null) => void;
  handle?: MutableRefObject<SceneHandle | null>;
  className?: string;
  children?: React.ReactNode;
}

const SKY = '#dfe6ec';
const FOV: Record<Mode, number> = { walk: 68, overview: 42, plan: 24 };
const WALK = 1.9;
const BODY = 0.35;

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Index the shapes, so "what did they tap" and "is there a wall" take no time even in a large model. */
function index(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return;
    // `indirect` leaves the geometry itself alone: it is shared with other views.
    (m.geometry as { boundsTree?: MeshBVH }).boundsTree ??= new MeshBVH(m.geometry, { indirect: true } as ConstructorParameters<typeof MeshBVH>[1]);
    m.raycast = acceleratedRaycast;
  });
}

function Rig({ model, mode, stop, visit, stops, cut, measuring, stick, onStop, onWander, onLand, onBlink, onPoint, handle, stroll, onArrive, onNear }:
  Pick<Props, 'model' | 'mode' | 'stop' | 'visit' | 'stops' | 'cut' | 'measuring' | 'stick' | 'onStop' | 'onWander' | 'onLand' | 'onBlink' | 'handle' | 'stroll' | 'onArrive' | 'onNear'>
  & { onPoint: (p: THREE.Vector3) => void }) {
  const { gl, scene, camera: anyCamera, size } = useThree();
  const camera = anyCamera as THREE.PerspectiveCamera;
  const mid = model.size.y / 2;
  // How far back a camera must be to see all of it, whatever shape the screen is.
  const aspect = Math.max(0.3, size.width / Math.max(1, size.height));
  const away = (fov: number) => {
    const v = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
    return (model.radius * 1.08) / Math.min(v, v * aspect);
  };
  const far = { overview: away(FOV.overview), plan: (Math.max(model.size.z, model.size.x / aspect) * 0.58) / Math.tan(THREE.MathUtils.degToRad(FOV.plan) / 2) + model.size.y };

  /** Where each view is headed, and where it has got to. */
  const s = useRef({
    walk: { pos: new THREE.Vector3(), ground: 0, yaw: 0, pitch: 0, fov: FOV.walk, set: false },
    orbit: { yaw: 0.7, pitch: model.interior ? 0.95 : 0.35, dist: 1, at: new THREE.Vector3(0, mid * 0.9, 0) },
    plan: { x: 0, z: 0, dist: 1 },
    now: { yaw: 0, pitch: 0, fov: FOV.walk, oYaw: 0.7, oPitch: model.interior ? 0.95 : 0.35, oDist: 1, at: new THREE.Vector3(0, mid * 0.9, 0), pos: new THREE.Vector3(), px: 0, pz: 0, pDist: 1 },
    from: { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: FOV.walk, t: 1, time: 1 },
    goal: null as THREE.Vector3 | null,
    /** A walk along the floor to a stop, then a turn to face what it faces. */
    route: null as null | { pts: THREE.Vector3[]; d: number; total: number; id: string; yaw: number; pitch: number; v: number },
    near: { id: null as string | null, t: 0 },
  }).current;

  const keys = useRef(new Set<string>());
  const ray = useMemo(() => { const r = new THREE.Raycaster(); (r as { firstHitOnly?: boolean }).firstHitOnly = true; return r; }, []);
  const live = useRef({ mode, cut, measuring, stops, onStop, onWander, onLand, onPoint, onBlink, stroll, onArrive, onNear });
  live.current = { mode, cut, measuring, stops, onStop, onWander, onLand, onPoint, onBlink, stroll, onArrive, onNear };

  const cast = useCallback((from: THREE.Vector3, dir: THREE.Vector3, reach: number) => {
    ray.set(from, dir);
    ray.near = 0;
    ray.far = reach;
    return ray.intersectObject(model.object, true)[0] ?? null;
  }, [model, ray]);

  /**
   * Eye level at the nearest clear floor to a tapped point. A tap often lands on
   * a bed or a worktop: standing on it puts the head through the ceiling, and
   * standing in it leaves no way to walk out.
   */
  const settle = useCallback((p: THREE.Vector3) => {
    const DOWN = new THREE.Vector3(0, -1, 0);
    let floor = p.y;
    for (let from = p.y - 0.02; from > p.y - 1.3;) {
      const h = cast(new THREE.Vector3(p.x, from, p.z), DOWN, from - (p.y - 1.3));
      if (!h) break;
      floor = h.point.y;
      from = h.point.y - 0.02;
    }
    for (let r = 0; r <= 2; r += 0.25) {
      for (let i = 0; i < (r ? 12 : 1); i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const x = p.x + Math.sin(a) * r;
        const z = p.z + Math.cos(a) * r;
        const under = cast(new THREE.Vector3(x, floor + EYE, z), DOWN, EYE + 0.3);
        if (!under || Math.abs(under.point.y - floor) > 0.15) continue;
        const knee = new THREE.Vector3(x, floor + 0.5, z);
        if ([0, 1, 2, 3, 4, 5].every((k) => !cast(knee, new THREE.Vector3(Math.sin(k * 1.047), 0, Math.cos(k * 1.047)), BODY + 0.05))) return new THREE.Vector3(x, under.point.y + EYE, z);
      }
    }
    return new THREE.Vector3(p.x, floor + EYE, p.z);
  }, [cast]);

  /** Start a move from exactly what is on screen. */
  const glide = useCallback((seconds: number) => {
    s.from.pos.copy(camera.position);
    s.from.quat.copy(camera.quaternion);
    s.from.fov = camera.fov;
    s.from.t = 0;
    s.from.time = seconds;
  }, [camera, s]);

  const standAt = useCallback((pos: THREE.Vector3, yaw: number, pitch: number) => {
    Object.assign(s.walk, { yaw, pitch, ground: pos.y - EYE, set: true });
    s.walk.pos.copy(pos);
    s.now.pos.copy(pos);
    s.now.yaw = yaw;
    s.now.pitch = pitch;
    s.goal = null;
  }, [s]);

  // The camera's first place. A layout effect, so it is set before anything is drawn.
  useLayoutEffect(() => {
    index(model.object);
    if (!s.walk.set) {
      if (model.interior) {
        // Indoors with no stops: the middle of the plan, or the nearest clear floor to it.
        const down = new THREE.Vector3(0, -1, 0);
        let best = new THREE.Vector3(0, EYE, 0);
        let room = -1;
        for (const [fx, fz] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.2, 0.2], [-0.2, -0.2], [0.3, -0.2], [-0.3, 0.2]] as const) {
          const p = new THREE.Vector3(fx * model.size.x, EYE, fz * model.size.z);
          const floor = cast(p, down, 2.4);
          if (!floor || Math.abs(floor.point.y) > 0.5) continue;
          const clear = [0, 1, 2, 3, 4, 5, 6, 7].reduce((n, i) => n + Math.min(4, cast(p, new THREE.Vector3(Math.sin(i * 0.785), 0, Math.cos(i * 0.785)), 4)?.distance ?? 0.5), 0);
          if (clear > room) { room = clear; best = p.setY(floor.point.y + EYE); }
        }
        standAt(best, 0, 0);
      } else {
        // Out on the street in front, looking at it.
        const back = model.size.z / 2 + Math.max(6, Math.min(45, model.size.y * 0.9));
        standAt(new THREE.Vector3(0, EYE, back), 0, clamp(Math.atan2(mid - EYE, back), 0, 0.6));
      }
    }
  }, [model, cast, standAt, s, mid]);

  // Going to a stop.
  const started = useRef(false);
  useLayoutEffect(() => {
    if (!stop) return undefined;
    const pos = new THREE.Vector3(...stop.pos);
    const { yaw, pitch } = heading(stop.pos, stop.look);
    s.route = null;
    const arrive = (ms: number) => { const t = setTimeout(() => live.current.onArrive?.(stop.id), ms); return () => clearTimeout(t); };
    if (live.current.mode !== 'walk' || !started.current) {
      started.current = true;
      standAt(pos, yaw, pitch);
      if (live.current.mode !== 'walk') { s.orbit.at.set(pos.x, clamp(pos.y - 1, 0, model.size.y), pos.z); s.orbit.dist = Math.min(s.orbit.dist, model.interior ? 0.62 : 0.8); }
      return arrive(250);
    }
    if (live.current.stroll && s.walk.pos.distanceTo(pos) > 0.4) {
      // Walk there like a person: round the furniture and through the door.
      const pts = findPath(cast, s.walk.pos.clone(), pos);
      if (pts && pts.length > 1) {
        s.goal = null;
        s.from.t = 1;
        s.route = { pts, d: 0, total: pathLength(pts), id: stop.id, yaw, pitch, v: 0 };
        return undefined;
      }
    }
    const way = pos.clone().sub(s.walk.pos);
    const reach = way.length();
    if (reach > 0.1 && (reach > 14 || cast(s.walk.pos.clone(), way.normalize(), reach))) {
      // There is a wall between here and there. Blink rather than fly through it.
      live.current.onBlink?.(true);
      const t = setTimeout(() => { standAt(pos, yaw, pitch); s.from.t = 1; live.current.onBlink?.(false); live.current.onArrive?.(stop.id); }, 190);
      return () => clearTimeout(t);
    }
    glide(reach > 0.1 ? 1.3 : 0.8);
    standAt(pos, yaw, pitch);
    return arrive(reach > 0.1 ? 1350 : 850);
  }, [stop, visit, cast, glide, standAt, s, model]);

  const before = useRef(mode);
  useEffect(() => {
    if (before.current === mode) return;
    before.current = mode;
    glide(1.2);
  }, [mode, glide]);

  useEffect(() => {
    gl.clippingPlanes = cut === null || mode === 'walk' ? [] : [new THREE.Plane(new THREE.Vector3(0, -1, 0), cut)];
    return () => { gl.clippingPlanes = []; };
  }, [gl, cut, mode]);

  const zoom = useCallback((by: number) => {
    if (live.current.mode === 'walk') s.walk.fov = clamp(s.walk.fov * by, 30, 85);
    else if (live.current.mode === 'overview') s.orbit.dist = clamp(s.orbit.dist * by, 0.12, 2.2);
    else s.plan.dist = clamp(s.plan.dist * by, 0.15, 1.6);
  }, [s]);

  useEffect(() => {
    if (!handle) return;
    handle.current = {
      zoom,
      reset: () => {
        glide(0.9);
        s.walk.fov = FOV.walk;
        Object.assign(s.orbit, { yaw: 0.7, pitch: model.interior ? 0.95 : 0.35, dist: 1 });
        s.orbit.at.set(0, mid * 0.9, 0);
        Object.assign(s.plan, { x: 0, z: 0, dist: 1 });
      },
      pose: () => {
        const dir = camera.getWorldDirection(new THREE.Vector3());
        return { pos: camera.position.clone(), look: camera.position.clone().addScaledVector(dir, 2.5), hit: cast(camera.position, dir, 60)?.point.clone() ?? null };
      },
      measure: (st: Stop) => measureRoom(cast, new THREE.Vector3(...st.pos), heading(st.pos, st.look).yaw),
      snapshot: () => {
        // Drawn and read in one go: the browser clears the canvas as soon as it has shown it.
        gl.render(scene, camera);
        return new Promise((done) => gl.domElement.toBlob(done, 'image/jpeg', 0.88));
      },
    };
    return () => { handle.current = null; };
  }, [handle, zoom, glide, s, model, mid, camera, cast, gl, scene]);

  // Hands: drag, pinch, wheel and tap.
  useEffect(() => {
    const el = gl.domElement;
    const down = new Map<number, { x: number; y: number }>();
    let tap: { x: number; y: number; at: number } | null = null;
    let spread = 0;

    const onTap = (x: number, y: number) => {
      const box = el.getBoundingClientRect();
      const ndc = new THREE.Vector2(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1);
      ray.near = 0;
      ray.far = Infinity;
      ray.setFromCamera(ndc, camera);
      const { mode: m, cut: c, measuring: meas, stops: all, onStop: go, onWander: off, onLand: land, onPoint: mark } = live.current;
      const sliced = m !== 'walk' && c !== null;
      (ray as { firstHitOnly?: boolean }).firstHitOnly = !sliced;
      const hit = ray.intersectObject(model.object, true).find((h) => !sliced || h.point.y <= c!);
      (ray as { firstHitOnly?: boolean }).firstHitOnly = true;
      if (!hit) return;
      if (meas) return mark(hit.point.clone());
      const up = hit.face ? Math.abs(hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y) : 0;
      if (m !== 'walk') {
        if (up < 0.7 || !land) return;
        const eye = settle(hit.point);
        // Face down the longest clear view, not into whatever wall is nearest.
        let yaw = 0;
        let open = -1;
        for (let i = 0; i < 16; i += 1) {
          const a = (i / 16) * Math.PI * 2;
          const clear = [-0.35, 0, 0.35].reduce((n, d) => n + (cast(eye, new THREE.Vector3(-Math.sin(a + d), -0.08, -Math.cos(a + d)).normalize(), 12)?.distance ?? 5), 0);
          if (clear > open) { open = clear; yaw = a; }
        }
        standAt(eye, yaw, -0.08);
        land();
        return;
      }
      const near = all.find((w) => Math.hypot(w.pos[0] - hit.point.x, w.pos[2] - hit.point.z) < 0.55 && Math.abs(w.pos[1] - EYE - hit.point.y) < 0.6
        && Math.hypot(w.pos[0] - s.walk.pos.x, w.pos[2] - s.walk.pos.z) > 0.6);
      if (near && go) return go(near.id);
      // Only floors are walked to; tapping a wall or a table does nothing.
      if (up > 0.7 && Math.abs(hit.point.y - s.walk.ground) < 0.45) {
        s.route = null;
        s.goal = new THREE.Vector3(hit.point.x, 0, hit.point.z);
        off?.();
      }
    };

    const onDown = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId);
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      tap = down.size === 1 && e.button === 0 ? { x: e.clientX, y: e.clientY, at: e.timeStamp } : null;
      spread = 0;
    };
    const pan = (dx: number, dy: number) => {
      const m = live.current.mode;
      if (m === 'plan') {
        const k = (2 * Math.tan(THREE.MathUtils.degToRad(FOV.plan) / 2) * far.plan * s.plan.dist) / el.clientHeight;
        s.plan.x = clamp(s.plan.x - dx * k, -model.size.x / 2, model.size.x / 2);
        s.plan.z = clamp(s.plan.z - dy * k, -model.size.z / 2, model.size.z / 2);
        s.now.px = s.plan.x;
        s.now.pz = s.plan.z;
      } else if (m === 'overview') {
        const k = (2 * Math.tan(THREE.MathUtils.degToRad(FOV.overview) / 2) * far.overview * s.orbit.dist) / el.clientHeight;
        const right = new THREE.Vector3(Math.cos(s.orbit.yaw), 0, -Math.sin(s.orbit.yaw));
        const ahead = new THREE.Vector3(-Math.sin(s.orbit.yaw), 0, -Math.cos(s.orbit.yaw));
        s.orbit.at.addScaledVector(right, -dx * k).addScaledVector(ahead, dy * k);
        s.orbit.at.x = clamp(s.orbit.at.x, -model.size.x / 2, model.size.x / 2);
        s.orbit.at.z = clamp(s.orbit.at.z, -model.size.z / 2, model.size.z / 2);
      }
    };
    const onMove = (e: PointerEvent) => {
      const last = down.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = null;
      down.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (down.size >= 2) {
        const [a, b] = [...down.values()] as [{ x: number; y: number }, { x: number; y: number }];
        const now = Math.hypot(a.x - b.x, a.y - b.y);
        if (spread && now) zoom(spread / now);
        spread = now;
        pan(dx / 2, dy / 2);
        return;
      }
      if (tap) return;
      const m = live.current.mode;
      if (m === 'plan' || e.shiftKey || (e.buttons & 6)) return pan(dx, dy);
      if (m === 'walk') {
        // Looking round while being walked somewhere takes over from the guide.
        if (s.route) { s.route = null; live.current.onWander?.(); }
        const k = (camera.fov / FOV.walk) * (e.pointerType === 'touch' ? 0.005 : 0.0036);
        // The picture follows the finger.
        s.walk.yaw += dx * k;
        s.walk.pitch = clamp(s.walk.pitch + dy * k, -1.35, 1.35);
      } else {
        s.orbit.yaw -= dx * 0.006;
        s.orbit.pitch = clamp(s.orbit.pitch + dy * 0.005, 0.04, 1.5);
      }
    };
    const onUp = (e: PointerEvent) => {
      down.delete(e.pointerId);
      spread = 0;
      if (tap && e.type === 'pointerup' && e.timeStamp - tap.at < 450) onTap(e.clientX, e.clientY);
      tap = null;
    };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * 0.0016)); };
    const still = (e: Event) => e.preventDefault();

    const typing = (e: KeyboardEvent) => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? '');
    const WALK_KEYS = /^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/;
    const onKey = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey || !WALK_KEYS.test(e.code) || live.current.mode !== 'walk') return;
      if (e.code.startsWith('Arrow')) e.preventDefault();
      keys.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.current.delete(e.code);
    const onBlur = () => keys.current.clear();

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('contextmenu', still);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('contextmenu', still);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [gl, camera, model, ray, s, zoom, standAt, settle, cast, far.plan, far.overview]);

  const walker = useMemo(() => {
    const UP = new THREE.Vector3(0, 1, 0);
    const DOWN = new THREE.Vector3(0, -1, 0);
    /** One step, sliding along walls and up stairs. False when something is in the way. */
    const step = (dir: THREE.Vector3, dist: number): boolean => {
      const w = s.walk;
      for (const h of [EYE - 0.15, 0.5]) {
        const hit = cast(new THREE.Vector3(w.pos.x, w.ground + h, w.pos.z), dir, dist + BODY);
        if (hit) return false;
      }
      const next = w.pos.clone().addScaledVector(dir, dist);
      const floor = cast(new THREE.Vector3(next.x, w.ground + 0.9, next.z), DOWN, 3.2);
      // Indoors there is always a floor. No floor means an edge, so stop at it.
      if (!floor && model.interior) return false;
      const level = floor ? floor.point.y : w.ground;
      if (level - w.ground > 0.36) return false;
      w.ground = level;
      w.pos.set(next.x, level + EYE, next.z);
      const edge = Math.max(model.size.x, model.size.z) / 2 + 60;
      w.pos.x = clamp(w.pos.x, -edge, edge);
      w.pos.z = clamp(w.pos.z, -edge, edge);
      return true;
    };
    return (dir: THREE.Vector3, dist: number) => {
      if (step(dir, dist)) return true;
      // Against a wall at an angle: carry on along it.
      const hit = cast(new THREE.Vector3(s.walk.pos.x, s.walk.ground + 0.5, s.walk.pos.z), dir, dist + BODY)
        ?? cast(new THREE.Vector3(s.walk.pos.x, s.walk.ground + EYE - 0.15, s.walk.pos.z), dir, dist + BODY);
      if (!hit?.face) return false;
      const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).setY(0).normalize();
      if (n.dot(dir) > 0) n.negate();
      const slide = dir.clone().addScaledVector(n, -dir.dot(n)).projectOnPlane(UP);
      const left = slide.length();
      return left > 0.15 && step(slide.normalize(), dist * left);
    };
  }, [cast, model, s]);

  const q = useMemo(() => ({ quat: new THREE.Quaternion(), euler: new THREE.Euler(0, 0, 0, 'YXZ'), pos: new THREE.Vector3(), look: new THREE.Matrix4() }), []);

  /** Turn the head towards a heading at a natural speed. True once facing it. */
  const turnTo = useCallback((yaw: number, pitch: number, dt: number, speed: number) => {
    const w = s.walk;
    let d = yaw - w.yaw;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const step = speed * dt;
    w.yaw += Math.abs(d) < step ? d : Math.sign(d) * step;
    const dp = pitch - w.pitch;
    w.pitch += Math.abs(dp) < step * 0.6 ? dp : Math.sign(dp) * step * 0.6;
    return Math.abs(d) < 0.02 && Math.abs(dp) < 0.02;
  }, [s]);

  /** Which stop's room the visitor is in: the nearest one they can see, close by. */
  const nearest = useCallback(() => {
    const here = s.walk.pos;
    let best: { id: string; d: number } | null = null;
    for (const w of live.current.stops) {
      const d = Math.hypot(w.pos[0] - here.x, w.pos[2] - here.z);
      if (d > 2.4 || Math.abs(w.pos[1] - here.y) > 0.7 || (best && d >= best.d)) continue;
      const to = new THREE.Vector3(...w.pos).sub(here);
      const far = to.length();
      if (far > 0.2 && cast(here.clone(), to.normalize(), far - 0.1)) continue;
      best = { id: w.id, d };
    }
    return best?.id ?? null;
  }, [s, cast]);

  useFrame((_, frame) => {
    const dt = Math.min(frame, 0.05);
    const k = 1 - Math.exp(-dt * 14);
    const { now } = s;

    if (mode === 'walk') {
      const on = keys.current;
      const pushed = stick?.current ?? { x: 0, y: 0 };
      const ahead = clamp((on.has('KeyW') || on.has('ArrowUp') ? 1 : 0) - (on.has('KeyS') || on.has('ArrowDown') ? 1 : 0) + pushed.y, -1, 1);
      const side = clamp((on.has('KeyD') || on.has('ArrowRight') ? 1 : 0) - (on.has('KeyA') || on.has('ArrowLeft') ? 1 : 0) + pushed.x, -1, 1);
      const push = Math.min(1, Math.hypot(ahead, side));
      if (push > 0.05) {
        if (s.goal) s.goal = null;
        s.route = null;
        const dir = new THREE.Vector3(side, 0, -ahead).applyAxisAngle(new THREE.Vector3(0, 1, 0), s.walk.yaw).normalize();
        walker(dir, push * WALK * (on.has('ShiftLeft') || on.has('ShiftRight') ? 2.2 : 1) * dt);
        live.current.onWander?.();
      } else if (s.route) {
        const r = s.route;
        if (r.d < r.total) {
          // Ease in and out, at an unhurried walking pace.
          const left = r.total - r.d;
          r.v = Math.min(r.v + dt * 1.6, 1.15, Math.max(0.35, left * 1.4));
          r.d = Math.min(r.total, r.d + r.v * dt);
          const p = along(r.pts, r.d);
          s.walk.pos.copy(p);
          s.walk.ground = p.y - EYE;
          const ahead = along(r.pts, Math.min(r.total, r.d + 1.4)).sub(p);
          if (ahead.lengthSq() > 0.04) turnTo(Math.atan2(-ahead.x, -ahead.z), -0.05, dt, 1.9);
        } else if (turnTo(r.yaw, r.pitch, dt, 1.5)) {
          s.route = null;
          live.current.onArrive?.(r.id);
        }
      } else if (s.goal) {
        const way = new THREE.Vector3(s.goal.x - s.walk.pos.x, 0, s.goal.z - s.walk.pos.z);
        const left = way.length();
        if (left < 0.05 || !walker(way.normalize(), Math.min(left, WALK * 1.7 * dt))) s.goal = null;
      }
      now.yaw += (s.walk.yaw - now.yaw) * k;
      now.pitch += (s.walk.pitch - now.pitch) * k;
      now.fov += (s.walk.fov - now.fov) * k;
      now.pos.lerp(s.walk.pos, 1 - Math.exp(-dt * 11));
      q.pos.copy(now.pos);
      q.quat.setFromEuler(q.euler.set(now.pitch, now.yaw, 0, 'YXZ'));
    } else if (mode === 'overview') {
      now.oYaw += (s.orbit.yaw - now.oYaw) * k;
      now.oPitch += (s.orbit.pitch - now.oPitch) * k;
      now.oDist += (s.orbit.dist - now.oDist) * k;
      now.at.lerp(s.orbit.at, k);
      now.fov += (FOV.overview - now.fov) * k;
      const d = far.overview * now.oDist;
      q.pos.set(Math.sin(now.oYaw) * Math.cos(now.oPitch), Math.sin(now.oPitch), Math.cos(now.oYaw) * Math.cos(now.oPitch)).multiplyScalar(d).add(now.at);
      q.pos.y = Math.max(0.3, q.pos.y);
      q.quat.setFromRotationMatrix(q.look.lookAt(q.pos, now.at, camera.up));
    } else {
      now.px += (s.plan.x - now.px) * k;
      now.pz += (s.plan.z - now.pz) * k;
      now.pDist += (s.plan.dist - now.pDist) * k;
      now.fov += (FOV.plan - now.fov) * k;
      q.pos.set(now.px, far.plan * now.pDist, now.pz);
      q.quat.setFromEuler(q.euler.set(-Math.PI / 2, 0, 0, 'YXZ'));
    }

    if (mode === 'walk' && live.current.onNear) {
      s.near.t += dt;
      if (s.near.t > 0.6) {
        s.near.t = 0;
        const id = s.route ? s.near.id : nearest();
        if (id !== s.near.id) { s.near.id = id; live.current.onNear(id); }
      }
    }

    let fov = now.fov;
    if (s.from.t < 1) {
      s.from.t = Math.min(1, s.from.t + dt / s.from.time);
      const t = ease(s.from.t);
      camera.position.lerpVectors(s.from.pos, q.pos, t);
      camera.quaternion.slerpQuaternions(s.from.quat, q.quat, t);
      fov = THREE.MathUtils.lerp(s.from.fov, now.fov, t);
    } else {
      camera.position.copy(q.pos);
      camera.quaternion.copy(q.quat);
    }
    camera.fov = fov;
    camera.near = mode === 'walk' && s.from.t >= 1 ? 0.06 : Math.max(0.06, model.radius * 0.004);
    camera.far = Math.max(300, model.radius * 14);
    camera.updateProjectionMatrix();
  });

  return null;
}

/** Soft, even light from all sides, made on the spot rather than downloaded. */
function Light() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const made = maker.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = made.texture;
    scene.environmentIntensity = 0.75;
    return () => { scene.environment = null; made.dispose(); maker.dispose(); };
  }, [gl, scene]);
  return (
    <>
      <hemisphereLight args={['#ffffff', '#b9b3a8', 0.7]} />
      <directionalLight position={[6, 12, 8]} intensity={1.3} />
    </>
  );
}

/** A ring on the floor where each other stop is, and a numbered pin from above. */
function StopMarks({ stops, current, mode, onStop }: { stops: Stop[]; current: Stop | null; mode: Mode; onStop?: (id: string) => void }) {
  if (mode !== 'walk') {
    return stops.map((w, i) => (
      <Spot key={w.id} at={[w.pos[0], w.pos[1] - 0.4, w.pos[2]]} z={12}>
        <button type="button" onClick={() => onStop?.(w.id)} aria-label={`Go to ${w.label}`} title={w.label}
          className={cn('group flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-white px-2.5 text-[13px] font-bold text-white shadow-md transition-colors', w.id === current?.id ? 'bg-[#fe2c55]' : 'bg-black hover:bg-[#fe2c55]')}>
          {i + 1}<span className="hidden max-w-[160px] truncate group-hover:inline group-focus-visible:inline">{w.label}</span>
        </button>
      </Spot>
    ));
  }
  return stops.filter((w) => w.id !== current?.id).map((w) => (
    <group key={w.id} position={[w.pos[0], w.pos[1] - EYE + 0.025, w.pos[2]]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh><circleGeometry args={[0.17, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} /></mesh>
      <mesh><ringGeometry args={[0.23, 0.27, 40]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthWrite={false} /></mesh>
    </group>
  ));
}

/** A pin on one thing in the building. Hidden while there is a wall in front of it. */
function Tag({ tag, model, open, onOpen }: { tag: TwinTag; model: Placed; open: boolean; onOpen: () => void }) {
  const at = useMemo(() => new THREE.Vector3(tag.posX, tag.posY, tag.posZ), [tag]);
  const [seen, setSeen] = useState(true);
  const since = useRef(Math.random() * 0.3);
  const ray = useMemo(() => { const r = new THREE.Raycaster(); (r as { firstHitOnly?: boolean }).firstHitOnly = true; return r; }, []);
  useFrame(({ camera }, dt) => {
    since.current += dt;
    if (since.current < 0.3) return;
    since.current = 0;
    const way = at.clone().sub(camera.position);
    const reach = way.length();
    ray.set(camera.position, way.normalize());
    ray.far = reach;
    const hit = ray.intersectObject(model.object, true)[0];
    setSeen(!hit || hit.distance > reach - 0.35);
  });
  if (!seen && !open) return null;
  return (
    <Spot at={at} z={open ? 16 : 11}>
      <div className="relative">
        <button type="button" onClick={onOpen} aria-expanded={open} aria-label={tag.title}
          className={cn('flex h-9 w-9 items-center justify-center rounded-full border-2 border-white shadow-md transition-transform hover:scale-110', open ? 'bg-[#fe2c55]' : 'bg-black')}>
          <span className="h-2.5 w-2.5 rounded-full bg-white" />
        </button>
        {open && (
          <div className="absolute left-1/2 top-11 w-60 max-w-[70vw] -translate-x-1/2 rounded-2xl bg-white p-3.5 text-left shadow-xl">
            <p className="text-[15px] font-bold text-black">{tag.title}</p>
            {tag.body && <p className="mt-1 text-[14px] leading-snug text-[#5c5d63]">{tag.body}</p>}
          </div>
        )}
      </div>
    </Spot>
  );
}

const metres = (d: number) => (d < 1 ? `${Math.round(d * 100)} cm` : `${d.toFixed(2)} m`);

function Measure({ points }: { points: THREE.Vector3[] }) {
  const size = 0.025;
  return (
    <>
      {points.map((p, i) => <mesh key={i} position={p} renderOrder={5}><sphereGeometry args={[size, 16, 12]} /><meshBasicMaterial color="#fe2c55" depthTest={false} /></mesh>)}
      {points.length === 2 && (
        <>
          <Line points={[points[0]!, points[1]!]} color="#fe2c55" lineWidth={3} depthTest={false} renderOrder={5} />
          <Html position={points[0]!.clone().lerp(points[1]!, 0.5)} center zIndexRange={[14, 13]}>
            <span className="whitespace-nowrap rounded-full bg-[#fe2c55] px-3 py-1.5 text-[14px] font-bold text-white shadow-md">{metres(points[0]!.distanceTo(points[1]!))}</span>
          </Html>
        </>
      )}
    </>
  );
}

/** The building itself, with every way of moving around it. */
export default function BuildingScene({ className, children, onLost, tags = [], ...p }: Props) {
  const [dpr, setDpr] = useState(() => (typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio, 2)));
  const [points, setPoints] = useState<THREE.Vector3[]>([]);
  const [openTag, setOpenTag] = useState<string | null>(null);
  useEffect(() => setPoints([]), [p.measuring, p.model]);
  useEffect(() => setOpenTag(null), [p.mode, p.stop, p.visit]);
  const mark = useCallback((at: THREE.Vector3) => setPoints((old) => (old.length >= 2 ? [at] : [...old, at])), []);

  return (
    <Canvas className={className} dpr={dpr} gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 60, near: 0.06, far: 500, position: [0, EYE, 3] }}
      style={{ touchAction: 'none', cursor: p.measuring ? 'crosshair' : 'grab' }}
      onCreated={({ gl }) => {
        gl.setClearColor(SKY, 1);
        const el = gl.domElement;
        // Leaving this view also ends its drawing, on purpose. Only one that ends while on screen has failed.
        el.addEventListener('webglcontextlost', (e) => { if (el.isConnected) { e.preventDefault(); onLost?.(); } });
      }}>
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.5))} flipflops={3} />
      <Light />
      <primitive object={p.model.object} />
      {!p.model.interior && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
          <circleGeometry args={[p.model.radius * 5, 64]} />
          <meshBasicMaterial color="#d3d8d6" />
        </mesh>
      )}
      <StopMarks stops={p.stops} current={p.stop} mode={p.mode} onStop={p.onStop} />
      {p.mode !== 'plan' && tags.map((t) => <Tag key={t.id} tag={t} model={p.model} open={openTag === t.id} onOpen={() => setOpenTag((o) => (o === t.id ? null : t.id))} />)}
      <Measure points={points} />
      <Rig {...p} onPoint={mark} />
      {p.lead && p.mode === 'walk' && <GuidePath object={p.model.object} target={p.lead} onArrive={p.onArrive} />}
      {children}
    </Canvas>
  );
}
