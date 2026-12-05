'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Clock } from 'lucide-react';
import { SplitBar } from '../../../../components/admin/charts';
import { Card, Empty, Loading, PageHead, SearchBox, Stat, card } from '../../../../components/admin/ui';
import { StudioPills } from '../../../../components/studio/studio';
import {
  money, serviceRequestsApi, STATUS_LABEL, STATUS_STYLE, type ServiceRequestStatus,
} from '../../../../lib/api/service-requests';
import { cn } from '../../../../lib/utils';

const TABS: { key: string; label: string }[] = [
  { key: '', label: 'All' },
  { key: 'SUBMITTED', label: 'Needs quote' },
  { key: 'CHANGES_REQUESTED', label: 'Changes requested' },
  { key: 'QUOTED', label: 'Quoted' },
  { key: 'ACCEPTED', label: 'Awaiting payment' },
  { key: 'PAID', label: 'Paid' },
  { key: 'IN_PRODUCTION', label: 'In production' },
  { key: 'DELIVERED', label: 'Delivered' },
];

const NEEDS_QUOTE: ServiceRequestStatus[] = ['SUBMITTED', 'CHANGES_REQUESTED'];

function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  return now;
}

/** Custom production requests, with the one-hour quote promise front and centre. */
export default function AdminServiceRequestsPage() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const now = useNow();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-service-requests', status, query],
    queryFn: () => serviceRequestsApi.admin.list(status, query),
    refetchInterval: 60_000,
  });
  const counts = data?.counts ?? {};
  const total = Object.values(counts).reduce((a, n) => a + (n ?? 0), 0);
  const waiting = (counts.SUBMITTED ?? 0) + (counts.CHANGES_REQUESTED ?? 0);

  const c = (k: string) => counts[k as ServiceRequestStatus] ?? 0;
  return (
    <div>
      <PageHead title="Service requests" sub="Filming jobs priced by quote. People are promised a price within an hour." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting for a price" value={waiting} icon="timer" hot={waiting > 0} />
        <Stat label="Price sent" value={c('QUOTED')} icon="request_quote" note={`${c('ACCEPTED')} said yes, not paid`} />
        <Stat label="Being filmed" value={c('PAID') + c('IN_PRODUCTION')} icon="movie" />
        <Stat label="Delivered" value={c('DELIVERED')} icon="task_alt" note={`${total} requests in all`} />
      </div>
      <Card className="mt-4" title="Where requests are">
        <SplitBar rows={TABS.filter((t) => t.key).map((t) => ({ label: t.label, value: c(t.key) })).filter((r) => r.value).sort((x, y) => y.value - x.value)} />
      </Card>

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-2">
        <StudioPills onGround label="Show" value={status} onChange={setStatus} options={TABS.map((t) => ({ key: t.key, label: `${t.label} ${t.key ? c(t.key) : total}` }))} />
        <form onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }} className="ml-auto max-sm:w-full"><SearchBox value={q} onChange={setQ} placeholder="Number, name, email or place" /></form>
      </div>

      {isLoading && <Loading />}
      {data && data.rows.length === 0 && <div className={card}><Empty>No requests here.</Empty></div>}

      <div className="overflow-hidden rounded-2xl bg-[var(--s-card)]">
        {data?.rows.map((r) => {
          const late = NEEDS_QUOTE.includes(r.status) && new Date(r.quoteDueBy).getTime() < now;
          const minsLeft = Math.round((new Date(r.quoteDueBy).getTime() - now) / 60_000);
          return (
            <Link key={r.id} href={`/admin/services/${r.id}`} className="flex items-center gap-4 border-b border-[var(--s-hair)] px-5 py-3.5 last:border-0 hover:bg-[var(--s-tile)]">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-bold text-[var(--s-ink)]">{r.number}</span>
                  <span className={cn('rounded-full px-2.5 py-0.5 text-[12px] font-medium', STATUS_STYLE[r.status])}>{STATUS_LABEL[r.status]}</span>
                  {NEEDS_QUOTE.includes(r.status) && r.status === 'SUBMITTED' && (
                    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium', late ? 'bg-[#ffe1e6] text-[#b3123a]' : 'bg-[#fff1c2] text-[#7a5300]')}>
                      <Clock size={12} /> {late ? `${-minsLeft} min late` : `${minsLeft} min left`}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[13.5px] text-[#5f6368]">
                  {r.user.firstName} {r.user.lastName} · {r.requesterType.toLowerCase()} · {r.location} · {new Date(r.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
              {r.quoteTotal != null && r.quoteCurrency && <span className="hidden text-[14px] tabular-nums text-[#202124] sm:block">{money(r.quoteTotal, r.quoteCurrency)}</span>}
              <ChevronRight size={18} className="text-[#9aa0a6]" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
