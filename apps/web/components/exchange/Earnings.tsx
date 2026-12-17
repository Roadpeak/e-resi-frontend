'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { exchangeFor } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { btn, card, day, errorOf, ghost, input, label, money, Stat, Status } from './ui';

const KIND: Record<string, string> = {
  'lead.accepted': 'Lead accepted', 'lead.credited': 'Lead cleared', 'lead.reversed': 'Lead reversed', 'sale.commission': 'Sale confirmed', 'sale.paid': 'Commission paid by developer',
  'payout.requested': 'Payout requested', 'payout.paid': 'Payout sent', 'payout.failed': 'Payout failed',
};

/** A partner's wallet: what's pending, what can be withdrawn, payouts and every movement. */
export function Earnings({ who }: { who: 'agent' | 'partner' }) {
  const api = exchangeFor(who);
  const { data: w, refetch } = useQuery({ queryKey: ['x-wallet', who], queryFn: api.wallet });
  const [edit, setEdit] = useState(false);
  const [method, setMethod] = useState('MPESA');
  const [account, setAccount] = useState('');
  const [msg, setMsg] = useState('');
  if (!w) return <div className={cn(card, 'h-40 animate-pulse')} />;
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Available" value={money(w.available)} note="Ready to withdraw" />
        <Stat label="Pending" value={money(w.pending)} note="In review or awaiting developer payment" />
        <Stat label="Paid out" value={money(w.paid)} note={w.inPayout ? `${money(w.inPayout)} on the way` : undefined} />
        <Stat label="Earned in total" value={money(w.total)} note={w.reversed ? `${money(w.reversed)} reversed` : undefined} />
      </div>

      <section className={cn(card, 'mt-4')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[16px] font-bold">Withdraw</p>
            <p className="text-[13.5px] text-[var(--s-muted)]">{w.payoutAccount ? `To ${w.payoutMethod === 'BANK' ? 'bank' : 'M-Pesa'} ${w.payoutAccount}` : 'Add where to send your money'} · minimum {money(w.minPayout)}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={ghost} onClick={() => { setEdit(!edit); setMethod(w.payoutMethod); setAccount(w.payoutAccount ?? ''); }}>Payout details</button>
            <button type="button" className={btn} disabled={w.available < w.minPayout || !w.payoutAccount} onClick={async () => { setMsg(''); try { await api.payout(); setMsg('Requested. e-resi sends payouts within 2 working days.'); void refetch(); } catch (e) { setMsg(errorOf(e)); } }}>Withdraw {money(w.available)}</button>
          </div>
        </div>
        {edit && (
          <div className="mt-4 grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
            <label><span className={label}>Method</span><select value={method} onChange={(e) => setMethod(e.target.value)} className={input}><option value="MPESA">M-Pesa</option><option value="BANK">Bank</option></select></label>
            <label><span className={label}>{method === 'BANK' ? 'Bank, branch and account (name and number)' : 'M-Pesa number'}</span><input value={account} onChange={(e) => setAccount(e.target.value)} className={input} /></label>
            <button type="button" className={btn} onClick={async () => { try { await api.update({ payoutMethod: method, payoutAccount: account }); setEdit(false); void refetch(); } catch (e) { setMsg(errorOf(e)); } }}>Save</button>
          </div>
        )}
        {msg && <p className="mt-2 text-[13.5px] text-[var(--s-muted)]">{msg}</p>}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <p className="mb-2 text-[16px] font-bold">By campaign</p>
          {!w.byCampaign.length ? <p className="text-[14px] text-[var(--s-muted)]">Nothing earned yet.</p> : w.byCampaign.map((c) => <p key={c.campaignId ?? c.name} className="flex justify-between border-t border-[var(--s-hair)] py-2 text-[14px] first:border-0"><span>{c.name}</span><b className="tabular-nums">{money(c.earned)}</b></p>)}
          {w.payouts.length > 0 && <>
            <p className="mb-2 mt-5 text-[16px] font-bold">Payouts</p>
            {w.payouts.map((p) => <p key={p.id} className="flex items-center justify-between gap-2 border-t border-[var(--s-hair)] py-2 text-[14px] first:border-0"><span>{day(p.requestedAt)}{p.reference ? ` · ${p.reference}` : ''}{p.failureReason ? ` · ${p.failureReason}` : ''}</span><span className="flex items-center gap-2"><b className="tabular-nums">{money(p.amount)}</b><Status s={p.status} /></span></p>)}
          </>}
        </section>
        <section className={card}>
          <p className="mb-2 text-[16px] font-bold">Activity</p>
          {!w.transactions.length ? <p className="text-[14px] text-[var(--s-muted)]">No activity yet.</p> : w.transactions.map((t) => (
            <p key={t.id} className="flex justify-between gap-2 border-t border-[var(--s-hair)] py-2 text-[14px] first:border-0">
              <span>{KIND[t.kind] ?? t.kind} <span className="text-[12.5px] text-[var(--s-faint)]">· {t.account} · {day(t.at)}</span></span>
              <b className={cn('tabular-nums', t.amount < 0 && 'text-[var(--s-muted)]')}>{t.amount > 0 ? '+' : ''}{money(t.amount, t.currency)}</b>
            </p>
          ))}
        </section>
      </div>
    </div>
  );
}
