'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight, Building2, CalendarDays, Clapperboard, CreditCard, FileText, Globe, Handshake,
  Home, KeyRound, MessageCircle, MessageSquare, Phone, Plus, Star, Store, Users,
} from 'lucide-react';
import { agentsApi } from '../../../lib/api/agents';
import { partnershipsApi } from '../../../lib/api/partnerships';
import { chatApi } from '../../../lib/api/chat';
import { leadsApi, type LeadRow } from '../../../lib/api/leads';
import { agentContentApi, agentSiteApi } from '../../../lib/api/agent-site';
import { useMyProperties, useMyRentListings } from '../../../lib/api/queries';
import { reelsApi } from '../../../lib/api/reels';
import { AgentStatusBanner } from '../../../components/agent/AgentStatusBanner';
import {
  ListingsCard, NoticeCard, PersonRow, PromoCard, ReelsCard, SetUpCard, ToolGrid, ToolTiles, type Step, type Tool,
} from '../../../components/studio/pieces';
import {
  METRICS, StudioHeading, StudioMetric, StudioMore, StudioPills, StudioTabs, studioCard, useCanOpen, useStudioNumbers,
} from '../../../components/studio/studio';
import { WelcomeTemplateModal } from '../../../components/agent/WelcomeTemplateModal';
import { WhatsAppPrompt } from '../../../components/agent/WhatsAppPrompt';
import { cdnImage } from '../../../lib/media/cdn';
import { cn, formatPrice } from '../../../lib/utils';

/**
 * The agent's home, laid out like a creator studio: this week's numbers, the
 * next thing to set up, ways to win clients, then leads, listings and reels.
 * One column on phones; two on larger screens.
 */

const DAY = 86_400_000;

const STATUS_LABEL: Record<string, string> = {
  NEW: 'New', READ: 'Seen', REPLIED: 'Replied', CLOSED: 'Closed', PENDING: 'Requested', CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed', CANCELLED: 'Cancelled', LEAD: 'Introduced', VIEWING: 'Viewing', RESERVED: 'Reserved',
  SPA_SIGNED: 'SPA signed', LOST: 'Lost', CONTACTED: 'Contacted', QUALIFIED: 'Qualified', NEGOTIATING: 'Negotiating',
  WON: 'Won', VIEWED: 'Browsing',
};

function relDate(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

const isNew = (l: LeadRow) => ['NEW', 'PENDING', 'LEAD'].includes(l.status);
const waLink = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, '').replace(/^0/, '254')}`;

/** Copies the agent's website address, for pasting into WhatsApp, email or social bios. */
function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard blocked (older browser, insecure frame): fall back to a hidden textarea.
      const t = document.createElement('textarea');
      t.value = url;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); } catch { /* nothing more to try */ }
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button type="button" onClick={() => void copy()} className="shrink-0 cursor-pointer text-[13.5px] font-semibold text-[var(--s-red-text)]">
      <span aria-live="polite">{copied ? 'Copied' : 'Copy link'}</span>
    </button>
  );
}

const SALE_STATUS: Partial<Record<string, string>> = {
  DRAFT: 'Draft', SOLD_OUT: 'Sold out', ARCHIVED: 'Archived', PENDING_PAYMENT: 'Awaiting payment', PAUSED: 'Paused',
};

export default function AgentOverview() {
  const can = useCanOpen();
  const { data: me } = useQuery({ queryKey: ['agent', 'me'], queryFn: () => agentsApi.me() });
  const { data: assignments } = useQuery({ queryKey: ['agent', 'assignments', 1], queryFn: () => partnershipsApi.myAssignments({ limit: 10 }) });
  const { data: partners } = useQuery({ queryKey: ['partnerships', 'ACTIVE'], queryFn: () => partnershipsApi.list({ status: 'ACTIVE', limit: 1 }) });
  const { data: unread } = useQuery({ queryKey: ['chat', 'unread'], queryFn: () => chatApi.unreadCount() });
  const { data: leadsData } = useQuery({ queryKey: ['leads'], queryFn: leadsApi.list });
  const { data: site } = useQuery({ queryKey: ['agent-site'], queryFn: agentSiteApi.mine });
  const { data: templates } = useQuery({ queryKey: ['agent-templates'], queryFn: agentSiteApi.templates });
  const { data: content } = useQuery({ queryKey: ['agent-content'], queryFn: agentContentApi.list });
  const { data: rentals } = useMyRentListings({ limit: 10 });
  const { data: sales } = useMyProperties({ limit: 10 });
  const { data: reelsState } = useQuery({ queryKey: ['reels', 'state'], queryFn: () => reelsApi.state() });
  const { data: reels } = useQuery({ queryKey: ['reels', 'mine'], queryFn: () => reelsApi.mine(), enabled: !!reelsState?.unlocked });
  const numbers = useStudioNumbers(7);

  const leads = leadsData?.leads ?? [];
  const siteLeads = leads.filter((l) => l.kind === 'SITE' && l.siteType !== 'NEWSLETTER' && new Date(l.createdAt).getTime() >= Date.now() - 30 * DAY).length;
  const subscribers = leads.filter((l) => l.siteType === 'NEWSLETTER').length;

  const items = content?.items ?? [];
  const count = (t: string) => items.filter((i) => i.type === t && i.isPublished).length;
  const steps: Step[] = [
    { done: !!(me?.photoUrl || me?.logoUrl) && !!me?.bio, label: 'Add your photo and bio', hint: 'They lead your profile and website.', href: '/agent/profile' },
    { done: !!site?.url, label: 'Get your website address', hint: 'yourname.e-resi.com or your own domain.', href: '/agent/website' },
    { done: !!templates && templates.current !== 'CLASSIC', label: 'Choose a website template', hint: '14 designs to pick from.', href: '/agent/website' },
    { done: count('TESTIMONIAL') > 0, label: 'Add client testimonials', hint: 'Reviews build trust fastest.', href: '/agent/website/content' },
    { done: count('SERVICE') > 0 || count('FAQ') > 0, label: 'Add services or FAQs', hint: 'Start from the suggested sets.', href: '/agent/website/content' },
    { done: !!content?.licenceNo, label: 'Show your licence number', hint: 'Shown in your website footer.', href: '/agent/website/content' },
  ];
  const settingUp = !!me && !!site && !!templates && !!content && steps.some((s) => !s.done);
  const liveReels = (reels ?? []).filter((r) => r.status === 'PUBLISHED');
  const avatar = me?.logoUrl ?? me?.photoUrl;

  const tiles: Tool[] = [
    { label: 'Add a listing', href: '/agent/listings/new', icon: Building2, page: 'listings' },
    { label: 'List a rental', href: '/agent/rentals/new', icon: KeyRound, page: 'rentals' },
    { label: 'Partners', href: '/agent/partners', icon: Handshake, page: 'partners', badge: partners?.meta.total, badgeLabel: 'active' },
    { label: 'Client rooms', href: '/agent/clients', icon: Users, page: 'clients' },
  ].filter((t) => can(t.page));
  const own: Tool[] = [
    { label: 'Messages', href: '/agent/messages', icon: MessageSquare, page: 'messages', badge: unread?.count, badgeLabel: 'unread' },
    { label: 'Viewings', href: '/agent/bookings', icon: CalendarDays, page: 'bookings' },
    { label: me?.ratingCount ? `Reviews · ${me.ratingAverage.toFixed(1)}` : 'Reviews', href: '/agent/reviews', icon: Star, page: 'reviews' },
    { label: 'Deals', href: '/agent/deals', icon: Handshake, page: 'deals' },
    { label: 'Site content', href: '/agent/website/content', icon: FileText, page: 'website' },
    { label: 'Billing', href: '/agent/billing', icon: CreditCard, page: 'billing' },
  ];
  const tools: Tool[] = [
    ...own.filter((t) => can(t.page)),
    { label: 'Homes for sale', href: '/properties', icon: Home, page: '', external: true },
    { label: 'Homes for rent', href: '/rent', icon: KeyRound, page: '', external: true },
  ];

  return (
    <div className="studio-type">
      <WelcomeTemplateModal />
      <WhatsAppPrompt me={me} />

      <header className="flex items-center gap-3 px-1 pb-2 pt-2 sm:px-0 sm:pb-3 sm:pt-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--s-card)] text-[18px] font-bold">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cdnImage(avatar, 48)} alt="" className="h-full w-full object-cover" />
          ) : me?.displayName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[20px] font-bold leading-7">{me?.displayName ?? 'Your agency'}</h1>
          {site?.url ? (
            <p className="flex items-center gap-2.5">
              <a href={site.url} target="_blank" rel="noreferrer" className="flex min-w-0 items-center gap-0.5 text-[13.5px] text-[var(--s-muted)] hover:text-[var(--s-ink)]">
                <span className="truncate">{site.url.replace(/^https?:\/\//, '')}</span><ArrowUpRight size={14} className="shrink-0" aria-hidden />
              </a>
              <CopyLinkButton url={site.url} />
            </p>
          ) : (
            <p className="text-[13.5px] text-[var(--s-muted)]">{me?.kind === 'INDIVIDUAL' ? 'Agent' : 'Agency'} studio</p>
          )}
        </div>
        {can('listings') && (
          <Link href="/agent/listings/new" className="hidden h-11 shrink-0 items-center gap-2 rounded-full bg-[var(--s-red)] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-[var(--s-red-hover)] sm:flex">
            <Plus size={18} strokeWidth={2.5} aria-hidden /> Add a listing
          </Link>
        )}
      </header>

      <StudioTabs base="/agent" />

      <div className="mt-3 flex flex-col gap-2 sm:gap-3 lg:grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
        {/* On phones the two columns dissolve and `order` sets the sequence. */}
        <div className="lg:col-span-2 [&:empty]:hidden"><AgentStatusBanner onlyIssues /></div>

        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {can('analytics') && (
            <section className={cn(studioCard, 'order-1')}>
              <StudioHeading title="Analytics" href="/agent/analytics" />
              <div className="mt-4 grid grid-cols-3 gap-3">
                {METRICS.map((m) => (
                  <StudioMetric key={m.key} label={m.label} {...numbers.totals[m.key]} days={7} ready={!numbers.isLoading && !numbers.isError} />
                ))}
              </div>
            </section>
          )}
          {can('leads') && <LeadsCard leads={leads} loaded={!!leadsData} className="order-4" />}
          <ListingsCard
            title="Your listings"
            className="order-5"
            tabs={[
              {
                key: 'sale', label: 'For sale', total: sales?.total, href: '/agent/listings', page: 'listings', all: 'See all listings',
                empty: 'No homes for sale yet. Add your first listing to show it on e-resi and your website.',
                rows: (sales?.items ?? []).map((p) => ({
                  id: p.id, href: `/agent/listings/${p.slug}`, image: p.heroImageUrl, name: p.name,
                  price: p.priceFrom ? `From ${formatPrice(p.priceFrom, p.currency)}` : 'Price on request',
                  tag: SALE_STATUS[p.status],
                })),
              },
              {
                key: 'rent', label: 'To let', total: rentals?.total, href: '/agent/rentals', page: 'rentals', all: 'See all rentals',
                empty: 'No rentals yet. Let units on your own developments, or ones a developer assigned you for letting.',
                rows: (rentals?.items ?? []).map((r) => ({
                  id: r.id, href: `/agent/rentals/${r.slug}`, image: r.heroImageUrl, name: r.name,
                  price: r.priceFrom ? `${formatPrice(r.priceFrom, r.currency)}/mo` : 'Rent on request',
                  tag: r.status === 'available' ? undefined : r.status.replace(/_/g, ' '),
                  views: r.stats?.views,
                })),
              },
              {
                key: 'partner', label: 'From partners', total: assignments?.meta.total, href: '/agent/properties', page: 'properties', all: 'See all partner listings',
                empty: 'No developments assigned yet. Partner with a developer to start selling their units.',
                rows: (assignments?.data ?? []).map((a) => ({
                  id: a.id, href: '/agent/properties', image: a.property.heroImageUrl, name: a.property.name,
                  price: a.partnership.developer.companyName,
                  tag: a.effectiveCommission != null ? `${a.effectiveCommission}% commission` : undefined,
                })),
              },
            ].filter((t) => can(t.page))}
          />
          {can('reels') && liveReels.length > 0 && (
            <ReelsCard reels={liveReels} href="/agent/reels" className="order-6" />
          )}
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {settingUp ? <SetUpCard steps={steps} className="order-2" /> : site?.url && !site.customDomain && can('website') && (
            <NoticeCard
              className="order-2" icon={Globe} href="/agent/website#domain" action="Connect domain"
              text="Use your own domain, like www.youragency.co.ke, for your website."
            />
          )}

          <section className={cn(studioCard, 'order-3')}>
            <StudioHeading title="Win more clients" />
            <div className="mt-3 grid grid-cols-2 gap-2 [&>:only-child]:col-span-2">
              {can('reels') && (
                <PromoCard
                  tint="#fbeb4f" icon={Clapperboard} title="Property reels" href="/agent/reels?new=1" action="Create reel"
                  text={liveReels.length ? `${liveReels.length} live. Post another to stay in the feed.` : 'Show your homes in short videos on the reels feed.'}
                />
              )}
              {can('website') && (
                <PromoCard
                  tint="#82e0e5" icon={Globe} title="Your website" href="/agent/website" action={site?.url ? 'Edit website' : 'Set up'}
                  text={site?.url
                    ? `${siteLeads} lead${siteLeads === 1 ? '' : 's'} in 30 days, ${subscribers} newsletter sign-up${subscribers === 1 ? '' : 's'}.`
                    : 'Your listings, reviews and bookings on a site of your own.'}
                />
              )}
            </div>
            <ToolTiles tiles={tiles} />
            {can('mandates') && <StudioMore href="/agent/mandates"><Store size={17} className="mr-2" aria-hidden />Find homes to sell</StudioMore>}
          </section>

          <section className={cn(studioCard, 'order-7')}>
            <StudioHeading title="More tools" />
            <ToolGrid tools={tools} />
          </section>
        </div>
      </div>

      {can('listings') && (
        <Link href="/agent/listings/new" className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--s-red)] text-[16px] font-semibold text-white sm:hidden">
          <Plus size={19} strokeWidth={2.5} aria-hidden /> Add a listing
        </Link>
      )}
    </div>
  );
}

function LeadsCard({ leads, loaded, className }: { leads: LeadRow[]; loaded: boolean; className?: string }) {
  const [picked, setPicked] = useState<'new' | 'viewings' | 'all' | null>(null);
  const people = leads.filter((l) => l.kind !== 'VIEWER');
  const fresh = people.filter(isNew);
  const viewings = leads
    .filter((l) => l.siteType === 'VIEWING' && l.slotAt && new Date(l.slotAt).getTime() > Date.now() - 2 * 3_600_000 && l.status !== 'LOST')
    .sort((a, b) => new Date(a.slotAt!).getTime() - new Date(b.slotAt!).getTime());
  const tab = picked ?? (fresh.length ? 'new' : 'all');
  const rows = (tab === 'new' ? fresh : tab === 'viewings' ? viewings : people).slice(0, 5);
  const empty = tab === 'viewings'
    ? 'No viewings booked. Visitors book open times straight from your website.'
    : tab === 'new' && people.length ? 'You are up to date. No new leads waiting.'
      : 'No leads yet. Messages, viewing bookings and valuation requests land here.';

  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title="Leads" href="/agent/leads" />
      <div className="mt-3">
        <StudioPills
          label="Which leads" value={tab} onChange={setPicked}
          options={[
            { key: 'new', label: fresh.length ? `New ${fresh.length}` : 'New' },
            { key: 'viewings', label: viewings.length ? `Viewings ${viewings.length}` : 'Viewings' },
            { key: 'all', label: 'All' },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-[var(--s-muted)]">{loaded ? empty : 'Loading…'}</p>
      ) : (
        <ul className="mt-2">
          {rows.map((l) => {
            const at = tab === 'viewings' && l.slotAt ? new Date(l.slotAt) : null;
            const place = l.property?.name ?? l.rental?.name;
            return (
              <PersonRow
                key={`${l.kind}-${l.id}`} name={l.name} href="/agent/leads"
                detail={`${at
                  ? `${at.toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'short', hour: '2-digit', minute: '2-digit' })}${l.interest?.includes('Video') ? ' · Video call' : ''}`
                  : l.sourceLabel}${place ? ` · ${place}` : ''}`}
                date={at ? {
                  month: at.toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', month: 'short' }),
                  day: at.toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric' }),
                } : undefined}
                status={at ? undefined : STATUS_LABEL[l.status] ?? l.status} statusHot={isNew(l)}
                when={at ? undefined : relDate(l.createdAt)}
              >
                {at && l.phone && (
                  <span className="flex shrink-0 gap-1.5">
                    <a href={`tel:${l.phone}`} aria-label={`Call ${l.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><Phone size={17} aria-hidden /></a>
                    <a href={waLink(l.phone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${l.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><MessageCircle size={17} aria-hidden /></a>
                  </span>
                )}
              </PersonRow>
            );
          })}
        </ul>
      )}
      <StudioMore href="/agent/leads">See all leads</StudioMore>
    </section>
  );
}
