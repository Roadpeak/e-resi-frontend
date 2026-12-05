'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../../lib/api/admin';
import { StudioLineChart } from '../../../components/studio/StudioLineChart';
import { StudioPills } from '../../../components/studio/studio';
import { Avatar, Card, Chip, Empty, Loading, PageHead, Row, Stat, ago, day, fullName, money, words } from '../../../components/admin/ui';
import { useAuthStore } from '../../../lib/stores/auth.store';
import { useAdminAccess } from '../../../components/admin/AdminNav';

type Metric = 'revenue' | 'signups';

export default function AdminOverview() {
  const me = useAuthStore((s) => s.user);
  const { can } = useAdminAccess();
  const [metric, setMetric] = useState<Metric>('signups');
  const { data: o, isLoading } = useQuery({ queryKey: ['admin-overview'], queryFn: adminApi.overview });
  const { data: trends } = useQuery({ queryKey: ['admin-trends', 30], queryFn: () => adminApi.trends(30) });
  const { data: attention } = useQuery({ queryKey: ['admin-attention'], queryFn: adminApi.attention });
  const { data: audit } = useQuery({ queryKey: ['admin-audit-recent'], queryFn: () => adminApi.audit(8), enabled: can('audit') });

  if (isLoading || !o) return <Loading />;
  const daily = trends?.daily ?? [];
  const total30 = (k: Metric) => daily.reduce((n, d) => n + d[k], 0);
  const todo = [
    { label: 'Developers to check', value: o.queues.kybPending, href: '/admin/developers?kybStatus=PENDING', icon: 'verified_user', page: 'developers' },
    { label: 'Agents to check', value: o.queues.agentKycPending, href: '/admin/agents?kybStatus=PENDING', icon: 'badge', page: 'agents' },
    { label: 'Properties to approve', value: o.queues.pendingReview, href: '/admin/properties?status=DRAFT', icon: 'fact_check', page: 'properties' },
    { label: 'Failed payments', value: o.queues.failedPayments, href: '/admin/billing', icon: 'credit_card_off', page: 'billing' },
    { label: 'Open enquiries', value: o.queues.openInquiries, href: '/admin/rentals?tab=inquiries', icon: 'forum', page: 'rentals' },
  ].filter((t) => can(t.page));
  const roles = Object.entries(o.users.byRole).sort((a, b) => b[1] - a[1]);

  return (
    <div>
      <PageHead title={me?.firstName ? `Hi ${me.firstName}` : 'Overview'} sub="Here’s what’s happening across e-resi." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="People" value={o.users.total.toLocaleString()} icon="group" href="/admin/users" />
        <Stat label="Live properties" value={o.properties.live.toLocaleString()} icon="domain" href="/admin/properties?status=ACTIVE" note={`${o.properties.total} in all`} />
        <Stat label="Rentals" value={o.rentListings.toLocaleString()} icon="key" href="/admin/rentals" />
        <Stat label="Money collected" value={money(o.revenue.collected)} icon="payments" href="/admin/billing" />
      </div>

      <h2 className="mb-3 mt-7 text-[17px] font-bold text-[var(--s-ink)]">Waiting for you</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {todo.length === 0 && <p className="col-span-full text-[14px] text-[var(--s-muted)]">Nothing on your pages needs you right now.</p>}
        {todo.map((t) => <Stat key={t.label} label={t.label} value={t.value} icon={t.icon} href={t.href} hot={t.value > 0} />)}
      </div>

      <div className="mt-7 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Last 30 days" action={<StudioPills label="Show" value={metric} onChange={setMetric} options={[{ key: 'signups', label: `Sign-ups · ${total30('signups')}` }, { key: 'revenue', label: `Money · ${money(total30('revenue'))}` }]} />}>
          {daily.length ? <StudioLineChart label={metric === 'revenue' ? 'Money collected' : 'Sign-ups'} points={daily.map((d) => ({ date: d.date, value: d[metric] }))} /> : <Empty>No numbers yet.</Empty>}
        </Card>
        <Card title="Who’s here" href="/admin/users">
          <ul className="space-y-3">
            {roles.map(([role, n]) => (
              <li key={role}>
                <div className="flex justify-between text-[14px]"><span className="font-medium text-[var(--s-ink)]">{words(role)}s</span><span className="tabular-nums text-[var(--s-muted)]">{n}</span></div>
                <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-[var(--s-fill)]"><span className="block h-full rounded-full bg-[var(--s-ink)]" style={{ width: `${(n / Math.max(1, o.users.total)) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {can('properties') && <Card title="Properties to approve" href="/admin/properties?status=DRAFT">
          {attention?.propertiesAwaitingReview.length ? attention.propertiesAwaitingReview.map((p) => (
            <Row key={p.id} href={`/admin/properties/${p.slug}`} lead={<Avatar name={p.name} square size={38} />} title={p.name} sub={p.developer?.companyName ?? 'Owner not set'} end={ago(p.createdAt)} />
          )) : <Empty>All caught up.</Empty>}
        </Card>}
        {can('developers') && <Card title="Developers to check" href="/admin/developers?kybStatus=PENDING">
          {attention?.kybPending.length ? attention.kybPending.map((d) => (
            <Row key={d.id} href={`/admin/developers/${d.id}`} lead={<Avatar name={d.companyName} size={38} />} title={d.companyName} sub={d.onboardingSubmittedAt ? `Sent ${day(d.onboardingSubmittedAt)}` : 'Not sent yet'} end={<Chip status="PENDING" />} />
          )) : <Empty>All caught up.</Empty>}
        </Card>}
        {can('audit') && <Card title="Latest changes" href="/admin/audit">
          {audit?.data.length ? audit.data.map((a) => (
            <Row key={a.id} lead={<Avatar name={fullName(a.actor) || 'S'} size={34} />} title={a.summary || words(a.action.replace(/\./g, '_'))} sub={`${fullName(a.actor) || 'System'} · ${ago(a.createdAt)}`} />
          )) : <Empty>Nothing yet.</Empty>}
        </Card>}
      </div>
    </div>
  );
}
