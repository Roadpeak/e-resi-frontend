'use client';

import { SplitBar } from '../../../../../components/admin/charts';
import { Card, Loading, Note, PageHead, SearchBox, Stat, btnQuiet, card } from '../../../../../components/admin/ui';
import { StudioPills } from '../../../../../components/studio/studio';
import { useFromUrl } from '../../../../../components/admin/ui';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { billingApi, type Invoice } from '../../../../../lib/api/billing';
import { ApiError } from '../../../../../lib/api/client';
import { InvoiceTable, money } from '../../../../../components/billing/InvoiceTable';


const FILTERS = [
  { key: '', label: 'All' },
  { key: 'OVERDUE', label: 'Overdue' },
  { key: 'ISSUED', label: 'Awaiting payment' },
  { key: 'PAID', label: 'Paid' },
  { key: 'WAIVED', label: 'Waived' },
  { key: 'DRAFT', label: 'Not issued' },
];

const KINDS = [
  { key: '', label: 'Every kind' },
  { key: 'SUBSCRIPTION', label: 'Listing fees' },
  { key: 'PRODUCTION', label: 'Production' },
  { key: 'DOMAIN', label: 'Domains' },
];

export default function AdminInvoices() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [q, setQ] = useState('');
  useFromUrl('q', setQ);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const { data: invoices, isLoading } = useQuery({
    queryKey: ['admin-invoices', status, kind, q],
    queryFn: () => billingApi.allInvoices({ status, kind, q }),
  });

  const flash = (m: string) => {
    setToast(m);
    setError('');
    setTimeout(() => setToast(''), 6000);
  };

  const remind = useMutation({
    mutationFn: (invoice: Invoice) => billingApi.remindInvoice(invoice.id),
    onSuccess: (inv) => {
      queryClient.invalidateQueries({ queryKey: ['admin-invoices'] });
      flash(
        `Reminder sent for ${inv.number}. The customer has been warned that access ends `
        + `${inv.terminatesAt ? new Date(inv.terminatesAt).toLocaleDateString() : 'in five days'}.`,
      );
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not send the reminder'),
  });

  const dispatch = useMutation({
    mutationFn: () => billingApi.dispatchInvoices(),
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: ['admin-invoices'] });
      flash(`${r.issued} invoice${r.issued === 1 ? '' : 's'} issued, ${r.markedOverdue} marked overdue.`);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Dispatch failed'),
  });

  const [waiving, setWaiving] = useState<Invoice | null>(null);

  const rows = invoices ?? [];
  const outstanding = rows.filter((i) => i.status === 'ISSUED' || i.status === 'OVERDUE');
  const currency = rows[0]?.currency ?? 'KES';

  const outstandingTotal = outstanding.reduce((n, i) => n + i.total, 0);
  const count = (st: string) => rows.filter((i) => i.status === st).length;

  return (
    <div>
      <PageHead title="Invoices" sub="Listing fees go out three days before they’re due; filming as soon as it’s ordered. Receipts follow by themselves.">
        <button type="button" onClick={() => dispatch.mutate()} disabled={dispatch.isPending} className={btnQuiet}>{dispatch.isPending ? 'Sending…' : 'Send due invoices now'}</button>
      </PageHead>
      <Note note={toast ? { ok: true, text: toast } : error ? { ok: false, text: error } : null} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Still to pay" value={money(outstandingTotal, currency)} icon="account_balance_wallet" note={`${outstanding.length} invoices`} />
        <Stat label="Overdue" value={count('OVERDUE')} icon="warning" hot={count('OVERDUE') > 0} />
        <Stat label="Paid" value={count('PAID')} icon="task_alt" />
        <Stat label="Waived" value={count('WAIVED')} icon="redeem" />
        <Stat label="Not sent yet" value={count('DRAFT')} icon="draft" />
      </div>
      <Card className="mt-4" title="Where invoices stand">
        <SplitBar rows={[{ label: 'Paid', value: count('PAID') }, { label: 'Waiting', value: count('ISSUED') }, { label: 'Overdue', value: count('OVERDUE') }, { label: 'Waived', value: count('WAIVED') }, { label: 'Not sent', value: count('DRAFT') }].filter((r) => r.value).sort((a, b) => b.value - a.value)} />
      </Card>

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-2">
        <StudioPills onGround label="Show" value={status} onChange={setStatus} options={FILTERS} />
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-9 cursor-pointer rounded-full bg-[var(--s-card)] px-4 text-[14px] font-semibold text-[var(--s-ink)]">
          {KINDS.map((k) => <option key={k.key} value={k.key}>{k.label}</option>)}
        </select>
        <SearchBox value={q} onChange={setQ} placeholder="Invoice number or customer" className="ml-auto max-sm:w-full" />
      </div>

      <div className={card}>
        {isLoading ? <Loading /> : (
          <InvoiceTable
            invoices={rows}
            showCustomer
            onRemind={(inv) => { setError(''); remind.mutate(inv); }}
            remindingId={remind.isPending ? remind.variables?.id : null}
            onWaive={(inv) => { setError(''); setWaiving(inv); }}
          />
        )}
      </div>
      {waiving && (
        <WaiveDialog
          invoice={waiving}
          onClose={() => setWaiving(null)}
          onDone={(inv) => {
            setWaiving(null);
            queryClient.invalidateQueries({ queryKey: ['admin-invoices'] });
            flash(`${inv.number} waived for ${inv.billedToName}. Recorded in the audit log.`);
          }}
        />
      )}
    </div>
  );
}

/**
 * Waive a monthly listing-fee invoice: the reason is kept on the invoice and
 * in the audit log; the passcode is checked by the server (never stored in
 * the page), and a wrong one is logged too.
 */
function WaiveDialog({ invoice, onClose, onDone }: { invoice: Invoice; onClose: () => void; onDone: (inv: Invoice) => void }) {
  const [reason, setReason] = useState('');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const waive = useMutation({
    mutationFn: () => billingApi.waiveInvoice(invoice.id, { passcode, reason: reason.trim() }),
    onSuccess: onDone,
    onError: (e) => { setError(e instanceof ApiError ? e.message : 'Could not waive this invoice'); setPasscode(''); },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="waive-title">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-black/40" />
      <form
        onSubmit={(e) => { e.preventDefault(); setError(''); waive.mutate(); }}
        className="relative w-full max-w-md rounded-3xl bg-[var(--s-card)] p-6 shadow-2xl"
      >
        <h2 id="waive-title" className="text-[20px] font-normal text-[#202124]">Waive listing fee</h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-[#5f6368]">
          <span className="font-medium text-[#202124]">{invoice.number}</span> for {invoice.billedToName} ·{' '}
          <span className="font-medium text-[#202124]">{money(invoice.total, invoice.currency)}</span>. The invoice is marked
          cleared on waiver, any suspension for non-payment is lifted, and the waiver is recorded in the audit log.
        </p>
        <label htmlFor="waive-reason" className="mt-5 block text-[13px] font-medium text-[#5f6368]">Reason</label>
        <textarea
          id="waive-reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          maxLength={500}
          placeholder="e.g. Launch promotion — first month free"
          className="mt-1.5 w-full resize-none rounded-xl border border-[#dadce0] px-3.5 py-2.5 text-[14px] text-[#202124] outline-none focus:border-[#1a73e8]"
          autoFocus
        />
        <label htmlFor="waive-passcode" className="mt-4 block text-[13px] font-medium text-[#5f6368]">Waiver passcode</label>
        <input
          id="waive-passcode"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={passcode}
          onChange={(e) => setPasscode(e.target.value.replace(/\s/g, ''))}
          maxLength={32}
          className="mt-1.5 w-40 rounded-xl border border-[#dadce0] px-3.5 py-2.5 text-[16px] tracking-[0.3em] text-[#202124] outline-none focus:border-[#1a73e8]"
        />
        {error && <p className="mt-3 rounded-xl bg-[#fce8e6] px-4 py-2.5 text-[13.5px] text-[#c5221f]">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2 text-[14px] font-medium text-[#5f6368] hover:bg-[#f1f3f4]">Cancel</button>
          <button
            type="submit"
            disabled={waive.isPending || reason.trim().length < 3 || !passcode}
            className="rounded-full bg-[#8430ce] px-5 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#7627bb] disabled:opacity-50"
          >
            {waive.isPending ? 'Waiving…' : 'Waive invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}
