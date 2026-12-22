'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3, Building2, CalendarCheck, Check, Eye, Home, Inbox, LayoutGrid, Lock, MessageCircle, Settings, Users,
} from 'lucide-react';
import type { ClaimView } from '../../lib/api/managed-listings';
import { cdnImage } from '../../lib/media/cdn';
import { LanguagePicker } from '../../lib/i18n/site/LanguagePicker';
import { cn } from '../../lib/utils';
import { Logo } from '../brand/Logo';
import { ClaimGuidePanel, useClaimGuide } from './ClaimGuide';
import { Count, Eyebrow, FeaturesSection, Intro, Reveal, SHOWCASE_CSS, StickyCta } from './showcase-ui';
import { L, featuresFor, firstNameOf, scriptFor } from './claim-script';

/**
 * The claim page: a short cinematic opening on the owner's own property, then
 * the property, what is waiting for them, what they get, a look at their
 * dashboard and the one step left. The Advisor talks them through it and
 * answers questions in any language the site has.
 */

const introKey = (code: string) => `claim-intro:${code}`;
const money = (n: number, cur: string) => `${cur} ${n >= 1_000_000 ? `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M` : n.toLocaleString('en-US')}`;

export function ClaimExperience({ code, v, form }: { code: string; v: ClaimView; form: React.ReactNode }) {
  const lines = useMemo(() => scriptFor(v), [v]);
  const features = useMemo(() => featuresFor(v), [v]);
  const { state, panel } = useClaimGuide(code, v, lines);
  const [intro, setIntro] = useState<boolean | null>(null);
  useEffect(() => {
    let seen = false;
    try { seen = !!sessionStorage.getItem(introKey(code)); } catch { /* private mode */ }
    setIntro(!seen);
  }, [code]);
  const closeIntro = (withGuide: boolean) => {
    try { sessionStorage.setItem(introKey(code), '1'); } catch { /* private mode */ }
    setIntro(false);
    if (withGuide) state.start();
    else document.getElementById('c-signup')?.scrollIntoView({ behavior: 'smooth' });
  };

  const slide = state.line?.section === 'c-features' ? state.line.slide ?? null : null;

  return (
    <div className="min-h-screen bg-white font-google text-[#202124]">
      {intro && (
        <Intro image={v.heroImageUrl} eyebrow={firstNameOf(v) ? L('Hi {name}', { name: firstNameOf(v) }) : 'Welcome'} title={L('{listing} is live on e-resi', { listing: v.name })}
          line="Here is everything already waiting for you, and the one step left to your dashboard." onStart={() => closeIntro(true)} onSkip={() => closeIntro(false)} />
      )}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/[0.06] bg-white/90 px-5 backdrop-blur sm:px-8">
        <Link href="/" aria-label="e-resi home"><Logo markSize={26} textClassName="text-gray-900 text-[1.2rem]" /></Link>
        <div className="flex items-center gap-2">
          <LanguagePicker label />
          <a href="#c-signup" className="hidden rounded-full bg-[#202124] px-5 py-2.5 text-[14px] font-medium text-white sm:inline-flex">Sign up</a>
        </div>
      </header>

      <main className="pb-40">
        <PropertySection v={v} />
        <WaitingSection v={v} />
        <FeaturesSection features={features} guided={slide} heading="Everything you need to sell it, in one place." />
        <DashboardSection v={v} />
        <SignupSection v={v} form={form} />
      </main>

      <StickyCta label="One step to your dashboard" />
      {intro === false && <ClaimGuidePanel g={panel} />}
      <style>{SHOWCASE_CSS}</style>
    </div>
  );
}

/* ── Sections ───────────────────────────────────────────────────── */

function PropertySection({ v }: { v: ClaimView }) {
  const s = v.showcase;
  const st = v.stats;
  const price = s?.priceFrom ? (s.priceTo && s.priceTo !== s.priceFrom ? `${money(s.priceFrom, s.currency)} – ${money(s.priceTo, s.currency)}` : L('From {price}', { price: money(s.priceFrom, s.currency) })) : null;
  const facts = [
    s?.homeTypes ? L('{count} home types', { count: s.homeTypes }) : null,
    s?.unitsAvailable ? L('{count} available', { count: s.unitsAvailable }) : null,
    s?.photos ? L('{count} photos', { count: s.photos }) : null,
    s?.floorPlans ? L('{count} floor plans', { count: s.floorPlans }) : null,
    s?.tours.film ? 'Film tour' : null, s?.tours.model ? '3D tour' : null, s?.tours.vr ? 'VR tour' : null,
  ].filter(Boolean) as string[];
  const numbers = st ? [
    { label: 'Views', n: st.views, icon: Eye }, { label: 'Visitors', n: st.visitors, icon: Users },
    { label: 'Enquiries', n: st.enquiries, icon: MessageCircle }, { label: 'Viewing requests', n: st.viewings, icon: CalendarCheck },
  ] : [];
  return (
    <section id="c-property" className="mx-auto max-w-6xl scroll-mt-16 px-5 pt-8 sm:px-8 lg:pt-14">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] bg-[#f1f3f4]">
          {v.heroImageUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={cdnImage(v.heroImageUrl, 1600, 900)} alt={v.name} className="c-kenburns aspect-[16/10] w-full object-cover sm:aspect-[21/9]" />
            : <div className="grid aspect-[21/9] place-items-center text-[#80868b]"><Building2 size={48} /></div>}
          {v.live && (
            <span className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-medium">
              <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1e8e3e] opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#1e8e3e]" /></span>
              Live on e-resi
            </span>
          )}
        </div>
      </Reveal>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-end">
        <Reveal delay={100}>
          <Eyebrow>Your property</Eyebrow>
          <h1 className="mt-3 text-[clamp(34px,5vw,60px)] font-light leading-[1.04] tracking-[-0.03em]">{v.name}</h1>
          <p className="mt-3 text-[17px] text-[#5f6368]">{[s?.place, price].filter(Boolean).join(' · ')}</p>
          {facts.length > 0 && <p className="mt-4 text-[15px] text-[#3c4043]">{facts.join(' · ')}</p>}
          {v.live && <a href={v.publicUrl} target="_blank" rel="noreferrer" className="mt-5 inline-block text-[15px] font-medium text-[#1a73e8] hover:text-[#1765cc]">See it as buyers do</a>}
        </Reveal>
        {numbers.length > 0 && (
          <Reveal delay={200}>
            <dl className="grid grid-cols-2 border-l border-t border-black/[0.08]">
              {numbers.map(({ label, n, icon: Icon }) => (
                <div key={label} className="border-b border-r border-black/[0.08] p-5">
                  <dt className="flex items-center gap-1.5 text-[13px] text-[#5f6368]"><Icon size={14} />{label}</dt>
                  <dd className="mt-1 text-[34px] font-light tracking-[-0.02em]"><Count to={n} /></dd>
                </div>
              ))}
            </dl>
          </Reveal>
        )}
      </div>
    </section>
  );
}

function ago(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : L('{count} days ago', { count: d });
}

function WaitingSection({ v }: { v: ClaimView }) {
  const s = v.showcase;
  const st = v.stats;
  const developerSale = v.type === 'SALE' && (v.ownerKind ?? 'DEVELOPER') === 'DEVELOPER';
  const area = s?.place?.split(',')[0];
  const items = [
    st?.enquiries ? { n: st.enquiries, title: 'enquiries waiting', text: 'Sign up to see who asked and reply to them yourself.', locked: true } : null,
    st?.viewings ? { n: st.viewings, title: 'viewing requests', text: 'Confirm viewings and get reminders on your phone.', locked: true } : null,
    s?.areaViews && area ? { n: s.areaViews, title: L('views of homes in {area}', { area }), text: v.type === 'RENT' ? 'Tenants looking in your area in the last 30 days.' : 'Buyers looking in your area in the last 30 days.' } : null,
    developerSale && s?.verifiedAgents ? { n: s.verifiedAgents, title: 'verified agents', text: 'Ready to sell on commission. You pay only when a sale is confirmed.' } : null,
    developerSale && s?.partnerSites ? { n: s.partnerSites, title: 'partner property sites', text: 'Can show your listing automatically and send enquiries back.' } : null,
  ].filter(Boolean) as { n: number; title: string; text: string; locked?: boolean }[];
  return (
    <section id="c-waiting" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <Reveal>
        <Eyebrow>Waiting for you</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">
          {items.length ? 'People are already looking. Here is what is ready for you.' : 'Everything people send about it is kept for you.'}
        </h2>
        {s?.lastEnquiryAt && <p className="mt-3 text-[15px] text-[#5f6368]">{L('Latest enquiry: {when}', { when: ago(s.lastEnquiryAt) })}</p>}
      </Reveal>
      {items.length > 0 && (
        <div className="mt-10 grid border-t border-black/[0.08] sm:grid-cols-2 lg:grid-cols-4">
          {items.slice(0, 4).map((it, i) => (
            <Reveal key={it.title} delay={i * 90} className="border-b border-black/[0.08] py-7 sm:pr-8 lg:border-b-0">
              <p className="flex items-center gap-2 text-[44px] font-light leading-none tracking-[-0.03em]"><Count to={it.n} />{it.locked && <Lock size={18} className="text-[#80868b]" />}</p>
              <p className="mt-3 text-[16px] font-medium">{it.title}</p>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5f6368]">{it.text}</p>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

function DashboardSection({ v }: { v: ClaimView }) {
  const st = v.stats;
  const rail = [LayoutGrid, Home, Inbox, CalendarCheck, BarChart3, Users, Settings];
  const locked = Math.min(st?.enquiries ?? 0, 4);
  return (
    <section id="c-dashboard" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <Reveal>
        <Eyebrow>Your dashboard</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">{L('Everything about {listing}, in one place.', { listing: v.name })}</h2>
      </Reveal>
      <Reveal delay={120}>
        <div className="c-float mt-10 overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)]">
          <div className="flex h-10 items-center gap-1.5 border-b border-black/[0.06] bg-[#f8f9fa] px-4">
            <span className="h-2.5 w-2.5 rounded-full bg-black/10" /><span className="h-2.5 w-2.5 rounded-full bg-black/10" /><span className="h-2.5 w-2.5 rounded-full bg-black/10" />
            <span className="mx-auto rounded-full bg-white px-4 py-1 text-[12px] text-[#5f6368]" translate="no">e-resi.com/dashboard</span>
          </div>
          <div className="flex">
            <div className="hidden w-16 shrink-0 flex-col items-center gap-5 border-r border-black/[0.06] py-6 text-[#5f6368] sm:flex">
              {rail.map((Icon, n) => <Icon key={n} size={20} className={n === 0 ? 'text-[#202124]' : ''} />)}
            </div>
            <div className="min-w-0 flex-1 p-5 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[22px] font-light tracking-[-0.01em]">{v.name}</p>
                {v.live && <span className="rounded-full bg-[#e6f4ea] px-2.5 py-0.5 text-[12px] font-medium text-[#137333]">Live</span>}
              </div>
              <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-black/[0.06] sm:grid-cols-4">
                {[['Views', st?.views ?? 0], ['Visitors', st?.visitors ?? 0], ['Enquiries', st?.enquiries ?? 0], ['Viewings', st?.viewings ?? 0]].map(([label, n]) => (
                  <div key={label} className="bg-white p-4">
                    <p className="text-[12.5px] text-[#5f6368]">{label}</p>
                    <p className="mt-1 text-[26px] font-light"><Count to={n as number} /></p>
                  </div>
                ))}
              </div>
              <p className="mt-7 text-[14px] font-medium">Inbox</p>
              <ul className="mt-2 divide-y divide-black/[0.06]">
                {locked > 0 ? Array.from({ length: locked }, (_, n) => (
                  <li key={n} className="flex items-center gap-3 py-3">
                    <span className="h-9 w-9 shrink-0 rounded-full bg-[#e8eaed]" />
                    <span className="flex-1 space-y-1.5"><span className="block h-2.5 w-32 rounded bg-[#e8eaed]" /><span className="block h-2 w-48 max-w-full rounded bg-[#f1f3f4]" /></span>
                    <span className="flex items-center gap-1 text-[12.5px] text-[#5f6368]"><Lock size={13} />Sign up to see</span>
                  </li>
                )) : (
                  <li className="py-4 text-[14px] text-[#5f6368]">New enquiries, chats and viewing requests appear here.</li>
                )}
              </ul>
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-[13px] text-[#80868b]">A preview of your dashboard, with your listing’s real numbers.</p>
      </Reveal>
    </section>
  );
}

function SignupSection({ v, form }: { v: ClaimView; form: React.ReactNode }) {
  const steps = [
    { t: 'Listed by e-resi', done: true }, { t: 'Your account', done: false, now: true }, { t: 'Your dashboard', done: false },
  ];
  return (
    <section id="c-signup" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.05fr]">
        <Reveal>
          <Eyebrow>One step left</Eyebrow>
          <h2 className="mt-3 text-[clamp(30px,4vw,48px)] font-light leading-[1.06] tracking-[-0.03em]">You are one step away from your dashboard.</h2>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#5f6368]">
            {L('Your details are already filled in. Choose a password and {listing} moves into your account with its enquiries and numbers.', { listing: v.name })}
          </p>
          <ol className="mt-8 space-y-4">
            {steps.map((s, n) => (
              <li key={s.t} className="flex items-center gap-3">
                <span className={cn('grid h-8 w-8 place-items-center rounded-full text-[14px] font-medium', s.done ? 'bg-[#202124] text-white' : s.now ? 'border-2 border-[#202124]' : 'border border-black/15 text-[#80868b]')}>
                  {s.done ? <Check size={16} /> : <span translate="no">{n + 1}</span>}
                </span>
                <span className={cn('text-[16px]', s.now ? 'font-medium' : s.done ? 'text-[#5f6368]' : 'text-[#80868b]')}>{s.t}</span>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={120}>{form}</Reveal>
      </div>
    </section>
  );
}

