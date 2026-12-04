'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { Check, Loader2, MapPin, Video, X } from 'lucide-react';
import { apiClient, ApiError } from '../../lib/api/client';
import { track } from '../../lib/analytics/track';
import { useAuthStore } from '../../lib/stores/auth.store';
import { referralPayload } from '../../lib/analytics/referral';
import { cn } from '../../lib/utils';

interface Props {
  mode: 'VIEWING' | 'ENQUIRY';
  listingName: string;
  /** The rental being asked about; leave out for a home that is for sale. */
  listingId?: string;
  /** The development for sale, or the one this rental sits in. */
  propertySlug?: string;
  /** For sale only: counts the request in that development's figures. */
  propertyId?: string;
  /** Asked from a developer's page: which of their developments it is about. */
  choices?: { id: string; slug: string; name: string }[];
  onClose: () => void;
}

const TIMES = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
const QUICK_SALE = ['What is the payment plan?', 'Which homes are left?', 'Can I visit the site?', 'Please send the brochure.'];
const QUICK_RENT = ['Is it still available?', 'What is the deposit?', 'When can I move in?', 'Are pets allowed?'];

const two = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const clock = (t: string) => { const h = Number(t.slice(0, 2)); return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; };

const input = 'h-12 w-full rounded-xl border-2 border-transparent bg-[var(--s-fill)] px-4 text-[16px] font-medium text-black outline-none placeholder:font-normal placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white';
const label = 'mb-1.5 block text-[14px] font-bold';

/** Book a viewing by tapping a day and a time, or send the agent a message. */
export function EnquiryModal({ mode, listingId, onClose, choices, ...given }: Props) {
  const [about, setAbout] = useState(0);
  const chosen = choices?.[about];
  const listingName = chosen?.name ?? given.listingName;
  const propertySlug = chosen?.slug ?? given.propertySlug;
  const propertyId = chosen?.id ?? given.propertyId;
  const QUICK = listingId ? QUICK_RENT : QUICK_SALE;
  const user = useAuthStore((s) => s.user);
  const viewing = mode === 'VIEWING';
  const [form, setForm] = useState({
    name: user ? `${user.firstName} ${user.lastName}`.trim() : '', email: user?.email ?? '', phone: user?.phone ?? '',
    date: '', time: '', type: 'PHYSICAL', message: '',
  });
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.focus();
    return () => { document.body.style.overflow = overflow; back?.focus?.({ preventScroll: true }); };
  }, []);

  // Two weeks from today; today only while there is still a slot left in it.
  const now = useMemo(() => new Date(), []);
  const days = useMemo(() => Array.from({ length: 15 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i))
    .filter((_, i) => i > 0 || now.getHours() < 17), [now]);
  const times = form.date === iso(now) ? TIMES.filter((t) => Number(t.slice(0, 2)) > now.getHours() + 1) : TIMES;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (viewing && (!form.date || !form.time)) { setError('Pick a day and a time first.'); return; }
    setError('');
    setBusy(true);
    const person = { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined };
    try {
      if (viewing) {
        await apiClient.post('/bookings', {
          ...referralPayload(),
          // A standalone rental has no development; the booking is keyed to the rental alone.
          ...(propertySlug && { propertySlug }),
          // Routes the request to whoever runs this rental.
          ...(listingId && { rentListingId: listingId }), ...person, date: form.date, time: form.time, type: form.type,
          message: !form.message.trim() ? `Viewing request for ${listingName}` : listingId ? `${form.message.trim()}\n\n(Rental: ${listingName})` : form.message.trim(),
        });
      } else {
        await apiClient.post('/inquiries', { ...referralPayload(), ...(listingId ? { rentListingId: listingId } : { propertySlug }), ...person, message: form.message.trim() || `I'm interested in ${listingName}.` });
      }
      track({ type: viewing ? 'BOOKING_SUBMITTED' : 'INQUIRY_SUBMITTED', ...(listingId ? { rentListingId: listingId } : { propertyId }) });
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const row = 'scrollbar-hide -mx-5 flex gap-2 overflow-x-auto px-5 lg:-mx-7 lg:px-7';
  const tile = (on: boolean) => cn('shrink-0 cursor-pointer rounded-2xl font-bold transition-colors', on ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]');

  return createPortal(
    <div className="social fixed inset-0 z-[80] flex items-end justify-center !bg-transparent lg:items-center" onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <button type="button" tabIndex={-1} aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/50" />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="ask-title" data-lenis-prevent
        className="relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-5 outline-none lg:max-w-[480px] lg:rounded-3xl lg:p-7">
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="ask-title" className="text-[22px] leading-7">{viewing ? 'Book a viewing' : 'Send a message'}</h2>
            <p className="truncate text-[14.5px] text-[var(--s-muted)]">{listingName}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full hover:bg-[var(--s-fill)]"><X size={22} /></button>
        </div>

        {done ? (
          <div className="pb-4 pt-6 text-center" role="status">
            <span className="social-pop mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-[#25d366] text-white"><Check size={40} strokeWidth={3} /></span>
            <p className="text-[21px] font-bold">{viewing ? 'Viewing requested' : 'Message sent'}</p>
            <p className="mx-auto mb-6 mt-1 max-w-[30ch] text-[15.5px] text-[var(--s-muted)]">{viewing ? 'You will hear back to confirm the time.' : 'They will reply to you by email.'}</p>
            <button type="button" onClick={onClose} className="h-12 w-full cursor-pointer rounded-full bg-black text-[16px] font-bold text-white">Keep browsing</button>
            {user && ['BUYER', 'TENANT', 'INVESTOR'].includes(user.role) && <Link href={viewing ? '/account/viewings' : '/account/inquiries'} className="mt-2 flex h-12 w-full items-center justify-center rounded-full bg-[var(--s-fill)] text-[16px] font-bold hover:bg-[var(--s-fill-hover)]">{viewing ? 'See my viewings' : 'See my enquiries'}</Link>}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            {choices && choices.length > 1 && (
              <div role="group" aria-label="Which development">
                <span className={label}>About</span>
                <div className={row}>{choices.map((c, i) => <button key={c.id} type="button" aria-pressed={i === about} onClick={() => setAbout(i)} className={cn(tile(i === about), 'h-11 whitespace-nowrap rounded-full px-4 text-[15px]')}>{c.name}</button>)}</div>
              </div>
            )}
            {viewing && (
              <>
                <div role="group" aria-label="How you want to see it" className="grid grid-cols-2 gap-2">
                  {([['PHYSICAL', 'In person', MapPin], ['VIRTUAL', 'Video call', Video]] as const).map(([v, text, Icon]) => (
                    <button key={v} type="button" aria-pressed={form.type === v} onClick={() => set({ type: v })} className={cn(tile(form.type === v), 'flex h-12 items-center justify-center gap-2 text-[15px]')}><Icon size={18} aria-hidden /> {text}</button>
                  ))}
                </div>
                <div role="group" aria-label="Day">
                  <span className={label}>Pick a day</span>
                  <div className={row}>
                    {days.map((d) => {
                      const v = iso(d);
                      const on = form.date === v;
                      return (
                        <button key={v} type="button" aria-pressed={on} aria-label={d.toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long' })}
                          onClick={() => set({ date: v, time: v === iso(now) && Number(form.time.slice(0, 2)) <= now.getHours() + 1 ? '' : form.time })} className={cn(tile(on), 'flex h-[70px] w-[62px] flex-col items-center justify-center')}>
                          <span className={cn('text-[12.5px] font-semibold', !on && 'text-[var(--s-muted)]')}>{v === iso(now) ? 'Today' : d.toLocaleDateString('en-KE', { weekday: 'short' })}</span>
                          <span className="text-[21px] leading-6">{d.getDate()}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div role="group" aria-label="Time">
                  <span className={label}>And a time</span>
                  <div className={row}>
                    {times.map((t) => <button key={t} type="button" aria-pressed={form.time === t} onClick={() => set({ time: t })} className={cn(tile(form.time === t), 'h-11 rounded-full px-4 text-[15px]')}>{clock(t)}</button>)}
                  </div>
                </div>
              </>
            )}

            {!viewing && (
              <div>
                <label className={label} htmlFor="ask-message">Your message</label>
                <textarea id="ask-message" rows={3} value={form.message} onChange={(e) => set({ message: e.target.value })} placeholder="Ask anything about this home" className={cn(input, 'h-auto resize-none py-3')} />
                <div className={cn(row, 'mt-2')}>
                  {QUICK.map((q) => <button key={q} type="button" onClick={() => set({ message: form.message.includes(q) ? form.message : [form.message.trim(), q].filter(Boolean).join(' ') })} className={cn(tile(false), 'h-10 rounded-full px-4 text-[14px]')}>{q}</button>)}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div><label className={label} htmlFor="ask-name">Your name</label><input id="ask-name" required autoComplete="name" value={form.name} onChange={(e) => set({ name: e.target.value })} className={input} /></div>
              <div><label className={label} htmlFor="ask-email">Email</label><input id="ask-email" required type="email" autoComplete="email" value={form.email} onChange={(e) => set({ email: e.target.value })} className={input} /></div>
              <div><label className={label} htmlFor="ask-phone">Phone <span className="font-normal text-[var(--s-muted)]">(optional)</span></label><input id="ask-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set({ phone: e.target.value })} className={input} /></div>
              {viewing && <div><label className={label} htmlFor="ask-note">Note <span className="font-normal text-[var(--s-muted)]">(optional)</span></label><textarea id="ask-note" rows={2} value={form.message} onChange={(e) => set({ message: e.target.value })} className={cn(input, 'h-auto resize-none py-3')} /></div>}
            </div>

            {error && <p role="alert" className="rounded-xl bg-[#ffe9ed] px-4 py-3 text-[14.5px] font-medium text-[#b3122f]">{error}</p>}
            <button type="submit" disabled={busy} className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-red)] text-[16.5px] font-bold text-white hover:bg-[var(--s-red-hover)] disabled:opacity-60">
              {busy && <Loader2 size={18} className="animate-spin" />}{viewing ? 'Request viewing' : 'Send message'}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
