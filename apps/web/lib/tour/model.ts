import { useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { fileUrl } from '../media/files';

/**
 * Loading a building, for every 3D view on the site.
 *
 * Models are megabytes on connections that drop. The ordinary loader starts
 * again from nothing when that happens, or gives up and takes the page down with
 * an error nobody catches. This one carries on from the byte it reached.
 */

export interface Progress { loaded: number; total: number }

/** No bytes for this long means the connection has died without saying so. */
const STALL_MS = 20_000;
/** Tries in a row that brought nothing at all. Any progress starts the count again. */
const MAX_EMPTY_TRIES = 6;

const wait = (ms: number, signal: AbortSignal) => new Promise<void>((resolve, reject) => {
  const t = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(t); reject(signal.reason); }, { once: true });
});

export async function download(url: string, onProgress: (p: Progress) => void, signal: AbortSignal): Promise<ArrayBuffer> {
  let parts: Uint8Array[] = [];
  let got = 0;
  let total = 0;
  let empty = 0;

  for (;;) {
    signal.throwIfAborted();
    const before = got;
    const attempt = new AbortController();
    const stop = () => attempt.abort();
    signal.addEventListener('abort', stop, { once: true });
    let timer = setTimeout(stop, STALL_MS);
    try {
      const res = await fetch(url, { signal: attempt.signal, headers: got ? { Range: `bytes=${got}-` } : undefined });
      if (res.status === 404 || res.status === 403 || res.status === 410) throw new ModelError('missing');
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      // Asked to carry on but given the file from the start: begin again.
      if (got && res.status !== 206) { parts = []; got = 0; }
      const left = Number(res.headers.get('content-length')) || 0;
      if (left) total = got + left;
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        clearTimeout(timer);
        if (done) break;
        timer = setTimeout(stop, STALL_MS);
        parts.push(value);
        got += value.byteLength;
        onProgress({ loaded: got, total });
      }
      if (!total || got >= total) break;
    } catch (err) {
      if (signal.aborted || err instanceof ModelError) throw err;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', stop);
    }
    empty = got > before ? 0 : empty + 1;
    if (empty >= MAX_EMPTY_TRIES) throw new ModelError('connection');
    await wait(Math.min(8000, 500 * 2 ** empty), signal);
  }

  const out = new Uint8Array(got);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.byteLength; }
  return out.buffer;
}

export type ModelFailure = 'missing' | 'connection' | 'broken';
export class ModelError extends Error { constructor(readonly kind: ModelFailure) { super(kind); } }

export const FAILURE_TEXT: Record<ModelFailure, string> = {
  connection: 'The connection kept dropping before the model arrived.',
  missing: 'This model is no longer available.',
  broken: 'This model could not be opened on this device.',
};

// Decoders are served from the site itself, so a tour needs no other company's server to be up.
let draco: DRACOLoader | null = null;
let ktx2: KTX2Loader | null = null;

async function parse(data: ArrayBuffer): Promise<THREE.Group> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  draco ??= new DRACOLoader().setDecoderPath('/draco/');
  loader.setDRACOLoader(draco);
  const jsonLength = new DataView(data).getUint32(12, true);
  if (new TextDecoder().decode(new Uint8Array(data, 20, jsonLength)).includes('KHR_texture_basisu')) {
    if (!ktx2) {
      const probe = new THREE.WebGLRenderer();
      ktx2 = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(probe);
      probe.dispose();
      probe.forceContextLoss();
    }
    loader.setKTX2Loader(ktx2);
  }
  return (await loader.parseAsync(data, '')).scene;
}

/** Recently opened models, so going back to one is instant. */
const cache = new Map<string, THREE.Group>();
const KEEP = 4;

export async function loadModel(url: string, onProgress: (p: Progress) => void, signal: AbortSignal): Promise<THREE.Group> {
  const hit = cache.get(url);
  if (hit) return hit;
  const data = await download(fileUrl(url), onProgress, signal);
  let scene: THREE.Group;
  try {
    scene = await parse(data);
  } catch (err) {
    console.warn('[3D] model could not be opened', err);
    throw new ModelError('broken');
  }
  cache.set(url, scene);
  for (const [k, old] of cache) {
    if (cache.size <= KEEP) break;
    cache.delete(k);
    release(old);
  }
  return scene;
}

/** Give the graphics memory back. The model can still be shown again: it is simply sent to the card afresh. */
export function release(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const m of [mesh.material].flat()) {
      for (const v of Object.values(m)) if ((v as THREE.Texture)?.isTexture) (v as THREE.Texture).dispose();
      m.dispose();
    }
  });
}

export interface ModelState {
  /** What to draw now: the quick preview first, then the real thing. */
  scene: THREE.Group | null;
  /** False while only the preview is showing. */
  full: boolean;
  progress: Progress;
  error: ModelFailure | null;
  retry: () => void;
}

const NOTHING: Progress = { loaded: 0, total: 0 };

export function useModel(url: string | null | undefined, previewUrl?: string | null): ModelState {
  const [state, setState] = useState<Omit<ModelState, 'retry'>>({ scene: null, full: false, progress: NOTHING, error: null });
  const [tries, setTries] = useState(0);

  useEffect(() => {
    setState({ scene: null, full: false, progress: NOTHING, error: null });
    if (!url) return;
    const stop = new AbortController();
    let shown = 0;

    (async () => {
      // One after the other on purpose: side by side, the big file would hold up the small one.
      if (previewUrl && previewUrl !== url && !cache.has(url)) {
        const scene = await loadModel(previewUrl, () => undefined, stop.signal).catch(() => null);
        if (scene && !stop.signal.aborted) setState((s) => ({ ...s, scene }));
      }
      const scene = await loadModel(url, (progress) => {
        // Enough to move a bar smoothly, without redrawing the page for every packet.
        if (progress.loaded - shown < 50_000 && progress.loaded !== progress.total) return;
        shown = progress.loaded;
        if (!stop.signal.aborted) setState((s) => ({ ...s, progress }));
      }, stop.signal);
      if (!stop.signal.aborted) setState((s) => ({ ...s, scene, full: true }));
    })().catch((err) => {
      if (stop.signal.aborted) return;
      setState((s) => ({ ...s, error: err instanceof ModelError ? err.kind : 'broken' }));
    });

    return () => stop.abort(new DOMException('left', 'AbortError'));
  }, [url, previewUrl, tries]);

  const retry = useCallback(() => setTries((n) => n + 1), []);
  return { ...state, retry };
}

export interface Placed {
  object: THREE.Group;
  /** Metres, once the model's scale is applied. */
  size: THREE.Vector3;
  radius: number;
  /** One storey, lived in: you start inside it. Anything taller is looked at from outside. */
  interior: boolean;
}

/**
 * Stand a model on the ground at its real size, centred.
 *
 * Every view must use this, and so must the server when it takes the 360° views
 * (api: twins/panorama/renderer.html). Stops and tags are saved in this space.
 */
export function place(scene: THREE.Group, scale = 1): Placed {
  const object = new THREE.Group();
  const inner = scene.clone(true);
  inner.scale.multiplyScalar(scale);
  inner.position.multiplyScalar(scale);
  object.add(inner);
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const centre = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  object.position.set(-centre.x, -box.min.y, -centre.z);
  object.updateMatrixWorld(true);
  return { object, size, radius: Math.max(0.5, size.length() / 2), interior: size.y < 6 };
}

/** Whether this browser can draw 3D at all. */
export function canDraw3D(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
