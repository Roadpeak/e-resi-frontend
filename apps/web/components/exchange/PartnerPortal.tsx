'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Copy } from 'lucide-react';
import { exchangePartner } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { Earnings } from './Earnings';
import { Opportunities } from './Opportunities';
import { btn, card, day, errorOf, ghost, Head, input, money, Status, Tabs } from './ui';

type Tab = 'opportunities' | 'leads' | 'earnings' | 'api';

/** e-resi Exchange for portals, agencies and marketers: join campaigns, send leads, get paid, connect by API. */
export function PartnerPortal() {
  const sp = useSearchParams();
  const router = useRouter();
  const { data: me, isFetching, isError, refetch } = useQuery({ queryKey: ['x-me', 'partner'], queryFn: exchangePartner.me });
  const [tab, setTab] = useState<Tab>((sp.get('tab') as Tab) || 'opportunities');
  // Not a partner yet: the application has its own page, open to everyone.
  const apply = !isFetching && !isError && !me;
  useEffect(() => { if (apply) router.replace('/for-property-platforms/apply'); }, [apply, router]);
  if (isError) return <div className={card}><p className="text-[14px]">We couldn’t load your partner page.</p><button type="button" className={cn(ghost, 'mt-3')} onClick={() => void refetch()}>Try again</button></div>;
  if (!me) return <div className={cn(card, 'h-40 animate-pulse')} />;
  return (
    <div>
      <Head title="Exchange partner" sub={`${me.name} · ${me.kind.charAt(0) + me.kind.slice(1).toLowerCase()}`} action={<Status s={me.status} />} />
      {me.status === 'PENDING' && <p className={cn(card, 'mb-4 text-[14px]')}>Thanks for applying. e-resi checks every partner before they can join campaigns; we’ll email you once you’re approved.</p>}
      {me.status === 'REJECTED' && <div className={cn(card, 'mb-4 text-[14px]')}><p>Your application wasn’t approved{me.rejectedReason ? `: ${me.rejectedReason}` : '.'}</p><Link href="/for-property-platforms/apply" className={cn(btn, 'mt-3')}>Correct and apply again</Link></div>}
      {me.status === 'SUSPENDED' && <p className={cn(card, 'mb-4 text-[14px]')}>Your partner account is suspended{me.rejectedReason ? `: ${me.rejectedReason}` : '.'} <Link href="/contact" className="font-semibold underline">Contact e-resi</Link></p>}
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'opportunities', label: 'Campaigns' }, { key: 'leads', label: 'Leads' }, { key: 'earnings', label: 'Earnings' }, { key: 'api', label: 'API & webhooks' }]} />
      <div className="mt-4">
        {tab === 'opportunities' && <Opportunities who="partner" base="/account/partner/campaigns" />}
        {tab === 'leads' && <Leads />}
        {tab === 'earnings' && <Earnings who="partner" />}
        {tab === 'api' && <Api webhookUrl={me.webhookUrl} secret={me.webhookSecret ?? null} onChange={() => void refetch()} approved={me.status === 'APPROVED'} />}
      </div>
    </div>
  );
}

function Leads() {
  const { data: opps = [] } = useQuery({ queryKey: ['x-opps', 'partner', ''], queryFn: () => exchangePartner.opportunities() });
  const { data = [], refetch } = useQuery({ queryKey: ['x-leads', 'partner'], queryFn: () => exchangePartner.leads() });
  const joined = opps.filter((o) => o.joined && o.kind === 'LEAD');
  const blank = { campaignId: '', name: '', phone: '', email: '', budget: '', timeline: '', message: '', consent: false };
  const [f, setF] = useState(blank);
  const [msg, setMsg] = useState('');
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
      <section className={cn(card, 'self-start space-y-2.5')}>
        <p className="text-[16px] font-bold">Send a lead</p>
        {!joined.length ? <p className="text-[14px] text-[var(--s-muted)]">Join a lead campaign first.</p> : <>
          <select value={f.campaignId} onChange={(e) => setF({ ...f, campaignId: e.target.value })} aria-label="Campaign" className={input}><option value="">Campaign…</option>{joined.map((o) => <option key={o.id} value={o.id}>{o.property.name} · {money(o.costPerLead)}</option>)}</select>
          <input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Name" aria-label="Name" className={input} />
          <input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="Phone" aria-label="Phone" className={input} />
          <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="Email" aria-label="Email" className={input} />
          <div className="grid grid-cols-2 gap-2"><input value={f.budget} onChange={(e) => setF({ ...f, budget: e.target.value })} placeholder="Budget" aria-label="Budget" className={input} /><input value={f.timeline} onChange={(e) => setF({ ...f, timeline: e.target.value })} placeholder="Buying when" aria-label="Buying when" className={input} /></div>
          <textarea value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} placeholder="What they asked" aria-label="Message" rows={2} className={cn(input, 'h-auto py-2.5')} />
          <label className="flex cursor-pointer items-start gap-2.5 text-[13.5px]"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} className="mt-0.5 h-4.5 w-4.5 accent-black" /> They agreed to be contacted by the developer.</label>
          <button type="button" disabled={!f.campaignId || !f.name || !f.phone || !f.consent} className={cn(btn, 'w-full')} onClick={async () => {
            setMsg('');
            try { const r = await exchangePartner.submitLead({ ...f, email: f.email || undefined, budget: f.budget || undefined, timeline: f.timeline || undefined, message: f.message || undefined }); setMsg(r.status === 'ACCEPTED' ? `Accepted: you earn ${money(r.earning)}.` : r.status === 'REJECTED' ? `Not accepted: ${r.reason}` : 'Received; being checked.'); setF({ ...blank, campaignId: f.campaignId }); void refetch(); } catch (e) { setMsg(errorOf(e)); }
          }}>Send lead</button>
          {msg && <p className="text-[13.5px]">{msg}</p>}
        </>}
      </section>
      <section className={card}>
        <p className="mb-2 text-[16px] font-bold">Sent leads</p>
        {!data.length ? <p className="text-[14px] text-[var(--s-muted)]">None yet.</p> : data.map((l) => (
          <p key={l.id} className="flex items-center justify-between gap-2 border-t border-[var(--s-hair)] py-2.5 text-[14px] first:border-0">
            <span className="min-w-0"><b>{l.name}</b> <span className="text-[12.5px] text-[var(--s-muted)]">· {l.campaign?.name} · {day(l.createdAt)}{l.rejectReason ? ` · ${l.rejectReason}` : ''}</span></span>
            <span className="flex shrink-0 items-center gap-2">{l.amount > 0 && <b>{money(l.amount)}</b>}<Status s={l.status} /></span>
          </p>
        ))}
      </section>
    </div>
  );
}

function Api({ webhookUrl, secret, approved, onChange }: { webhookUrl: string | null; secret: string | null; approved: boolean; onChange: () => void }) {
  const { data: keys = [], refetch } = useQuery({ queryKey: ['x-keys'], queryFn: exchangePartner.keys });
  const [fresh, setFresh] = useState<string | null>(null);
  const [hook, setHook] = useState(webhookUrl ?? '');
  const [msg, setMsg] = useState('');
  const copy = (t: string) => void navigator.clipboard?.writeText(t);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={card}>
        <p className="text-[16px] font-bold">API keys</p>
        <p className="mb-3 text-[13.5px] text-[var(--s-muted)]">Send the key in the <code>X-Api-Key</code> header. Keep it secret; it is shown once.</p>
        {fresh && <div className="mb-3 rounded-xl bg-[#fef7e0] p-3 text-[13px]"><p className="font-bold">Copy your new key now</p><p className="mt-1 flex items-center gap-2 break-all font-mono">{fresh}<button type="button" onClick={() => copy(fresh)} aria-label="Copy" className="shrink-0 cursor-pointer"><Copy size={15} /></button></p></div>}
        {keys.map((k) => (
          <p key={k.id} className="flex items-center justify-between gap-2 border-t border-[var(--s-hair)] py-2 text-[14px] first:border-0">
            <span><span className="font-mono">erx_{k.prefix}_…</span> <span className="text-[12.5px] text-[var(--s-muted)]">{k.label ?? ''} · {k.revokedAt ? 'revoked' : k.lastUsedAt ? `used ${day(k.lastUsedAt)}` : 'never used'}</span></span>
            {!k.revokedAt && <button type="button" className="cursor-pointer text-[13px] font-semibold text-[#b3261e]" onClick={async () => { await exchangePartner.revokeKey(k.id); void refetch(); }}>Revoke</button>}
          </p>
        ))}
        <button type="button" disabled={!approved} className={cn(btn, 'mt-3')} onClick={async () => { try { const r = await exchangePartner.createKey(); setFresh(r.key); void refetch(); } catch (e) { setMsg(errorOf(e)); } }}>New key</button>
      </section>
      <section className={card}>
        <p className="text-[16px] font-bold">Webhook</p>
        <p className="mb-3 text-[13.5px] text-[var(--s-muted)]">We POST lead, buyer and sale updates here, signed in <code>X-Eresi-Signature</code> (HMAC-SHA256 of the body with your secret).</p>
        <div className="flex gap-2"><input value={hook} onChange={(e) => setHook(e.target.value)} placeholder="https://your-site.com/eresi-hook" aria-label="Webhook URL" className={input} /><button type="button" className={ghost} onClick={async () => { setMsg(''); try { await exchangePartner.update({ webhookUrl: hook }); setMsg('Saved.'); onChange(); } catch (e) { setMsg(errorOf(e)); } }}>Save</button></div>
        {secret && <p className="mt-2 break-all text-[12.5px] text-[var(--s-muted)]">Secret: <span className="font-mono">{secret}</span></p>}
        {msg && <p className="mt-2 text-[13.5px]">{msg}</p>}
      </section>
      <section className={cn(card, 'lg:col-span-2')}>
        <p className="mb-2 text-[16px] font-bold">Endpoints</p>
        <pre className="overflow-x-auto rounded-xl bg-[#111] p-4 text-[12.5px] leading-6 text-white">{`Base: https://api.e-resi.com/exchange/v1
GET  /inventory               developments in campaigns open to you
GET  /campaigns               campaigns (?kind=LEAD|SALES&area=)
POST /campaigns/:id/join      { "accept": true }
POST /leads                   { campaignId, name, phone, email?, message?, consent: true, budget?, timeline? }
                              header Idempotency-Key: <your id>  → { id, status, reason, earning }
GET  /leads                   (?campaignId=&status=)
POST /prospects               { campaignId, name, phone, email?, unitLabel?, notes?, consent: true }
GET  /prospects
GET  /earnings                wallet, payouts and movements`}</pre>
        <p className="mt-2 text-[12.5px] text-[var(--s-faint)]">Leads must come with the person’s consent. Duplicates, people the developer already knows and invalid numbers are not paid. <Link href="/terms" className="underline">Terms</Link></p>
      </section>
    </div>
  );
}
