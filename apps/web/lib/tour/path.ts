import * as THREE from 'three';
import { EYE } from './stops';

/**
 * Walking from room to room inside a model, the way a person would: round the
 * sofa, through the door, down the corridor. Used by the guide to walk a 3D
 * visitor between rooms, and to lay a path on the floor for a VR visitor to
 * follow.
 *
 * The floor is sampled on a grid only around the two ends (never the whole
 * building), A* finds the way, and the corners are pulled tight so the walk is
 * a few straight legs rather than a staircase of cells. Different floors, or no
 * way through, give null: the caller falls back to a quick fade.
 */

export type Cast = (from: THREE.Vector3, dir: THREE.Vector3, far: number) => THREE.Intersection | null;

const DOWN = new THREE.Vector3(0, -1, 0);
const KNEE = 0.45;
const CHEST = 1.25;
const BODY = 0.28;

interface Grid { x0: number; z0: number; cell: number; nx: number; nz: number; ground: number }

export function findPath(cast: Cast, from: THREE.Vector3, to: THREE.Vector3, opts: { margin?: number; maxCells?: number } = {}): THREE.Vector3[] | null {
  const ground = from.y - EYE;
  if (Math.abs(to.y - from.y) > 0.6) return null;
  const margin = opts.margin ?? 5;
  const minX = Math.min(from.x, to.x) - margin;
  const maxX = Math.max(from.x, to.x) + margin;
  const minZ = Math.min(from.z, to.z) - margin;
  const maxZ = Math.max(from.z, to.z) + margin;
  let cell = 0.3;
  const most = opts.maxCells ?? 30000;
  while (((maxX - minX) / cell) * ((maxZ - minZ) / cell) > most) cell *= 1.25;
  const g: Grid = { x0: minX, z0: minZ, cell, nx: Math.ceil((maxX - minX) / cell), nz: Math.ceil((maxZ - minZ) / cell), ground };

  const centre = (i: number, j: number) => new THREE.Vector3(g.x0 + (i + 0.5) * cell, 0, g.z0 + (j + 0.5) * cell);
  const floorAt = new Map<number, number | null>();
  const tight = new Map<number, number>();
  const key = (i: number, j: number) => j * g.nx + i;

  /** The floor height in a cell, or null when there is none to stand on near this level. */
  const floor = (i: number, j: number): number | null => {
    const k = key(i, j);
    if (floorAt.has(k)) return floorAt.get(k)!;
    const c = centre(i, j);
    const hit = cast(new THREE.Vector3(c.x, ground + 1.1, c.z), DOWN, 1.6);
    const y = hit && Math.abs(hit.point.y - ground) < 0.4 ? hit.point.y : null;
    floorAt.set(k, y);
    return y;
  };
  /** Close to a wall costs more, so the walk keeps to the middle of corridors and doorways. */
  const crowd = (i: number, j: number): number => {
    const k = key(i, j);
    if (tight.has(k)) return tight.get(k)!;
    const c = centre(i, j);
    const o = new THREE.Vector3(c.x, (floor(i, j) ?? ground) + 0.9, c.z);
    let n = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (cast(o, new THREE.Vector3(dx, 0, dz), 0.55)) n += 1;
    tight.set(k, n);
    return n;
  };
  const clear = (a: THREE.Vector3, b: THREE.Vector3, ya: number, yb: number) => {
    const way = new THREE.Vector3(b.x - a.x, 0, b.z - a.z);
    const d = way.length();
    if (d < 1e-3) return true;
    way.normalize();
    if (Math.abs(yb - ya) > 0.3) return false;
    const y = Math.max(ya, yb);
    return [KNEE, CHEST].every((h) => !cast(new THREE.Vector3(a.x, y + h, a.z), way, d + BODY * 0.5));
  };

  const cellOf = (p: THREE.Vector3) => [Math.min(g.nx - 1, Math.max(0, Math.floor((p.x - g.x0) / cell))), Math.min(g.nz - 1, Math.max(0, Math.floor((p.z - g.z0) / cell)))] as const;
  /** The nearest cell with a floor, for an end that stands on a rug edge or a threshold. */
  const snap = (p: THREE.Vector3): [number, number] | null => {
    const [ci, cj] = cellOf(p);
    for (let r = 0; r <= 4; r += 1) {
      for (let di = -r; di <= r; di += 1) for (let dj = -r; dj <= r; dj += 1) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di; const j = cj + dj;
        if (i >= 0 && j >= 0 && i < g.nx && j < g.nz && floor(i, j) !== null) return [i, j];
      }
    }
    return null;
  };
  const s = snap(from);
  const e = snap(to);
  if (!s || !e) return null;

  // A* over 8 neighbours.
  const goal = key(e[0], e[1]);
  const gScore = new Map<number, number>([[key(s[0], s[1]), 0]]);
  const came = new Map<number, number>();
  const open: [number, number][] = [[key(s[0], s[1]), 0]];
  const h = (i: number, j: number) => Math.hypot(i - e[0], j - e[1]);
  const closed = new Set<number>();
  let found = false;
  let budget = 40000;
  while (open.length && budget-- > 0) {
    // Small open sets: a sorted pop is fast enough and keeps this dependency-free.
    let bi = 0;
    for (let n = 1; n < open.length; n += 1) if (open[n]![1] < open[bi]![1]) bi = n;
    const [cur] = open.splice(bi, 1)[0]!;
    if (cur === goal) { found = true; break; }
    if (closed.has(cur)) continue;
    closed.add(cur);
    const ci = cur % g.nx; const cj = Math.floor(cur / g.nx);
    const cy = floor(ci, cj)!;
    for (let di = -1; di <= 1; di += 1) for (let dj = -1; dj <= 1; dj += 1) {
      if (!di && !dj) continue;
      const ni = ci + di; const nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= g.nx || nj >= g.nz) continue;
      const nk = key(ni, nj);
      if (closed.has(nk)) continue;
      const ny = floor(ni, nj);
      if (ny === null) continue;
      if (di && dj && (floor(ci + di, cj) === null || floor(ci, cj + dj) === null)) continue;
      if (!clear(centre(ci, cj), centre(ni, nj), cy, ny)) continue;
      const step = (di && dj ? Math.SQRT2 : 1) + crowd(ni, nj) * 0.6;
      const t = gScore.get(cur)! + step;
      if (t < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, t);
        came.set(nk, cur);
        open.push([nk, t + h(ni, nj)]);
      }
    }
  }
  if (!found) return null;

  const cells: number[] = [goal];
  while (cells[0] !== key(s[0], s[1])) cells.unshift(came.get(cells[0]!)!);
  const raw = cells.map((k) => { const c = centre(k % g.nx, Math.floor(k / g.nx)); c.y = floor(k % g.nx, Math.floor(k / g.nx))!; return c; });
  raw[0] = new THREE.Vector3(from.x, raw[0]!.y, from.z);
  raw[raw.length - 1] = new THREE.Vector3(to.x, raw[raw.length - 1]!.y, to.z);

  // Pull the corners tight: keep a point only when the one after it cannot be seen from the last kept one.
  const side = (a: THREE.Vector3, b: THREE.Vector3) => {
    const n = new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(BODY * 0.7);
    return clear(a.clone().add(n), b.clone().add(n), a.y, b.y) && clear(a.clone().sub(n), b.clone().sub(n), a.y, b.y) && clear(a, b, a.y, b.y);
  };
  const out = [raw[0]!];
  let i = 0;
  while (i < raw.length - 1) {
    let j = raw.length - 1;
    while (j > i + 1 && !side(raw[i]!, raw[j]!)) j -= 1;
    out.push(raw[j]!);
    i = j;
  }
  return out.map((p) => new THREE.Vector3(p.x, p.y + EYE, p.z));
}

/** Total length of a path in metres. */
export const pathLength = (pts: THREE.Vector3[]) => pts.reduce((n, p, i) => (i ? n + p.distanceTo(pts[i - 1]!) : 0), 0);

/** The point a given distance along a path. */
export function along(pts: THREE.Vector3[], d: number): THREE.Vector3 {
  let left = d;
  for (let i = 1; i < pts.length; i += 1) {
    const seg = pts[i]!.distanceTo(pts[i - 1]!);
    if (left <= seg) return pts[i - 1]!.clone().lerp(pts[i]!, seg ? left / seg : 1);
    left -= seg;
  }
  return pts[pts.length - 1]!.clone();
}

/**
 * Rough size of the room around a spot, wall to wall along the way it faces and
 * across. Null when a wall is not found within reach (open plan, outdoors).
 */
export function measureRoom(cast: Cast, eye: THREE.Vector3, yaw: number): { w: number; l: number } | null {
  const o = new THREE.Vector3(eye.x, eye.y - EYE + 1.0, eye.z);
  const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
  const r = new THREE.Vector3(-f.z, 0, f.x);
  const reach = (d: THREE.Vector3) => cast(o, d, 14)?.distance ?? null;
  const [a, b, c, d] = [reach(f), reach(f.clone().negate()), reach(r), reach(r.clone().negate())];
  if (a === null || b === null || c === null || d === null) return null;
  const l = a + b;
  const w = c + d;
  if (l < 1.2 || w < 1.2) return null;
  return { w: Math.min(w, l), l: Math.max(w, l) };
}
