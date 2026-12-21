'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { exchangeAdmin } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { btn, card, day, errorOf, ghost, Head, input, label, money, Stat, Status, Tabs, words } from './ui';

type Tab = 'review' | 'payouts' | 'partners' | 'campaigns' | 'settings';

/** Admin → Exchange: approve partners, settle disputes and held leads, send payouts, set the rules. */
export function AdminExchange() {
  const { data: o, refetch } = useQuery({ queryKey: ['x-admin'], queryFn: exchangeAdmin.overview });
  const [tab, setTab] = useState<Tab>('review');
  // Emails and notifications open a tab directly, e.g. ?tab=partners.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t && ['review', 'payouts', 'partners', 'campaigns', 'settings'].includes(t)) setTab(t as Tab);
  }, []);
  const pending = o?.partners.find((p) => p.status === 'PENDING')?._count._all ?? 0;
  const live = o?.campaigns.filter((c) => c.status === 'ACTIVE').reduce((n, c) => n + c._count._all, 0) ?? 0;
  return (
    <div>
      <Head title="Exchange" sub="Lead and sales-commission campaigns between developers and partners." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Live campaigns" value={live} />
        <Stat label="Waiting for a decision" value={(o?.disputes ?? 0) + (o?.held ?? 0)} note={`${o?.disputes ?? 0} disputed · ${o?.held ?? 0} held`} />
        <Stat label="Payouts to send" value={money(o?.payouts.amount)} note={`${o?.payouts.count ?? 0} requests`} />
        <Stat label="e-resi share earned" value={money(o?.fees)} note={`${pending} partner${pending === 1 ? '' : 's'} to verify`} />
      </div>
      <div className="mt-5"><Tabs value={tab} onChange={setTab} tabs={[
        { key: 'review', label: 'Leads to decide', count: (o?.disputes ?? 0) + (o?.held ?? 0) }, { key: 'payouts', label: 'Payouts', count: o?.payouts.count },
        { key: 'partners', label: 'Partners', count: pending }, { key: 'campaigns', label: 'Campaigns' }, { key: 'settings', label: 'Rules' },
      ]} /></div>
      <div className="mt-4">
        {tab === 'review' && <Review onChange={() => void refetch()} />}
        {tab === 'payouts' && <Payouts onChange={() => void refetch()} />}
        {tab === 'partners' && <Partners onChange={() => void refetch()} />}
        {tab === 'campaigns' && <Campaigns />}
        {tab === 'settings' && o && <Settings s={o.settings} onChange={() => void refetch()} />}
      </div>
    </div>
  );
}

function Review({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState<'DISPUTED' | 'UNDER_REVIEW'>('DISPUTED');
  const { data = [], refetch } = useQuery({ queryKey: ['x-admin-leads', status], queryFn: () => exchangeAdmin.leads(status) });
  const [err, setErr] = useState('');
  const decide = async (id: string, accept: boolean) => {
    const reason = accept ? undefined : window.prompt('Reason (the partner sees this)') ?? undefined;
    if (!accept && !reason) return;
    setErr(''); try { await exchangeAdmin.decideLead(id, accept, reason); void refetch(); onChange(); } catch (e) { setErr(errorOf(e)); }
  };
  return (
    <div>
      <div className="mb-3 flex gap-2">{(['DISPUTED', 'UNDER_REVIEW'] as const).map((s) => <button key={s} type="button" onClick={() => setStatus(s)} className={cn('h-9 cursor-pointer rounded-full px-4 text-[13.5px] font-semibold', status === s ? 'bg-[var(--s-ink)] text-white' : 'bg-[var(--s-card)]')}>{s === 'DISPUTED' ? 'Disputed by developer' : 'Held by checks'}</button>)}</div>
      {err && <p className="mb-2 text-[13.5px] text-[#b3261e]">{err}</p>}
      {!data.length ? <p className={cn(card, 'text-[14px] text-[var(--s-muted)]')}>Nothing waiting.</p> : data.map((l) => (
        <div key={l.id} className={cn(card, 'mb-2')}>
          <div className="flex flex-wrap justify-between gap-2">
            <p><b>{l.name}</b> <span className="text-[13px] text-[var(--s-muted)]">· {l.phone} · {l.email ?? 'no email'} · {l.campaign.name} · from {l.partner.name} · {day(l.createdAt)}</span></p>
            <Status s={l.status} />
          </div>
          {l.message && <p className="mt-1 text-[14px]">{l.message}</p>}
          {l.disputeReason && <p className="mt-1 text-[13.5px] text-[#8a5300]">Developer: {l.disputeReason}</p>}
          {l.flags?.length ? <p className="mt-1 text-[13px] text-[var(--s-muted)]">Flags: {l.flags.join(', ')}</p> : null}
          <div className="mt-3 flex gap-2">
            <button type="button" className={btn} onClick={() => decide(l.id, true)}>{l.status === 'DISPUTED' ? 'Keep (partner is paid)' : 'Accept and pay'}</button>
            <button type="button" className={ghost} onClick={() => decide(l.id, false)}>{l.status === 'DISPUTED' ? 'Uphold (refund budget)' : 'Reject'}</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function Payouts({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState('REQUESTED');
  const { data = [], refetch } = useQuery({ queryKey: ['x-admin-payouts', status], queryFn: () => exchangeAdmin.payouts(status) });
  const [err, setErr] = useState('');
  const settle = async (id: string, paid: boolean) => {
    const v = window.prompt(paid ? 'Payment reference (M-Pesa or bank)' : 'Why did it fail?');
    if (!v) return;
    setErr(''); try { await exchangeAdmin.settle(id, paid, paid ? v : undefined, paid ? undefined : v); void refetch(); onChange(); } catch (e) { setErr(errorOf(e)); }
  };
  return (
    <div>
      <div className="mb-3 flex gap-2">{['REQUESTED', 'PAID', 'FAILED'].map((s) => <button key={s} type="button" onClick={() => setStatus(s)} className={cn('h-9 cursor-pointer rounded-full px-4 text-[13.5px] font-semibold', status === s ? 'bg-[var(--s-ink)] text-white' : 'bg-[var(--s-card)]')}>{words(s)}</button>)}</div>
      {err && <p className="mb-2 text-[13.5px] text-[#b3261e]">{err}</p>}
      {!data.length ? <p className={cn(card, 'text-[14px] text-[var(--s-muted)]')}>None.</p> : data.map((p) => (
        <div key={p.id} className={cn(card, 'mb-2 flex flex-wrap items-center justify-between gap-3')}>
          <p><b>{money(p.amount)}</b> to {p.partner.name} <span className="text-[13px] text-[var(--s-muted)]">· {p.method === 'BANK' ? 'Bank' : 'M-Pesa'} {p.account} · {day(p.requestedAt)}{p.reference ? ` · ref ${p.reference}` : ''}</span></p>
          {p.status === 'REQUESTED' ? <div className="flex gap-2"><button type="button" className={btn} onClick={() => settle(p.id, true)}>Mark sent</button><button type="button" className={ghost} onClick={() => settle(p.id, false)}>Failed</button></div> : <Status s={p.status} />}
        </div>
      ))}
    </div>
  );
}

function Partners({ onChange }: { onChange: () => void }) {
  const [status, setStatus] = useState('PENDING');
  const { data = [], refetch } = useQuery({ queryKey: ['x-admin-partners', status], queryFn: () => exchangeAdmin.partners(status || undefined) });
  const set = async (id: string, s: string) => {
    const reason = s === 'APPROVED' ? undefined : window.prompt('Reason (they see this)') ?? undefined;
    if (s !== 'APPROVED' && !reason) return;
    await exchangeAdmin.partnerStatus(id, s, reason); void refetch(); onChange();
  };
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">{['PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED', ''].map((s) => <button key={s || 'all'} type="button" onClick={() => setStatus(s)} className={cn('h-9 cursor-pointer rounded-full px-4 text-[13.5px] font-semibold', status === s ? 'bg-[var(--s-ink)] text-white' : 'bg-[var(--s-card)]')}>{s ? words(s) : 'All'}</button>)}</div>
      {!data.length ? <p className={cn(card, 'text-[14px] text-[var(--s-muted)]')}>None.</p> : data.map((p) => (
        <div key={p.id} className={cn(card, 'mb-2')}>
          <div className="flex flex-wrap justify-between gap-2">
            <p><b>{p.name}</b> <span className="text-[13px] text-[var(--s-muted)]">· {words(p.kind)}{p.agentProfileId ? ' (e-resi agent)' : ''} · {p.contactEmail ?? ''} {p.phone ?? ''} · {p._count.participations} campaigns · {p._count.leads} leads · {p._count.prospects} buyers</span></p>
            <Status s={p.status} />
          </div>
          {p.website && <a href={p.website} target="_blank" rel="noreferrer noopener" className="text-[13.5px] underline">{p.website}</a>}
          {p.description && <p className="mt-1 text-[14px]">{p.description}</p>}
          <div className="mt-3 flex gap-2">
            {p.status !== 'APPROVED' && <button type="button" className={btn} onClick={() => set(p.id, 'APPROVED')}>Approve</button>}
            {p.status === 'PENDING' && <button type="button" className={ghost} onClick={() => set(p.id, 'REJECTED')}>Reject</button>}
            {p.status === 'APPROVED' && <button type="button" className={ghost} onClick={() => set(p.id, 'SUSPENDED')}>Suspend</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

function Campaigns() {
  const { data = [], refetch } = useQuery({ queryKey: ['x-admin-campaigns'], queryFn: exchangeAdmin.campaigns });
  const [err, setErr] = useState('');
  const run = async (f: () => Promise<unknown>) => { setErr(''); try { await f(); void refetch(); } catch (e) { setErr(errorOf(e)); } };
  return (
    <section className={cn(card, 'overflow-x-auto p-0')}>
      {err && <p className="px-4 pt-3 text-[13.5px] text-[#b3261e]">{err}</p>}
      <table className="w-full min-w-[760px] text-[14px]">
        <thead><tr className="text-left text-[12.5px] text-[var(--s-muted)]"><th className="px-4 py-3">Campaign</th><th>Developer</th><th>Terms</th><th className="text-right">Partners</th><th className="text-right">Leads / buyers</th><th className="px-4 text-right">Status</th></tr></thead>
        <tbody>{data.map((c) => (
          <tr key={c.id} className="border-t border-[var(--s-hair)] align-top">
            <td className="px-4 py-3"><b>{c.name}</b><span className="block text-[12.5px] text-[var(--s-muted)]">{c.kind === 'LEAD' ? 'Leads' : 'Sales'} · {c.property?.name}</span></td>
            <td className="py-3">{c.developer.companyName}</td>
            <td className="py-3">{c.kind === 'LEAD' ? `${money(c.budget)} · ${money(c.costPerLead)}/lead` : c.commissionType === 'PERCENT' ? `${c.commission}%` : money(c.commission)}</td>
            <td className="py-3 text-right">{c._count.participations}</td>
            <td className="py-3 text-right">{c.kind === 'LEAD' ? c._count.leads : c._count.prospects}</td>
            <td className="px-4 py-3 text-right">
              <Status s={c.status} />
              <span className="mt-1 flex justify-end gap-2 text-[12.5px] font-semibold">
                {c.kind === 'LEAD' && !c.fundedAt && <button type="button" className="cursor-pointer underline" onClick={() => { const r = window.prompt('Bank transfer reference'); if (r) void run(() => exchangeAdmin.funded(c.id, r)); }}>Mark funded</button>}
                {c.status === 'ACTIVE' && <button type="button" className="cursor-pointer underline" onClick={() => run(() => exchangeAdmin.campaignStatus(c.id, 'PAUSED'))}>Pause</button>}
                {c.status === 'PAUSED' && <button type="button" className="cursor-pointer underline" onClick={() => run(() => exchangeAdmin.campaignStatus(c.id, 'ACTIVE'))}>Resume</button>}
              </span>
            </td>
          </tr>
        ))}</tbody>
      </table>
      {!data.length && <p className="px-4 pb-4 text-[14px] text-[var(--s-muted)]">No campaigns yet.</p>}
    </section>
  );
}

function Settings({ s, onChange }: { s: { feePercent: number; reviewDays: number; duplicateDays: number; minPayout: number }; onChange: () => void }) {
  const [v, setV] = useState({ ...s });
  const [msg, setMsg] = useState('');
  const field = (k: keyof typeof v, l: string, hint: string) => (
    <label className="block"><span className={label}>{l}</span><input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} className={input} /><span className="mt-1 block text-[12.5px] text-[var(--s-faint)]">{hint}</span></label>
  );
  return (
    <section className={cn(card, 'max-w-[640px] space-y-4')}>
      {field('feePercent', 'e-resi share (%)', 'Taken from each lead price and each commission. The partner gets the rest.')}
      {field('reviewDays', 'Dispute window (days)', 'How long a developer can question an accepted lead before it’s paid out.')}
      {field('duplicateDays', 'Duplicate window (days)', 'The same phone about the same development within this time isn’t paid again.')}
      {field('minPayout', 'Smallest payout (KES)', 'Partners can withdraw once they have this much available.')}
      <button type="button" className={btn} onClick={async () => { setMsg(''); try { await exchangeAdmin.settings(v); setMsg('Saved.'); onChange(); } catch (e) { setMsg(errorOf(e)); } }}>Save rules</button>
      {msg && <p className="text-[13.5px]">{msg}</p>}
      <p className="text-[12.5px] text-[var(--s-faint)]">Changes apply to new leads and sales; amounts already recorded don’t change.</p>
    </section>
  );
}
