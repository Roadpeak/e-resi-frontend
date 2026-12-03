import type { NextRequest } from 'next/server';

/**
 * Tour files, served from the site's own address.
 *
 * They are stored in one place in London. Sent straight from there, a visitor
 * in Nairobi was getting about 40 KB a second and the connection was often cut
 * off part way. From here they go out through Cloudflare, which keeps a copy
 * near the visitor after the first person opens one.
 *
 * Models are asked for as <name>.glb.bin: Cloudflare decides what to keep by
 * the ending of the address, and .bin is on its list while .glb is not.
 */

const ORIGIN = process.env.MEDIA_ORIGIN ?? 'https://e-resi-media.lon1.digitaloceanspaces.com';

/** Only names our own uploads make, and only kinds a browser will never run as a page. */
const ALLOWED = /^e-resi\/(?:tours|properties|rentals)\/[a-f0-9]{16,40}(?:(?:\.s)?\.web(?:-scroll)?(?:-720)?)?\.(glb|mp4|m4v|mov|webm|jpg|jpeg|png|webp)$/;

const TYPES: Record<string, string> = {
  // Not model/gltf-binary: a type Cloudflare leaves uncompressed keeps the byte
  // count honest, which is what lets a broken download carry on from where it was.
  glb: 'application/octet-stream',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
};

async function serve(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const key = (await params).path.join('/').replace(/\.glb\.bin$/, '.glb');
  const match = ALLOWED.exec(key);
  if (!match) return new Response('Not found', { status: 404 });

  const range = req.headers.get('range');
  let res: Response;
  try {
    res = await fetch(`${ORIGIN}/${key}`, {
      method: req.method, cache: 'no-store', signal: req.signal,
      headers: { ...(range && { range }), 'accept-encoding': 'identity' },
    });
  } catch {
    return new Response('Could not reach storage', { status: 502, headers: { 'cache-control': 'no-store' } });
  }
  if (res.status !== 200 && res.status !== 206 && res.status !== 416) {
    return new Response('Not found', { status: res.status === 404 || res.status === 403 ? 404 : 502, headers: { 'cache-control': 'no-store' } });
  }

  const headers = new Headers({
    'content-type': TYPES[match[1]!]!,
    'cache-control': res.status === 416 ? 'no-store' : 'public, max-age=31536000, immutable, no-transform',
    'accept-ranges': 'bytes',
    'x-content-type-options': 'nosniff',
  });
  for (const h of ['content-length', 'content-range', 'etag', 'last-modified']) {
    const v = res.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(req.method === 'HEAD' ? null : res.body, { status: res.status, headers });
}

export { serve as GET, serve as HEAD };
