'use client';

import { useState } from 'react';
import Link from 'next/link';
import { invitesApi } from '../../lib/api/invites';
import { Logo } from '../brand/Logo';

const solid = 'inline-flex h-12 w-full items-center justify-center rounded-full bg-[#1a73e8] px-6 text-[15px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-60 sm:w-auto';

/**
 * The link at the bottom of an invitation email. Asks first (mail scanners
 * open links on their own), and doesn't count as opening the invitation.
 */
export function InviteStop({ code }: { code: string }) {
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'failed'>('ask');
  return (
    <div className="min-h-screen bg-white font-google text-[#202124]">
      <header className="flex h-16 items-center border-b border-[#f1f3f4] px-5 sm:px-8">
        <Link href="/" aria-label="e-resi home"><Logo markSize={26} textClassName="text-gray-900 text-[1.2rem]" /></Link>
      </header>
      <main className="mx-auto max-w-md px-5 py-24 text-center">
        {state === 'done' ? (
          <>
            <h1 className="text-[26px] font-normal leading-tight">You won’t get more of these emails</h1>
            <p className="mb-6 mt-2 text-[16px] text-[#5f6368]">Your invitation still works if you change your mind.</p>
            <a href={`/invite/${code}`} className={solid}>Open my invitation</a>
          </>
        ) : (
          <>
            <h1 className="text-[26px] font-normal leading-tight">Stop these emails?</h1>
            <p className="mb-6 mt-2 text-[16px] text-[#5f6368]">We’ll stop emailing this address about joining e-resi.</p>
            <button type="button" disabled={state === 'busy'} className={solid} onClick={async () => {
              setState('busy');
              try { await invitesApi.stop(code); setState('done'); } catch { setState('failed'); }
            }}>{state === 'busy' ? 'Stopping…' : 'Stop emails'}</button>
            {state === 'failed' && <p role="alert" className="mt-4 text-[14px] text-[#c5221f]">That didn’t go through. Please try again.</p>}
          </>
        )}
      </main>
    </div>
  );
}
