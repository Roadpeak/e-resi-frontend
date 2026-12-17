'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { exchangeDev, type Campaign } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { btn, card, Empty, Head, money, Stat, Status } from './ui';

/** A developer's Exchange: what campaigns cost and earned, and each campaign. */
export function DeveloperExchange() {
  const { data: sum } = useQuery({ queryKey: ['x-dev-summary'], queryFn: exchangeDev.summary });
  const { data: rows = [], isLoading } = useQuery({ queryKey: ['x-dev-campaigns'], queryFn: exchangeDev.campaigns });
  return (
    <div>
      <Head title="Exchange" sub="Pay for verified buyer enquiries from partner sites and agents, or offer a commission for each sale they bring."
        action={<Link href="/dashboard/exchange/new" className={btn}><Plus size={16} /> New campaign</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Lead budget spent" value={money(sum?.spent)} note={sum ? `${money(sum.remaining)} left` : undefined} />
        <Stat label="Paid leads" value={sum?.paidLeads ?? '–'} note={sum?.costPerLead ? `${money(sum.costPerLead)} each` : undefined} />
        <Stat label="Sales through partners" value={sum?.sales ?? '–'} note={sum ? `${money(sum.commissions)} commission` : undefined} />
        <Stat label="Commission owed" value={money(sum?.commissionOwed)} note="Invoiced on each confirmed sale" />
      </div>
      <div className="mt-5 space-y-3">
        {isLoading ? <div className={cn(card, 'h-24 animate-pulse')} /> : !rows.length ? (
          <Empty title="No campaigns yet" body="Start a lead campaign to buy verified enquiries, or a sales campaign to let agents sell your units for a set commission.">
            <Link href="/dashboard/exchange/new?kind=LEAD" className={btn}>Lead campaign</Link>
            <Link href="/dashboard/exchange/new?kind=SALES" className={btn}>Sales campaign</Link>
          </Empty>
        ) : rows.map((c) => <CampaignRow key={c.id} c={c} />)}
      </div>
    </div>
  );
}

function CampaignRow({ c }: { c: Campaign }) {
  const lead = c.kind === 'LEAD';
  const used = lead && c.budget ? Math.min(100, (c.spent / c.budget) * 100) : 0;
  return (
    <Link href={`/dashboard/exchange/${c.id}`} className={cn(card, 'flex flex-wrap items-center gap-4 hover:shadow-md')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--s-fill)]">{c.property?.heroImageUrl && <img src={c.property.heroImageUrl} alt="" className="h-full w-full object-cover" />}</span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-[16px] font-bold text-[var(--s-ink)]">{c.name}</span>
          <Status s={c.status} />
          <span className="rounded-full bg-[var(--s-fill)] px-2 py-0.5 text-[12px] font-semibold text-[var(--s-muted)]">{lead ? 'Leads' : 'Sales'}</span>
        </span>
        <span className="mt-0.5 block truncate text-[13.5px] text-[var(--s-muted)]">{c.property?.name} · {c.participants} partner{c.participants === 1 ? '' : 's'}</span>
        {lead && c.fundedAt && <span className="mt-2 block h-1.5 max-w-sm overflow-hidden rounded-full bg-[var(--s-fill)]"><span className="block h-full rounded-full bg-[var(--s-red)]" style={{ width: `${used}%` }} /></span>}
      </span>
      <span className="text-right text-[13.5px] text-[var(--s-muted)]">
        {lead
          ? <><b className="block text-[16px] text-[var(--s-ink)]">{c.stats.paidLeads} leads</b>{money(c.spent)} of {money(c.budget)}</>
          : <><b className="block text-[16px] text-[var(--s-ink)]">{c.commissionType === 'PERCENT' ? `${c.commission}%` : money(c.commission)}</b>{c.stats.sales} sold · {Object.values(c.stats.prospects).reduce((n, v) => n + (v ?? 0), 0)} buyers</>}
      </span>
    </Link>
  );
}
