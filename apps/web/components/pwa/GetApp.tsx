'use client';

import { useEffect, useState } from 'react';
import { Download, Share, ShieldCheck, SquarePlus } from 'lucide-react';
import type { AppRelease } from '../../lib/api/app-release';

type Device = 'android' | 'ios' | 'other';

const mb = (b: number) => `${Math.round(b / 1024 / 1024)} MB`;

/** Get the app: a download on Android, the home-screen steps on an iPhone, both on a computer. */
export function GetApp({ release }: { release: AppRelease | null }) {
  const [device, setDevice] = useState<Device>('other');
  useEffect(() => {
    const ua = navigator.userAgent;
    setDevice(/android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : 'other');
  }, []);

  const android = (
    <section className="rounded-[24px] bg-[#f6f6f7] p-5 sm:p-6">
      <p className="text-[13px] font-bold uppercase tracking-wide text-[#55575d]">Android</p>
      {release ? (
        <>
          <a href="/app/android" className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#fe2c55] text-[16px] font-bold text-white sm:w-auto sm:px-8">
            <Download size={19} /> Download the app
          </a>
          <p className="mt-2 text-[13.5px] text-[#55575d]">Version {release.version} · {mb(release.sizeBytes)}</p>
          <ol className="mt-5 space-y-2.5 text-[15px] leading-6 text-black">
            <li><b>1.</b> Tap <b>Download the app</b>, then open <b>e-resi.apk</b> when it finishes.</li>
            <li><b>2.</b> If your phone asks, allow installs from your browser: <b>Settings → Allow from this source</b>.</li>
            <li><b>3.</b> Tap <b>Install</b>. e-resi appears with your other apps.</li>
          </ol>
          <p className="mt-4 flex items-start gap-2 text-[13.5px] leading-5 text-[#55575d]">
            <ShieldCheck size={17} className="mt-0.5 shrink-0" /> Only download e-resi from e-resi.com. The app tells you when a new version is ready.
          </p>
        </>
      ) : (
        <p className="mt-2 text-[15px] text-[#55575d]">The Android app is almost ready. Check back soon.</p>
      )}
    </section>
  );

  const ios = (
    <section className="rounded-[24px] bg-[#f6f6f7] p-5 sm:p-6">
      <p className="text-[13px] font-bold uppercase tracking-wide text-[#55575d]">iPhone</p>
      <p className="mt-2 text-[15px] leading-6 text-black">The iPhone app is on its way to the App Store. Until then, put e-resi on your home screen. It opens full screen, like an app:</p>
      <ol className="mt-4 space-y-2.5 text-[15px] leading-6 text-black">
        <li className="flex items-center gap-1.5"><b>1.</b> Open e-resi.com in Safari and tap <Share size={17} className="text-[#0a84ff]" aria-label="Share" /></li>
        <li className="flex items-center gap-1.5"><b>2.</b> Choose <b>Add to Home Screen</b> <SquarePlus size={17} aria-hidden /></li>
      </ol>
    </section>
  );

  return (
    <div className="mx-auto max-w-[640px] py-8 sm:py-14">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={72} height={72} className="h-[72px] w-[72px] rounded-[20px]" />
      <h1 className="mt-5 text-[32px] font-extrabold leading-tight text-black sm:text-[40px]">Get the e-resi app</h1>
      <p className="mt-3 text-[17px] leading-7 text-[#55575d]">Homes for sale and rent, property reels and saved homes, in one tap. Agents and developers get their whole dashboard too.</p>
      <div className="mt-8 space-y-4">
        {device === 'ios' ? <>{ios}{android}</> : <>{android}{ios}</>}
      </div>
      {device === 'other' && <p className="mt-6 text-[14px] text-[#55575d]">On a computer? Open <b>e-resi.com/app</b> on your phone.</p>}
    </div>
  );
}
