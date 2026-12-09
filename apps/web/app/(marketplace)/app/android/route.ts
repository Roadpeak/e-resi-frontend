import { NextResponse } from 'next/server';
import { fetchAndroidRelease } from '../../../../lib/api/app-release';

/** e-resi.com/app/android: a link that always downloads the newest Android build. */
export async function GET(req: Request) {
  const r = await fetchAndroidRelease();
  return NextResponse.redirect(r?.url ?? new URL('/app', req.url), 302);
}
