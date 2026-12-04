'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Loader2, X } from 'lucide-react';
import { useAuthStore } from '../../lib/stores/auth.store';
import { ApiError } from '../../lib/api/client';
import {
  REQUESTER_OPTIONS, serviceRequestsApi, type CatalogService, type RequesterType, type ServiceRequestInput,
} from '../../lib/api/service-requests';
import { GoogleButton } from '../auth/GoogleButton';
import { ServiceIcon } from './ServiceIcon';
import { serviceRequestsBase } from '../../lib/services/portal';
import { cn } from '../../lib/utils';
import { chip, redPill } from '../join/styles';

/** Survives the trip to sign-in and back (including Google's), per browser. */
const DRAFT_KEY = 'eresi:serviceRequestDraft';
const RETURN_PATH = '/services?resume=1';

const PROPERTY_TYPES: [string, string][] = [
  ['APARTMENT', 'Apartment'], ['VILLA', 'Villa / house'], ['TOWNHOUSE', 'Townhouse'], ['PENTHOUSE', 'Penthouse'],
  ['OFFICE', 'Office'], ['COMMERCIAL', 'Commercial'], ['LAND', 'Land / plot'],
];

type Draft = {
  requesterType: RequesterType | '';
  services: string[];
  otherService: string;
  propertyType: string;
  location: string;
  address: string;
  preferredDate: string;
  timing: string;
  scope: string;
  budget: string;
  details: string;
  contactPhone: string;
};

const EMPTY: Draft = {
  requesterType: '', services: [], otherService: '', propertyType: '', location: '', address: '',
  preferredDate: '', timing: '', scope: '', budget: '', details: '', contactPhone: '',
};

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : null;
  } catch { return null; }
}
function writeDraft(d: Draft) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); } catch { /* private mode */ } }
function clearDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch { /* ignore */ } }

const input = 'min-h-[52px] w-full rounded-2xl border-2 border-transparent bg-[var(--s-fill)] px-4 py-3 text-[16px] text-black placeholder:text-[var(--s-faint)] outline-none transition-colors focus:border-black focus:bg-white';
const label = 'mb-2 block text-[16px] font-bold text-black';
const asks = 'mb-4 block text-[22px] font-extrabold tracking-[-0.02em] text-black lg:text-[26px]';

export function ServiceRequestForm({ services }: { services: CatalogService[] }) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [d, setD] = useState<Draft>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [gate, setGate] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [sending, setSending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Restore a saved draft; coming back from sign-in, bring the form into view.
  useEffect(() => {
    const saved = readDraft();
    if (saved) setD(saved);
    setLoaded(true);
    if (new URLSearchParams(window.location.search).get('resume') === '1' && saved) {
      setResumed(true);
      setTimeout(() => document.getElementById('request')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }, []);

  useEffect(() => { if (loaded) writeDraft(d); }, [d, loaded]);

  // A signed-in user's phone fills the contact field if they left it empty.
  useEffect(() => {
    const phone = (user as { phone?: string | null } | null)?.phone;
    if (loaded && phone && !d.contactPhone) setD((x) => ({ ...x, contactPhone: phone }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, user]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k]: '' })); };
  const toggle = (key: string) => set('services', d.services.includes(key) ? d.services.filter((s) => s !== key) : [...d.services, key]);

  const grouped = useMemo(() => {
    const order = ['CAPTURE', 'IMMERSIVE', 'MARKETING', 'DESIGN'];
    return order.map((c) => [c, services.filter((s) => s.category === c)] as const).filter(([, l]) => l.length);
  }, [services]);

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!d.requesterType) e.requesterType = 'Tell us who you are.';
    if (d.services.length === 0 && !d.otherService.trim()) e.services = 'Choose at least one service, or describe it under “Something else”.';
    if (d.location.trim().length < 2) e.location = 'Where is the property?';
    if (d.details.trim().length < 10) e.details = 'A sentence or two about the job helps us price it.';
    setErrors(e);
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0];
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(e).length === 0;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setSubmitError('');
    if (!validate()) return;
    writeDraft(d);
    if (!isAuthenticated) { setGate(true); return; }

    setSending(true);
    try {
      const body: ServiceRequestInput = {
        requesterType: d.requesterType as RequesterType,
        services: d.services,
        details: d.details.trim(),
        location: d.location.trim(),
        ...(d.otherService.trim() && { otherService: d.otherService.trim() }),
        ...(d.propertyType && { propertyType: d.propertyType }),
        ...(d.address.trim() && { address: d.address.trim() }),
        ...(d.preferredDate && { preferredDate: d.preferredDate }),
        ...(d.timing.trim() && { timing: d.timing.trim() }),
        ...(d.scope.trim() && { scope: d.scope.trim() }),
        ...(d.budget.trim() && { budget: d.budget.trim() }),
        ...(d.contactPhone.trim() && { contactPhone: d.contactPhone.trim() }),
      };
      const created = await serviceRequestsApi.create(body);
      clearDraft();
      router.push(`${serviceRequestsBase(user?.role)}/${created.id}?sent=1`);
    } catch (e) {
      setSubmitError(e instanceof ApiError ? e.message : 'Could not send your request. Please try again.');
      setSending(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <form ref={formRef} onSubmit={submit} noValidate className="space-y-11">
        {resumed && isAuthenticated && (
          <div className="flex items-start gap-3 rounded-2xl bg-[#82e0e5] px-5 py-4 text-[16px] font-bold">
            <Check size={18} className="mt-0.5 shrink-0" />
            <span>Welcome back{user?.firstName ? `, ${user.firstName}` : ''}. Your request is just as you left it. Check it over and send it.</span>
          </div>
        )}

        {/* Who */}
        <fieldset data-field="requesterType">
          <legend className={asks}>Who&rsquo;s asking?</legend>
          <div className="flex flex-wrap gap-2">
            {REQUESTER_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                onClick={() => set('requesterType', o.value)}
                className={cn(
                  chip,
                  d.requesterType === o.value ? 'border-black bg-black text-white' : 'border-[var(--s-fill)] bg-[var(--s-fill)] hover:border-[var(--s-line)]',
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
          {errors.requesterType && <p className="mt-2 text-[15px] font-bold text-[var(--s-red-text)]">{errors.requesterType}</p>}
        </fieldset>

        {/* What */}
        <fieldset data-field="services">
          <legend className={asks}>Tap all you&rsquo;d like</legend>
          <div className="space-y-5">
            {grouped.map(([cat, list]) => (
              <div key={cat}>
                <p className="mb-3 text-[16px] font-bold text-[var(--s-muted)]">
                  {cat === 'CAPTURE' ? 'Photos and film' : cat === 'IMMERSIVE' ? 'Tours people can walk around in' : cat.toLowerCase()}
                </p>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {list.map((s) => {
                    const on = d.services.includes(s.key);
                    return (
                      <button
                        key={s.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(s.key)}
                        className={cn(
                          'relative flex min-h-[150px] cursor-pointer flex-col items-start rounded-[26px] border-[3px] p-5 text-left transition-colors',
                          on ? 'border-black bg-white' : 'border-[var(--s-fill)] bg-[var(--s-fill)] hover:border-[var(--s-line)]',
                        )}
                      >
                        <ServiceIcon serviceKey={s.key} category={s.category} className={s.category === 'CAPTURE' ? 'bg-[#ffc2d1] text-black' : 'bg-[#82e0e5] text-black'} />
                        <span className="mt-auto block pt-4">
                          <span className="block text-[17px] font-bold leading-[21px]">{s.label}</span>
                          {s.description && <span className="mt-1 hidden text-[14.5px] leading-[19px] text-[var(--s-muted)] sm:block">{s.description}</span>}
                        </span>
                        <span className={cn('absolute right-4 top-4 flex h-7 w-7 items-center justify-center rounded-full border-2', on ? 'border-[var(--s-red)] bg-[var(--s-red)] text-white' : 'border-[var(--s-line)] bg-white')}>
                          {on && <Check size={16} strokeWidth={3.2} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5 max-w-[560px]">
            <label className={label} htmlFor="sr-other">Something else?</label>
            <input id="sr-other" className={input} maxLength={300} placeholder="A launch party, floor plans…" value={d.otherService} onChange={(e) => set('otherService', e.target.value)} />
          </div>
          {errors.services && <p className="mt-2 text-[15px] font-bold text-[var(--s-red-text)]">{errors.services}</p>}
        </fieldset>

        {/* Where, and a few words. Everything else is optional and folded away. */}
        <div>
          <p className={asks}>Where, and what for?</p>
          <div className="grid gap-5 lg:grid-cols-2">
          <div data-field="location">
            <label className={label} htmlFor="sr-location">Where is it?</label>
            <input id="sr-location" className={input} maxLength={160} placeholder="Kilimani, Nairobi" value={d.location} onChange={(e) => set('location', e.target.value)} />
            {errors.location && <p className="mt-2 text-[15px] font-bold text-[var(--s-red-text)]">{errors.location}</p>}
          </div>
        <div data-field="details">
          <label className={label} htmlFor="sr-details">A few words about it</label>
          <textarea id="sr-details" rows={3} maxLength={3000} className={cn(input, 'resize-y')} placeholder="3 bedroom flat, we want to sell it next month" value={d.details} onChange={(e) => set('details', e.target.value)} />
          {errors.details && <p className="mt-2 text-[15px] font-bold text-[var(--s-red-text)]">{errors.details}</p>}
        </div>
          </div>
          <details className="mt-5 rounded-[26px] border-2 border-[var(--s-hair)] px-5 open:pb-6">
            <summary className="cursor-pointer py-4 text-[16px] font-bold">Add more, if you like</summary>
            <div className="grid gap-5 pt-2 sm:grid-cols-2">
          <div>
            <label className={label} htmlFor="sr-type">Property type</label>
            <select id="sr-type" className={input} value={d.propertyType} onChange={(e) => set('propertyType', e.target.value)}>
              <option value="">Choose…</option>
              {PROPERTY_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className={label} htmlFor="sr-address">Address or directions</label>
            <input id="sr-address" className={input} maxLength={300} placeholder="Building, street, landmark" value={d.address} onChange={(e) => set('address', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="sr-date">Preferred date</label>
            <input id="sr-date" type="date" min={today} className={input} value={d.preferredDate} onChange={(e) => set('preferredDate', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="sr-timing">Timing</label>
            <input id="sr-timing" className={input} maxLength={200} placeholder="e.g. weekday mornings, flexible, before 30 Nov" value={d.timing} onChange={(e) => set('timing', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="sr-scope">Size or scope</label>
            <input id="sr-scope" className={input} maxLength={200} placeholder="e.g. 3-bed, 180 m², or 12 units" value={d.scope} onChange={(e) => set('scope', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="sr-budget">Budget</label>
            <input id="sr-budget" className={input} maxLength={80} placeholder="e.g. KES 50,000" value={d.budget} onChange={(e) => set('budget', e.target.value)} />
          </div>
          <div>
          <label className={label} htmlFor="sr-phone">Phone for this job</label>
          <input id="sr-phone" type="tel" className={input} maxLength={30} placeholder="+254…" value={d.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} />
        </div>
            </div>
          </details>
        </div>

        {submitError && <p className="mb-4 rounded-2xl bg-[#ffe9ee] px-4 py-3 text-[15px] font-bold text-[var(--s-red-text)]">{submitError}</p>}
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <button
            type="submit"
            disabled={sending}
            className={`${redPill} disabled:opacity-60`}
          >
            {sending && <Loader2 size={17} className="animate-spin" />}
            {sending ? 'Sending…' : 'Get my price'}
          </button>
          <p className="text-[15px] text-[var(--s-muted)]">By email and in your account, within an hour.</p>
        </div>
      </form>

      {/* Sign-in gate: the draft is already saved, so nothing typed is lost. */}
      {gate && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="sr-gate-title" onClick={() => setGate(false)}>
          <div className="w-full max-w-[420px] rounded-[32px] bg-white p-7" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-start justify-between gap-4">
              <h3 id="sr-gate-title" className="text-[24px] font-extrabold leading-7 tracking-[-0.02em]">Nearly there</h3>
              <button type="button" aria-label="Close" onClick={() => setGate(false)} className="cursor-pointer rounded-full p-1.5 hover:bg-[var(--s-fill)]"><X size={20} /></button>
            </div>
            <p className="mb-6 text-[16px] leading-[23px] text-[var(--s-muted)]">Log in so we know where to send your price. What you typed is saved.</p>
            <Link
              href={`/login?redirect=${encodeURIComponent(RETURN_PATH)}`}
              className="mb-3 flex h-[52px] w-full items-center justify-center rounded-full bg-[var(--s-red)] text-[16px] font-bold text-white hover:bg-[var(--s-red-hover)]"
            >
              Log in
            </Link>
            <GoogleButton role="INVESTOR" label="Continue with Google" next={RETURN_PATH} />
            <p className="mt-5 text-center text-[15px] text-[var(--s-muted)]">
              New here?{' '}
              <Link href={`/register?redirect=${encodeURIComponent(RETURN_PATH)}`} className="font-bold text-black underline underline-offset-4">Make an account</Link>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
