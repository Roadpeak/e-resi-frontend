import { fetchAndroidRelease } from '../../../../lib/api/app-release';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
/** Link previews and crawlers open the link too; they are not downloads. */
const BOT = /bot|crawl|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|curl|wget|python|headless/i;

/** e-resi.com/app/android: a link that always downloads the newest Android build, and counts it. */
export async function GET(req: Request) {
  const r = await fetchAndroidRelease();
  if (r && !BOT.test(req.headers.get('user-agent') ?? '') && req.method === 'GET') {
    // Counted on the way out; a slow count never holds up the download.
    void fetch(`${API}/app-releases/android/downloads`, { method: 'POST', cache: 'no-store' }).catch(() => undefined);
  }
  // Relative when there is no build yet: behind the proxy the request's own URL is the container's.
  return new Response(null, { status: 302, headers: { Location: r?.url ?? '/app', 'Cache-Control': 'no-store' } });
}
