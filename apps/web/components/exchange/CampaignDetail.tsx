'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { exchangeDev, type Campaign, type Prospect } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { InvoicePay } from './InvoicePay';
import { btn, card, day, Empty, errorOf, ghost, Head, input, label, money, Stat, Status, Tabs, words } from './ui';

type Tab = 'overview' | 'leads' | 'partners' | 'buyers' | 'history';

/** One campaign for its developer: money, leads or buyers, partners, and every change. */
export function CampaignDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const sp = useSearchParams();
  const { data: c, refetch } = useQuery({ queryKey: ['x-dev-campaign', id], queryFn: () => exchangeDev.campaign(id) });
  const [tab, setTab] = useState<Tab>((sp.get('tab') as Tab) || 'overview');
  const [err, setErr] = useState('');
  const refresh = () => { void refetch(); void qc.invalidateQueries({ queryKey: ['x-dev-campaigns'] }); };
  const act = useMutation({ mutationFn: (f: () => Promise<unknown>) => f(), onSuccess: refresh, onError: (e) => setErr(errorOf(e)) });
  if (!c) return <div className={cn(card, 'h-40 animate-pulse')} />;
  const lead = c.kind === 'LEAD';
  const buyers = Object.values(c.stats.prospects).reduce((n, v) => n + (v ?? 0), 0);

  const actions = (
    <div className="flex flex-wrap gap-2">
      {c.status === 'DRAFT' && <button type="button" className={btn} onClick={() => act.mutate(() => exchangeDev.publish(c.id))}>{lead ? 'Fund and start' : 'Publish'}</button>}
      {c.status === 'ACTIVE' && <button type="button" className={ghost} onClick={() => act.mutate(() => exchangeDev.status(c.id, 'PAUSED'))}>Pause</button>}
      {c.status === 'PAUSED' && <button type="button" className={btn} onClick={() => act.mutate(() => exchangeDev.status(c.id, 'ACTIVE'))}>Resume</button>}
      {['ACTIVE', 'PAUSED', 'EXHAUSTED'].includes(c.status) && <button type="button" className={ghost} onClick={() => act.mutate(() => exchangeDev.status(c.id, 'COMPLETED'))}>End campaign</button>}
    </div>
  );

  return (
    <div>
      <Head title={c.name} sub={`${lead ? 'Lead campaign' : 'Sales campaign'} · ${c.property?.name ?? ''}`} back={{ href: '/dashboard/exchange', label: 'Exchange' }} action={actions} />
      <div className="mb-4 flex items-center gap-2"><Status s={c.status} />{err && <span className="text-[13.5px] font-semibold text-[#b3261e]">{err}</span>}</div>

      {lead && c.status === 'DRAFT' && c.invoice && ['ISSUED', 'OVERDUE'].includes(c.invoice.status) && (
        <section className={cn(card, 'mb-4 border-2 border-[var(--s-ink)]')}>
          <p className="text-[16px] font-bold">Pay the budget to start: {money(c.invoice.total, c.invoice.currency)}</p>
          <p className="mb-3 mt-0.5 text-[13.5px] text-[var(--s-muted)]">Invoice {c.invoice.number}. The budget is held for this campaign and only spent on accepted leads.</p>
          <InvoicePay invoiceId={c.invoice.id} onPaid={refresh} />
        </section>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {lead ? <>
          <Stat label="Budget" value={money(c.budget)} note={c.fundedAt ? `Funded ${day(c.fundedAt)}` : 'Not funded yet'} />
          <Stat label="Spent" value={money(c.spent)} note={`${money(c.remaining)} left`} />
          <Stat label="Paid leads" value={c.stats.paidLeads} note={`${money(c.costPerLead)} each`} />
          <Stat label="Rejected or held" value={(c.stats.leads.REJECTED ?? 0) + (c.stats.leads.UNDER_REVIEW ?? 0)} note="Not charged" />
        </> : <>
          <Stat label="Commission" value={c.commissionType === 'PERCENT' ? `${c.commission}%` : money(c.commission)} note="Per completed sale" />
          <Stat label="Registered buyers" value={buyers} note={`${c.stats.prospects.PENDING ?? 0} waiting for you`} />
          <Stat label="Sales" value={c.stats.sales} note={money(c.stats.salesValue)} />
          <Stat label="Commission owed" value={money(c.stats.commissionOwed)} />
        </>}
      </div>

      <div className="mt-5"><Tabs value={tab} onChange={setTab} tabs={[
        { key: 'overview', label: 'Terms' },
        lead ? { key: 'leads', label: 'Leads', count: Object.values(c.stats.leads).reduce((n, v) => n + (v ?? 0), 0) } : { key: 'buyers', label: 'Buyers', count: buyers },
        { key: 'partners', label: 'Partners', count: c.participants },
        { key: 'history', label: 'History' },
      ]} /></div>
      <div className="mt-4">
        {tab === 'overview' && <Terms c={c} />}
        {tab === 'leads' && <Leads c={c} onChange={refresh} />}
        {tab === 'buyers' && <Buyers c={c} onChange={refresh} />}
        {tab === 'partners' && <Partners c={c} />}
        {tab === 'history' && <History id={c.id} />}
      </div>
    </div>
  );
}

function Terms({ c }: { c: Campaign }) {
  const rows: [string, React.ReactNode][] = c.kind === 'LEAD' ? [
    ['Paid per lead', money(c.costPerLead)],
    ['A lead must include', ['name', 'phone', 'consent', c.leadRequirements?.email && 'email', c.leadRequirements?.budget && 'budget', c.leadRequirements?.timeline && 'timeline'].filter(Boolean).join(', ')],
    ['Notes for partners', c.leadRequirements?.note || '–'],
  ] : [
    ['Commission', c.commissionType === 'PERCENT' ? `${c.commission}% of the sale price` : `${money(c.commission)} per sale`],
    ['Asking price', money(c.askingPrice)], ['Units included', c.inventory ?? 'All'], ['Buyer protection', `${c.protectionDays} days`],
    ['When it is paid', c.conditions || '–'],
  ];
  return (
    <section className={card}>
      <dl className="divide-y divide-[var(--s-hair)]">
        {[...rows, ['Open to', c.openToAll ? 'Every approved partner' : `${c.allowedPartnerIds.length} chosen partners`], ['Runs', `${day(c.startsAt ?? c.createdAt)} – ${c.endsAt ? day(c.endsAt) : 'until ended'}`]].map(([k, v]) => (
          <div key={String(k)} className="grid gap-1 py-3 sm:grid-cols-[200px_1fr]"><dt className="text-[13.5px] font-semibold text-[var(--s-muted)]">{k}</dt><dd className="whitespace-pre-line text-[14.5px]">{v}</dd></div>
        ))}
      </dl>
      {c.status !== 'DRAFT' && <p className="mt-3 text-[13px] text-[var(--s-muted)]">Terms partners accepted don’t change while the campaign runs.</p>}
    </section>
  );
}

function Leads({ c, onChange }: { c: Campaign; onChange: () => void }) {
  const { data = [], refetch } = useQuery({ queryKey: ['x-dev-leads', c.id], queryFn: () => exchangeDev.leads(c.id) });
  const [disputing, setDisputing] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState('');
  if (!data.length) return <Empty title="No leads yet" body="Leads appear here as partners send them. Each one is checked before it is charged." />;
  return (
    <div className="space-y-2">
      {data.map((l) => (
        <div key={l.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold">{l.name} <span className="font-normal text-[var(--s-muted)]">· {l.phone}{l.email ? ` · ${l.email}` : ''}</span></p>
              <p className="text-[13px] text-[var(--s-muted)]">{l.partner?.name} · {words(l.source)} · {day(l.createdAt)}{l.extra?.budget ? ` · budget ${l.extra.budget}` : ''}{l.extra?.timeline ? ` · ${l.extra.timeline}` : ''}</p>
            </div>
            <div className="flex items-center gap-2"><Status s={l.status} />{['ACCEPTED', 'CREDITED', 'DISPUTED'].includes(l.status) && <span className="text-[13.5px] font-bold">{money((l.amount ?? 0) + (l.fee ?? 0))}</span>}</div>
          </div>
          {l.message && <p className="mt-2 whitespace-pre-line rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[14px]">{l.message}</p>}
          {l.rejectReason && <p className="mt-2 text-[13.5px] text-[var(--s-muted)]">Not charged: {l.rejectReason}</p>}
          {l.disputeReason && <p className="mt-2 text-[13.5px] text-[#8a5300]">You disputed: {l.disputeReason}</p>}
          {l.status === 'ACCEPTED' && l.reviewUntil && new Date(l.reviewUntil) > new Date() && (disputing === l.id ? (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What’s wrong with this lead?" className={input} />
              <button type="button" className={btn} onClick={async () => { setErr(''); try { await exchangeDev.dispute(l.id, reason); setDisputing(null); setReason(''); void refetch(); onChange(); } catch (e) { setErr(errorOf(e)); } }}>Send dispute</button>
            </div>
          ) : <button type="button" onClick={() => setDisputing(l.id)} className="mt-2 cursor-pointer text-[13.5px] font-semibold text-[var(--s-muted)] underline">Dispute until {day(l.reviewUntil)}</button>)}
          {disputing === l.id && err && <p className="mt-1 text-[13px] text-[#b3261e]">{err}</p>}
        </div>
      ))}
    </div>
  );
}

const DEV_STEPS = ['CONTACTED', 'VIEWING', 'NEGOTIATION', 'RESERVED', 'PAYMENT', 'LOST'];

function Buyers({ c, onChange }: { c: Campaign; onChange: () => void }) {
  const { data = [], refetch } = useQuery({ queryKey: ['x-dev-prospects', c.id], queryFn: () => exchangeDev.prospects(c.id) });
  const [selling, setSelling] = useState<Prospect | null>(null);
  const [err, setErr] = useState('');
  const run = async (f: () => Promise<unknown>) => { setErr(''); try { await f(); void refetch(); onChange(); } catch (e) { setErr(errorOf(e)); } };
  if (!data.length) return <Empty title="No buyers registered yet" body="Agents and partners register buyers before introducing them. Approve each one to protect it for them." />;
  return (
    <div className="space-y-2">
      {err && <p role="alert" className="text-[14px] font-semibold text-[#b3261e]">{err}</p>}
      {data.map((p) => (
        <div key={p.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[15.5px] font-bold">{p.name} <span className="font-normal text-[var(--s-muted)]">· {p.phone}</span></p>
              <p className="text-[13px] text-[var(--s-muted)]">by {p.partner?.name} · registered {day(p.createdAt)}{p.unitLabel ? ` · wants ${p.unitLabel}` : ''}{p.protectedUntil ? ` · protected until ${day(p.protectedUntil)}` : ''}</p>
              {p.flags.includes('existing-developer-contact') && <p className="mt-1 text-[13px] font-semibold text-[#8a5300]">This number already enquired with you in the last year. You may decline as an existing customer.</p>}
            </div>
            <Status s={p.status} />
          </div>
          {p.notes && <p className="mt-2 text-[14px] text-[var(--s-text)]">{p.notes}</p>}
          {p.status === 'PENDING' && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => run(() => exchangeDev.decide(p.id, true))}>Approve</button>
              <button type="button" className={ghost} onClick={() => { const r = window.prompt('Why decline this buyer? The partner sees this.'); if (r) void run(() => exchangeDev.decide(p.id, false, r)); }}>Decline</button>
            </div>
          )}
          {p.approvedAt && !['SOLD', 'LOST', 'DECLINED'].includes(p.status) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select value="" onChange={(e) => e.target.value && run(() => exchangeDev.step(p.id, e.target.value))} className={cn(input, 'h-10 w-auto')}>
                <option value="">Move to…</option>{DEV_STEPS.map((s) => <option key={s} value={s}>{words(s)}</option>)}
              </select>
              <button type="button" className={btn} onClick={() => setSelling(p)}>Confirm sale</button>
            </div>
          )}
          {p.sale && <p className="mt-2 text-[14px]">Sold: unit {p.sale.unitRef} · commission {money(p.sale.commission)} · <Status s={p.sale.status} /></p>}
        </div>
      ))}
      {selling && <ConfirmSale c={c} p={selling} onClose={() => setSelling(null)} onDone={() => { setSelling(null); void refetch(); onChange(); }} />}
    </div>
  );
}

function ConfirmSale({ c, p, onClose, onDone }: { c: Campaign; p: Prospect; onClose: () => void; onDone: () => void }) {
  const [unitRef, setUnit] = useState(p.unitLabel ?? '');
  const [amount, setAmount] = useState(String(c.askingPrice ?? ''));
  const [buyerRef, setBuyerRef] = useState('');
  const [evidence, setEvidence] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const sale = Number(amount.replace(/[^\d.]/g, '')) || 0;
  const commission = c.commissionType === 'PERCENT' ? (sale * (c.commission ?? 0)) / 100 : c.commission ?? 0;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 sm:items-center" role="dialog" aria-modal>
      <div className="w-full max-w-lg rounded-t-3xl bg-[var(--s-card,#fff)] p-5 sm:rounded-3xl">
        <h2 className="text-[19px] font-extrabold">Confirm the sale to {p.name}</h2>
        <p className="mt-1 text-[13.5px] text-[var(--s-muted)]">The commission is then invoiced to you. {p.partner?.name} can withdraw it once you’ve paid.</p>
        <div className="mt-4 space-y-3">
          <label className="block"><span className={label}>Unit</span><input value={unitRef} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. B-12" className={input} /></label>
          <label className="block"><span className={label}>Sale price (KES)</span><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={input} /></label>
          <label className="block"><span className={label}>Your sale reference (optional)</span><input value={buyerRef} onChange={(e) => setBuyerRef(e.target.value)} placeholder="Agreement or file number" className={input} /></label>
          <label className="block"><span className={label}>Proof or note (optional)</span><input value={evidence} onChange={(e) => setEvidence(e.target.value)} placeholder="e.g. deposit received 12 Dec" className={input} /></label>
          <p className="rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[14px]">Commission: <b>{money(commission)}</b></p>
        </div>
        {err && <p className="mt-2 text-[13.5px] text-[#b3261e]">{err}</p>}
        <div className="mt-4 flex gap-2">
          <button type="button" disabled={busy || !unitRef.trim() || !sale} className={btn} onClick={async () => { setBusy(true); setErr(''); try { await exchangeDev.sale(p.id, { unitRef, saleAmount: sale, buyerRef: buyerRef || undefined, evidence: evidence || undefined }); onDone(); } catch (e) { setErr(errorOf(e)); setBusy(false); } }}>Confirm sale</button>
          <button type="button" className={ghost} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

function Partners({ c }: { c: Campaign }) {
  if (!c.partners?.length) return <Empty title="No partners yet" body={c.status === 'ACTIVE' ? 'Approved agents and partner sites can see this campaign and join it.' : 'Partners can join once the campaign is live.'} />;
  return (
    <section className={cn(card, 'overflow-x-auto p-0')}>
      <table className="w-full min-w-[560px] text-[14px]">
        <thead><tr className="text-left text-[12.5px] text-[var(--s-muted)]"><th className="px-4 py-3">Partner</th><th>Joined</th>{c.kind === 'LEAD' ? <><th className="text-right">Leads</th><th className="text-right">Accepted</th><th className="px-4 text-right">Earned</th></> : <><th className="text-right">Buyers</th><th className="px-4 text-right">Sales</th></>}</tr></thead>
        <tbody>{c.partners.map((p) => (
          <tr key={p.id} className="border-t border-[var(--s-hair)]">
            <td className="px-4 py-3"><b>{p.name}</b> <span className="text-[12.5px] text-[var(--s-muted)]">{words(p.kind)}{p.status !== 'ACTIVE' ? ` · ${words(p.status)}` : ''}</span></td>
            <td>{day(p.joinedAt)}</td>
            {c.kind === 'LEAD' ? <><td className="text-right tabular-nums">{p.leads}</td><td className="text-right tabular-nums">{p.accepted}</td><td className="px-4 text-right tabular-nums">{money(p.earned)}</td></> : <><td className="text-right tabular-nums">{p.prospects}</td><td className="px-4 text-right tabular-nums">{p.sales}</td></>}
          </tr>
        ))}</tbody>
      </table>
    </section>
  );
}

function History({ id }: { id: string }) {
  const { data = [] } = useQuery({ queryKey: ['x-dev-history', id], queryFn: () => exchangeDev.history(id) });
  return (
    <section className={card}>
      <ul className="divide-y divide-[var(--s-hair)]">
        {data.map((e) => <li key={e.id} className="flex justify-between gap-3 py-2.5 text-[14px]"><span>{words(e.kind.replace('.', '_').toUpperCase())}{e.data?.reason ? `: ${String(e.data.reason)}` : ''}</span><span className="shrink-0 text-[var(--s-muted)]">{new Date(e.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></li>)}
      </ul>
      {!data.length && <p className="text-[14px] text-[var(--s-muted)]">Nothing yet.</p>}
      <p className="mt-3 text-[12.5px] text-[var(--s-faint)]">Every change to this campaign, its leads, buyers and sales is recorded here and can’t be edited. <Link href="/terms" className="underline">Terms</Link></p>
    </section>
  );
}
