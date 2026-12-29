import { useAuthStore } from '../stores/auth.store';
import { apiClient } from './client';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export interface UploadedFile {
  url: string;
  key: string;
  sizeBytes: number;
}

/** Upload a file (multipart) to the media endpoint — returns its public URL. */
export type UploadFolder = 'properties' | 'rentals' | 'avatars' | 'logos' | 'documents' | 'tours' | 'reels' | 'apps';

/**
 * Upload the signed-in user's profile photo.
 * Separate from uploadFile(): /media/upload is developer-only, so tenants and
 * investors must go through the avatar-scoped endpoint.
 */
export async function uploadAvatar(file: File): Promise<UploadedFile> {
  const token = useAuthStore.getState().accessToken;
  const form = new FormData();
  form.append('file', file);

  const res = await fetch(`${BASE_URL}/media/avatar`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error ?? 'Upload failed');
  return (json?.data ?? json) as UploadedFile;
}

export interface UploadProgress {
  /** Bytes sent so far. */
  loaded: number;
  /** Total bytes, when the browser can determine it. */
  total: number;
  /** 0–100. Stays at 0 while the length is unknown. */
  percent: number;
}

export interface UploadOptions {
  /** Called as bytes go out — roughly every chunk, not on a timer. */
  onProgress?: (progress: UploadProgress) => void;
  /** Abort the upload; the promise rejects with "Upload cancelled". */
  signal?: AbortSignal;
}

interface PresignResponse {
  uploadUrl: string;
  key: string;
  fileUrl: string;
  fields: Record<string, string | number> | null;
  resourceType: 'image' | 'video' | 'raw';
  direct: boolean;
  /** Send the file to us in parts of this size. */
  partBytes?: number;
}

/**
 * Upload a file, reporting progress and returning its public URL.
 *
 * Goes straight to Cloudinary where possible: the API buffers an entire
 * upload in memory, so routing a multi-gigabyte video through it would
 * exhaust the container long before the file finished. Uploading direct also
 * means the bytes never consume our bandwidth twice.
 *
 * Falls back to the API when Cloudinary is unconfigured (local sandbox) or
 * when signing fails, so nothing breaks in development or if the presign
 * endpoint is unavailable.
 */
export async function uploadFile(
  file: File,
  folder: UploadFolder = 'properties',
  options: UploadOptions = {},
): Promise<UploadedFile> {
  // Sign-in lasts fifteen minutes: someone who spent longer writing would
  // otherwise be refused here and handed back a file with no address.
  await freshSignIn();
  let presigned = await presign(file, folder);
  if (presigned === 'signed-out' && await useAuthStore.getState().refreshToken()) presigned = await presign(file, folder);
  const signed = presigned === 'signed-out' ? null : presigned;
  const up = signed?.direct && signed.fields
    ? await uploadDirectToCloudinary(file, signed, options)
    : signed?.partBytes
      ? await uploadInParts(file, folder, signed.partBytes, options)
      : await uploadViaApi(file, folder, options);
  if (!up || typeof up.url !== 'string' || !/^https?:\/\//.test(up.url)) {
    throw new Error('The file was sent but no address came back for it. Please try again.');
  }
  return up;
}

/** Renew the sign-in if it has run out or is about to. */
async function freshSignIn() {
  const token = useAuthStore.getState().accessToken;
  if (!token) return;
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(part)) as { exp?: number };
    if (exp && exp * 1000 - Date.now() < 60_000) await useAuthStore.getState().refreshToken();
  } catch { /* Not a token we can read: carry on and let the server decide. */ }
}

const TRIES = 6;

/**
 * Send a large file in parts.
 *
 * One request over 100 MB is refused on the way to us, whatever the connection,
 * so films used to fail at the end of a long wait. In parts there is no such
 * limit, and a dropped connection costs one part, sent again by itself.
 */
export async function uploadInParts(file: File, folder: UploadFolder, partBytes: number, options: UploadOptions): Promise<UploadedFile> {
  const { signal, onProgress } = options;
  const started = await apiClient.post<{ ticket: string }>('/media/parts', { fileName: file.name, size: file.size, folder });
  const { ticket } = started;
  const count = Math.ceil(file.size / partBytes);
  const sent = new Array<number>(count).fill(0);
  const parts: { part: number; etag: string }[] = [];
  const report = () => {
    const loaded = Math.min(file.size, sent.reduce((a, b) => a + b, 0));
    onProgress?.({ loaded, total: file.size, percent: Math.floor((loaded / file.size) * 100) });
  };

  const send = async (i: number) => {
    for (let attempt = 0; ; attempt += 1) {
      if (signal?.aborted) throw new Error('Upload cancelled');
      try {
        parts.push(await sendPart(file.slice(i * partBytes, (i + 1) * partBytes), ticket, i + 1, signal, (n) => { sent[i] = n; report(); }));
        sent[i] = Math.min(partBytes, file.size - i * partBytes);
        report();
        return;
      } catch (err) {
        sent[i] = 0;
        if (signal?.aborted) throw new Error('Upload cancelled');
        const status = (err as { status?: number }).status ?? 0;
        // Sign-in lasts fifteen minutes and a film can take longer: renew it and carry on.
        if (status === 401) await useAuthStore.getState().refreshToken();
        else if (status >= 400 && status < 500 && status !== 408 && status !== 429) throw err;
        if (attempt >= TRIES - 1) throw new Error('The connection kept dropping. Please try again.');
        await new Promise((r) => setTimeout(r, Math.min(15_000, 800 * 2 ** attempt)));
      }
    }
  };

  try {
    // Two at a time keeps a long, slow line full without crowding out everything else on it.
    let next = 0;
    await Promise.all([0, 1].map(async () => { while (next < count) { const i = next; next += 1; await send(i); } }));
    return await apiClient.post<UploadedFile>('/media/parts/finish', { ticket, parts });
  } catch (err) {
    void apiClient.post('/media/parts/abort', { ticket }).catch(() => undefined);
    throw err;
  }
}

function sendPart(body: Blob, ticket: string, part: number, signal: AbortSignal | undefined, onSent: (bytes: number) => void): Promise<{ part: number; etag: string }> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('ticket', ticket);
    form.append('part', String(part));
    form.append('file', body, 'part');
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}/media/parts/put`);
    const token = useAuthStore.getState().accessToken;
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    const fail = (message: string, status = 0) => reject(Object.assign(new Error(message), { status }));
    // No bytes moving for a minute: the line is dead even though nothing said so.
    let idle = setTimeout(() => xhr.abort(), 60_000);
    const alive = () => { clearTimeout(idle); idle = setTimeout(() => xhr.abort(), 60_000); };
    const stop = () => xhr.abort();
    signal?.addEventListener('abort', stop, { once: true });
    xhr.upload.onprogress = (e) => { alive(); onSent(Math.min(body.size, e.loaded)); };
    xhr.onloadend = () => { clearTimeout(idle); signal?.removeEventListener('abort', stop); };
    xhr.onload = () => {
      let json: { data?: { part: number; etag: string }; error?: string } | null = null;
      try { json = JSON.parse(xhr.responseText); } catch { /* Not ours: handled below. */ }
      if (xhr.status < 300 && json?.data) resolve(json.data);
      else fail(json?.error ?? `Upload failed (${xhr.status})`, xhr.status);
    };
    xhr.onerror = () => fail('Upload failed');
    xhr.onabort = () => fail('Upload stopped');
    xhr.send(form);
  });
}

/** Ask the API to sign a direct upload. Returns null on any failure, 'signed-out' on 401. */
async function presign(file: File, folder: UploadFolder): Promise<PresignResponse | 'signed-out' | null> {
  const token = useAuthStore.getState().accessToken;
  try {
    const res = await fetch(`${BASE_URL}/media/presign`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        fileName: file.name,
        // Browsers occasionally report an empty type; the API validates
        // against an allowlist, so send something it will recognise.
        mimeType: file.type || 'application/octet-stream',
        folder,
      }),
    });
    if (res.status === 401) return 'signed-out';
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? json) as PresignResponse;
  } catch {
    // A failed presign is not fatal — the API path still works.
    return null;
  }
}

/**
 * Cloudinary refuses a single-request upload above 100MB by closing the
 * connection, which surfaces in the browser as a CORS error rather than
 * anything descriptive. Anything near that goes up in chunks instead.
 */
const CHUNK_THRESHOLD = 90 * 1024 * 1024;
const CHUNK_SIZE = 20 * 1024 * 1024;

interface CloudinaryResponse {
  secure_url?: string;
  public_id?: string;
  bytes?: number;
  error?: { message?: string };
}

/**
 * POST straight to Cloudinary with the signed fields.
 *
 * Cloudinary stores the file itself, so the bytes never occupy our server —
 * this is the path that makes multi-gigabyte uploads possible at all.
 */
async function uploadDirectToCloudinary(
  file: File,
  presigned: PresignResponse,
  options: UploadOptions,
): Promise<UploadedFile> {
  const result = file.size > CHUNK_THRESHOLD
    ? await sendChunked(file, presigned, options)
    : await sendWhole(file, presigned, options);

  // Cloudinary stored it under the name we signed, so its address is known even
  // when the browser hands back an empty reply (seen on some phones).
  const fallback = presigned.fileUrl
    ? `${presigned.fileUrl}${presigned.resourceType === 'video' ? '.mp4' : presigned.resourceType === 'image' ? '.jpg' : ''}`
    : '';
  return {
    url: result.secure_url || fallback,
    key: `${presigned.resourceType}:${result.public_id ?? presigned.key}`,
    sizeBytes: result.bytes ?? file.size,
  };
}

/** One request — the common case for photos and short clips. */
function sendWhole(
  file: File,
  presigned: PresignResponse,
  options: UploadOptions,
): Promise<CloudinaryResponse> {
  const form = new FormData();
  for (const [k, v] of Object.entries(presigned.fields!)) form.append(k, String(v));
  form.append('file', file);
  return sendToCloudinary(presigned.uploadUrl, form, options);
}

/**
 * Send the file in slices.
 *
 * Every chunk carries the same X-Unique-Upload-Id so Cloudinary reassembles
 * them into one asset, and a Content-Range naming its byte span. Only the
 * final chunk returns the stored asset — the earlier ones answer 200 with a
 * "pending" body, so treating any 200 as success would hand back a URL for a
 * file that is not finished.
 *
 * Chunks go sequentially rather than in parallel: Cloudinary assembles by
 * range, and a failed chunk mid-flight would otherwise leave a partial asset
 * with no way to tell which piece is missing.
 */
async function sendChunked(
  file: File,
  presigned: PresignResponse,
  options: UploadOptions,
): Promise<CloudinaryResponse> {
  const uploadId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const total = file.size;
  const chunks = Math.ceil(total / CHUNK_SIZE);
  let last: CloudinaryResponse = {};

  for (let i = 0; i < chunks; i++) {
    if (options.signal?.aborted) throw new Error('Upload cancelled');

    const start = i * CHUNK_SIZE;
    const end = Math.min(start + CHUNK_SIZE, total);
    const slice = file.slice(start, end);

    const form = new FormData();
    for (const [k, v] of Object.entries(presigned.fields!)) form.append(k, String(v));
    // The filename matters: Cloudinary derives the asset's format from it, and
    // a slice would otherwise arrive as "blob" with no extension.
    form.append('file', slice, file.name);

    last = await sendToCloudinary(presigned.uploadUrl, form, {
      ...options,
      // Progress is reported against the whole file, not the current chunk,
      // so the bar advances once from 0 to 100 rather than resetting per slice.
      onProgress: options.onProgress
        ? (p) => options.onProgress!({
            loaded: start + p.loaded,
            total,
            percent: Math.round(((start + p.loaded) / total) * 100),
          })
        : undefined,
    }, {
      'X-Unique-Upload-Id': uploadId,
      'Content-Range': `bytes ${start}-${end - 1}/${total}`,
    });
  }

  if (!last.secure_url) {
    throw new Error('Upload finished but Cloudinary returned no file URL');
  }
  return last;
}

/** One request to Cloudinary, with progress, cancellation and error handling. */
function sendToCloudinary(
  url: string,
  form: FormData,
  options: UploadOptions,
  headers: Record<string, string> = {},
): Promise<CloudinaryResponse> {
  return new Promise<CloudinaryResponse>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    // Deliberately no Authorization header: this request goes to Cloudinary,
    // and sending our bearer token to a third party would leak it.
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);

    attachProgress(xhr, options);

    xhr.addEventListener('load', () => {
      let json: CloudinaryResponse | null = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(json ?? {});
      } else {
        reject(new Error(json?.error?.message ?? `Upload failed (${xhr.status})`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Upload failed — check your connection')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));
    xhr.addEventListener('timeout', () => reject(new Error('Upload timed out')));

    xhr.send(form);
  });
}

/** Shared progress/abort wiring for both upload paths. */
function attachProgress(xhr: XMLHttpRequest, options: UploadOptions) {
  if (options.onProgress) {
    xhr.upload.addEventListener('progress', (e) => {
      options.onProgress!({
        loaded: e.loaded,
        // lengthComputable is false for bodies the browser cannot size;
        // reporting a percentage from a guessed total would be worse than
        // reporting none.
        total: e.lengthComputable ? e.total : 0,
        percent: e.lengthComputable ? Math.round((e.loaded / e.total) * 100) : 0,
      });
    });
  }
  if (options.signal) {
    if (options.signal.aborted) {
      xhr.abort();
      return;
    }
    options.signal.addEventListener('abort', () => xhr.abort(), { once: true });
  }
}

/**
 * Upload through our own API. Used in the local sandbox, and as the fallback
 * when a direct upload cannot be signed.
 *
 * Uses XMLHttpRequest rather than fetch: fetch exposes no upload-progress
 * event, and streaming request bodies are not supported widely enough to rely
 * on. A spinner with no numbers is indistinguishable from a hung upload —
 * people give up or retry, which makes it worse.
 */
function uploadViaApi(
  file: File,
  folder: UploadFolder,
  options: UploadOptions,
): Promise<UploadedFile> {
  const token = useAuthStore.getState().accessToken;

  return new Promise<UploadedFile>((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('folder', folder);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}/media/upload`);
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    attachProgress(xhr, options);

    xhr.addEventListener('load', () => {
      let json: { data?: UploadedFile; error?: string } | null = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve((json?.data ?? json) as UploadedFile);
      } else {
        reject(new Error(json?.error ?? `Upload failed (${xhr.status})`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Upload failed — check your connection')));
    xhr.addEventListener('abort', () => reject(new Error('Upload cancelled')));
    // A large video over a weak connection can legitimately take a long time,
    // so the transfer itself is not timed out here; the user can cancel.
    xhr.addEventListener('timeout', () => reject(new Error('Upload timed out')));

    xhr.send(form);
  });
}
