'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Building2, Clapperboard, FileText, Globe, Handshake, KeyRound, Megaphone, MessageCircle,
  MessageSquare, Phone, Plus, ShieldAlert, ShieldCheck, TrendingUp, UserSearch, Users,
} from 'lucide-react';
import { apiClient } from '../../../lib/api/client';
import { chatApi } from '../../../lib/api/chat';
import { propertiesApi } from '../../../lib/api/properties';
import {
  useDeveloperBookings, useDeveloperInquiries, useDeveloperStats, useMyProperties, useMyRentListings,
} from '../../../lib/api/queries';
import { reelsApi } from '../../../lib/api/reels';
import { LISTING_FEE_MONTHLY, fmtUsd } from '../../../lib/onboarding/catalog';
import { useCatalog } from '../../../lib/onboarding/useCatalog';
import { useAuthStore } from '../../../lib/stores/auth.store';
import { WelcomeDeveloperModal } from '../../../components/dashboard/WelcomeDeveloperModal';
import {
  ListingsCard, NoticeCard, PersonRow, PromoCard, ReelsCard, SetUpCard, ToolGrid, ToolTiles, type Step, type Tool,
} from '../../../components/studio/pieces';
import {
  METRICS, StudioHeading, StudioMetric, StudioMore, StudioPills, StudioTabs, studioCard, useCanOpen, useStudioNumbers,
} from '../../../components/studio/studio';
import { dateLocale, tr } from '../../../lib/i18n';
import { cdnImage } from '../../../lib/media/cdn';
import { cn, formatPrice } from '../../../lib/utils';

/**
 * The developer's home, in the same studio layout as the agent's: this week's
 * numbers, what needs setting up, ways to sell, then buyers, developments,
 * sales and reels. Staff see only the cards for pages they were granted.
 */

interface DeveloperProfileLite {
  companyName: string;
  logoUrl?: string | null;
  kybStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  onboardingSubmittedAt?: string | null;
}

interface DevReservation {
  id: string;
  stage: 'RESERVED' | 'AGREEMENT_SIGNED' | 'DEPOSIT_PAID' | 'FINAL_PAYMENT' | 'TITLE_TRANSFERRED' | 'CANCELLED';
  unit?: { price?: number; property?: { name: string; slug: string } } | null;
}

const STAGE_LABELS: Record<string, string> = {
  RESERVED: 'reserved',
  AGREEMENT_SIGNED: 'agreement signed',
  DEPOSIT_PAID: 'deposit paid',
  FINAL_PAYMENT: 'final payment',
};

const SALE_STATUS: Partial<Record<string, string>> = {
  DRAFT: 'Draft', SOLD_OUT: 'Sold out', ARCHIVED: 'Archived', PENDING_PAYMENT: 'Awaiting payment', PAUSED: 'Paused',
};

const KYB_LINE: Record<DeveloperProfileLite['kybStatus'], string> = {
  APPROVED: 'verified developer',
  PENDING: 'verification in review',
  REJECTED: 'verification rejected',
  NOT_SUBMITTED: 'not verified yet',
};

export default function DashboardOverview() {
  // Hydrates the catalogue with admin-managed pricing.
  useCatalog();
  const can = useCanOpen();
  const user = useAuthStore((s) => s.user);
  const isStaff = !!user?.isStaff;
  const { data: stats } = useDeveloperStats();
  const { data: mine } = useMyProperties({ limit: 50 });
  const { data: rentals } = useMyRentListings({ limit: 10 });
  const { data: unread } = useQuery({ queryKey: ['chat', 'unread'], queryFn: () => chatApi.unreadCount() });
  const { data: profile } = useQuery({
    queryKey: ['developer-profile'],
    queryFn: () => apiClient.get<DeveloperProfileLite>('/users/developers/me'),
  });
  const { data: reservations } = useQuery({
    queryKey: ['reservations', 'developer-overview'],
    queryFn: () => apiClient.get<{ data: DevReservation[] }>('/reservations/developer?limit=50'),
  });
  const { data: rawListings } = useQuery({
    queryKey: ['my-listings-raw'],
    queryFn: () => propertiesApi.myListings({ limit: 50 }),
  });
  const { data: reelsState } = useQuery({ queryKey: ['reels', 'state'], queryFn: () => reelsApi.state() });
  const { data: reels } = useQuery({ queryKey: ['reels', 'mine'], queryFn: () => reelsApi.mine(), enabled: !!reelsState?.unlocked });
  const numbers = useStudioNumbers(7);

  const properties = mine?.items ?? [];
  const totalProps = stats?.properties.total ?? 0;
  const liveProps = stats?.properties.active ?? 0;
  const liveReels = (reels ?? []).filter((r) => r.status === 'PUBLISHED');
  const company = profile?.companyName ?? user?.firstName ?? '';
  const today = new Date().toLocaleDateString(dateLocale('en-KE'), { weekday: 'long', month: 'long', day: 'numeric' });

  const steps: Step[] = [
    { label: tr('Create your developer account'), hint: '', done: true, href: '/dashboard/profile' },
    { label: tr('Submit verification documents'), hint: tr('We check them in 1–2 business days.'), done: !!profile?.onboardingSubmittedAt || (profile?.kybStatus ?? 'NOT_SUBMITTED') !== 'NOT_SUBMITTED', href: '/onboarding' },
    { label: tr('Get verified'), hint: tr('Your listings then carry the verified badge.'), done: profile?.kybStatus === 'APPROVED', href: '/dashboard/profile' },
    { label: tr('Add your first development'), hint: tr('It gets its own branded page.'), done: totalProps > 0, href: '/dashboard/developments/new' },
    { label: tr('First listing goes live'), hint: tr('See what is still needed on its page.'), done: liveProps > 0, href: '/dashboard/properties' },
  ];
  const rejected = profile?.kybStatus === 'REJECTED';

  const tiles: Tool[] = [
    { label: tr('Add development'), href: '/dashboard/developments/new', icon: Building2, page: 'properties' },
    { label: tr('List a rental'), href: '/dashboard/rentals/new', icon: KeyRound, page: 'rentals' },
    { label: tr('Mandates'), href: '/dashboard/mandates', icon: Megaphone, page: 'mandates' },
    { label: tr('Team'), href: '/dashboard/team', icon: Users, page: 'team' },
  ].filter((t) => can(t.page));
  const own: Tool[] = [
    { label: tr('Messages'), href: '/dashboard/messages', icon: MessageSquare, page: 'messages', badge: unread?.count, badgeLabel: tr('unread') },
    { label: tr('Leads'), href: '/dashboard/leads', icon: UserSearch, page: 'leads' },
    { label: tr('Agent deals'), href: '/dashboard/deals', icon: Handshake, page: 'deals' },
    { label: tr('Documents'), href: '/dashboard/documents', icon: FileText, page: 'documents' },
    { label: tr('Company profile'), href: '/dashboard/profile', icon: ShieldCheck, page: 'profile' },
    { label: tr('Production requests'), href: '/dashboard/service-requests', icon: Clapperboard, page: 'service-requests' },
  ];
  const tools: Tool[] = [
    ...own.filter((t) => can(t.page)),
    { label: tr('Visit Site'), href: '/', icon: Globe, page: '', external: true },
  ];

  return (
    <div className="studio-type">
      <WelcomeDeveloperModal />

      <header className="flex items-center gap-3 px-1 pb-2 pt-2 sm:px-0 sm:pb-3 sm:pt-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--s-card)] text-[18px] font-bold">
          {profile?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cdnImage(profile.logoUrl, 48, 48, 'fit')} alt="" className="h-full w-full bg-[#fff] object-contain p-1.5" />
          ) : company.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[20px] font-bold leading-7">{company || tr('Overview')}</h1>
          <p className="truncate text-[13.5px] text-[var(--s-muted)]">
            {isStaff
              ? tr('Signed in as {name} · {today}', { name: user?.firstName, today })
              : <><span className="inline-block first-letter:uppercase">{profile ? tr(KYB_LINE[profile.kybStatus]) : ''}</span>{profile ? ' · ' : ''}{today}</>}
          </p>
        </div>
        {can('properties') && (
          <Link href="/dashboard/developments/new" className="hidden h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--s-red)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--s-red-hover)] sm:flex">
            <Plus size={18} strokeWidth={2.5} aria-hidden /> {tr('Add development')}
          </Link>
        )}
      </header>

      <StudioTabs base="/dashboard" />

      <div className="mt-3 flex flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        {/* On phones the two columns dissolve and `order` sets the sequence. */}
        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {can('analytics') && (
            <section className={cn(studioCard, 'order-1')}>
              <StudioHeading title={tr('Analytics')} href="/dashboard/analytics" />
              <div className="mt-4 grid grid-cols-3 gap-3">
                {METRICS.map((m) => (
                  <StudioMetric key={m.key} label={tr(m.label)} {...numbers.totals[m.key]} days={7} ready={!numbers.isLoading && !numbers.isError} />
                ))}
              </div>
            </section>
          )}
          <BuyersCard className="order-4" />
          <ListingsCard
            className="order-5"
            title={tr('Your developments')}
            tabs={[
              {
                key: 'sale', label: tr('For sale'), total: mine?.total, href: '/dashboard/properties', page: 'properties', all: tr('Manage properties'),
                empty: tr('No developments yet. Add your first one to give it its own page.'),
                rows: properties.slice(0, 10).map((p) => ({
                  id: p.id, href: `/dashboard/properties/${p.slug}`, image: p.heroImageUrl, name: p.name,
                  price: p.totalUnits
                    ? tr('{n} of {total} homes available', { n: p.availableUnits ?? 0, total: p.totalUnits })
                    : p.priceFrom ? tr('From {price}', { price: formatPrice(p.priceFrom, p.currency) }) : tr('Price on request'),
                  tag: SALE_STATUS[p.status] && tr(SALE_STATUS[p.status]!),
                })),
              },
              {
                key: 'rent', label: tr('To let'), total: rentals?.total, href: '/dashboard/rentals', page: 'rentals', all: tr('Manage rentals'),
                empty: tr('No rentals yet. List the homes you want to let.'),
                rows: (rentals?.items ?? []).map((r) => ({
                  id: r.id, href: `/dashboard/rentals/${r.slug}`, image: r.heroImageUrl, name: r.name,
                  price: r.priceFrom ? tr('{price} a month', { price: formatPrice(r.priceFrom, r.currency) }) : tr('Rent on request'),
                  tag: r.status === 'available' ? undefined : tr(r.status.replace(/_/g, ' ')),
                  views: r.stats?.views,
                })),
              },
            ].filter((t) => can(t.page))}
          />
          {can('reels') && liveReels.length > 0 && <ReelsCard reels={liveReels} href="/dashboard/reels" className="order-7" />}
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {!isStaff && profile && (rejected ? (
            <NoticeCard
              className="order-2" icon={ShieldAlert} href="/dashboard/profile" action={tr('Review profile')}
              text={tr('Some documents were rejected — review the feedback and resubmit from your profile.')}
            />
          ) : stats && steps.some((s) => !s.done) && <SetUpCard steps={steps} className="order-2" />)}

          <section className={cn(studioCard, 'order-3')}>
            <StudioHeading title={tr('Sell more homes')} />
            <div className="mt-3 grid grid-cols-2 gap-2 [&>:only-child]:col-span-2">
              {can('reels') && (
                <PromoCard
                  tint="#fbeb4f" icon={Clapperboard} title={tr('Property reels')} href="/dashboard/reels" action={tr('Create reel')}
                  text={liveReels.length
                    ? tr('{n} live. Post another to stay in the feed.', { n: liveReels.length })
                    : tr('Show your homes in short videos on the reels feed.')}
                />
              )}
              {can('partners') && (
                <PromoCard
                  tint="#82e0e5" icon={Handshake} title={tr('Agent partners')} href="/dashboard/partners" action={tr('Find agents')}
                  text={tr('Let agents sell your homes at a commission you set.')}
                />
              )}
            </div>
            <ToolTiles tiles={tiles} />
            {can('performance') && <StudioMore href="/dashboard/performance"><TrendingUp size={17} className="mr-2" aria-hidden />{tr('See page performance')}</StudioMore>}
          </section>

          {(can('reservations') || can('units')) && (
            <SalesCard className="order-6" reservations={reservations?.data} properties={properties} loaded={!!mine} />
          )}

          {can('billing') && (
            <BillingCard
              className="order-8" liveProps={liveProps}
              pendingServices={(rawListings?.data ?? []).reduce((n, p) => {
                const sub = (p as unknown as { submissionData?: { servicesOneTimeTotal?: number } }).submissionData;
                return n + (sub?.servicesOneTimeTotal ?? 0);
              }, 0)}
            />
          )}

          <section className={cn(studioCard, 'order-9')}>
            <StudioHeading title={tr('More tools')} />
            <ToolGrid tools={tools} />
          </section>
        </div>
      </div>

      {can('properties') && (
        <Link href="/dashboard/developments/new" className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--s-red)] text-[16px] font-semibold text-white sm:hidden">
          <Plus size={19} strokeWidth={2.5} aria-hidden /> {tr('Add development')}
        </Link>
      )}
    </div>
  );
}

// ─── Cards ──────────────────────────────────────────────────────────────────

function relDate(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return tr('Today');
  if (days === 1) return tr('Yesterday');
  return new Date(iso).toLocaleDateString(dateLocale('en-KE'), { day: 'numeric', month: 'short' });
}

const INQUIRY_STATUS: Record<string, string> = { NEW: 'New', READ: 'Seen', REPLIED: 'Replied', CLOSED: 'Closed' };
const waLink = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, '').replace(/^0/, '254')}`;

/** Questions and viewing requests, the ones waiting on the developer first. */
function BuyersCard({ className }: { className?: string }) {
  const can = useCanOpen();
  const [picked, setPicked] = useState<'new' | 'viewings' | 'all' | null>(null);
  const { data: fresh } = useDeveloperInquiries({ status: 'NEW', limit: 5 });
  const { data: all } = useDeveloperInquiries({ limit: 5 });
  const { data: viewings } = useDeveloperBookings({ status: 'PENDING', limit: 5 });

  const withCount = (label: string, n?: number) => (n ? `${label} ${n}` : label);
  const options = [
    ...(can('inquiries') ? [{ key: 'new' as const, label: withCount(tr('New'), fresh?.total) }] : []),
    ...(can('bookings') ? [{ key: 'viewings' as const, label: withCount(tr('Viewings to confirm'), viewings?.total) }] : []),
    ...(can('inquiries') ? [{ key: 'all' as const, label: tr('All') }] : []),
  ];
  if (!options.length) return null;
  const tab = picked ?? (!can('inquiries') ? 'viewings' : fresh?.total ? 'new' : viewings?.total && can('bookings') ? 'viewings' : 'all');
  const href = tab === 'viewings' ? '/dashboard/bookings' : '/dashboard/inquiries';
  const list = tab === 'viewings' ? viewings : tab === 'new' ? fresh : all;
  const empty = tab === 'viewings' ? tr('Viewing requests appear here for you to confirm or reschedule.')
    : tab === 'new' && all?.total ? tr('You are up to date. No new questions waiting.')
      : tr('Buyer questions land here the moment your listings go live.');

  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title={tr('Buyers')} href={href} />
      <div className="mt-3"><StudioPills label={tr('Which buyers')} options={options} value={tab} onChange={setPicked} /></div>
      {!list?.items.length ? (
        <p className="py-8 text-center text-[14px] text-[var(--s-muted)]">{list ? empty : tr('Loading…')}</p>
      ) : (
        <ul className="mt-2">
          {tab === 'viewings' ? viewings!.items.map((b) => (
            <PersonRow
              key={b.id} name={b.name} href={href}
              detail={[b.time, b.type === 'VIRTUAL' ? tr('Virtual') : tr('In person'), b.property?.name].filter(Boolean).join(' · ')}
              date={{
                month: new Date(b.date).toLocaleDateString(dateLocale('en-GB'), { month: 'short' }),
                day: String(new Date(b.date).getDate()),
              }}
            >
              {b.phone && (
                <span className="flex shrink-0 gap-1.5">
                  <a href={`tel:${b.phone}`} aria-label={tr('Call {name}', { name: b.name })} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><Phone size={17} aria-hidden /></a>
                  <a href={waLink(b.phone)} target="_blank" rel="noreferrer" aria-label={tr('WhatsApp {name}', { name: b.name })} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><MessageCircle size={17} aria-hidden /></a>
                </span>
              )}
            </PersonRow>
          )) : (tab === 'new' ? fresh! : all!).items.map((q) => (
            <PersonRow
              key={q.id} name={q.name} href={href}
              detail={[q.property?.name, q.message].filter(Boolean).join(' · ')}
              status={tr(INQUIRY_STATUS[q.status] ?? q.status)} statusHot={q.status === 'NEW'} when={relDate(q.createdAt)}
            />
          ))}
        </ul>
      )}
      <StudioMore href={href}>{tab === 'viewings' ? tr('Review bookings') : tr('Open inbox')}</StudioMore>
    </section>
  );
}

/** Reservations under way and what is left to sell. */
function SalesCard({ reservations, properties, loaded, className }: {
  reservations?: DevReservation[]; properties: { slug: string; currency: string; availableUnits: number; totalUnits: number }[]; loaded: boolean; className?: string;
}) {
  const can = useCanOpen();
  const all = reservations ?? [];
  const active = all.filter((r) => r.stage !== 'CANCELLED' && r.stage !== 'TITLE_TRANSFERRED');
  const sold = all.filter((r) => r.stage === 'TITLE_TRANSFERRED').length;
  const available = properties.reduce((n, p) => n + (p.availableUnits ?? 0), 0);
  const total = properties.reduce((n, p) => n + (p.totalUnits ?? 0), 0);

  // Homes are priced in their development's currency, so each is added up apart.
  const value = new Map<string, number>();
  for (const r of active) {
    const currency = properties.find((p) => p.slug === r.unit?.property?.slug)?.currency;
    if (currency && r.unit?.price) value.set(currency, (value.get(currency) ?? 0) + Number(r.unit.price));
  }
  const stages = Object.keys(STAGE_LABELS)
    .map((k) => ({ k, n: active.filter((r) => r.stage === k).length }))
    .filter((s) => s.n);

  const figures = [
    ...(can('reservations') ? [
      { label: tr('Reserved'), value: reservations ? active.length : '–' },
      { label: tr('Sold'), value: reservations ? sold : '–' },
    ] : []),
    ...(can('units') ? [{ label: tr('Homes left'), value: loaded ? available : '–' }] : []),
  ];

  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title={tr('Sales')} href={can('reservations') ? '/dashboard/reservations' : '/dashboard/units'} />
      <div className="mt-4 grid grid-cols-3 gap-3">
        {figures.map((f) => (
          <div key={f.label} className="min-w-0">
            <p className="truncate text-[13.5px] font-medium">{f.label}</p>
            <p className="mt-0.5 text-[24px] font-bold leading-8 tabular-nums">{f.value}</p>
          </div>
        ))}
      </div>
      {can('reservations') && active.length > 0 && (
        <p className="mt-2 text-[13.5px] text-[var(--s-muted)]">
          {[
            ...(value.size ? [tr('{pipelineValue} in play', { pipelineValue: [...value].map(([c, n]) => formatPrice(n, c)).join(' + ') })] : []),
            ...stages.map((s) => `${s.n} ${tr(STAGE_LABELS[s.k])}`),
          ].join(' · ')}
        </p>
      )}
      {can('units') && loaded && (
        total === 0 ? (
          <p className="mt-2 text-[13.5px] text-[var(--s-muted)]">{tr('No units yet — add them per development')}</p>
        ) : (
          <>
            <div className="mt-4 h-1.5 rounded-full bg-[var(--s-fill)]">
              <div className="h-full rounded-full bg-[var(--s-up)]" style={{ width: `${Math.round(((total - available) / total) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[13.5px] text-[var(--s-muted)]">{tr('{taken} of {total} homes taken', { taken: Math.max(0, total - available), total })}</p>
          </>
        )
      )}
      {can('units') && <StudioMore href="/dashboard/units">{tr('View inventory')}</StudioMore>}
    </section>
  );
}

function BillingCard({ liveProps, pendingServices, className }: { liveProps: number; pendingServices: number; className?: string }) {
  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title={tr('Billing')} href="/dashboard/billing" />
      <p className="mt-3 text-[24px] font-bold leading-8 tabular-nums">
        {fmtUsd(liveProps * LISTING_FEE_MONTHLY)}<span className="text-[14px] font-normal text-[var(--s-muted)]"> {tr('/month')}</span>
      </p>
      <p className="mt-1 text-[13.5px] text-[var(--s-muted)]">
        {tr('{liveProps} live listing{s} × {LISTINGFEEMONTHLY}', { liveProps, s: liveProps === 1 ? '' : 's', LISTINGFEEMONTHLY: fmtUsd(LISTING_FEE_MONTHLY) })}
        {pendingServices > 0 && <> · {tr('{pendingServices} production pending', { pendingServices: fmtUsd(pendingServices) })}</>}
      </p>
    </section>
  );
}
