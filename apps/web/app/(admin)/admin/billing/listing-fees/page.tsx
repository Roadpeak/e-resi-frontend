'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { billingApi } from '../../../../../lib/api/billing';
import { ApiError } from '../../../../../lib/api/client';
import { SplitBar } from '../../../../../components/admin/charts';
import { Avatar, Card, Chip, Empty, Loading, Note, PageHead, Stat, Table, btnRed, card, money } from '../../../../../components/admin/ui';


/** The month just ended — fees are billed in arrears, so this is the usual target. */
function defaultPeriod(): string {
  const d = new Date();
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
}

export default function AdminListingFees() {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState(defaultPeriod);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const { data: report, isLoading } = useQuery({
    queryKey: ['listing-fees', period],
    queryFn: () => billingApi.listingFeeReport(period),
    // A period that has never run 404s — that is a normal state, not an error.
    retry: false,
  });

  const run = useMutation({
    mutationFn: () => billingApi.runListingFees(period),
    onSuccess: (r) => {
      setError('');
      setToast(
        `${r.charged} charged, ${r.failed} failed, ${r.skipped} skipped, `
        + `${r.alreadyDone} already settled — ${money(r.totalCollected, r.currency)} collected`,
      );
      queryClient.invalidateQueries({ queryKey: ['listing-fees', period] });
      setTimeout(() => setToast(''), 8000);
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : 'The billing run could not be started'),
  });

  const totals = report?.totals;

  const runs = report?.runs ?? [];
  return (
    <div>
      <PageHead title="Listing fees" sub="Charged monthly in arrears against each developer&apos;s card. Runs automatically on the 1st; a manual run never double-charges.">
        <input type="month" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Month" className="h-9 rounded-lg bg-[var(--s-card)] px-3 text-[14px] font-semibold text-[var(--s-ink)]" />
        <button type="button" onClick={() => run.mutate()} disabled={run.isPending} className={btnRed}>{run.isPending ? 'Collecting…' : 'Collect now'}</button>
      </PageHead>
      <Note note={toast ? { ok: true, text: toast } : error ? { ok: false, text: error } : null} />

      {totals && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Collected" value={money(totals.collected, totals.currency)} icon="payments" />
            <Stat label="Paid" value={totals.paid} icon="task_alt" />
            <Stat label="Failed" value={totals.failed} icon="error" hot={totals.failed > 0} />
            <Stat label="Skipped" value={totals.skipped} icon="skip_next" />
          </div>
          <Card title="This month at a glance"><SplitBar rows={[{ label: 'Paid', value: totals.paid }, { label: 'Failed', value: totals.failed }, { label: 'Skipped', value: totals.skipped }].filter((r) => r.value)} /></Card>
        </div>
      )}

      <div className={`${card} mt-4`}>
        {isLoading ? <Loading /> : !runs.length ? <Empty>Nothing collected for {period} yet.</Empty> : (
          <Table rows={runs} rowKey={(r) => r.id}
            cols={[
              { label: 'Developer', cell: (r) => <span className="flex items-center gap-3"><Avatar name={r.developer.companyName} size={34} /><span className="font-semibold text-[var(--s-ink)]">{r.developer.companyName}</span></span> },
              { label: 'Listings', className: 'text-right tabular-nums', cell: (r) => r.listingCount },
              { label: 'Amount', className: 'text-right tabular-nums font-semibold', cell: (r) => (r.amount > 0 ? money(r.amount, r.currency) : '–') },
              { label: 'Status', cell: (r) => <Chip status={r.status} /> },
              { label: 'Detail', hideSm: true, cell: (r) => <span className="text-[13px] text-[var(--s-muted)]">{r.failureText ? `${r.failureText}${r.attempts > 1 ? ` · ${r.attempts} tries` : ''}` : r.reference ?? '–'}</span> },
            ]} />
        )}
      </div>
    </div>
  );
}
