'use client';

import Link from 'next/link';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { commsApi } from '../../../lib/api/comms';
import { Logo } from '../../../components/brand/Logo';

/** From the link at the bottom of an e-resi email. One press, no account needed. */
function Unsubscribe() {
  const p = useSearchParams();
  const r = p.get('r') ?? '';
  const s = p.get('s') ?? '';
  const [done, setDone] = useState<string | null>(null);
  const go = useMutation({ mutationFn: () => commsApi.unsubscribe(r, s), onSuccess: (x) => setDone(x.email) });
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5] px-4 [font-family:var(--font-tiktok),Arial,sans-serif]">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 text-center">
        <div className="flex justify-center"><Logo markSize={30} textClassName="text-black text-[1.35rem]" /></div>
        {!r || !s ? (
          <><h1 className="mt-6 text-[22px] font-bold text-black">This link is incomplete</h1><p className="mt-2 text-[15px] text-[#5c5d63]">Use the unsubscribe link at the bottom of the email you got.</p></>
        ) : done ? (
          <><h1 className="mt-6 text-[22px] font-bold text-black">You’re unsubscribed</h1><p className="mt-2 text-[15px] text-[#5c5d63]"><b className="text-black">{done}</b> won’t get e-resi news or offers any more. We’ll still send messages about your account if you have one.</p></>
        ) : (
          <>
            <h1 className="mt-6 text-[22px] font-bold text-black">Stop e-resi emails?</h1>
            <p className="mt-2 text-[15px] text-[#5c5d63]">You won’t get our news, offers or invitations any more.</p>
            {go.isError && <p className="mt-3 rounded-xl bg-[#ffe1e6] px-3 py-2 text-[14px] font-semibold text-[#b3123a]">{(go.error as Error).message}</p>}
            <button type="button" onClick={() => go.mutate()} disabled={go.isPending} className="mt-6 h-12 w-full cursor-pointer rounded-full bg-black text-[16px] font-bold text-white disabled:opacity-50">{go.isPending ? 'One moment…' : 'Unsubscribe'}</button>
          </>
        )}
        <Link href="/" className="mt-4 inline-block text-[14px] font-semibold text-black underline underline-offset-4">Go to e-resi</Link>
      </div>
    </div>
  );
}

export default function UnsubscribePage() { return <Suspense><Unsubscribe /></Suspense>; }
