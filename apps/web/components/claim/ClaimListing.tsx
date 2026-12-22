'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../lib/api/client';
import { claimsApi, type ClaimView } from '../../lib/api/managed-listings';
import { useAuthStore } from '../../lib/stores/auth.store';
import { Logo } from '../brand/Logo';
import { ClaimExperience } from './ClaimExperience';

/**
 * Where the owner of a listing e-resi runs for them lands from our emails.
 * Loading, used-link and stop-emails states live here; the page itself
 * (opening, sections, Advisor) is ClaimExperience, with the form below.
 */

const field = 'w-full rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-[16px] text-[#202124] outline-none placeholder:text-[#80868b] focus:border-[#1a73e8] focus:ring-2 focus:ring-[#1a73e8]/20';
const label = 'mb-1.5 block text-[14px] font-medium text-[#3c4043]';
const solid = 'inline-flex w-full items-center justify-center rounded-full bg-[#1a73e8] px-6 py-3 text-[16px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-50';

export function ClaimListing({ code, stop }: { code: string; stop: boolean }) {
  const { data: v, error, isLoading, refetch } = useQuery({
    queryKey: ['claim', code],
    queryFn: () => claimsApi.open(code),
    // Each fetch counts as an open.
    retry: false, staleTime: Infinity, refetchOnWindowFocus: false, refetchOnReconnect: false,
  });

  if (isLoading) return <Shell><p className="py-24 text-center text-[15px] text-[#5f6368]">Loading your property…</p></Shell>;
  if (!v) {
    const gone = error instanceof ApiError && error.status === 404;
    return (
      <Shell>
        <Message title={gone ? 'This link no longer works' : 'We could not load this page'}
          body={gone ? 'It may have been replaced. Use the link in our latest email, or contact us and we will send you a new one.' : 'Check your connection and try again.'}>
          {gone
            ? <Link href="/" className={`${solid} sm:w-auto`}>Go to e-resi</Link>
            : <button type="button" onClick={() => refetch()} className={`${solid} sm:w-auto`}>Try again</button>}
        </Message>
      </Shell>
    );
  }
  if (v.claimed) {
    return (
      <Shell>
        <Message title={`${v.name} has already been taken over`} body="It is managed from an e-resi account now. If that is yours, sign in to see it.">
          <Link href="/login" className={`${solid} sm:w-auto`}>Sign in</Link>
        </Message>
      </Shell>
    );
  }
  if (stop) return <Shell><StopEmails code={code} v={v} /></Shell>;

  return <ClaimExperience code={code} v={v} form={<TakeOver code={code} v={v} />} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white font-google text-[#202124]">
      <header className="flex h-16 items-center border-b border-[#f1f3f4] px-5 sm:px-8">
        <Link href="/" aria-label="e-resi home"><Logo markSize={26} textClassName="text-gray-900 text-[1.2rem]" /></Link>
      </header>
      <main className="px-5 py-8 sm:px-8 lg:py-12">{children}</main>
    </div>
  );
}

function Message({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-[26px] font-normal leading-tight">{title}</h1>
      <p className="mb-6 mt-2 text-[16px] text-[#5f6368]">{body}</p>
      {children}
    </div>
  );
}

function FeeNote({ v }: { v: ClaimView }) {
  if (!v.fee) return <p className="text-[14px] text-[#5f6368]">There is no listing fee to take it over.</p>;
  const price = `${v.fee.currency} ${v.fee.amount.toLocaleString()}${v.fee.plan === 'ONE_TIME' ? ' once' : ' a month'}, plus any tax`;
  return (
    <p className="text-[14px] leading-relaxed text-[#5f6368]">
      Signing up is free. Once the listing is in your account its standard listing fee applies: {price}.
      {v.live && ` It stays live while you pay, for up to ${v.fee.graceDays} days.`}
    </p>
  );
}

function TakeOver({ code, v }: { code: string; v: ClaimView }) {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, isAuthenticated, setUser, logout } = useAuthStore();
  const [first = '', ...rest] = (v.owner?.contactName ?? '').trim().split(/\s+/);
  const [form, setForm] = useState({
    firstName: first, lastName: rest.join(' '), name: v.owner?.ownerName ?? '',
    email: v.owner?.email ?? '', phone: (v.owner?.phone ?? '').replace(/[^\d+]/g, ''), password: '', agree: false,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [exists, setExists] = useState(false);
  const loginHref = `/login?redirect=${encodeURIComponent(`/claim/${code}`)}`;

  async function run(work: () => Promise<{ next: string }>) {
    setErr(''); setExists(false); setBusy(true);
    try {
      const { next } = await work();
      qc.removeQueries({ queryKey: ['claim', code] });
      router.replace(next);
    } catch (e) {
      setExists(e instanceof ApiError && e.status === 409 && /email/i.test(e.message));
      setErr(e instanceof ApiError ? e.message : 'That did not go through. Please try again.');
      setBusy(false);
    }
  }

  const box = 'h-fit rounded-3xl border border-[#dadce0] p-6 sm:p-7';
  const error = err && (
    <p role="alert" className="rounded-xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">
      {err} {exists && <Link href={loginHref} className="font-medium underline">Sign in</Link>}
    </p>
  );

  if (isAuthenticated && user) {
    // Agencies and agents take it into an agent account; developers and landlords into a developer one.
    const wanted = v.account === 'AGENT' ? 'AGENT' : 'DEVELOPER';
    const kindWord = wanted === 'AGENT' ? 'an agent or agency' : 'a developer';
    const developer = user.role === wanted && !user.isStaff;
    return (
      <section className={box}>
        <h2 className="text-[22px] font-normal">{developer ? 'Add it to your account' : `Use ${kindWord} account`}</h2>
        <p className="mb-5 mt-1 text-[15px] text-[#5f6368]">
          {developer
            ? `You are signed in as ${user.email}. The listing moves there with its enquiries and numbers.`
            : `You are signed in as ${user.email}, which cannot manage listings like this one. Sign out to create ${kindWord} account here.`}
        </p>
        <div className="space-y-4">
          {developer && <FeeNote v={v} />}
          {error}
          {developer
            ? <button type="button" className={solid} disabled={busy} onClick={() => run(() => claimsApi.accept(code))}>{busy ? 'Adding…' : 'Take over this listing'}</button>
            : <button type="button" className={solid} onClick={() => void logout()}>Sign out and continue</button>}
          {developer && <button type="button" onClick={() => void logout()} className="w-full text-[14px] font-medium text-[#1a73e8]">Use another account</button>}
        </div>
      </section>
    );
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.agree) { setErr('Please accept the terms to continue.'); return; }
    void run(async () => {
      const r = await claimsApi.signup(code, {
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(), password: form.password,
        name: form.name.trim() || undefined, phone: form.phone.replace(/[^\d+]/g, '') || undefined,
      });
      setUser(r.user, r.accessToken);
      return r;
    });
  }

  return (
    <form onSubmit={submit} className={box}>
      <h2 className="text-[22px] font-normal">Create your account</h2>
      <p className="mb-5 mt-1 text-[15px] text-[#5f6368]">
        Already on e-resi? <Link href={loginHref} className="font-medium text-[#1a73e8]">Sign in</Link> and it moves to that account.
      </p>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className={label} htmlFor="c-first">First name</label><input id="c-first" required minLength={2} maxLength={50} autoComplete="given-name" value={form.firstName} onChange={set('firstName')} className={field} /></div>
          <div><label className={label} htmlFor="c-last">Last name</label><input id="c-last" required minLength={2} maxLength={50} autoComplete="family-name" value={form.lastName} onChange={set('lastName')} className={field} /></div>
        </div>
        <div><label className={label} htmlFor="c-name">{v.type === 'RENT' ? 'Name shown to tenants' : 'Company name'}</label><input id="c-name" required minLength={2} maxLength={120} autoComplete="organization" value={form.name} onChange={set('name')} className={field} /></div>
        <div><label className={label} htmlFor="c-email">Email</label><input id="c-email" required type="email" autoComplete="email" value={form.email} onChange={set('email')} className={field} /></div>
        <div><label className={label} htmlFor="c-phone">Phone</label><input id="c-phone" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} className={field} placeholder="+254712345678" /></div>
        <div><label className={label} htmlFor="c-pass">Password</label><input id="c-pass" required type="password" minLength={8} maxLength={72} autoComplete="new-password" value={form.password} onChange={set('password')} className={field} placeholder="At least 8 characters" /></div>
        <label className="flex cursor-pointer items-start gap-3 text-[14px] text-[#3c4043]">
          <input type="checkbox" checked={form.agree} onChange={(e) => setForm((f) => ({ ...f, agree: e.target.checked }))} className="mt-0.5 h-4 w-4 accent-[#1a73e8]" />
          <span>I own or represent this property and accept the <Link href="/terms" target="_blank" className="text-[#1a73e8]">terms</Link> and <Link href="/privacy" target="_blank" className="text-[#1a73e8]">privacy policy</Link>.</span>
        </label>
        <FeeNote v={v} />
        {error}
        <button type="submit" className={solid} disabled={busy}>{busy ? 'Setting up your account…' : 'Sign up and manage it'}</button>
      </div>
    </form>
  );
}

function StopEmails({ code, v }: { code: string; v: ClaimView }) {
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'failed'>(v.unsubscribed ? 'done' : 'ask');
  if (state === 'done') {
    return (
      <Message title="You will not get more of these emails" body={`${v.name} stays listed. You can still take it over whenever you like.`}>
        <a href={`/claim/${code}`} className={`${solid} sm:w-auto`}>Manage it myself</a>
      </Message>
    );
  }
  return (
    <Message title="Stop these emails?" body={`We will stop writing to you about ${v.name} and any other property we listed for you.`}>
      <button type="button" disabled={state === 'busy'} className={`${solid} sm:w-auto`} onClick={async () => {
        setState('busy');
        try { await claimsApi.unsubscribe(code); setState('done'); } catch { setState('failed'); }
      }}>{state === 'busy' ? 'Stopping…' : 'Stop emails'}</button>
      {state === 'failed' && <p role="alert" className="mt-4 text-[14px] text-[#c5221f]">That did not go through. Please try again.</p>}
    </Message>
  );
}
