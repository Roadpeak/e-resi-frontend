'use client';

import { useState } from 'react';
import Link from 'next/link';
import { InterestedVisitorsPanel } from '../../../../components/analytics/InterestedVisitorsPanel';
import { ReferralTrafficPanel } from '../../../../components/analytics/ReferralTrafficPanel';
import { StudioLineChart } from '../../../../components/agent/StudioLineChart';
import {
  METRICS, StudioHeading, StudioMetric, StudioPills, StudioTabs, studioCard, useStudioNumbers, type MetricKey,
} from '../../../../components/agent/studio';
import { useDeveloperEngagement, useDeveloperInquiries, useMyProperties } from '../../../../lib/api/queries';
import { cdnImage } from '../../../../lib/media/cdn';
import { cn } from '../../../../lib/utils';

// The API goes back 90 days, and each period is compared with the one before it.
const PERIODS = [{ key: '7', label: '7 days' }, { key: '28', label: '28 days' }, { key: '45', label: '45 days' }];

/** The agent's analytics, scoped by the API to their own listings and rentals. */
export default function AgentAnalytics() {
  const [period, setPeriod] = useState('7');
  const [metric, setMetric] = useState<MetricKey>('views');
  const days = Number(period);
  const { daily, totals, isLoading, isError } = useStudioNumbers(days);
  const { data: engagement } = useDeveloperEngagement(days);
  const { data: mine } = useMyProperties({ limit: 10 });
  const { data: inquiries } = useDeveloperInquiries({ limit: 100 });

  const sources = engagement?.sources ?? [];
  const sourceTotal = sources.reduce((n, s) => n + s.count, 0);
  const since = Date.now() - days * 86_400_000;
  const recent = (inquiries?.items ?? []).filter((i) => new Date(i.createdAt).getTime() >= since);
  const listings = (mine?.items ?? []).map((p) => ({ ...p, enquiries: recent.filter((i) => i.property?.slug === p.slug).length }));
  const chosen = METRICS.find((m) => m.key === metric)!;

  return (
    <div className="studio-type">
      <h1 className="sr-only">Analytics</h1>
      <StudioTabs />
      <div className="mt-3 space-y-2 sm:space-y-3">
        <StudioPills onGround label="Period" options={PERIODS} value={period} onChange={setPeriod} />

        <section className={studioCard}>
          <StudioHeading title="Key metrics" />
          <div role="group" aria-label="Metric to chart" className="-mx-1 mt-3 grid grid-cols-3 gap-1 sm:gap-2">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={metric === m.key}
                onClick={() => setMetric(m.key)}
                className={cn(
                  'min-w-0 cursor-pointer rounded-xl border p-2.5 text-left transition-colors sm:p-3.5',
                  metric === m.key ? 'border-[var(--s-ink)]' : 'border-transparent hover:bg-[var(--s-tile)]',
                )}
              >
                <StudioMetric label={m.label} {...totals[m.key]} days={days} ready={!isLoading && !isError} />
              </button>
            ))}
          </div>
          <div className="mt-5">
            {isError ? (
              <p className="py-16 text-center text-[14px] text-[var(--s-muted)]">Your numbers could not be loaded. Refresh to try again.</p>
            ) : (
              <StudioLineChart label={chosen.label} points={daily.map((d) => ({ date: d.date, value: d[metric] }))} />
            )}
          </div>
          {!isLoading && !isError && totals[metric].now === 0 && (
            <p className="mt-3 text-[13.5px] text-[var(--s-muted)]">No {chosen.label.toLowerCase()} in the last {days} days. Sharing your listing links is the quickest way to start.</p>
          )}
        </section>

        <div className="grid gap-2 sm:gap-3 lg:grid-cols-2">
          <section className={studioCard}>
            <StudioHeading title="Where visitors come from" />
            {sources.length === 0 ? (
              <p className="mt-3 text-[14px] text-[var(--s-muted)]">Nothing yet. Sources appear once people open your listings.</p>
            ) : (
              <ul className="mt-4 space-y-4">
                {sources.map(({ source, count }) => {
                  const pct = sourceTotal ? Math.round((count / sourceTotal) * 100) : 0;
                  return (
                    <li key={source}>
                      <div className="flex justify-between gap-3 text-[14px]">
                        <span className="truncate font-medium">{source}</span>
                        <span className="font-semibold tabular-nums">{pct}%</span>
                      </div>
                      <div className="mt-1.5 h-1.5 rounded-full bg-[var(--s-fill)]">
                        <div className="h-full rounded-full bg-[var(--s-up)]" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={studioCard}>
            <StudioHeading title="Your listings" href="/agent/listings" />
            {listings.length === 0 ? (
              <p className="mt-3 text-[14px] text-[var(--s-muted)]">{mine ? 'You have no listings of your own yet.' : 'Loading…'}</p>
            ) : (
              <ul className="mt-2">
                {listings.map((p) => (
                  <li key={p.id}>
                    <Link href={`/agent/listings/${p.slug}`} className="flex items-center gap-3 py-2.5">
                      <span className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[var(--s-fill)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {p.heroImageUrl && <img src={cdnImage(p.heroImageUrl, 48)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-semibold">{p.name}</span>
                        <span className="block truncate text-[13px] text-[var(--s-faint)]">{p.totalUnits ? `${p.availableUnits ?? 0} of ${p.totalUnits} homes available` : p.address?.neighborhood || p.address?.city}</span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-[16px] font-bold tabular-nums">{p.enquiries}</span>
                        <span className="block text-[12px] text-[var(--s-faint)]">{p.enquiries === 1 ? 'enquiry' : 'enquiries'}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="studio-panels space-y-2 sm:space-y-3">
          {/* What their shared links delivered, and signed-in visitors not yet filed as leads. */}
          <ReferralTrafficPanel side="agent" />
          <InterestedVisitorsPanel side="agent" />
        </div>
      </div>
    </div>
  );
}
