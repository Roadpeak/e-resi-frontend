'use client';

import { useRef, useState } from 'react';
import { PdfButton } from '../../../../components/admin/PdfButton';
import { useQuery } from '@tanstack/react-query';
import { adminOpsApi, type AdminFunnel } from '../../../../lib/api/admin';
import { StudioPills } from '../../../../components/studio/studio';
import { BarList, Change, Funnel, Spark, SplitBar, TrendChart } from '../../../../components/admin/charts';
import { Avatar, Card, Empty, Loading, PageHead, Table, card, money, words } from '../../../../components/admin/ui';

type K = keyof AdminFunnel['totals'];
const METRICS: { key: K; label: string; money?: boolean }[] = [
  { key: 'views', label: 'Page views' }, { key: 'inquiries', label: 'Enquiries' }, { key: 'bookings', label: 'Viewings booked' },
  { key: 'reservations', label: 'Reservations' }, { key: 'signups', label: 'Sign-ups' }, { key: 'revenue', label: 'Money in', money: true },
];
const VIEWS = [
  { key: 'leads', label: 'Leads' }, { key: 'traffic', label: 'Visits' }, { key: 'growth', label: 'Sign-ups' }, { key: 'money', label: 'Money' },
] as const;
type View = (typeof VIEWS)[number]['key'];

export default function AdminAnalytics() {
  const [days, setDays] = useState('30');
  const [view, setView] = useState<View>('leads');
  const ref = useRef<HTMLDivElement>(null);
  const { data, isLoading } = useQuery({ queryKey: ['admin-funnel', days], queryFn: () => adminOpsApi.funnel(Number(days)), placeholderData: (p) => p });

  if (isLoading || !data) return <Loading />;
  const dates = data.daily.map((d) => d.date);
  const col = (k: K) => data.daily.map((d) => d[k]);
  const fmt = (m: { money?: boolean }) => (n: number) => (m.money ? money(n) : n.toLocaleString());
  const series = {
    leads: [{ key: 'inquiries', label: 'Enquiries', values: col('inquiries') }, { key: 'bookings', label: 'Viewings', values: col('bookings') }, { key: 'reservations', label: 'Reservations', values: col('reservations') }],
    traffic: [{ key: 'views', label: 'Page views', values: col('views') }],
    growth: [{ key: 'signups', label: 'Sign-ups', values: col('signups') }],
    money: [{ key: 'revenue', label: 'Money in', values: col('revenue'), format: (n: number) => money(n) }],
  }[view];

  const periodLabel = ({ '7': 'Last 7 days', '30': 'Last 30 days', '90': 'Last 90 days', '365': 'Last year' } as Record<string, string>)[days];
  return (
    <div ref={ref}>
      <PageHead title="Analytics" sub="How people find homes on e-resi, and what they do next.">
        <StudioPills onGround label="Period" value={days} onChange={setDays} options={[{ key: '7', label: '7 days' }, { key: '30', label: '30 days' }, { key: '90', label: '90 days' }, { key: '365', label: 'Year' }]} />
        <PdfButton target={ref} title="Analytics" period={periodLabel} />
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {METRICS.map((m) => (
          <div key={m.key} className={card}>
            <p className="truncate text-[13.5px] font-medium text-[var(--s-muted)]">{m.label}</p>
            <p className="mt-1 text-[24px] font-bold leading-8 tabular-nums text-[var(--s-ink)]">{fmt(m)(data.totals[m.key])}</p>
            <Change now={data.totals[m.key]} before={data.previous[m.key]} />
            <Spark values={col(m.key)} className="mt-2" />
          </div>
        ))}
      </div>

      <Card className="mt-4" title="Over time" action={<StudioPills label="Show" value={view} onChange={setView} options={[...VIEWS]} />}>
        <TrendChart key={view} dates={dates} series={series} height={260} label={`${VIEWS.find((v) => v.key === view)?.label} by day`} />
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card title="From looking to reserving">
          <Funnel steps={[{ label: 'Page views', value: data.funnel.views }, { label: 'Enquiries', value: data.funnel.inquiries }, { label: 'Viewings booked', value: data.funnel.bookings }, { label: 'Reservations', value: data.funnel.reservations }]} />
        </Card>
        <Card title="Where enquiries are going">
          <BarList rows={data.inquiriesByArea} empty="No enquiries in this period." />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Who signed up"><SplitBar rows={data.signupsByRole.map((r) => ({ label: `${words(r.label)}s`, value: r.value }))} /></Card>
        <Card title="Listings right now"><SplitBar rows={data.listingsByStatus.map((r) => ({ label: words(r.label), value: r.value }))} /></Card>
      </div>

      <Card className="mt-4" title="Most looked-at developments">
        {data.topProperties.length === 0 ? <Empty>No page views in this period.</Empty> : (
          <Table
            rows={data.topProperties} rowKey={(t) => t.property?.slug ?? String(t.views)} href={(t) => (t.property ? `/admin/properties/${t.property.slug}` : undefined)}
            cols={[
              { label: 'Development', cell: (t) => (
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={t.property?.name ?? '?'} src={t.property?.heroImageUrl} square size={40} />
                  <span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{t.property?.name ?? 'Removed'}</span><span className="block truncate text-[13px] text-[var(--s-muted)]">{t.property?.developer?.companyName ?? '–'}</span></span>
                </span>
              ) },
              { label: 'Views', className: 'text-right tabular-nums', cell: (t) => t.views.toLocaleString() },
              { label: 'Enquiries', className: 'text-right tabular-nums', cell: (t) => t.inquiries.toLocaleString() },
              { label: 'Enquiries per 100 views', className: 'text-right tabular-nums', hideSm: true, cell: (t) => (t.views ? ((t.inquiries / t.views) * 100).toFixed(1) : '–') },
            ]}
          />
        )}
      </Card>
    </div>
  );
}
