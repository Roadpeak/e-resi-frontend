'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight, Building2, CalendarDays, Check, Clapperboard, CreditCard, Eye, FileText, Globe, Handshake,
  Home, KeyRound, ListChecks, MessageCircle, MessageSquare, Phone, Plus, Star, Store, Users, type LucideIcon,
} from 'lucide-react';
import { agentsApi } from '../../../lib/api/agents';
import { partnershipsApi } from '../../../lib/api/partnerships';
import { chatApi } from '../../../lib/api/chat';
import { leadsApi, type LeadRow } from '../../../lib/api/leads';
import { agentContentApi, agentSiteApi } from '../../../lib/api/agent-site';
import { useMyProperties, useMyRentListings } from '../../../lib/api/queries';
import { compactCount, reelPoster, reelsApi } from '../../../lib/api/reels';
import { AgentStatusBanner } from '../../../components/agent/AgentStatusBanner';
import {
  METRICS, StudioHeading, StudioMetric, StudioMore, StudioPills, StudioTabs, studioCard, useCanOpen, useStudioNumbers,
} from '../../../components/agent/studio';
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

      <StudioTabs />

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
            <section className={cn(studioCard, 'order-6')}>
              <StudioHeading title="Your reels" href="/agent/reels" />
              <p className="mt-1 text-[14px] text-[var(--s-muted)]">
                {compactCount(liveReels.reduce((n, r) => n + r.viewCount, 0))} views · {compactCount(liveReels.reduce((n, r) => n + r.likeCount, 0))} likes · {compactCount(liveReels.reduce((n, r) => n + r.commentCount, 0))} comments
              </p>
              <Strip>
                {[...liveReels].sort((a, b) => b.viewCount - a.viewCount).slice(0, 10).map((r, i) => {
                  const poster = reelPoster(r);
                  return (
                    <li key={r.id} className={STRIP_ITEM}>
                      <a href={`/reels?start=${r.id}`} target="_blank" rel="noreferrer" className="block">
                        <Thumb src={poster ? cdnImage(poster, 132, 176) : null}>
                          {i < 3 && r.viewCount > 0 && (
                            <span className="absolute left-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-md text-[12px] font-bold text-black" style={{ background: ['#f7d774', '#dfe2e6', '#eebf8c'][i] }}>{i + 1}</span>
                          )}
                          <Count icon={Eye} label="views" value={r.viewCount} />
                        </Thumb>
                        <span className="mt-2 line-clamp-2 text-[14px] leading-[18px] text-[var(--s-text)]">{r.caption || 'Untitled reel'}</span>
                      </a>
                    </li>
                  );
                })}
              </Strip>
              <StudioMore href="/agent/reels">Manage reels</StudioMore>
            </section>
          )}
        </div>

        <div className="contents lg:flex lg:flex-col lg:gap-3">
          {settingUp ? <SetUpCard steps={steps} className="order-2" /> : site?.url && !site.customDomain && can('website') && (
            <section className={cn(studioCard, 'order-2 flex items-center gap-3 !p-2')}>
              <span className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-xl bg-black text-white"><Globe size={30} aria-hidden /></span>
              <div className="min-w-0 pr-2">
                <p className="text-[15px] leading-5">Use your own domain, like www.youragency.co.ke, for your website.</p>
                <Link href="/agent/website#domain" className="mt-1.5 inline-block text-[15px] font-semibold text-[var(--s-red-text)]">Connect domain</Link>
              </div>
            </section>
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
            {tiles.length > 0 && (
              <ul className="mt-3 grid grid-cols-4 gap-2">
                {tiles.map(({ label, href, icon: Icon, badge, badgeLabel }) => (
                  <li key={href}>
                    <Link href={href} className="group block text-center">
                      <span className="relative flex h-12 items-center justify-center rounded-xl border border-[var(--s-hair)] bg-[var(--s-tile)] transition-colors group-hover:bg-[var(--s-fill)]">
                        <Icon size={22} strokeWidth={2} aria-hidden />
                        {!!badge && <span className="absolute right-1.5 top-1 text-[11.5px] font-semibold tabular-nums text-[var(--s-faint)]">{badge}<span className="sr-only"> {badgeLabel}</span></span>}
                      </span>
                      <span className="mt-1.5 block text-[12.5px] leading-4 text-[var(--s-text)]">{label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {can('mandates') && <StudioMore href="/agent/mandates"><Store size={17} className="mr-2" aria-hidden />Find homes to sell</StudioMore>}
          </section>

          <section className={cn(studioCard, 'order-7')}>
            <StudioHeading title="More tools" />
            <ul className="mt-3 grid grid-cols-2 gap-2">
              {tools.map(({ label, href, icon: Icon, badge, badgeLabel, external }) => {
                const cls = 'flex h-[58px] items-center gap-2.5 rounded-xl border border-[var(--s-line)] px-3 text-[14.5px] font-semibold transition-colors hover:bg-[var(--s-tile)]';
                const inner = (
                  <>
                    <Icon size={20} strokeWidth={2} className="shrink-0" aria-hidden />
                    <span className="min-w-0 truncate">{label}</span>
                    {!!badge && <span className="ml-auto shrink-0 rounded-full bg-[var(--s-red)] px-1.5 text-[11.5px] font-bold leading-[18px] text-white">{badge > 99 ? '99+' : badge}<span className="sr-only"> {badgeLabel}</span></span>}
                  </>
                );
                return (
                  <li key={href} className="min-w-0">
                    {external ? <a href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>}
                  </li>
                );
              })}
            </ul>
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

// ─── Pieces ─────────────────────────────────────────────────────────────────

interface Step { done: boolean; label: string; hint: string; href: string }
interface Tool { label: string; href: string; icon: LucideIcon; page: string; badge?: number; badgeLabel?: string; external?: boolean }

const SALE_STATUS: Partial<Record<string, string>> = {
  DRAFT: 'Draft', SOLD_OUT: 'Sold out', ARCHIVED: 'Archived', PENDING_PAYMENT: 'Awaiting payment', PAUSED: 'Paused',
};

/** The next thing to set up, with the full list a tap away. */
function SetUpCard({ steps, className }: { steps: Step[]; className?: string }) {
  const [open, setOpen] = useState(false);
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done)!;
  return (
    <section className={cn(studioCard, '!p-2', className)} aria-label="Getting set up">
      <div className="flex items-center gap-3">
        <span className="flex h-[68px] w-[68px] shrink-0 flex-col items-center justify-center rounded-xl bg-black text-white">
          <ListChecks size={24} aria-hidden />
          <span className="mt-1 text-[13px] font-bold tabular-nums">{done}/{steps.length}<span className="sr-only"> steps done</span></span>
        </span>
        <div className="min-w-0 flex-1 pr-2">
          <p className="text-[15px] leading-5">{next.label}. {next.hint}</p>
          <p className="mt-1.5 flex gap-5 text-[15px] font-semibold">
            <Link href={next.href} className="text-[var(--s-red-text)]">Continue</Link>
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer text-[var(--s-muted)]">{open ? 'Hide steps' : 'All steps'}</button>
          </p>
        </div>
      </div>
      {open && (
        <ul className="mt-2 border-t border-[var(--s-hair)] px-2 pt-2">
          {steps.map((s) => (
            <li key={s.label}>
              {s.done ? (
                <span className="flex items-center gap-3 py-2 text-[14.5px] text-[var(--s-faint)]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--s-ink)] text-[var(--s-card)]"><Check size={12} strokeWidth={3} aria-hidden /></span>
                  {s.label}<span className="sr-only"> (done)</span>
                </span>
              ) : (
                <Link href={s.href} className="flex items-center gap-3 py-2 text-[14.5px] font-medium">
                  <span className="h-5 w-5 shrink-0 rounded-full border-2 border-[var(--s-line)]" />{s.label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A bright card with one action. Its colours are the same in dark mode. */
function PromoCard({ tint, icon: Icon, title, text, href, action }: { tint: string; icon: LucideIcon; title: string; text: string; href: string; action: string }) {
  return (
    <div className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl p-3.5" style={{ background: tint, color: '#000' }}>
      <Icon size={150} strokeWidth={2.5} aria-hidden className="pointer-events-none absolute -bottom-5 -right-9 opacity-[0.06]" />
      <Icon size={22} strokeWidth={2.4} aria-hidden />
      <h3 className="mt-2 text-[16px] font-bold leading-5">{title}</h3>
      <p className="mb-4 mt-1.5 text-[13.5px] leading-[17px]">{text}</p>
      <Link href={href} className="relative mt-auto flex h-8 items-center justify-center rounded-full px-2 text-[14.5px] font-semibold transition-opacity hover:opacity-85" style={{ background: '#fff' }}>{action}</Link>
    </div>
  );
}

const STRIP_ITEM = 'w-[107px] shrink-0 snap-start sm:w-[132px]';

/** A row of pictures that scrolls sideways and runs off the card's edge. */
function Strip({ children }: { children: React.ReactNode }) {
  return <ul className="-mx-4 mt-3 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-5 sm:scroll-px-5 sm:px-5 [&::-webkit-scrollbar]:hidden">{children}</ul>;
}

function Thumb({ src, children }: { src: string | null; children?: React.ReactNode }) {
  return (
    <span className="relative block aspect-[3/4] overflow-hidden rounded-lg bg-[var(--s-fill)]">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : <span className="flex h-full items-center justify-center text-[var(--s-faint)]"><Building2 size={26} aria-hidden /></span>}
      {children}
    </span>
  );
}

function Count({ icon: Icon, value, label }: { icon: LucideIcon; value: number; label: string }) {
  return (
    <span className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-6 text-[13.5px] font-semibold text-white">
      <Icon size={15} strokeWidth={2.4} aria-hidden />{compactCount(value)}<span className="sr-only"> {label}</span>
    </span>
  );
}

interface ListingTab {
  key: string; label: string; total?: number; href: string; page: string; all: string; empty: string;
  rows: { id: string; href: string; image?: string | null; name: string; price: string; tag?: string; views?: number }[];
}

function ListingsCard({ tabs, className }: { tabs: ListingTab[]; className?: string }) {
  const [picked, setPicked] = useState<string | null>(null);
  // Open on the first kind they actually have.
  const tab = tabs.find((t) => t.key === picked) ?? tabs.find((t) => t.rows.length) ?? tabs[0];
  if (!tab) return null;
  return (
    <section className={cn(studioCard, className)}>
      <StudioHeading title="Your listings" href={tab.href} />
      <div className="mt-3">
        <StudioPills label="Kind of listing" value={tab.key} onChange={setPicked} options={tabs.map((t) => ({ key: t.key, label: t.total ? `${t.label} ${t.total}` : t.label }))} />
      </div>
      {tab.rows.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-[var(--s-muted)]">{tab.total === undefined ? 'Loading…' : tab.empty}</p>
      ) : (
        <Strip>
          {tab.rows.map((r) => (
            <li key={r.id} className={STRIP_ITEM}>
              <Link href={r.href} className="block">
                <Thumb src={r.image ? cdnImage(r.image, 132, 176) : null}>
                  {r.tag && <span className="absolute left-1.5 top-1.5 max-w-[calc(100%-12px)] truncate rounded-md bg-black/60 px-1.5 py-0.5 text-[11.5px] font-medium capitalize text-white">{r.tag}</span>}
                  {r.views !== undefined && <Count icon={Eye} label="views" value={r.views} />}
                </Thumb>
                <span className="mt-2 line-clamp-2 text-[14px] leading-[18px] text-[var(--s-text)]">{r.name}</span>
                <span className="mt-0.5 block truncate text-[12.5px] text-[var(--s-faint)]">{r.price}</span>
              </Link>
            </li>
          ))}
        </Strip>
      )}
      <StudioMore href={tab.href}>{tab.all}</StudioMore>
    </section>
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
              <li key={`${l.kind}-${l.id}`} className="flex items-center gap-3 py-2.5">
                <Link href="/agent/leads" className="flex min-w-0 flex-1 items-center gap-3">
                  {at ? (
                    <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--s-fill)]">
                      <span className="text-[11px] font-medium leading-3 text-[var(--s-muted)]">{at.toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', month: 'short' })}</span>
                      <span className="text-[17px] font-bold leading-5">{at.toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi', day: 'numeric' })}</span>
                    </span>
                  ) : (
                    <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--s-fill)] text-[16px] font-bold">{l.name.charAt(0).toUpperCase()}</span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold leading-5">{l.name}</span>
                    <span className="block truncate text-[13px] text-[var(--s-faint)]">
                      {at
                        ? `${at.toLocaleTimeString('en-GB', { timeZone: 'Africa/Nairobi', weekday: 'short', hour: '2-digit', minute: '2-digit' })}${l.interest?.includes('Video') ? ' · Video call' : ''}`
                        : l.sourceLabel}
                      {place ? ` · ${place}` : ''}
                    </span>
                  </span>
                  {!at && (
                    <span className="shrink-0 text-right">
                      <span className={cn('block text-[13px] font-semibold', isNew(l) ? 'text-[var(--s-red-text)]' : 'text-[var(--s-muted)]')}>{STATUS_LABEL[l.status] ?? l.status}</span>
                      <span className="block text-[12.5px] text-[var(--s-faint)]">{relDate(l.createdAt)}</span>
                    </span>
                  )}
                </Link>
                {at && l.phone && (
                  <span className="flex shrink-0 gap-1.5">
                    <a href={`tel:${l.phone}`} aria-label={`Call ${l.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><Phone size={17} aria-hidden /></a>
                    <a href={waLink(l.phone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${l.name}`} className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><MessageCircle size={17} aria-hidden /></a>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <StudioMore href="/agent/leads">See all leads</StudioMore>
    </section>
  );
}
