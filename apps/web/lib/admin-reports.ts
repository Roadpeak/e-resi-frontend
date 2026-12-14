/**
 * The three admin summary reports. Each takes the figures the page already
 * has and writes a short report: headline numbers, highlights, a daily chart
 * and the few tables that matter.
 *
 * Traffic leaves out everything that could identify a person: no names,
 * emails, single visits, live visitors, cities, or private addresses
 * (dashboards, account pages, invite and reset links).
 */
import { apiClient } from './api/client';
import type { AdminFunnel, AdminPayment, AdminTrends, BillingSummary } from './api/admin';
import type { TrafficOverview, TrafficRow } from './api/traffic';
import { change, kes, num, pct, startReport } from './report-pdf';

const words = (s: string) => s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());
const countries = typeof Intl !== 'undefined' && 'DisplayNames' in Intl ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
const country = (c?: string | null) => { if (!c) return 'Unknown'; try { return countries?.of(c.toUpperCase()) ?? c; } catch { return c; } };
const mins = (ms: number | null) => (ms == null ? '–' : ms < 60_000 ? `${Math.round(ms / 1000)} sec` : `${(ms / 60_000).toFixed(1)} min`);

// ── Traffic ─────────────────────────────────────────────────────────────────

const PRIVATE = /^\/(admin|account|dashboard|agent|invite|join\/[^/]+|claim|reset|verify|auth|login|signup|sign-up|register|pay|checkout|messages|inbox|api|preview)(\/|$)/i;
const TOKENISH = /^[A-Za-z0-9_-]{20,}$|\d{6,}|@/;

/** A public page's address with no query string, or null for anything private. */
function publicPath(label: string | null) {
  const p = (label ?? '/').split(/[?#]/)[0] || '/';
  if (PRIVATE.test(p)) return null;
  if (p.split('/').some((s) => TOKENISH.test(s))) return null;
  return p;
}

/** Only the site a visitor came from, never the full address they left. */
function sourceSite(label: string | null) {
  if (!label) return 'Direct or unknown';
  try { return new URL(label.includes('://') ? label : `https://${label}`).hostname.replace(/^www\./, ''); } catch { return label; }
}

function merge(rows: { label: string | null; views: number; visitors: number }[], key: (l: string | null) => string | null) {
  const m = new Map<string, { views: number; visitors: number }>();
  for (const r of rows) {
    const k = key(r.label);
    if (!k) continue;
    const cur = m.get(k) ?? { views: 0, visitors: 0 };
    m.set(k, { views: cur.views + r.views, visitors: cur.visitors + r.visitors });
  }
  return [...m.entries()].map(([label, v]) => ({ label, ...v })).sort((a, b) => b.views - a.views);
}

export async function trafficReport(d: TrafficOverview, period: string) {
  const r = await startReport('Traffic', period);
  const t = d.totals;
  const hourly = d.days === 1;
  const pages = merge(d.pages, publicPath).slice(0, 10);
  const sources = merge(d.sources, sourceSite).slice(0, 8);
  const devices = d.devices.map((x) => ({ label: words(x.label ?? 'Other'), visitors: x.visitors }));
  const deviceTotal = devices.reduce((s, x) => s + x.visitors, 0);
  const topCountries = d.countries.slice(0, 8);
  const peak = d.series.reduce<{ t: string; views: number } | null>((b, x) => (!b || x.views > b.views ? x : b), null);

  r.kpis([
    { label: 'Page views', value: num(t.views) },
    { label: 'People', value: num(t.visitors), sub: `${pct(t.signedInVisitors, t.visitors)} signed in` },
    { label: 'Visits', value: num(t.sessions), sub: t.sessions ? `${(t.views / t.sessions).toFixed(1)} pages per visit` : null },
    { label: 'Left after one page', value: `${Math.round(t.bounceRate * 100)}%`, sub: `Time on a page: ${mins(t.avgTimeOnPageMs)}` },
  ]);

  r.section('Highlights');
  r.bullets([
    `${num(t.visitors)} people viewed ${num(t.views)} pages over ${num(t.sessions)} visits.`,
    ...(peak && peak.views ? [`The busiest ${hourly ? 'hour' : 'day'} was ${hourly ? new Date(peak.t).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit' }) : new Date(`${peak.t.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })}, with ${num(peak.views)} page views.`] : []),
    ...(devices[0] && deviceTotal ? [`Most people came on ${devices[0].label.toLowerCase()} (${pct(devices[0].visitors, deviceTotal)}).`] : []),
    ...(topCountries[0] ? [`${country(topCountries[0].label)} sent the most visitors (${num(topCountries[0].visitors)}).`] : []),
    ...(sources[0] ? [`The top way in was ${sources[0].label} (${num(sources[0].views)} page views).`] : []),
    ...(d.properties?.[0] ? [`The most viewed development was ${d.properties[0].label ?? d.properties[0].slug} (${num(d.properties[0].views)} views).`] : []),
  ]);

  r.section(hourly ? 'Page views by hour' : 'Page views over time');
  r.bars(d.series.map((x) => (hourly ? x.t : x.t.slice(0, 10))), d.series.map((x) => x.views));

  if (d.properties?.length) {
    r.section('Most viewed developments');
    r.table(['Development', 'Views', 'People'], d.properties.slice(0, 10).map((x) => [x.label ?? x.slug, num(x.views), num(x.visitors)]), { right: [1, 2] });
  }
  r.section('Most viewed pages');
  r.table(['Page', 'Views', 'People'], pages.map((x) => [x.label, num(x.views), num(x.visitors)]), { right: [1, 2] });
  r.section('Where visitors came from');
  r.table(['Source', 'Page views', 'Share'], sources.map((x) => [x.label, num(x.views), pct(x.views, t.views)]), { right: [1, 2] });
  r.section('Countries');
  r.table(['Country', 'People', 'Share'], topCountries.map((x: TrafficRow) => [country(x.label), num(x.visitors), pct(x.visitors, t.visitors)]), { right: [1, 2] });
  r.section('Devices');
  r.table(['Device', 'People', 'Share'], devices.map((x) => [x.label, num(x.visitors), pct(x.visitors, deviceTotal)]), { right: [1, 2] });

  r.note('Totals only. Names, emails, single visits, cities and private pages (dashboards, accounts, invite and reset links) are left out.');
  r.save();
}

// ── Analytics ───────────────────────────────────────────────────────────────

export async function analyticsReport(d: AdminFunnel, period: string) {
  const r = await startReport('Analytics', period);
  const T = d.totals;
  const P = d.previous;
  const f = d.funnel;
  const sub = (k: keyof AdminFunnel['totals']) => change(T[k], P[k], true);

  r.kpis([
    { label: 'Page views', value: num(T.views), sub: sub('views') },
    { label: 'Enquiries', value: num(T.inquiries), sub: sub('inquiries') },
    { label: 'Viewings booked', value: num(T.bookings), sub: sub('bookings') },
    { label: 'Reservations', value: num(T.reservations), sub: sub('reservations') },
    { label: 'Sign-ups', value: num(T.signups), sub: sub('signups') },
    { label: 'Money in', value: kes(T.revenue), sub: sub('revenue') },
  ]);

  const area = d.inquiriesByArea[0];
  const top = d.topProperties[0];
  r.section('Highlights');
  r.bullets([
    `Page views were ${change(T.views, P.views) ?? 'steady'}, and enquiries were ${change(T.inquiries, P.inquiries) ?? 'steady'}.`,
    `For every 100 page views there were ${f.views ? ((f.inquiries / f.views) * 100).toFixed(1) : '0'} enquiries; ${pct(f.bookings, f.inquiries)} of enquiries led to a viewing and ${pct(f.reservations, f.bookings)} of viewings to a reservation.`,
    ...(area ? [`${area.label} drew the most enquiries (${num(area.value)}).`] : []),
    ...(top?.property ? [`${top.property.name} was the most looked-at development, with ${num(top.views)} views and ${num(top.inquiries)} enquiries.`] : []),
    `${num(T.signups)} people signed up and ${kes(T.revenue)} came in.`,
  ]);

  r.section('Enquiries over time');
  r.bars(d.daily.map((x) => x.date), d.daily.map((x) => x.inquiries));

  r.section('From looking to reserving');
  r.table(['Step', 'Count', 'From the step before'], [
    ['Page views', num(f.views), ''],
    ['Enquiries', num(f.inquiries), pct(f.inquiries, f.views)],
    ['Viewings booked', num(f.bookings), pct(f.bookings, f.inquiries)],
    ['Reservations', num(f.reservations), pct(f.reservations, f.bookings)],
  ], { right: [1, 2] });

  r.section('This period against the one before');
  const rows: [string, keyof AdminFunnel['totals'], boolean?][] = [['Page views', 'views'], ['Enquiries', 'inquiries'], ['Viewings booked', 'bookings'], ['Reservations', 'reservations'], ['Sign-ups', 'signups'], ['Money in', 'revenue', true]];
  r.table(['Measure', 'This period', 'Before', 'Change'], rows.map(([l, k, m]) => [l, m ? kes(T[k]) : num(T[k]), m ? kes(P[k]) : num(P[k]), P[k] ? `${T[k] >= P[k] ? '+' : ''}${(((T[k] - P[k]) / P[k]) * 100).toFixed(0)}%` : '–']), { right: [1, 2, 3] });

  r.section('Most looked-at developments');
  r.table(['Development', 'Developer', 'Views', 'Enquiries', 'Per 100 views'], d.topProperties.slice(0, 10).map((x) => [x.property?.name ?? 'Removed', x.property?.developer?.companyName ?? '–', num(x.views), num(x.inquiries), x.views ? ((x.inquiries / x.views) * 100).toFixed(1) : '–']), { right: [2, 3, 4] });

  r.section('Where enquiries are going');
  r.table(['Area', 'Enquiries'], d.inquiriesByArea.slice(0, 10).map((x) => [x.label, num(x.value)]), { right: [1] });

  const roles = d.signupsByRole.reduce((s, x) => s + x.value, 0);
  r.section('Who signed up');
  r.table(['Account type', 'Sign-ups', 'Share'], d.signupsByRole.map((x) => [`${words(x.label)}s`, num(x.value), pct(x.value, roles)]), { right: [1, 2] });

  r.section('Listings right now');
  r.table(['Status', 'Listings'], d.listingsByStatus.map((x) => [words(x.label), num(x.value)]), { right: [1] });
  r.save();
}

// ── Payments ────────────────────────────────────────────────────────────────

/** Every payment since `from`, a hundred at a time (newest first). */
async function paymentsSince(from: Date) {
  const out: AdminPayment[] = [];
  for (let page = 1; page <= 30; page++) {
    const res = await apiClient.get<{ data: AdminPayment[]; meta: { totalPages?: number } }>(`/admin/billing/payments?limit=100&page=${page}`);
    out.push(...res.data);
    const last = res.data[res.data.length - 1];
    if (!last || new Date(last.createdAt) < from || page >= (res.meta.totalPages ?? 1)) break;
  }
  return out.filter((p) => new Date(p.createdAt) >= from);
}

const STATUS: Record<string, string> = { COMPLETED: 'Paid', PENDING: 'Waiting', FAILED: 'Failed', REFUNDED: 'Refunded' };

export async function paymentsReport(days: number, summary: BillingSummary | undefined, trends: AdminTrends | undefined, period: string) {
  const r = await startReport('Payments', period);
  const from = new Date(Date.now() - days * 86_400_000);
  const pays = await paymentsSince(from);
  const cur = summary?.recurring.currency ?? 'KES';
  const daily = trends?.daily ?? [];
  const paid = pays.filter((p) => p.status === 'COMPLETED');
  const paidSum = paid.reduce((s, p) => s + p.amount, 0);

  const by = (list: AdminPayment[], key: (p: AdminPayment) => string) => {
    const m = new Map<string, { n: number; sum: number }>();
    for (const p of list) { const k = key(p); const c = m.get(k) ?? { n: 0, sum: 0 }; m.set(k, { n: c.n + 1, sum: c.sum + p.amount }); }
    return [...m.entries()].sort((a, b) => b[1].sum - a[1].sum);
  };
  const statuses = by(pays, (p) => STATUS[p.status] ?? words(p.status));
  const methods = by(paid, (p) => words(p.method));
  const failed = pays.filter((p) => p.status === 'FAILED').length;
  const best = [...daily].sort((a, b) => b.revenue - a.revenue)[0];

  r.kpis([
    { label: 'Paid in this period', value: kes(paidSum, cur), sub: `${num(paid.length)} payments` },
    { label: 'Average payment', value: paid.length ? kes(paidSum / paid.length, cur) : '–' },
    { label: 'Each month from listings', value: summary ? kes(summary.recurring.monthly, cur) : '–', sub: summary ? `${summary.recurring.liveProperties} live × ${kes(summary.recurring.feePerProperty, cur)}` : null },
    { label: 'Failed', value: num(failed), sub: pays.length ? `${pct(failed, pays.length)} of attempts` : null },
  ]);
  if (summary) {
    r.kpis([
      { label: 'Collected, all time', value: kes(summary.collected, cur), sub: `${num(summary.collectedCount)} payments` },
      { label: 'Waiting, all time', value: kes(summary.pending, cur), sub: `${num(summary.pendingCount)} payments` },
      { label: 'Refunded, all time', value: kes(summary.refunded, cur) },
    ]);
  }

  r.section('Highlights');
  r.bullets([
    `${kes(paidSum, cur)} was paid across ${num(paid.length)} payments.`,
    ...(methods[0] ? [`${methods[0][0]} brought in the most (${pct(methods[0][1].sum, paidSum)} of money paid).`] : []),
    ...(best && best.revenue ? [`The best day was ${new Date(`${best.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}, with ${kes(best.revenue, cur)}.`] : []),
    ...(failed ? [`${num(failed)} payments failed and may need following up.`] : ['No payments failed.']),
  ]);

  r.section('Money in over time');
  r.bars(daily.map((x) => x.date), daily.map((x) => x.revenue), (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : num(n)));

  r.section('Payments by status');
  r.table(['Status', 'Payments', 'Amount'], statuses.map(([k, v]) => [k, num(v.n), kes(v.sum, cur)]), { right: [1, 2] });
  r.section('How people paid');
  r.table(['Method', 'Payments', 'Amount', 'Share'], methods.map(([k, v]) => [k, num(v.n), kes(v.sum, cur), pct(v.sum, paidSum)]), { right: [1, 2, 3] });

  const months = by(paid, (p) => p.createdAt.slice(0, 7)).sort((a, b) => a[0].localeCompare(b[0]));
  if (months.length > 1) {
    r.section('By month');
    r.table(['Month', 'Payments', 'Amount'], months.map(([k, v]) => [new Date(`${k}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }), num(v.n), kes(v.sum, cur)]), { right: [1, 2] });
  }
  r.note('Totals only. Payer names, emails and payment references are left out.');
  r.save();
}
