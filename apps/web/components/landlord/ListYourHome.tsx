'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Camera, Film, Inbox, KeyRound, ShieldCheck, Signpost } from 'lucide-react';
import { ExploreShell } from '../social/ExploreShell';
import { GoogleButton } from '../auth/GoogleButton';
import { landlordApi } from '../../lib/api/landlord';
import { useAuthStore } from '../../lib/stores/auth.store';

const STEPS = [
  { icon: KeyRound, title: 'Sign in with Google', body: 'One tap, then add your phone number so tenants can reach you.' },
  { icon: Camera, title: 'Add your home', body: 'A unit in a building or a standalone house: rent, bedrooms and a few photos.' },
  { icon: Signpost, title: 'Go live', body: 'It shows on e-resi’s rentals with a Landlord listing tag, and tenants call or WhatsApp you.' },
];
const PERKS = [
  { icon: Inbox, title: 'Every lead in one place', body: 'See who opened your number or asked about your home, with their contacts.' },
  { icon: Film, title: 'Free reels', body: 'Post short videos of your home to the reels feed, where tenants browse.' },
  { icon: ShieldCheck, title: 'Your address stays private', body: 'Show only the area until a tenant gets in touch.' },
];

/** Where a home owner starts: what it takes, what it costs, and Google sign-in. */
export function ListYourHome() {
  const user = useAuthStore((s) => s.user);
  const { data: fee } = useQuery({ queryKey: ['landlord-fee-public'], queryFn: landlordApi.fee });
  const pro = user && (user.role === 'AGENT' || user.role === 'DEVELOPER');
  return (
    <ExploreShell section="rent">
      <div className="mx-auto max-w-[1100px] pb-12 pt-6 lg:pt-12">
        <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-14">
          <div>
            <p className="text-[13.5px] font-bold uppercase tracking-[0.12em] text-[var(--s-muted)]">For landlords</p>
            <h1 className="mt-2 text-[34px] font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-[46px]">Let your home straight to tenants</h1>
            <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-[var(--s-muted)]">Own a unit in a building or a house? List it on e-resi in about five minutes. Tenants see it with your photos and call you directly. No agent needed.</p>
            <p className="mt-4 text-[15px] font-semibold">
              {fee ? (fee.due > 0 ? `One-time listing fee: ${fee.currency} ${fee.due.toLocaleString()}. No monthly charges.` : 'Listing is free right now.') : ' '}
            </p>
          </div>
          <div className="rounded-[28px] border border-[var(--s-hair)] bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,0.08)] sm:p-8">
            <h2 className="text-[20px] font-extrabold">Start your listing</h2>
            {pro ? (
              <p className="mt-2 text-[15px] text-[var(--s-muted)]">You’re signed in as an {user!.role === 'AGENT' ? 'agent' : 'developer'}. List rentals from your dashboard instead.</p>
            ) : user ? (
              <>
                <p className="mt-2 text-[15px] text-[var(--s-muted)]">You’re signed in as {user.firstName}.</p>
                <Link href="/account/listings/new" className="mt-5 flex h-12 items-center justify-center rounded-full bg-[var(--s-red)] text-[15.5px] font-bold text-white hover:bg-[var(--s-red-hover)]">List my home</Link>
              </>
            ) : (
              <>
                <p className="mt-2 text-[15px] text-[var(--s-muted)]">Sign in to add your home. New here? This creates your landlord account.</p>
                <GoogleButton role="LANDLORD" next="/account/listings/new" className="mt-5 !rounded-full !py-3.5 !text-[15.5px] !font-semibold" />
                <p className="mt-4 text-center text-[13.5px] text-[var(--s-muted)]">Already have an e-resi account? <Link href="/login?redirect=/account/listings/new" className="font-semibold text-black underline">Log in</Link></p>
              </>
            )}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-[22px] font-extrabold">How it works</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-3xl bg-[var(--s-tile,#f8f8f8)] p-5">
                <span className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-[14px] font-bold text-white">{i + 1}</span><s.icon size={20} /></span>
                <h3 className="mt-3 text-[16.5px] font-bold">{s.title}</h3>
                <p className="mt-1 text-[14.5px] text-[var(--s-muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {PERKS.map((p) => (
            <div key={p.title} className="rounded-3xl border border-[var(--s-hair)] p-5">
              <p.icon size={22} />
              <h3 className="mt-3 text-[16px] font-bold">{p.title}</h3>
              <p className="mt-1 text-[14.5px] text-[var(--s-muted)]">{p.body}</p>
            </div>
          ))}
        </section>
      </div>
    </ExploreShell>
  );
}
