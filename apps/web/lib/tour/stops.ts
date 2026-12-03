import type { DigitalTwin } from '../api/twins';
import type { DerivedRoom } from './rooms';

type V3 = [number, number, number];

/** Somewhere to stand, and what to face from there. */
export interface Stop {
  id: string;
  label: string;
  caption: string | null;
  pos: V3;
  look: V3;
  route: string | null;
  floor: number;
  /** A 360° view taken from exactly here, when one has been made. */
  panoramaUrl: string | null;
}

export const EYE = 1.6;

export function stopsOf(twin: DigitalTwin): Stop[] {
  return [...twin.waypoints].sort((a, b) => a.order - b.order).map((w) => ({
    id: w.id, label: w.label, caption: w.caption ?? null,
    pos: [w.posX, w.posY, w.posZ], look: [w.lookX, w.lookY, w.lookZ],
    route: w.route?.trim() || null, floor: w.floor, panoramaUrl: w.panoramaUrl ?? null,
  }));
}

/** Stops nobody had to place, from rooms named inside the model. */
export function stopsFromRooms(rooms: DerivedRoom[]): Stop[] {
  return rooms.slice(0, 12).map((r) => {
    const floor = r.centre[1] - r.size[1] / 2;
    // Against one wall looking across the room, where a photographer stands:
    // the middle of a furnished room is usually inside the sofa.
    const alongX = r.size[0] >= r.size[2];
    const back = (alongX ? r.size[0] : r.size[2]) * 0.38;
    return {
      id: r.id, label: r.label, caption: null, route: null, floor: 0, panoramaUrl: null,
      pos: [r.centre[0] + (alongX ? back : 0), floor + EYE, r.centre[2] + (alongX ? 0 : back)],
      look: [r.centre[0], floor + EYE - 0.15, r.centre[2]],
    };
  });
}

export const routesOf = (stops: Stop[]) => [...new Set(stops.map((s) => s.route).filter((r): r is string => !!r))];

/** A stop with no route belongs to every one, as the admin page says. */
export const onRoute = (stops: Stop[], route: string | null) => (route ? stops.filter((s) => !s.route || s.route === route) : stops);

/** Which way a head must turn, for a camera that starts out facing -Z. */
export function heading(pos: V3, look: V3): { yaw: number; pitch: number } {
  const [dx, dy, dz] = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]];
  const flat = Math.hypot(dx, dz);
  if (flat < 0.05) return { yaw: 0, pitch: 0 };
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(dy, flat))) };
}
