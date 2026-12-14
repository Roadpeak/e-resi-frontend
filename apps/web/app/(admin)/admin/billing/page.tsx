'use client';

import { useRef, useState } from 'react';
import { PdfButton } from '../../../../components/admin/PdfButton';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi, adminBillingApi, type AdminPayment } from '../../../../lib/api/admin';
import { ApiError } from '../../../../lib/api/client';
import { StudioPills } from '../../../../components/studio/studio';
import { SplitBar, TrendChart } from '../../../../components/admin/charts';
import { Avatar, Card, Chip, Loading, Note, PageHead, Stat, Table, btnInCard, card, day, fullName, money, words } from '../../../../components/admin/ui';
import Link from 'next/link';

const FILTERS = [
  { key: '', label: 'All' }, { key: 'COMPLETED', label: 'Paid' }, { key: 'PENDING', label: 'Waiting' }, { key: 'FAILED', label: 'Failed' }, { key: 'REFUNDED', label: 'Refunded' },
];

export default function AdminBilling() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [range, setRange] = useState('90');
  const ref = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const { data: summary } = useQuery({ queryKey: ['admin-billing-summary'], queryFn: adminBillingApi.summary });
  const { data: trends } = useQuery({ queryKey: ['admin-trends', Number(range)], queryFn: () => adminApi.trends(Number(range)) });
  const { data: payments, isLoading } = useQuery({ queryKey: ['admin-payments', status], queryFn: () => adminBillingApi.payments({ status, limit: 100 }) });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['admin-payments'] }); void qc.invalidateQueries({ queryKey: ['admin-billing-summary'] }); };
  const onError = (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'That didn’t work.' });
  const refund = useMutation({ mutationFn: (id: string) => adminBillingApi.refund(id), onSuccess: () => { refresh(); setNote({ ok: true, text: 'Marked as refunded.' }); }, onError });
  const retry = useMutation({ mutationFn: (id: string) => adminBillingApi.retry(id), onSuccess: () => { refresh(); setNote({ ok: true, text: 'Trying the payment again.' }); }, onError });

  const rows = payments?.data ?? [];
  const daily = trends?.daily ?? [];
  const cur = summary?.recurring.currency ?? 'KES';
  const methods = Object.entries(rows.filter((p) => p.status === 'COMPLETED').reduce<Record<string, number>>((m, p) => ({ ...m, [p.method]: (m[p.method] ?? 0) + p.amount }), {}))
    .map(([label, value]) => ({ label: words(label), value })).sort((a, b) => b.value - a.value);

  return (
    <div ref={ref}>
      <PageHead title="Billing" sub="Money coming in, and every payment.">
        <Link href="/admin/billing/invoices" className={btnInCard} data-pdf-hide>Invoices</Link>
        <PdfButton target={ref} title="Payments" period={`Chart: last ${range === '365' ? 'year' : `${range} days`} · Payments: ${FILTERS.find((f) => f.key === status)?.label ?? 'All'}`} />
      </PageHead>
      <Note note={note} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Collected" value={summary ? money(summary.collected, cur) : '–'} icon="payments" note={summary ? `${summary.collectedCount} payments` : undefined} />
        <Stat label="Each month from listings" value={summary ? money(summary.recurring.monthly, cur) : '–'} icon="autorenew" note={summary ? `${summary.recurring.liveProperties} live × ${money(summary.recurring.feePerProperty, cur)}` : undefined} />
        <Stat label="Waiting" value={summary ? money(summary.pending, cur) : '–'} icon="schedule" note={summary ? `${summary.pendingCount} payments` : undefined} />
        <Stat label="Failed" value={summary?.failedCount ?? '–'} icon="credit_card_off" hot={!!summary?.failedCount} note={summary?.refunded ? `${money(summary.refunded, cur)} refunded` : undefined} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card title="Money in" action={<StudioPills label="Period" value={range} onChange={setRange} options={[{ key: '30', label: '30 days' }, { key: '90', label: '90 days' }, { key: '365', label: 'Year' }]} />}>
          <TrendChart dates={daily.map((d) => d.date)} label="Money collected by day" series={[{ key: 'revenue', label: 'Money in', values: daily.map((d) => d.revenue), format: (n) => money(n, cur) }]} />
        </Card>
        <Card title="How people paid"><SplitBar rows={methods} format={(n) => money(n, cur)} /></Card>
      </div>

      <div className="mb-3 mt-6 flex items-center justify-between gap-3"><h2 className="text-[17px] font-bold text-[var(--s-ink)]">Payments</h2><StudioPills onGround label="Show" value={status} onChange={setStatus} options={FILTERS} /></div>
      <div className={card}>
        {isLoading ? <Loading /> : (
          <Table<AdminPayment> rows={rows} rowKey={(p) => p.id} empty="No payments here."
            cols={[
              { label: 'Who', cell: (p) => (
                <span className="flex min-w-0 items-center gap-3"><Avatar name={fullName(p.user) || '?'} size={34} />
                  <span className="min-w-0">{p.user ? <Link href={`/admin/users/${p.user.id}`} className="block truncate font-semibold text-[var(--s-ink)] hover:underline">{fullName(p.user)}</Link> : '–'}<span className="block truncate text-[12.5px] text-[var(--s-faint)]">{p.reference ?? p.user?.email}</span></span></span>
              ) },
              { label: 'Amount', className: 'text-right tabular-nums font-semibold', cell: (p) => money(p.amount, p.currency) },
              { label: 'Method', hideSm: true, cell: (p) => words(p.method) },
              { label: 'Status', cell: (p) => <Chip status={p.status} tone={p.status === 'COMPLETED' ? 'good' : undefined}>{p.status === 'COMPLETED' ? 'Paid' : undefined}</Chip> },
              { label: 'When', hideSm: true, cell: (p) => <span className="text-[var(--s-muted)]">{day(p.createdAt)}</span> },
              { label: '', className: 'text-right', cell: (p) => (
                p.status === 'FAILED' ? <button type="button" data-pdf-hide onClick={() => retry.mutate(p.id)} className={btnInCard}>Try again</button>
                  : p.status === 'COMPLETED' ? <button type="button" data-pdf-hide onClick={() => { if (window.confirm(`Mark ${money(p.amount, p.currency)} as refunded?`)) refund.mutate(p.id); }} className={`${btnInCard} !text-[var(--s-red-text)]`}>Refund</button> : null
              ) },
            ]} />
        )}
      </div>
    </div>
  );
}
