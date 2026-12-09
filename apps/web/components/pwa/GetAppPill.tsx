'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { fetchAndroidRelease } from '../../lib/api/app-release';

/**
 * "Get app" in the top bar, for Android phones only, once a build is
 * published. Never inside the app itself, nor on an installed home-screen copy.
 */
export function GetAppPill() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const ua = navigator.userAgent;
    if (!/android/i.test(ua) || document.documentElement.classList.contains('in-app')) return;
    if (window.matchMedia('(display-mode: standalone)').matches) return;
    let live = true;
    void fetchAndroidRelease().then((r) => { if (live && r) setShow(true); });
    return () => { live = false; };
  }, []);
  if (!show) return null;
  return (
    <Link href="/app" className="app-chrome flex h-9 shrink-0 items-center gap-1 rounded-full bg-black px-3 text-[13.5px] font-bold text-white">
      <Download size={15} strokeWidth={2.6} aria-hidden /> Get app
    </Link>
  );
}
