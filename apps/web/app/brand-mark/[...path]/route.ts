import type { NextRequest } from 'next/server';
import sharp from 'sharp';

/**
 * A development's logo, lifted off its background.
 *
 * Logos are uploaded as a mark in the middle of a solid square. Shown as they
 * come, that square sits on the bar like a sticker and the mark inside it is too
 * small to read. This takes the square away, trims the space round the mark, and
 * makes sure what is left can be seen on the bar it is going on.
 *
 *   /brand-mark/{dark|light}/{cloud}/{version}/e-resi/logos/{id}.{ext}.png
 *
 * `dark` is for a dark bar. Made once, then kept by Cloudflare and the browser:
 * a new logo is a new address.
 */

const PATH = /^(dark|light)\/([a-z0-9_-]{3,40})\/(v\d{6,14})\/(e-resi\/(?:logos|properties|avatars)\/[a-zA-Z0-9_-]{8,60}\.(?:png|jpe?g|webp|avif|svg|gif))\.png$/;
const MAX = 480;

export async function GET(_req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const m = PATH.exec((await params).path.join('/'));
  if (!m) return new Response('Not found', { status: 404 });
  const [, tone, cloud, version, id] = m;
  try {
    const res = await fetch(`https://res.cloudinary.com/${cloud}/image/upload/${version}/${id}`, { cache: 'no-store', redirect: 'error' });
    if (!res.ok) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
    const png = await lift(Buffer.from(await res.arrayBuffer()), tone === 'dark');
    return new Response(new Uint8Array(png), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
  } catch {
    return new Response('Could not prepare the logo', { status: 502, headers: { 'cache-control': 'no-store' } });
  }
}

/** 0 at `from`, 1 at `to`, smooth between. Works in either direction. */
function step(v: number, from: number, to: number) { const t = Math.max(0, Math.min(1, (v - from) / (to - from))); return t * t * (3 - 2 * t); }

async function lift(input: Buffer, onDark: boolean): Promise<Buffer> {
  const { data: px, info } = await sharp(input).resize(MAX, MAX, { fit: 'inside', withoutEnlargement: true }).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const at = (x: number, y: number) => (y * w + x) * 4;

  // The background: what the edge of the picture is made of, if it is all one thing.
  const edge: number[] = [];
  for (let x = 0; x < w; x += 2) edge.push(at(x, 0), at(x, h - 1));
  for (let y = 0; y < h; y += 2) edge.push(at(0, y), at(w - 1, y));
  const clear = edge.filter((i) => px[i + 3]! < 20).length / edge.length;

  if (clear < 0.5) {
    const mid = (c: number) => edge.map((i) => px[i + c]!).sort((a, b) => a - b)[edge.length >> 1]!;
    const bg = [mid(0), mid(1), mid(2)] as const;
    const far = (i: number) => Math.hypot(px[i]! - bg[0], px[i + 1]! - bg[1], px[i + 2]! - bg[2]);
    const odd = edge.filter((i) => far(i) > 36).length / edge.length;
    const dist = new Float32Array(w * h);
    for (let n = 0; n < dist.length; n += 1) dist[n] = far(n * 4);
    const solid = Math.max(70, [...dist].filter((d) => d > 40).sort((a, b) => a - b)[Math.floor(dist.filter((d) => d > 40).length * 0.5)]! * 0.8 || 70);
    const soft = dist.filter((d) => d > 14 && d < solid * 0.6).length / dist.length;
    // A photograph, or a mark that runs to the edge, has no background to take
    // away. It is kept whole with its corners rounded.
    if (odd > 0.12 || soft > 0.2) {
      const r = Math.round(Math.min(w, h) * 0.2);
      const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}" fill="#fff"/></svg>`);
      return sharp(px, { raw: { width: w, height: h, channels: 4 } }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    }
    for (let n = 0; n < dist.length; n += 1) {
      const i = n * 4;
      let a = Math.min(1, dist[n]! / solid);
      if (a < 0.09) a = 0;
      // The edges of the mark are mixed with the background: take that out of
      // their colour too, or every letter keeps a faint outline of the old square.
      if (a > 0) for (let c = 0; c < 3; c += 1) px[i + c] = Math.max(0, Math.min(255, (px[i + c]! - (1 - a) * bg[c]!) / a));
      px[i + 3] = Math.round(a * px[i + 3]!);
    }
  }

  // Black lettering on a black bar is no logo at all. Greys turn over; colours
  // keep their hue and are only made as light, or as dark, as they need to be.
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const [r, g, b] = [px[i]! / 255, px[i + 1]! / 255, px[i + 2]! / 255];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    // How much of a colour it is, and how much of a change it needs: both by
    // degrees, or the edges of letters come out speckled.
    const hue = step(max - min, 0.06, 0.2);
    const turned = 1 - light * 0.6;
    if (onDark) {
      const grey = step(light, 0.5, 0.36);
      const tint = step(light, 0.27, 0.15);
      const k = Math.max(0, (0.6 - light) / (1 - light)) * tint;
      for (const [c, v] of [r, g, b].entries()) px[i + c] = Math.round(((v + (1 - v) * k) * hue + (v * (1 - grey) + turned * grey) * (1 - hue)) * 255);
    } else {
      const grey = step(light, 0.5, 0.64);
      const tint = step(light, 0.5, 0.64);
      const k = 1 - (1 - 0.46 / Math.max(light, 0.46)) * tint;
      for (const [c, v] of [r, g, b].entries()) px[i + c] = Math.round((v * k * hue + (v * (1 - grey) + (1 - light) * grey) * (1 - hue)) * 255);
    }
  }

  // Trim to the mark itself.
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) if (px[at(x, y) + 3]! > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const img = sharp(px, { raw: { width: w, height: h, channels: 4 } });
  return (x1 < x0 ? img : img.extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })).png().toBuffer();
}
