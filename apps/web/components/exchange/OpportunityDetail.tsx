'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { exchangeFor } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { payLine } from './Opportunities';
import { btn, card, day, errorOf, ghost, Head, input, money, Status, words } from './ui';

const STEPS = ['CONTACTED', 'VIEWING', 'NEGOTIATION'];

/** One campaign for a partner: the terms, joining, and their buyers or leads on it. */
export function OpportunityDetail({ who, id, back }: { who: 'agent' | 'partner'; id: string; back: string }) {
  const api = exchangeFor(who);
  const qc = useQueryClient();
  const { data: o, refetch } = useQuery({ queryKey: ['x-opp', who, id], queryFn: () => api.opportunity(id) });
  const { data: me } = useQuery({ queryKey: ['x-me', who], queryFn: api.me });
  const { data: buyers = [], refetch: rb } = useQuery({ queryKey: ['x-pros', who, id], queryFn: () => api.prospects(id), enabled: o?.kind === 'SALES' && o.joined });
  const { data: leads = [] } = useQuery({ queryKey: ['x-leads', who, id], queryFn: () => api.leads(id), enabled: o?.kind === 'LEAD' && o.joined });
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [f, setF] = useState({ name: '', phone: '', email: '', unitLabel: '', notes: '', consent: false });
  if (!o) return <div className={cn(card, 'h-60 animate-pulse')} />;
  const approved = me?.status === 'APPROVED';
  const run = async (fn: () => Promise<unknown>, after?: () => void) => { setErr(''); try { await fn(); after?.(); void refetch(); void rb(); void qc.invalidateQueries({ queryKey: ['x-opps'] }); } catch (e) { setErr(errorOf(e)); } };

  return (
    <div className="max-w-[960px]">
      <Head title={o.property.name} sub={`${o.developer.name} · ${[o.property.neighborhood, o.property.city].filter(Boolean).join(', ')}`} back={{ href: back, label: 'Opportunities' }}
        action={<Link href={`/${o.property.slug}`} target="_blank" className={ghost}><ExternalLink size={15} /> Listing</Link>} />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className={card}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {o.property.heroImageUrl && <img src={o.property.heroImageUrl} alt="" className="mb-4 aspect-[16/9] w-full rounded-xl object-cover" />}
          <p className="text-[20px] font-extrabold">{payLine(o)}</p>
          <dl className="mt-3 divide-y divide-[var(--s-hair)] text-[14.5px]">
            {o.kind === 'SALES' ? <>
              <Row k="Asking price" v={money(o.askingPrice, o.currency)} />
              <Row k="Available" v={`${o.available} unit${o.available === 1 ? '' : 's'}${o.inventory ? ` (campaign covers ${o.inventory})` : ''}`} />
              <Row k="Buyer protection" v={`${o.protectionDays} days from approval`} />
              <Row k="When it is paid" v={o.conditions ?? '–'} />
            </> : <>
              <Row k="A lead must include" v={['name', 'phone', 'consent', o.leadRequirements?.email && 'email', o.leadRequirements?.budget && 'budget', o.leadRequirements?.timeline && 'timeline'].filter(Boolean).join(', ')} />
              {o.leadRequirements?.note && <Row k="Notes" v={o.leadRequirements.note} />}
              <Row k="How you earn" v="Each accepted lead is credited after the developer’s review window. Duplicates and people the developer already knows are not paid." />
            </>}
            {o.endsAt && <Row k="Ends" v={day(o.endsAt)} />}
          </dl>
          {o.property.unitTypes?.length ? (
            <div className="mt-4 flex flex-wrap gap-2">{o.property.unitTypes.map((t) => <span key={t.id} className="rounded-full bg-[var(--s-fill)] px-3 py-1.5 text-[13px] font-semibold">{t.name}{t.priceFrom ? ` · ${money(t.priceFrom, o.currency)}` : ''}{o.kind === 'SALES' ? ` · ${t.available} left` : ''}</span>)}</div>
          ) : null}
        </section>

        <section className={cn(card, 'self-start')}>
          {!o.joined ? (
            <>
              <p className="text-[16px] font-bold">Join this campaign</p>
              <p className="mt-1 text-[13.5px] text-[var(--s-muted)]">{o.kind === 'SALES' ? 'Register each buyer here before you introduce them. Once the developer approves, the buyer is yours for the protection period.' : 'Send buyer enquiries with their consent. You earn for every lead that passes the checks.'}</p>
              <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-[14px]"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4.5 w-4.5 accent-black" /> I accept the campaign terms above and e-resi Exchange rules.</label>
              <button type="button" disabled={!agree || !approved} onClick={() => run(() => api.join(o.id))} className={cn(btn, 'mt-3 w-full')}>{approved ? 'Join' : 'Waiting for verification'}</button>
            </>
          ) : o.kind === 'SALES' ? (
            <>
              <p className="text-[16px] font-bold">Register a buyer</p>
              <div className="mt-3 space-y-2.5">
                <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Buyer’s name" aria-label="Buyer’s name" className={input} />
                <input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone" aria-label="Phone" className={input} />
                <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="Email (optional)" aria-label="Email" className={input} />
                <input value={f.unitLabel} onChange={(e) => setF({ ...f, unitLabel: e.target.value })} placeholder="Home they want (optional)" aria-label="Home they want" className={input} />
                <textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Notes for the developer (optional)" aria-label="Notes" rows={2} className={cn(input, 'h-auto py-2.5')} />
                <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px]"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 h-4.5 w-4.5 accent-black" /> The buyer agreed to share their details with the developer.</label>
                <button type="button" disabled={!f.name || !f.phone || !f.consent} className={cn(btn, 'w-full')} onClick={() => run(() => api.register({ ...f, campaignId: o.id, email: f.email || undefined }), () => setF({ name: '', phone: '', email: '', unitLabel: '', notes: '', consent: false }))}>Register buyer</button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[16px] font-bold">You’re sending leads</p>
              <p className="mt-1 text-[13.5px] text-[var(--s-muted)]">{who === 'agent' ? 'Enquiries from your share link on this listing become leads on their own.' : 'Send leads from the Leads tab, or from your systems with the API.'}</p>
              {who === 'agent' && <p className="mt-2 rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[13px]">Copy your link from the Share button on the listing while signed in.</p>}
            </>
          )}
          {o.joined && <button type="button" onClick={() => run(() => api.leave(o.id))} className="mt-3 cursor-pointer text-[13px] font-semibold text-[var(--s-muted)] underline">Leave campaign</button>}
          {err && <p role="alert" className="mt-2 text-[13.5px] font-semibold text-[#b3261e]">{err}</p>}
        </section>
      </div>

      {o.kind === 'SALES' && o.joined && (
        <section className="mt-5">
          <h2 className="mb-2 text-[18px] font-extrabold">Your buyers</h2>
          {!buyers.length ? <p className="text-[14px] text-[var(--s-muted)]">None registered yet.</p> : (
            <div className="space-y-2">{buyers.map((b) => (
              <div key={b.id} className={cn(card, 'flex flex-wrap items-center justify-between gap-3')}>
                <div className="min-w-0">
                  <p className="font-bold">{b.name} <span className="font-normal text-[var(--s-muted)]">· {b.phone}</span></p>
                  <p className="text-[13px] text-[var(--s-muted)]">{b.declineReason ?? (b.protectedUntil ? `Protected until ${day(b.protectedUntil)}` : `Registered ${day(b.createdAt)}`)}{b.sale ? ` · commission ${money(b.sale.commission - b.sale.fee)} (${words(b.sale.status)})` : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Status s={b.status} />
                  {b.approvedAt && !['SOLD', 'LOST', 'RESERVED', 'PAYMENT'].includes(b.status) && (
                    <select value="" onChange={(e) => e.target.value && run(() => api.step(b.id, e.target.value))} aria-label="Update" className={cn(input, 'h-9 w-auto text-[13.5px]')}>
                      <option value="">Update…</option>{STEPS.map((s) => <option key={s} value={s}>{words(s)}</option>)}
                    </select>
                  )}
                </div>
              </div>
            ))}</div>
          )}
        </section>
      )}
      {o.kind === 'LEAD' && o.joined && leads.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-[18px] font-extrabold">Your leads</h2>
          <div className="space-y-2">{leads.map((l) => (
            <div key={l.id} className={cn(card, 'flex items-center justify-between gap-3 py-3')}>
              <span className="min-w-0"><b>{l.name}</b> <span className="text-[13px] text-[var(--s-muted)]">· {day(l.createdAt)}{l.rejectReason ? ` · ${l.rejectReason}` : ''}</span></span>
              <span className="flex items-center gap-2">{l.amount > 0 && <b className="text-[14px]">{money(l.amount)}</b>}<Status s={l.status} /></span>
            </div>
          ))}</div>
        </section>
      )}
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="grid gap-1 py-2.5 sm:grid-cols-[150px_1fr]"><dt className="text-[13px] font-semibold text-[var(--s-muted)]">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>;
}
