'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check, Code2, Loader2, Megaphone, Wallet } from 'lucide-react';
import { ExploreShell } from '../social/ExploreShell';
import { GoogleButton } from '../auth/GoogleButton';
import { VerificationCodePanel } from '../auth/VerificationCodePanel';
import { authApi } from '../../lib/api/auth';
import { ApiError } from '../../lib/api/client';
import { exchangePartner, type Partner } from '../../lib/api/exchange';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { errorOf, input, label } from '../exchange/ui';

type Kind = 'PORTAL' | 'AGENCY' | 'MARKETER' | 'AGENT';
type Step = 'business' | 'account' | 'verify' | 'done';
interface Business { kind: Kind; name: string; website: string; phone: string; description: string }

const KINDS: { id: Kind; title: string; body: string }[] = [
  { id: 'PORTAL', title: 'Property portal', body: 'A listing site or app' },
  { id: 'AGENCY', title: 'Agency', body: 'A team that sells homes' },
  { id: 'MARKETER', title: 'Marketer', body: 'You bring in buyer leads' },
  { id: 'AGENT', title: 'Independent agent', body: 'You sell on your own' },
];
const HERE = '/for-property-platforms/apply';
const DRAFT = 'eresi-partner-application';
const BLANK: Business = { kind: 'PORTAL', name: '', website: '', phone: '', description: '' };

const primary = 'inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-black px-6 text-[15.5px] font-bold text-white hover:bg-black/85 disabled:cursor-default disabled:opacity-40';
const field = cn(input, 'h-12');

/** The answers survive the trip to Google and back, or a closed tab. */
function readDraft(): Business | null {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT) ?? 'null') as Partial<Business> | null;
    return d && typeof d === 'object' ? { ...BLANK, ...d } : null;
  } catch { return null; }
}
const saveDraft = (b: Business) => { try { localStorage.setItem(DRAFT, JSON.stringify(b)); } catch { /* private browsing */ } };
const clearDraft = () => { try { localStorage.removeItem(DRAFT); } catch { /* private browsing */ } };

/** What still needs fixing before the business details can be sent, in plain words. */
function problem(b: Business): string | null {
  if (b.name.trim().length < 2) return 'Enter your business name.';
  if (b.kind === 'PORTAL' && !b.website.trim()) return 'Enter the address of your site or app.';
  if (b.website.trim() && !/^(https?:\/\/)?[^\s/]+\.[^\s]{2,}$/i.test(b.website.trim())) return 'That website address doesn’t look right.';
  if (b.phone.replace(/\D/g, '').length < 9) return 'Enter a phone number we can reach you on.';
  if (b.description.trim().length < 10) return 'Tell us briefly how you find buyers.';
  return null;
}
const withScheme = (w: string) => (!w.trim() ? undefined : /^https?:\/\//i.test(w.trim()) ? w.trim() : `https://${w.trim()}`);

/**
 * Applying to become an e-resi Exchange partner, open to everyone: the
 * business first, then an account in the same place, then the application is
 * sent on its own. Nobody is sent to a login page to find it.
 */
export function PartnerApply() {
  const router = useRouter();
  const qc = useQueryClient();
  const { user, accessToken, isAuthenticated, setUser } = useAuthStore();
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>('business');
  const [b, setB] = useState<Business>(BLANK);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [a, setA] = useState({ firstName: '', lastName: '', email: '', password: '' });
  const [agree, setAgree] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const resumed = useRef(false);

  useEffect(() => {
    const d = readDraft();
    if (d) setB(d);
    setReady(true);
  }, []);

  const { data: me, isLoading: checking, isError } = useQuery({ queryKey: ['x-me', 'partner'], queryFn: exchangePartner.me, enabled: ready && isAuthenticated });
  const settling = !ready || (!!accessToken && !isAuthenticated) || (isAuthenticated && checking);
  const agent = isAuthenticated && user?.role === 'AGENT';

  // Already a partner: their page, not a second form. Someone turned down starts from what they sent.
  useEffect(() => {
    if (!me || step === 'done') return;
    if (me.status !== 'REJECTED') { router.replace('/account/partner'); return; }
    if (!readDraft()) setB({ kind: me.kind, name: me.name, website: me.website ?? '', phone: me.phone ?? '', description: me.description ?? '' });
  }, [me, step, router]);

  async function send(from: Business) {
    setBusy(true);
    setErr('');
    try {
      const p = await exchangePartner.apply({
        kind: from.kind, name: from.name.trim(), website: withScheme(from.website), phone: from.phone.trim(),
        contactEmail: useAuthStore.getState().user?.email, description: from.description.trim(),
      });
      clearDraft();
      // A check started at sign-in must not land late and say "not a partner".
      await qc.cancelQueries({ queryKey: ['x-me', 'partner'] });
      setStep('done');
      qc.setQueryData<Partner | null>(['x-me', 'partner'], p);
      window.scrollTo({ top: 0 });
    } catch (e) {
      // Signed in by now, so the business step carries the button to try again.
      setStep('business');
      setErr(errorOf(e));
    } finally { setBusy(false); }
  }

  // Back from Google: they had already pressed apply, so finish it for them.
  useEffect(() => {
    if (resumed.current || settling || isError || !isAuthenticated || agent || me) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('send') !== '1') return;
    resumed.current = true;
    window.history.replaceState(null, '', HERE);
    const d = readDraft();
    if (d && !problem(d)) void send(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settling, isError, isAuthenticated, agent, me]);

  function next(e: React.FormEvent) {
    e.preventDefault();
    const p = problem(b);
    if (p) { setErr(p); return; }
    setErr('');
    saveDraft(b);
    if (isAuthenticated) void send(b);
    else { setStep('account'); window.scrollTo({ top: 0 }); }
  }

  async function signInAndSend() {
    const r = await authApi.login({ email: a.email.trim(), password: a.password });
    setUser(r.user, r.accessToken);
    if (r.user.role === 'AGENT') return; // the page explains where agents go
    const mine = await exchangePartner.me();
    if (mine && mine.status !== 'REJECTED') { clearDraft(); router.replace('/account/partner'); return; }
    await send(b);
  }

  async function account(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (mode === 'existing') { await signInAndSend(); return; }
      const phone = b.phone.replace(/[^\d+]/g, '');
      const body = { firstName: a.firstName.trim(), lastName: a.lastName.trim(), email: a.email.trim(), password: a.password, role: 'INVESTOR' as const };
      try {
        await authApi.register({ ...body, phone: /^\+?[0-9]{7,15}$/.test(phone) ? phone : undefined });
      } catch (x) {
        // A number belongs to one account; the application keeps it either way.
        if (!(x instanceof ApiError) || !/phone/i.test(x.message)) throw x;
        await authApi.register(body);
      }
      setCodeSent(true);
      setStep('verify');
    } catch (x) {
      const code = x instanceof ApiError ? (x.body as { code?: string; error?: string } | null) : null;
      if (code?.code === 'EMAIL_NOT_VERIFIED' || code?.error === 'EMAIL_NOT_VERIFIED') { setCodeSent(false); setStep('verify'); }
      else if (x instanceof ApiError && /already registered/i.test(x.message)) { setMode('existing'); setErr('That email already has an e-resi account. Enter its password to continue.'); }
      else setErr(errorOf(x));
    } finally { setBusy(false); }
  }

  async function verified() {
    setBusy(true);
    setErr('');
    try { await signInAndSend(); } catch (x) { setMode('existing'); setStep('account'); setErr(errorOf(x)); } finally { setBusy(false); }
  }

  const steps = isAuthenticated ? ['Your business'] : ['Your business', 'Your account', 'Confirm email'];
  const at = step === 'business' ? 0 : step === 'account' ? 1 : 2;

  return (
    <ExploreShell>
      <div className="mx-auto grid max-w-[1000px] gap-10 pb-16 pt-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:pt-10">
        <div className="min-w-0">
          <Link href="/for-property-platforms" className="text-[14px] font-semibold text-[var(--s-muted,#5c5d63)] hover:text-black">‹ For property platforms</Link>

          {settling || (me && me.status !== 'REJECTED' && step !== 'done') ? (
            <div className="flex h-64 items-center justify-center"><Loader2 size={26} className="animate-spin text-[var(--s-muted,#5c5d63)]" /></div>
          ) : agent ? (
            <>
              <h1 className="mt-3 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-black sm:text-[38px]">You’re already in</h1>
              <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--s-muted,#5c5d63)]">e-resi agents and agencies don’t need to apply. Sales opportunities and lead campaigns are in your dashboard.</p>
              <Link href="/agent/opportunities" className={cn(primary, 'mt-6 !w-auto')}>Open Sales opportunities <ArrowRight size={17} /></Link>
            </>
          ) : step === 'done' ? (
            <>
              <span className="mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#e6f4ea] text-[#137333]"><Check size={26} strokeWidth={2.5} /></span>
              <h1 className="mt-5 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-black sm:text-[38px]">Application received</h1>
              <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-[var(--s-muted,#5c5d63)]">We check every partner, usually within a working day. We’ll email the decision to <b className="text-black">{user?.email}</b>. Once you’re approved you can join campaigns, send buyers and create API keys.</p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link href="/account/partner" className={cn(primary, '!w-auto')}>Go to my partner page <ArrowRight size={17} /></Link>
                <Link href="/for-property-platforms#api" className="inline-flex h-12 items-center rounded-full bg-[var(--s-tile,#f8f8f8)] px-6 text-[15.5px] font-bold text-black hover:bg-[var(--s-fill,#f2f2f2)]">Read the API guide</Link>
              </div>
            </>
          ) : (
            <>
              <h1 className="mt-3 text-[30px] font-extrabold leading-tight tracking-[-0.02em] text-black sm:text-[38px]">
                {step === 'business' ? 'Apply to become a partner' : step === 'account' ? (mode === 'new' ? 'Create your partner account' : 'Sign in to send it') : 'Confirm your email'}
              </h1>
              <p className="mt-2 max-w-xl text-[16px] leading-relaxed text-[var(--s-muted,#5c5d63)]">
                {step === 'business' ? 'Tell us about your business. It takes about two minutes and it’s free.'
                  : step === 'account' ? 'You’ll use this to see your campaigns, leads and earnings.'
                  : <>{codeSent ? 'We sent a 6-digit code to ' : 'We’re sending a 6-digit code to '}<b className="text-black">{a.email.trim()}</b>. Your application is sent as soon as you confirm it.</>}
              </p>
              {steps.length > 1 && <p className="mt-4 text-[13.5px] font-bold text-black">Step {at + 1} of {steps.length} <span className="font-semibold text-[var(--s-muted,#5c5d63)]">· {steps[at]}</span></p>}
              {me?.status === 'REJECTED' && step === 'business' && (
                <p className="mt-5 rounded-2xl bg-[#fef7e0] p-4 text-[14.5px] text-[#5f3b00]">Your last application wasn’t approved{me.rejectedReason ? `: ${me.rejectedReason}` : '.'} Correct your details below and send it again.</p>
              )}

              {step === 'business' && (
                <form onSubmit={next} noValidate className="mt-7 space-y-5">
                  <fieldset>
                    <legend className={label}>What are you?</legend>
                    <div className="grid grid-cols-2 gap-2.5">
                      {KINDS.map((k) => (
                        <label key={k.id} className={cn('cursor-pointer rounded-2xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-black', b.kind === k.id ? 'border-black bg-[var(--s-tile,#f8f8f8)]' : 'border-[var(--s-line,#d8d8da)] hover:border-black/40')}>
                          <input type="radio" name="kind" value={k.id} checked={b.kind === k.id} onChange={() => setB({ ...b, kind: k.id })} className="sr-only" />
                          <span className="block text-[15px] font-bold text-black">{k.title}</span>
                          <span className="mt-0.5 block text-[13.5px] text-[var(--s-muted,#5c5d63)]">{k.body}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="block"><span className={label}>Business name</span><input value={b.name} maxLength={120} autoComplete="organization" onChange={(e) => setB({ ...b, name: e.target.value })} className={field} /></label>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block"><span className={label}>Website or app link{b.kind === 'PORTAL' ? '' : ' (optional)'}</span><input value={b.website} maxLength={190} inputMode="url" autoComplete="url" placeholder="yoursite.co.ke" onChange={(e) => setB({ ...b, website: e.target.value })} className={field} /></label>
                    <label className="block"><span className={label}>Phone</span><input type="tel" value={b.phone} maxLength={30} autoComplete="tel" placeholder="0712 345 678" onChange={(e) => setB({ ...b, phone: e.target.value })} className={field} /></label>
                  </div>
                  <label className="block"><span className={label}>How do you find buyers?</span><textarea value={b.description} maxLength={2000} rows={4} placeholder="For example: visitors a month, social pages, the areas you cover" onChange={(e) => setB({ ...b, description: e.target.value })} className={cn(input, 'h-auto py-3')} /></label>
                  {err && <p role="alert" className="text-[14px] text-[#b3261e]">{err}</p>}
                  <button type="submit" disabled={busy} className={primary}>{busy && <Loader2 size={17} className="animate-spin" />}{isAuthenticated ? 'Send application' : 'Continue'}</button>
                  {isAuthenticated
                    ? <p className="text-center text-[13.5px] text-[var(--s-muted,#5c5d63)]">Applying as {user?.email}</p>
                    : <p className="text-center text-[14px] text-[var(--s-muted,#5c5d63)]">Already a partner? <Link href="/login?redirect=/account/partner" className="font-semibold text-black underline">Sign in</Link></p>}
                </form>
              )}

              {step === 'account' && (
                <div className="mt-7">
                  <GoogleButton role="INVESTOR" next={`${HERE}?send=1`} className="!h-12 !rounded-full !py-0 !font-semibold" />
                  <p className="my-5 text-center text-[13.5px] text-[var(--s-muted,#5c5d63)]">or use your email</p>
                  <form onSubmit={account} className="space-y-4">
                    {mode === 'new' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className={label}>First name</span><input required minLength={2} maxLength={50} autoComplete="given-name" value={a.firstName} onChange={(e) => setA({ ...a, firstName: e.target.value })} className={field} /></label>
                        <label className="block"><span className={label}>Last name</span><input required minLength={2} maxLength={50} autoComplete="family-name" value={a.lastName} onChange={(e) => setA({ ...a, lastName: e.target.value })} className={field} /></label>
                      </div>
                    )}
                    <label className="block"><span className={label}>Email</span><input required type="email" autoComplete="email" value={a.email} onChange={(e) => setA({ ...a, email: e.target.value })} className={field} /></label>
                    <label className="block"><span className={label}>Password{mode === 'new' ? ' (at least 8 characters)' : ''}</span><input required type="password" minLength={mode === 'new' ? 8 : 1} maxLength={72} autoComplete={mode === 'new' ? 'new-password' : 'current-password'} value={a.password} onChange={(e) => setA({ ...a, password: e.target.value })} className={field} /></label>
                    {mode === 'new'
                      ? <label className="flex cursor-pointer items-start gap-2.5 text-[14px] text-[var(--s-muted,#5c5d63)]"><input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4.5 w-4.5 accent-black" /><span>I agree to the <Link href="/terms" target="_blank" className="font-semibold text-black underline">Terms</Link> and <Link href="/privacy" target="_blank" className="font-semibold text-black underline">Privacy policy</Link>.</span></label>
                      : <p className="text-[14px]"><Link href="/forgot-password" className="font-semibold text-black underline">Forgot password?</Link></p>}
                    {err && <p role="alert" className="text-[14px] text-[#b3261e]">{err}</p>}
                    <button type="submit" disabled={busy} className={primary}>{busy && <Loader2 size={17} className="animate-spin" />}{mode === 'new' ? 'Create account' : 'Sign in and send application'}</button>
                  </form>
                  <div className="mt-5 flex flex-wrap justify-between gap-3 text-[14px] font-semibold">
                    <button type="button" onClick={() => { setErr(''); setStep('business'); }} className="cursor-pointer text-[var(--s-muted,#5c5d63)] hover:text-black">‹ Back to your business</button>
                    <button type="button" onClick={() => { setErr(''); setMode(mode === 'new' ? 'existing' : 'new'); }} className="cursor-pointer text-black underline">{mode === 'new' ? 'I already have an e-resi account' : 'Create a new account'}</button>
                  </div>
                </div>
              )}

              {step === 'verify' && (
                <div className="mt-7 max-w-[520px]">
                  {busy
                    ? <p className="flex items-center gap-3 text-[15px] text-[var(--s-muted,#5c5d63)]"><Loader2 size={18} className="animate-spin" /> Sending your application…</p>
                    : <VerificationCodePanel email={a.email.trim()} title="Email" alreadySent={codeSent} autoSend={!codeSent} onVerified={() => void verified()} />}
                </div>
              )}
            </>
          )}
        </div>

        <aside className="self-start rounded-[22px] bg-[var(--s-tile,#f8f8f8)] p-5 lg:mt-9">
          <p className="text-[16px] font-extrabold text-black">After you’re approved</p>
          <ul className="mt-4 space-y-4 text-[14.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">
            <li className="flex gap-3"><Megaphone size={19} className="mt-0.5 shrink-0 text-black" /> Join campaigns from developers across Kenya.</li>
            <li className="flex gap-3"><Code2 size={19} className="mt-0.5 shrink-0 text-black" /> Connect your site by API, or send buyers from your partner page.</li>
            <li className="flex gap-3"><Wallet size={19} className="mt-0.5 shrink-0 text-black" /> Get paid per accepted lead or per sale, to M-Pesa or your bank.</li>
          </ul>
          <p className="mt-5 border-t border-[var(--s-hair,#ececee)] pt-4 text-[14px] text-[var(--s-muted,#5c5d63)]">Questions? <Link href="/contact" className="font-semibold text-black underline">Talk to us</Link></p>
        </aside>
      </div>
    </ExploreShell>
  );
}
