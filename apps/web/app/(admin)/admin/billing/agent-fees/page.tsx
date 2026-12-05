'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { billingApi } from '../../../../../lib/api/billing';
import { ApiError } from '../../../../../lib/api/client';
import { SplitBar } from '../../../../../components/admin/charts';
import { Avatar, Card, Chip, Empty, Loading, Note, PageHead, Stat, Table, btnRed, card, money } from '../../../../../components/admin/ui';


/** Agent fees are billed for the current month on its 1st. */
function defaultPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/**
 * Mirror of the developer listing-fee report for the agent side: what each
 * period collected agent by agent, with the invoice behind each run, and a
 * manual (idempotent) collection trigger.
 */
export default function AdminAgentFees() {
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState(defaultPeriod);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const { data: report, isLoading } = useQuery({
    queryKey: ['agent-fees-report', period],
    queryFn: () => billingApi.agentFeeReport(period),
    // A period that has never run 404s — that is a normal state, not an error.
    retry: false,
  });

  const run = useMutation({
    mutationFn: () => billingApi.runAgentFees(period),
    onSuccess: (r) => {
      setError('');
      setToast(
        `${r.charged} charged, ${r.failed} failed, ${r.skipped} skipped, `
        + `${r.alreadyDone} already settled — ${money(r.totalCollected, r.currency)} collected`,
      );
      queryClient.invalidateQueries({ queryKey: ['agent-fees-report', period] });
      setTimeout(() => setToast(''), 8000);
    },
    onError: (e) =>
      setError(e instanceof ApiError ? e.message : 'The billing run could not be started'),
  });

  const totals = report?.totals;

  const runs = report?.runs ?? [];
  return (
    <div>
      <PageHead title="Agent fees" sub="Flat monthly fee per listed agent, charged on the 1st. Each run raises an invoice first; agents can also settle by card retry or M-Pesa from their own billing page. A manual run never double-charges.">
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
              { label: 'Agent', cell: (r) => <span className="flex items-center gap-3"><Avatar name={r.agent.displayName} size={34} /><span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{r.agent.displayName}</span><span className="block text-[12.5px] text-[var(--s-faint)]">{r.agent.kind === 'COMPANY' ? 'Agency' : 'Independent'}{r.invoice?.number ? ` · ${r.invoice.number}` : ''}</span></span></span> },
              { label: 'Amount', className: 'text-right tabular-nums font-semibold', cell: (r) => (r.amount > 0 ? money(r.amount, r.currency) : '–') },
              { label: 'Status', cell: (r) => <Chip status={r.status} /> },
              { label: 'Detail', hideSm: true, cell: (r) => <span className="text-[13px] text-[var(--s-muted)]">{r.failureText ? `${r.failureText}${r.attempts > 1 ? ` · ${r.attempts} tries` : ''}` : r.reference ?? '–'}</span> },
            ]} />
        )}
      </div>
    </div>
  );
}
