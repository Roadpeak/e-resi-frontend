import { fetchAndroidRelease } from '../../../../lib/api/app-release';

/** e-resi.com/app/android: a link that always downloads the newest Android build. */
export async function GET() {
  const r = await fetchAndroidRelease();
  // Relative when there is no build yet: behind the proxy the request's own URL is the container's.
  return new Response(null, { status: 302, headers: { Location: r?.url ?? '/app', 'Cache-Control': 'no-store' } });
}
