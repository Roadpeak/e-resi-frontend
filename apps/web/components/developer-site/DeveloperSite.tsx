'use client';

import { useState } from 'react';
import { BadgeCheck, Box, Clapperboard, Headset, Mail, MapPin, MessageCircle, Phone, Play, X } from 'lucide-react';
import { formatPrice } from '../../lib/utils';

/**
 * A developer's own website on e-resi: e-resi.com/by/<company>.
 *
 * Exclusive on purpose. It shows one company, its developments, its homes to
 * rent, its reels and the agents it works with, and nothing that leads to
 * anyone else's listings, so the developer can hand the link to a client.
 * Three looks, chosen on the dashboard: ATELIER (dark, photo-led, framed),
 * HORIZON (bright, sky and a warm accent) and GALLERY (clean, centred, a
 * staggered wall of homes).
 */

export interface DeveloperSiteData {
  developer: {
    id: string; key: string; companyName: string; logoUrl: string | null; description: string | null; website: string | null;
    phone: string | null; whatsapp: string | null; email: string | null; location: string | null; socials: Record<string, string> | null;
    establishedYear: number | null; completedProjects: number; verified: boolean; siteTemplate: string; siteTagline: string | null;
  };
  sale: {
    slug: string; name: string; heroImageUrl: string | null; heroVideoUrl: string | null; city: string; neighborhood: string | null;
    priceFrom: number | null; priceTo: number | null; currency: string; status: string; completionDate: string | null; category: string;
    has3DTour: boolean; hasVRTour: boolean; hasCinematicTour: boolean; tagline: string | null; beds: [number, number] | null;
  }[];
  rent: { slug: string; name: string; heroImageUrl: string | null; neighborhood: string | null; city: string; priceFrom: number | null; currency: string | null; beds: [number, number] | null }[];
  reels: { id: string; videoUrl: string; thumbnailUrl: string | null; caption: string | null }[];
  partners: { id: string; displayName: string; logoUrl: string | null; photoUrl: string | null; kind: string; verified: boolean }[];
}

type Sale = DeveloperSiteData['sale'][number];
type Rent = DeveloperSiteData['rent'][number];

const bedsText = (b: [number, number] | null) => (!b ? null : b[0] === b[1] ? `${b[0]} bed` : `${b[0]}–${b[1]} bed`);
const statusText = (s: Sale) => s.status === 'SOLD_OUT' ? 'Sold out' : s.status === 'OFF_PLAN'
  ? (s.completionDate ? `Off-plan · ready ${new Date(s.completionDate).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}` : 'Off-plan') : 'Ready';
const place = (p: { neighborhood: string | null; city: string }) => [p.neighborhood, p.city].filter(Boolean).join(', ');
const waLink = (n: string | null, name: string) => n ? `https://wa.me/${n.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${name}, I saw your homes on your e-resi website.`)}` : null;

/* ── Shared pieces ─────────────────────────────────────────────── */

function Tours({ s, dark }: { s: Sale; dark?: boolean }) {
  const t = [s.hasCinematicTour && { Icon: Clapperboard, l: 'Film' }, s.has3DTour && { Icon: Box, l: '3D' }, s.hasVRTour && { Icon: Headset, l: '360°' }].filter(Boolean) as { Icon: typeof Box; l: string }[];
  if (!t.length) return null;
  return <span className="flex gap-1.5">{t.map(({ Icon, l }) => <span key={l} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${dark ? 'bg-white/15 text-white' : 'bg-black/[.06] text-[#1b1b1b]'}`}><Icon size={12} />{l}</span>)}</span>;
}

function Logo({ d, size = 40, className = '' }: { d: DeveloperSiteData['developer']; size?: number; className?: string }) {
  return d.logoUrl
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={d.logoUrl} alt={d.companyName} style={{ height: size }} className={`w-auto max-w-[180px] object-contain ${className}`} />
    : <span style={{ height: size, width: size }} className={`flex items-center justify-center rounded-xl bg-current/10 text-[18px] font-bold ${className}`}>{d.companyName.slice(0, 1)}</span>;
}

function Name({ d, className }: { d: DeveloperSiteData['developer']; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 ${className ?? ''}`}>{d.companyName}{d.verified && <BadgeCheck size={18} className="shrink-0 fill-[#20a7f4] text-white" aria-label="Verified by e-resi" />}</span>;
}

function ReelPlayer({ reel, onClose }: { reel: DeveloperSiteData['reels'][number]; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white"><X /></button>
      <video src={reel.videoUrl} poster={reel.thumbnailUrl ?? undefined} autoPlay controls playsInline onClick={(e) => e.stopPropagation()} className="max-h-[88vh] w-auto max-w-full rounded-2xl" />
    </div>
  );
}

function Reels({ reels, dark }: { reels: DeveloperSiteData['reels']; dark?: boolean }) {
  const [open, setOpen] = useState<DeveloperSiteData['reels'][number] | null>(null);
  return (
    <>
      <div className="scrollbar-hide -mx-5 flex gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
        {reels.map((r) => (
          <button key={r.id} type="button" onClick={() => setOpen(r)} className={`group relative aspect-[9/16] w-[170px] shrink-0 overflow-hidden rounded-2xl ${dark ? 'bg-white/10' : 'bg-black/5'} sm:w-[200px]`}>
            {r.thumbnailUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={r.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              : <video src={r.videoUrl} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />}
            <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black"><Play size={18} className="ml-0.5 fill-current" /></span>
            {r.caption && <span className="absolute inset-x-3 bottom-3 line-clamp-2 text-left text-[13px] font-medium text-white">{r.caption}</span>}
          </button>
        ))}
      </div>
      {open && <ReelPlayer reel={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function Partners({ partners, dark }: { partners: DeveloperSiteData['partners']; dark?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {partners.map((p) => (
        <a key={p.id} href={`/agents/${p.id}`} className={`flex items-center gap-3 rounded-2xl p-3 transition-colors ${dark ? 'bg-white/[.06] hover:bg-white/10' : 'bg-white shadow-[0_1px_3px_rgba(0,0,0,.06)] hover:shadow-md'}`}>
          {(p.photoUrl ?? p.logoUrl)
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={(p.photoUrl ?? p.logoUrl)!} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
            : <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black/10 font-bold">{p.displayName.slice(0, 1)}</span>}
          <span className="min-w-0">
            <span className="flex items-center gap-1 truncate text-[14.5px] font-semibold">{p.displayName}{p.verified && <BadgeCheck size={14} className="shrink-0 fill-[#20a7f4] text-white" />}</span>
            <span className={`block text-[12.5px] ${dark ? 'text-white/60' : 'text-black/55'}`}>{p.kind === 'COMPANY' ? 'Agency' : 'Agent'}</span>
          </span>
        </a>
      ))}
    </div>
  );
}

function Contact({ d, tone }: { d: DeveloperSiteData['developer']; tone: 'dark' | 'light' | 'accent' }) {
  const wa = waLink(d.whatsapp ?? d.phone, d.companyName);
  const btn = tone === 'dark' ? 'bg-white text-black' : tone === 'accent' ? 'bg-white text-[#e8590c]' : 'bg-[#111] text-white';
  const ghost = tone === 'light' ? 'border-black/15 text-[#111]' : 'border-white/40 text-white';
  return (
    <div className="flex flex-wrap gap-2.5">
      {wa && <a href={wa} target="_blank" rel="noreferrer" className={`inline-flex h-12 items-center gap-2 rounded-full px-6 text-[15px] font-semibold ${btn}`}><MessageCircle size={18} /> WhatsApp us</a>}
      {d.phone && <a href={`tel:${d.phone}`} className={`inline-flex h-12 items-center gap-2 rounded-full border px-6 text-[15px] font-semibold ${ghost}`}><Phone size={17} /> Call</a>}
      {d.email && <a href={`mailto:${d.email}`} className={`inline-flex h-12 items-center gap-2 rounded-full border px-6 text-[15px] font-semibold ${ghost}`}><Mail size={17} /> Email</a>}
    </div>
  );
}

function Footer({ d, dark }: { d: DeveloperSiteData['developer']; dark?: boolean }) {
  return (
    <footer className={`border-t px-5 py-8 text-center text-[13px] ${dark ? 'border-white/10 text-white/50' : 'border-black/10 text-black/45'}`}>
      © {new Date().getFullYear()} {d.companyName}{d.location ? ` · ${d.location}` : ''} · <a href="https://e-resi.com" className="underline-offset-2 hover:underline">Powered by e-resi</a>
    </footer>
  );
}

function Section({ id, title, kicker, children, className = '' }: { id: string; title: string; kicker?: string; children: React.ReactNode; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-24 px-5 py-14 sm:py-20 ${className}`}>
      <div className="mx-auto max-w-[1240px]">
        {kicker && <p className="text-[12.5px] font-semibold uppercase tracking-[0.2em] opacity-60">{kicker}</p>}
        <h2 className="mt-2 text-[clamp(28px,3.6vw,44px)] font-semibold leading-[1.05] tracking-[-0.03em]">{title}</h2>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

function Nav({ d, data, dark, accent }: { d: DeveloperSiteData['developer']; data: DeveloperSiteData; dark?: boolean; accent?: string }) {
  const links = [
    data.sale.length > 0 && ['developments', 'Developments'], data.rent.length > 0 && ['rent', 'To rent'],
    data.reels.length > 0 && ['reels', 'Reels'], data.partners.length > 0 && ['partners', 'Partners'], ['contact', 'Contact'],
  ].filter(Boolean) as [string, string][];
  return (
    <nav className={`sticky top-0 z-40 backdrop-blur ${dark ? 'bg-black/55 text-white' : 'bg-white/80 text-[#111]'}`}>
      <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-6 px-5">
        <a href="#top" className="flex items-center gap-2.5"><Logo d={d} size={30} /><span className="hidden text-[15px] font-semibold sm:inline">{d.companyName}</span></a>
        <div className="ml-auto hidden items-center gap-6 text-[14px] md:flex">{links.map(([id, l]) => <a key={id} href={`#${id}`} className="opacity-75 hover:opacity-100">{l}</a>)}</div>
        <a href="#contact" className="ml-auto inline-flex h-10 items-center rounded-full px-5 text-[14px] font-semibold md:ml-0" style={{ background: accent ?? (dark ? '#fff' : '#111'), color: accent ? '#fff' : dark ? '#000' : '#fff' }}>Contact us</a>
      </div>
    </nav>
  );
}

const cover = (data: DeveloperSiteData) => data.sale.find((s) => s.heroImageUrl)?.heroImageUrl ?? data.rent.find((r) => r.heroImageUrl)?.heroImageUrl ?? null;
const film = (data: DeveloperSiteData) => data.sale.find((s) => s.heroVideoUrl)?.heroVideoUrl ?? null;
const headline = (d: DeveloperSiteData['developer']) => d.siteTagline ?? `Homes built by ${d.companyName}`;

function Stats({ d, data, dark }: { d: DeveloperSiteData['developer']; data: DeveloperSiteData; dark?: boolean }) {
  const items = [
    [String(data.sale.length), data.sale.length === 1 ? 'Development on sale' : 'Developments on sale'],
    d.completedProjects > 0 && [String(d.completedProjects), 'Projects completed'],
    d.establishedYear && [String(new Date().getFullYear() - d.establishedYear), 'Years building'],
    data.rent.length > 0 && [String(data.rent.length), 'Homes to rent'],
  ].filter(Boolean) as [string, string][];
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-4">
      {items.map(([n, l]) => <div key={l}><p className="text-[34px] font-semibold leading-none tracking-[-0.03em]">{n}</p><p className={`mt-1.5 text-[13px] ${dark ? 'text-white/65' : 'text-black/55'}`}>{l}</p></div>)}
    </div>
  );
}

/* ── ATELIER: dark, framed, photo-led ─────────────────────────── */

function SaleCardDark({ s }: { s: Sale }) {
  return (
    <a href={`/${s.slug}`} className="group relative block aspect-[4/5] overflow-hidden rounded-[26px] bg-white/5">
      {s.heroImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={s.heroImageUrl} alt={s.name} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <span className="absolute left-4 top-4"><Tours s={s} dark /></span>
      <span className="absolute inset-x-5 bottom-5">
        <span className="block text-[13px] text-white/70">{statusText(s)}</span>
        <span className="mt-1 block text-[22px] font-semibold leading-tight">{s.name}</span>
        <span className="mt-1 flex items-center gap-1 text-[14px] text-white/75"><MapPin size={14} />{place(s)}{bedsText(s.beds) ? ` · ${bedsText(s.beds)}` : ''}</span>
        {s.priceFrom ? <span className="mt-3 inline-block rounded-full bg-white px-3.5 py-1.5 text-[14px] font-semibold text-black">From {formatPrice(s.priceFrom, s.currency)}</span> : null}
      </span>
    </a>
  );
}

function Atelier({ data }: { data: DeveloperSiteData }) {
  const d = data.developer; const img = cover(data); const vid = film(data);
  return (
    <div id="top" className="min-h-screen bg-[#0e0f11] text-white">
      <Nav d={d} data={data} dark />
      <header className="px-3 pt-3 sm:px-5">
        <div className="relative mx-auto flex min-h-[min(88svh,820px)] max-w-[1400px] items-end overflow-hidden rounded-[34px] bg-[#1a1b1e]">
          {vid ? <video src={vid} poster={img ?? undefined} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
            // eslint-disable-next-line @next/next/no-img-element
            : img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/20" />
          <div className="relative w-full p-6 sm:p-12">
            <p className="text-[13px] font-semibold uppercase tracking-[0.22em] text-white/70"><Name d={d} /></p>
            <h1 className="mt-4 max-w-[900px] text-[clamp(38px,6.4vw,88px)] font-semibold leading-[0.98] tracking-[-0.045em]">{headline(d)}</h1>
            {d.description && <p className="mt-5 max-w-[620px] text-[17px] leading-7 text-white/80 line-clamp-3">{d.description}</p>}
            <div className="mt-8 flex flex-wrap items-end justify-between gap-8"><Stats d={d} data={data} dark /><Contact d={d} tone="dark" /></div>
          </div>
        </div>
      </header>
      {data.sale.length > 0 && <Section id="developments" kicker="Now selling" title="Our developments"><div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.sale.map((s) => <SaleCardDark key={s.slug} s={s} />)}</div></Section>}
      {data.rent.length > 0 && <Section id="rent" kicker="Move in now" title="Homes to rent"><RentGrid rent={data.rent} dark /></Section>}
      {data.reels.length > 0 && <Section id="reels" kicker="Watch" title="Reels"><Reels reels={data.reels} dark /></Section>}
      {data.partners.length > 0 && <Section id="partners" kicker="Sell with us" title="Our partner agents"><Partners partners={data.partners} dark /></Section>}
      <Section id="contact" kicker="Talk to us" title={`Visit, call or message ${d.companyName}`} className="pb-20">
        <div className="rounded-[28px] bg-white/[.06] p-6 sm:p-10">
          {d.location && <p className="mb-6 flex items-center gap-2 text-[16px] text-white/75"><MapPin size={18} />{d.location}</p>}
          <Contact d={d} tone="dark" />
        </div>
      </Section>
      <Footer d={d} dark />
    </div>
  );
}

/* ── HORIZON: bright, sky, warm accent ─────────────────────────── */

const ORANGE = '#e8590c';

function SaleCardLight({ s, tall = false }: { s: Sale; tall?: boolean }) {
  return (
    <a href={`/${s.slug}`} className="group block overflow-hidden rounded-[22px] bg-white shadow-[0_2px_10px_rgba(16,40,70,.06)] transition-shadow hover:shadow-[0_12px_32px_rgba(16,40,70,.14)]">
      <span className={`relative block overflow-hidden bg-[#e9eef3] ${tall ? 'aspect-[4/5]' : 'aspect-[4/3]'}`}>
        {s.heroImageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.heroImageUrl} alt={s.name} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-[#111]">{statusText(s)}</span>
      </span>
      <span className="block p-4">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0"><span className="block truncate text-[17px] font-semibold text-[#111]">{s.name}</span><span className="mt-0.5 block truncate text-[13.5px] text-black/55">{place(s)}</span></span>
          {s.priceFrom ? <span className="shrink-0 text-right text-[14px] font-semibold" style={{ color: ORANGE }}>{formatPrice(s.priceFrom, s.currency)}</span> : null}
        </span>
        <span className="mt-3 flex items-center justify-between gap-2 text-[13px] text-black/55">{bedsText(s.beds) ?? s.category.toLowerCase()}<Tours s={s} /></span>
      </span>
    </a>
  );
}

function RentGrid({ rent, dark }: { rent: Rent[]; dark?: boolean }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {rent.map((r) => (
        <a key={r.slug} href={`/rent/${r.slug}`} className={`group block overflow-hidden rounded-[22px] ${dark ? 'bg-white/[.06]' : 'bg-white shadow-[0_2px_10px_rgba(16,40,70,.06)]'}`}>
          <span className="relative block aspect-[4/3] overflow-hidden bg-black/10">
            {r.heroImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={r.heroImageUrl} alt={r.name} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
            )}
          </span>
          <span className="block p-4">
            <span className="block truncate text-[16px] font-semibold">{r.name}</span>
            <span className={`mt-0.5 block truncate text-[13.5px] ${dark ? 'text-white/60' : 'text-black/55'}`}>{place(r)}{bedsText(r.beds) ? ` · ${bedsText(r.beds)}` : ''}</span>
            {r.priceFrom ? <span className="mt-2 block text-[15px] font-semibold">{formatPrice(r.priceFrom, r.currency ?? 'KES')}<span className="text-[13px] font-normal opacity-60"> a month</span></span> : null}
          </span>
        </a>
      ))}
    </div>
  );
}

function Horizon({ data }: { data: DeveloperSiteData }) {
  const d = data.developer; const img = cover(data); const vid = film(data);
  const steps = [['Browse', 'Every development we are selling, with prices and plans.'], ['Tour', 'Walk through in film, 3D or 360° before you visit.'], ['Visit', 'Book a viewing or a live video tour with our team.']];
  return (
    <div id="top" className="min-h-screen bg-[#f3f7fb] text-[#111]">
      <Nav d={d} data={data} accent={ORANGE} />
      <header className="px-5 pb-10 pt-6 sm:pt-10">
        <div className="mx-auto grid max-w-[1240px] items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold shadow-sm"><Name d={d} /></p>
            <h1 className="mt-5 text-[clamp(38px,5.6vw,72px)] font-semibold leading-[1.02] tracking-[-0.04em]">{headline(d)}</h1>
            {d.description && <p className="mt-5 max-w-[560px] text-[17px] leading-7 text-black/65 line-clamp-4">{d.description}</p>}
            <div className="mt-7 flex flex-wrap gap-2">
              {data.sale.length > 0 && <a href="#developments" className="rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold shadow-sm">For sale</a>}
              {data.rent.length > 0 && <a href="#rent" className="rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold shadow-sm">To rent</a>}
              {data.reels.length > 0 && <a href="#reels" className="rounded-full bg-white px-4 py-2.5 text-[14px] font-semibold shadow-sm">Reels</a>}
              <a href="#contact" className="rounded-full px-5 py-2.5 text-[14px] font-semibold text-white" style={{ background: ORANGE }}>Talk to us</a>
            </div>
            <div className="mt-9"><Stats d={d} data={data} /></div>
          </div>
          <div className="relative">
            <div className="relative aspect-[4/3.4] overflow-hidden rounded-[30px] bg-[#cfe3f5] shadow-[0_30px_80px_rgba(16,40,70,.18)]">
              {vid ? <video src={vid} poster={img ?? undefined} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
                // eslint-disable-next-line @next/next/no-img-element
                : img && <img src={img} alt="" className="absolute inset-0 h-full w-full object-cover" />}
            </div>
            {data.sale[0] && (
              <a href={`/${data.sale[0].slug}`} className="absolute -bottom-6 left-4 right-4 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_12px_40px_rgba(16,40,70,.16)] sm:left-auto sm:right-[-12px] sm:w-[300px]">
                {data.sale[0].heroImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={data.sale[0].heroImageUrl} alt="" className="h-14 w-14 rounded-xl object-cover" />
                )}
                <span className="min-w-0"><span className="block truncate text-[14.5px] font-semibold">{data.sale[0].name}</span><span className="block text-[13px]" style={{ color: ORANGE }}>{data.sale[0].priceFrom ? `From ${formatPrice(data.sale[0].priceFrom, data.sale[0].currency)}` : statusText(data.sale[0])}</span></span>
              </a>
            )}
          </div>
        </div>
      </header>
      {data.sale.length > 0 && <Section id="developments" kicker="Featured" title="Our developments"><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{data.sale.map((s) => <SaleCardLight key={s.slug} s={s} />)}</div></Section>}
      <section className="px-5 py-6"><div className="mx-auto grid max-w-[1240px] gap-4 sm:grid-cols-3">{steps.map(([t, b], i) => <div key={t} className="rounded-[22px] bg-white p-6 shadow-[0_2px_10px_rgba(16,40,70,.05)]"><span className="flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-bold text-white" style={{ background: ORANGE }}>{i + 1}</span><p className="mt-4 text-[18px] font-semibold">{t}</p><p className="mt-1 text-[14.5px] leading-6 text-black/60">{b}</p></div>)}</div></section>
      {data.rent.length > 0 && <Section id="rent" kicker="Ready to move in" title="Homes to rent"><RentGrid rent={data.rent} /></Section>}
      {data.reels.length > 0 && <Section id="reels" kicker="Watch" title="Reels"><Reels reels={data.reels} /></Section>}
      {data.partners.length > 0 && <Section id="partners" kicker="Our network" title="Partner agents"><Partners partners={data.partners} /></Section>}
      <section id="contact" className="scroll-mt-24 px-5 pb-20 pt-6">
        <div className="mx-auto max-w-[1240px] rounded-[30px] p-8 text-white sm:p-12" style={{ background: `linear-gradient(135deg, ${ORANGE}, #f08c00)` }}>
          <h2 className="text-[clamp(28px,3.6vw,44px)] font-semibold leading-tight tracking-[-0.03em]">Find your home with {d.companyName}</h2>
          {d.location && <p className="mt-3 flex items-center gap-2 text-[16px] text-white/85"><MapPin size={18} />{d.location}</p>}
          <div className="mt-7"><Contact d={d} tone="accent" /></div>
        </div>
      </section>
      <Footer d={d} />
    </div>
  );
}

/* ── GALLERY: clean, centred, staggered ───────────────────────── */

function Gallery({ data }: { data: DeveloperSiteData }) {
  const d = data.developer;
  const cols: Sale[][] = [[], [], []];
  data.sale.forEach((s, i) => cols[i % 3].push(s));
  return (
    <div id="top" className="min-h-screen bg-[#f6f6f4] text-[#111]">
      <Nav d={d} data={data} />
      <header className="px-5 pb-6 pt-14 text-center sm:pt-20">
        <div className="mx-auto max-w-[860px]">
          <div className="flex justify-center"><Logo d={d} size={52} /></div>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#fff3c4] px-3.5 py-1.5 text-[13px] font-semibold"><Name d={d} /></p>
          <h1 className="mt-5 text-[clamp(36px,5.4vw,68px)] font-semibold leading-[1.03] tracking-[-0.04em]">{headline(d)}</h1>
          {d.description && <p className="mx-auto mt-5 max-w-[640px] text-[17px] leading-7 text-black/60 line-clamp-3">{d.description}</p>}
          <div className="mt-8 flex justify-center"><Contact d={d} tone="light" /></div>
        </div>
      </header>
      {data.sale.length > 0 && (
        <section id="developments" className="scroll-mt-24 px-5 py-12">
          <div className="mx-auto grid max-w-[1240px] gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cols.map((col, c) => <div key={c} className={`space-y-5 ${c === 1 ? 'lg:pt-16' : c === 2 ? 'lg:pt-8' : ''}`}>{col.map((s, i) => <SaleCardLight key={s.slug} s={s} tall={(i + c) % 2 === 0} />)}</div>)}
          </div>
        </section>
      )}
      <section className="px-5 py-10"><div className="mx-auto max-w-[1240px] rounded-[28px] bg-white p-8 sm:p-10"><Stats d={d} data={data} /></div></section>
      {data.rent.length > 0 && <Section id="rent" kicker="To rent" title="Homes ready to move into"><RentGrid rent={data.rent} /></Section>}
      {data.reels.length > 0 && <Section id="reels" kicker="Watch" title="Reels"><Reels reels={data.reels} /></Section>}
      {data.partners.length > 0 && <Section id="partners" kicker="Partners" title="Agents who sell our homes"><Partners partners={data.partners} /></Section>}
      <Section id="contact" kicker="Contact" title={`Talk to ${d.companyName}`} className="pb-20 text-center">
        {d.location && <p className="mb-6 flex items-center justify-center gap-2 text-[16px] text-black/60"><MapPin size={18} />{d.location}</p>}
        <div className="flex justify-center"><Contact d={d} tone="light" /></div>
      </Section>
      <Footer d={d} />
    </div>
  );
}

export const DEVELOPER_SITE_TEMPLATES = [
  { key: 'ATELIER', label: 'Atelier', note: 'Dark and photo-led, in a framed hero.' },
  { key: 'HORIZON', label: 'Horizon', note: 'Bright and airy, with a warm accent.' },
  { key: 'GALLERY', label: 'Gallery', note: 'Clean and centred, homes on a staggered wall.' },
] as const;

export function DeveloperSite({ data, template }: { data: DeveloperSiteData; template?: string }) {
  const t = template ?? data.developer.siteTemplate;
  if (t === 'HORIZON') return <Horizon data={data} />;
  if (t === 'GALLERY') return <Gallery data={data} />;
  return <Atelier data={data} />;
}
