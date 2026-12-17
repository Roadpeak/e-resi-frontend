'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, MapPin, Search } from 'lucide-react';
import { exchangeFor, type Opportunity } from '../../lib/api/exchange';
import { cn } from '../../lib/utils';
import { card, Empty, input, money, Tabs } from './ui';

/** Campaigns an agent or partner can join: homes, developers and what each pays. */
export function Opportunities({ who, base }: { who: 'agent' | 'partner'; base: string }) {
  const api = exchangeFor(who);
  const [kind, setKind] = useState<'ALL' | 'SALES' | 'LEAD' | 'JOINED'>('ALL');
  const [area, setArea] = useState('');
  const [q, setQ] = useState('');
  const { data: me } = useQuery({ queryKey: ['x-me', who], queryFn: api.me });
  const { data = [], isLoading } = useQuery({ queryKey: ['x-opps', who, q], queryFn: () => api.opportunities({ area: q || undefined }) });
  const rows = data.filter((o) => kind === 'ALL' || (kind === 'JOINED' ? o.joined : o.kind === kind));
  const qc = useQueryClient();
  const { data: alerts } = useQuery({ queryKey: ['x-alerts', who], queryFn: api.alerts });
  const [stopped, setStopped] = useState(false);
  // The "turn off" link at the bottom of an opportunity email lands here.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('alerts') !== 'off') return;
    void api.setAlerts(false).then(() => { setStopped(true); void qc.invalidateQueries({ queryKey: ['x-alerts', who] }); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = async () => { await api.setAlerts(!alerts?.email); setStopped(false); void qc.invalidateQueries({ queryKey: ['x-alerts', who] }); };
  return (
    <div>
      {me && me.status !== 'APPROVED' && (
        <p className={cn(card, 'mb-4 text-[14px]')}>{me.status === 'PENDING' ? 'Your account is waiting for verification. You can look around; joining opens once you are verified.' : `Your partner account is ${me.status.toLowerCase()}. ${me.rejectedReason ?? ''}`}</p>
      )}
      {stopped && <p className={cn(card, 'mb-4 text-[14px]')}>Done: we won’t email you about new opportunities. You’ll still see them here and in your notifications.</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={kind} onChange={setKind} tabs={[{ key: 'ALL', label: 'All' }, { key: 'SALES', label: 'Commission' }, { key: 'LEAD', label: 'Paid leads' }, { key: 'JOINED', label: 'Joined', count: data.filter((o) => o.joined).length }]} />
        <form onSubmit={(e) => { e.preventDefault(); setQ(area.trim()); }} className="relative sm:w-[260px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--s-faint)]" />
          <input value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area" aria-label="Area" className={cn(input, 'pl-10')} />
        </form>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {isLoading ? [0, 1, 2].map((i) => <div key={i} className={cn(card, 'h-72 animate-pulse')} />)
          : rows.map((o) => <OppCard key={o.id} o={o} href={`${base}/${o.id}`} />)}
      </div>
      {alerts && (
        <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-[14px] text-[var(--s-muted)]">
          <input type="checkbox" checked={alerts.email} onChange={toggle} className="h-4.5 w-4.5 accent-black" /> Email me when a new opportunity opens
        </label>
      )}
      {!isLoading && !rows.length && <Empty title="Nothing here yet" body="When developers open campaigns to partners they appear here, with the commission or price per lead." />}
    </div>
  );
}

export const payLine = (o: Pick<Opportunity, 'kind' | 'commission' | 'commissionRate' | 'costPerLead' | 'currency'>) =>
  o.kind === 'SALES' ? (o.commissionRate ? `${o.commissionRate}% · about ${money(o.commission, o.currency)} a sale` : `${money(o.commission, o.currency)} a sale`) : `${money(o.costPerLead, o.currency)} per accepted lead`;

function OppCard({ o, href }: { o: Opportunity; href: string }) {
  return (
    <Link href={href} className={cn(card, 'group block p-0 hover:shadow-md')}>
      <span className="relative block aspect-[16/10] overflow-hidden rounded-t-2xl bg-[var(--s-fill)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {o.property.heroImageUrl && <img src={o.property.heroImageUrl} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
        <span className="absolute left-3 top-3 rounded-full bg-black/75 px-2.5 py-1 text-[12px] font-bold text-white">{o.kind === 'SALES' ? 'Commission' : 'Paid leads'}</span>
        {o.joined && <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-1 text-[12px] font-bold text-black">Joined</span>}
      </span>
      <span className="block p-4">
        <span className="block truncate text-[16px] font-bold">{o.property.name}</span>
        <span className="mt-0.5 flex items-center gap-1 text-[13px] text-[var(--s-muted)]"><MapPin size={13} /> {[o.property.neighborhood, o.property.city].filter(Boolean).join(', ')}</span>
        <span className="mt-0.5 flex items-center gap-1 text-[13px] text-[var(--s-muted)]">{o.developer.name}{o.developer.verified && <BadgeCheck size={14} className="text-[#1a73e8]" />}</span>
        <span className="mt-3 block text-[15px] font-extrabold">{payLine(o)}</span>
        <span className="block text-[12.5px] text-[var(--s-faint)]">{o.kind === 'SALES' ? `${o.available} available · ${o.protectionDays}-day buyer protection` : o.property.priceFrom ? `Homes from ${money(o.property.priceFrom, o.property.currency)}` : ''}</span>
      </span>
    </Link>
  );
}
