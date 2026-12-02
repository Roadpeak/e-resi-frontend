import { create } from 'zustand';
import { propertiesApi } from '../api/properties';

/**
 * Where the visitor is, for putting nearby homes first.
 *
 * Two sources, best one wins. The device's own position (GPS, Wi-Fi) needs the
 * visitor's yes and is good to a street. Their internet address needs nothing
 * but is only good to a city, and Kenyan networks often report Nairobi for
 * everyone, so it never counts as "near you".
 *
 * Positions are rounded to about 100 metres before they are kept or sent.
 */
interface Position { lat: number; lng: number; exact: boolean; city?: string | null }

interface VisitorLocation {
  position: Position | null;
  locating: boolean;
  /** Why the last request the visitor made did not work. */
  problem: 'blocked' | 'declined' | 'unavailable' | null;
  /** They asked us to stop using their location. */
  off: boolean;
  /** Runs once per page load: uses what is already allowed, asks at most once a week. */
  start: () => void;
  /** The visitor pressed the button. */
  locate: () => void;
  stop: () => void;
}

const SAVED = 'e-resi-near';
const ASKED = 'e-resi-near-asked';
const OFF = 'e-resi-near-off';
const WEEK = 7 * 24 * 60 * 60 * 1000;
/** People move about; after this a saved position is only a starting point. */
const KEEP = 24 * 60 * 60 * 1000;
/** A desktop without Wi-Fi can be "located" to the nearest city. That is a rough position. */
const EXACT_WITHIN_M = 10_000;

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string | null) => {
  try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* private browsing */ }
};
const round = (n: number) => Math.round(n * 1000) / 1000;

function savedPosition(): Position | null {
  try {
    const s = JSON.parse(read(SAVED) ?? '');
    return Number.isFinite(s.lat) && Number.isFinite(s.lng) && Date.now() - s.at < KEEP ? { lat: s.lat, lng: s.lng, exact: true } : null;
  } catch { return null; }
}

async function permission(): Promise<PermissionState> {
  // Older Safari cannot say; treat it as not yet asked.
  try { return (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { return 'prompt'; }
}

function ask(highAccuracy: boolean): Promise<GeolocationPosition> {
  return new Promise((ok, no) => {
    navigator.geolocation.getCurrentPosition(ok, no, {
      enableHighAccuracy: highAccuracy, timeout: highAccuracy ? 20_000 : 10_000, maximumAge: 5 * 60_000,
    });
  });
}

/** The quick network fix first; GPS when that fails, which is common on phones off Wi-Fi. */
async function devicePosition(): Promise<GeolocationPosition> {
  try {
    const quick = await ask(false);
    if (quick.coords.accuracy <= EXACT_WITHIN_M) return quick;
    return await ask(true).catch(() => quick);
  } catch (err) {
    if ((err as GeolocationPositionError).code === 1) throw err;
    return ask(true);
  }
}

async function roughPosition(): Promise<Position | null> {
  const ours = await propertiesApi.visitorArea().catch(() => null);
  if (ours?.latitude != null && ours.longitude != null) {
    return { lat: round(ours.latitude), lng: round(ours.longitude), exact: false, city: ours.city };
  }
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(4000) });
    const d = res.ok ? await res.json() : null;
    return Number.isFinite(d?.latitude) && Number.isFinite(d?.longitude)
      ? { lat: round(d.latitude), lng: round(d.longitude), exact: false, city: d.city ?? null } : null;
  } catch { return null; }
}

let started = false;

export const useVisitorLocation = create<VisitorLocation>((set, get) => {
  async function fromDevice(pressed: boolean) {
    if (get().locating) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation || !window.isSecureContext) {
      if (pressed) set({ problem: 'unavailable' });
      return;
    }
    set({ locating: true, problem: null });
    try {
      const { coords } = await devicePosition();
      if (get().off) return;
      const exact = coords.accuracy <= EXACT_WITHIN_M;
      const position = { lat: round(coords.latitude), lng: round(coords.longitude), exact };
      if (exact) write(SAVED, JSON.stringify({ lat: position.lat, lng: position.lng, at: Date.now() }));
      set({ position, problem: pressed && !exact ? 'unavailable' : null });
    } catch (err) {
      const refused = (err as GeolocationPositionError).code === 1;
      if (refused) {
        write(SAVED, null);
        if (get().position?.exact) set({ position: null });
      }
      if (pressed) set({ problem: !refused ? 'unavailable' : (await permission()) === 'denied' ? 'blocked' : 'declined' });
    } finally {
      set({ locating: false });
    }
  }

  return {
    position: null, locating: false, problem: null, off: false,

    start: () => {
      if (started) return;
      started = true;
      if (read(OFF)) { set({ off: true }); return; }

      const saved = savedPosition();
      if (saved) set({ position: saved });
      else {
        // Good enough to lead with the right city while the visitor decides.
        void roughPosition().then((p) => { if (p && !get().position && !get().off) set({ position: p }); });
      }

      void permission().then((state) => {
        const asked = Number(read(ASKED)) || 0;
        if (state === 'granted' || (state === 'prompt' && Date.now() - asked > WEEK)) {
          if (state === 'prompt') write(ASKED, String(Date.now()));
          void fromDevice(false);
        } else if (state === 'denied' && saved) {
          write(SAVED, null);
          set({ position: null });
        }
      });
    },

    locate: () => {
      write(OFF, null);
      set({ off: false });
      void fromDevice(true);
    },

    stop: () => {
      write(OFF, '1');
      write(SAVED, null);
      set({ off: true, position: null, problem: null });
    },
  };
});
