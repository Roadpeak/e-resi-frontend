'use client';

import { useEffect, useState } from 'react';
import { PdfButton } from '../../../../components/admin/PdfButton';
import { trafficReport } from '../../../../lib/admin-reports';
import { useQuery } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import {
  trafficApi, type SiteVisit, type TrafficUser, type VisitFilters,
} from '../../../../lib/api/traffic';
import { cn } from '../../../../lib/utils';
import { ago, countryName, duration, flag, place, stamp } from '../../../../components/analytics/TrafficWidgets';
import { BarList, SplitBar, TrendChart } from '../../../../components/admin/charts';
import { Card, card, Loading, PageHead, Stat as UiStat, words } from '../../../../components/admin/ui';
import { StudioPills } from '../../../../components/studio/studio';

const inputCls =
  'h-9 rounded-full border bg-[var(--s-fill)] px-3.5 text-[13.5px] text-[var(--s-ink)] outline-none';

const RANGES = [
  { days: 1, label: '24 hours' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

const DEVICE_ICON: Record<string, string> = { desktop: 'computer', mobile: 'smartphone', tablet: 'tablet' };

// ── Formatting ──────────────────────────────────────────────────────────────

const who = (u?: TrafficUser | null) => (u ? `${u.firstName} ${u.lastName}`.trim() || u.email : null);

// ── Page ────────────────────────────────────────────────────────────────────

/**
 * Every page view on the site, signed in or not: how many, from where, on
 * what device, and each visitor's trail. Location is Cloudflare's lookup of
 * the visitor's IP; device and browser come from the user agent.
 */
export default function AdminTraffic() {
  const [days, setDays] = useState(7);
  const [visitor, setVisitor] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-traffic', days],
    queryFn: () => trafficApi.overview(days),
    refetchInterval: 60_000,
  });

  const t = data?.totals;
  const tops = data ? [
    { title: 'Top pages', rows: data.pages.map((r) => ({ label: r.label ?? '/', value: r.views, sub: `${r.visitors} people` })) },
    ...(data.properties ? [{ title: 'Top developments', rows: data.properties.map((r) => ({ label: r.label ?? r.slug, value: r.views, sub: `${r.visitors} people`, href: `/admin/properties/${r.slug}` })) }] : []),
    { title: 'Where they came from', rows: data.sources.map((r) => ({ label: r.label ?? 'Direct', value: r.views })) },
    { title: 'Countries', rows: data.countries.map((r) => ({ label: `${flag(r.label)} ${countryName(r.label)}`, value: r.visitors })) },
    { title: 'Cities', rows: data.cities.map((r) => ({ label: `${flag(r.country)} ${r.label ?? 'Unknown'}`, value: r.visitors })) },
  ] : [];

  return (
    <div>
      <PageHead title="Traffic" sub="Everyone who visits e-resi: where from, on what, and where they go.">
        <StudioPills onGround label="Period" value={String(days)} onChange={(v) => setDays(Number(v))} options={RANGES.map((r) => ({ key: String(r.days), label: r.label }))} />
        <PdfButton disabled={!data} make={async () => { if (data) await trafficReport(data, `Last ${RANGES.find((r) => r.days === days)?.label}`); }} />
      </PageHead>

      {isLoading || !data || !t ? <Loading /> : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <UiStat label="Page views" value={t.views.toLocaleString()} icon="visibility" />
            <UiStat label="People" value={t.visitors.toLocaleString()} icon="group" note={`${t.signedInUsers.toLocaleString()} signed in`} />
            <UiStat label="On the site now" value={t.liveNow.toLocaleString()} icon="radio_button_checked" hot={t.liveNow > 0} note="Last 5 minutes" />
            <UiStat label="Pages per visit" value={t.sessions ? (t.views / t.sessions).toFixed(1) : '–'} icon="layers" note={`${t.sessions.toLocaleString()} visits`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card title={days === 1 ? 'By the hour' : 'By day'}>
              <TrendChart dates={data.series.map((r) => (days === 1 ? r.t : r.t.slice(0, 10)))} label="Page views and people over time"
                series={[{ key: 'views', label: 'Page views', values: data.series.map((r) => r.views) }, { key: 'visitors', label: 'People', values: data.series.map((r) => r.visitors) }]} />
            </Card>
            <Card title="How they visit">
              <p className="mb-2 text-[13px] font-semibold text-[var(--s-muted)]">Devices</p>
              <SplitBar rows={data.devices.map((r) => ({ label: words(r.label ?? 'Other'), value: r.visitors }))} />
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--s-hair)] pt-4 text-[14px]">
                <div><p className="text-[13px] text-[var(--s-muted)]">Left after one page</p><p className="text-[20px] font-bold text-[var(--s-ink)]">{Math.round(t.bounceRate * 100)}%</p></div>
                <div><p className="text-[13px] text-[var(--s-muted)]">Time on a page</p><p className="text-[20px] font-bold text-[var(--s-ink)]">{duration(t.avgTimeOnPageMs)}</p></div>
              </div>
            </Card>
          </div>

          <LiveNow />

          <div className="grid gap-4 lg:grid-cols-2">
            {tops.map((g) => <Card key={g.title} title={g.title}><BarList rows={g.rows} limit={10} /></Card>)}
            <Card title="Systems and browsers">
              <div className="grid gap-5 sm:grid-cols-2">
                <BarList rows={data.os.map((r) => ({ label: r.label ?? 'Other', value: r.visitors }))} tone="var(--c2)" limit={6} />
                <BarList rows={data.browsers.map((r) => ({ label: r.label ?? 'Other', value: r.visitors }))} tone="var(--c3)" limit={6} />
              </div>
            </Card>
          </div>

          <VisitFeed days={days} onVisitor={setVisitor} />
        </div>
      )}

      {visitor && <VisitorDrawer visitorId={visitor} onClose={() => setVisitor(null)} />}
    </div>
  );
}

// ── Pieces ──────────────────────────────────────────────────────────────────

function LiveNow() {
  const { data } = useQuery({
    queryKey: ['admin-traffic-live'],
    queryFn: () => trafficApi.live(),
    refetchInterval: 15_000,
  });
  const rows = data?.rows ?? [];
  return (
    <section className={card}>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[17px] font-bold text-[var(--s-ink)]"><span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#0f7b3a]" />Live now</h2>
        <span className="text-[12px] text-[#80868b]">Refreshes every 15 seconds</span>
      </div>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-[#80868b]">Nobody on the site in the last 5 minutes.</p>
      ) : (
        <ul className="divide-y divide-[#f1f3f4]">
          {rows.map((r) => (
            <li key={r.visitorId} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-[13px]">
              <span className="flex w-40 items-center gap-2 truncate text-[#202124]">
                <MaterialIcon name={DEVICE_ICON[r.deviceType] ?? 'devices'} size={16} className="text-[#5f6368]" />
                {who(r.user) ?? <span className="text-[#80868b]">Anonymous</span>}
              </span>
              <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-[#1a73e8]">{r.path}</span>
              <span className="text-[#5f6368]">{flag(r.country)} {place(r)}</span>
              <span className="w-16 text-right text-[#80868b]">{ago(r.createdAt)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function VisitFeed({ days, onVisitor }: { days: number; onVisitor: (id: string) => void }) {
  const [filters, setFilters] = useState<Omit<VisitFilters, 'days'>>({ page: 1, audience: '' });
  const [pathInput, setPathInput] = useState('');

  // Debounce the path search so each keystroke isn't a request.
  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, path: pathInput.trim() || undefined, page: 1 })), 350);
    return () => clearTimeout(t);
  }, [pathInput]);

  const { data, isFetching } = useQuery({
    queryKey: ['admin-traffic-visits', days, filters],
    queryFn: () => trafficApi.visits({ days, ...filters }),
    placeholderData: (prev) => prev,
  });
  const set = (patch: Partial<VisitFilters>) => setFilters((f) => ({ ...f, ...patch, page: 1 }));
  const page = filters.page ?? 1;

  return (
    <section className={card}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px] font-bold text-[var(--s-ink)]">
          Every visit
          {data && <span className="ml-2 text-[14px] text-[#80868b]">{data.meta.total.toLocaleString()}</span>}
          {isFetching && <MaterialIcon name="progress_activity" size={16} className="ml-2 inline animate-spin text-[#80868b]" />}
        </h2>
        <div className="flex flex-wrap gap-2">
          <select value={filters.audience} onChange={(e) => set({ audience: e.target.value as VisitFilters['audience'] })} className={inputCls}>
            <option value="">Everyone</option>
            <option value="signed">Signed in</option>
            <option value="anonymous">Anonymous</option>
          </select>
          <select value={filters.deviceType ?? ''} onChange={(e) => set({ deviceType: e.target.value || undefined })} className={inputCls}>
            <option value="">All devices</option>
            <option value="desktop">Desktop</option>
            <option value="mobile">Mobile</option>
            <option value="tablet">Tablet</option>
          </select>
          <input
            value={filters.country ?? ''}
            onChange={(e) => set({ country: e.target.value.slice(0, 2).toUpperCase() || undefined })}
            placeholder="Country (KE)"
            className={cn(inputCls, 'w-28')}
          />
          <input value={pathInput} onChange={(e) => setPathInput(e.target.value)} placeholder="Page contains…" className={cn(inputCls, 'w-40')} />
        </div>
      </div>

      {!data || data.data.length === 0 ? (
        <p className="py-8 text-center text-[13px] text-[#80868b]">No visits match.</p>
      ) : (
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[820px] text-left text-[13px]">
            <thead className="text-[12px] text-[#80868b]">
              <tr className="border-b border-[#f1f3f4]">
                <th className="py-2 pr-3 font-medium">When</th>
                <th className="py-2 pr-3 font-medium">Visitor</th>
                <th className="py-2 pr-3 font-medium">Page</th>
                <th className="py-2 pr-3 font-medium">Location</th>
                <th className="py-2 pr-3 font-medium">Device</th>
                <th className="py-2 pr-3 font-medium">Source</th>
                <th className="py-2 font-medium text-right">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f4]">
              {data.data.map((v) => (
                <tr
                  key={v.id}
                  onClick={() => onVisitor(v.visitorId)}
                  className="cursor-pointer transition-colors hover:bg-[#f8f9fa]"
                >
                  <td className="whitespace-nowrap py-2 pr-3 text-[#5f6368]">{stamp(v.createdAt)}</td>
                  <td className="max-w-[180px] truncate py-2 pr-3">
                    {v.user ? (
                      <span className="text-[#202124]">{who(v.user)}</span>
                    ) : (
                      <span className="text-[#80868b]">Anonymous · {v.visitorId.slice(0, 6)}</span>
                    )}
                  </td>
                  <td className="max-w-[220px] truncate py-2 pr-3 font-mono text-[12.5px] text-[#1a73e8]">{v.path}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-[#3c4043]">{flag(v.country)} {place(v) || 'Unknown'}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-[#3c4043]">
                    <span className="inline-flex items-center gap-1.5">
                      <MaterialIcon name={DEVICE_ICON[v.deviceType] ?? 'devices'} size={15} className="text-[#5f6368]" />
                      {[v.os, v.browser].filter(Boolean).join(' · ') || v.deviceType}
                    </span>
                  </td>
                  <td className="max-w-[140px] truncate py-2 pr-3 text-[#5f6368]">{sourceOf(v)}</td>
                  <td className="py-2 text-right tabular-nums text-[#5f6368]">{duration(v.durationMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2 text-[13px] text-[#5f6368]">
          <button
            disabled={page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: page - 1 }))}
            className="cursor-pointer rounded-full border border-[#dadce0] px-3 py-1 disabled:cursor-default disabled:opacity-40"
          >
            Previous
          </button>
          <span>Page {page} of {data.meta.totalPages}</span>
          <button
            disabled={page >= data.meta.totalPages}
            onClick={() => setFilters((f) => ({ ...f, page: page + 1 }))}
            className="cursor-pointer rounded-full border border-[#dadce0] px-3 py-1 disabled:cursor-default disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}

function sourceOf(v: SiteVisit) {
  if (v.utmSource) return [v.utmSource, v.utmMedium].filter(Boolean).join(' / ');
  return v.referrerHost ?? (v.referrer ? 'Internal' : '—');
}

function VisitorDrawer({ visitorId, onClose }: { visitorId: string; onClose: () => void }) {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-traffic-visitor', visitorId],
    queryFn: () => trafficApi.visitor(visitorId),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Group the trail by session so separate visits read as separate stories.
  const sessions: SiteVisit[][] = [];
  for (const v of data?.visits ?? []) {
    const last = sessions[sessions.length - 1];
    if (last && last[0].sessionId === v.sessionId) last.push(v);
    else sessions.push([v]);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
      <aside
        className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[20px] font-normal text-[#202124]">
              {who(data?.user) ?? 'Anonymous visitor'}
            </h2>
            <p className="truncate text-[13px] text-[#80868b]">
              {data?.user?.email ?? `ID ${visitorId.slice(0, 13)}`}
              {data?.user?.role ? ` · ${data.user.role.toLowerCase()}` : ''}
            </p>
          </div>
          <button onClick={onClose} aria-label="Close" className="cursor-pointer rounded-full p-1.5 text-[#5f6368] hover:bg-[#f1f3f4]">
            <MaterialIcon name="close" size={20} />
          </button>
        </div>

        {isLoading || !data ? (
          <div className="flex h-40 items-center justify-center">
            <MaterialIcon name="progress_activity" size={26} className="animate-spin text-[#80868b]" />
          </div>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              <Fact label="Location" value={`${flag(data.location.country)} ${[data.location.city, data.location.region, countryName(data.location.country)].filter(Boolean).join(', ')}`} />
              <Fact label="IP address" value={data.location.ip ?? '—'} />
              <Fact label="Device" value={[data.device.deviceType, data.device.os, data.device.browser].filter(Boolean).join(' · ')} />
              <Fact label="Screen" value={data.device.screen ?? '—'} />
              <Fact label="First seen" value={stamp(data.firstSeen)} />
              <Fact label="Last seen" value={ago(data.lastSeen)} />
              <Fact label="Visits · pages" value={`${data.sessions} · ${data.views}`} />
              <Fact label="Came from" value={data.firstReferrer ? hostOf(data.firstReferrer) : 'Direct'} />
            </dl>

            <h3 className="mb-2 mt-6 text-[14px] font-medium text-[#202124]">Journey</h3>
            <div className="space-y-4">
              {[...sessions].reverse().map((s) => (
                <div key={s[0].sessionId} className="rounded-2xl border border-[#f1f3f4] p-3">
                  <p className="mb-2 text-[12px] text-[#80868b]">
                    {stamp(s[0].createdAt)} · {s.length} page{s.length === 1 ? '' : 's'}
                    {s[0].referrerHost ? ` · from ${s[0].referrerHost}` : ''}
                  </p>
                  <ol className="space-y-1">
                    {s.map((v) => (
                      <li key={v.id} className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="min-w-0 truncate font-mono text-[12.5px] text-[#1a73e8]">{v.path}</span>
                        <span className="shrink-0 tabular-nums text-[#80868b]">{duration(v.durationMs)}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#f8f9fa] px-3 py-2">
      <dt className="text-[12px] text-[var(--s-faint)]">{label}</dt>
      <dd className="mt-0.5 truncate text-[#202124]">{value}</dd>
    </div>
  );
}

function hostOf(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
}
