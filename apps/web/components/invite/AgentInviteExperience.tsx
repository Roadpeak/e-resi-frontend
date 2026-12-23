'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BarChart3, Building2, CalendarCheck, Check, Globe, Handshake, Home, Inbox, LayoutGrid, Lock, Settings, ShieldCheck, Wallet } from 'lucide-react';
import { invitesApi, type InviteWelcome } from '../../lib/api/invites';
import { cdnImage } from '../../lib/media/cdn';
import { LanguagePicker } from '../../lib/i18n/site/LanguagePicker';
import { cn } from '../../lib/utils';
import { Logo } from '../brand/Logo';
import { GuidePanel, useSpeakingGuide } from '../claim/ClaimGuide';
import { L } from '../claim/claim-script';
import { Count, Eyebrow, FeaturesSection, Intro, Reveal, SHOWCASE_CSS, StickyCta } from '../claim/showcase-ui';
import { agentAnswer, agentFeatures, agentScript, byTeam, firstNameOfInvite } from './invite-script';

/**
 * An agent's personal invitation, as a guided page: a short opening, the
 * team's note, their website ready to switch on, the developments and
 * buyers waiting, what they get, their dashboard and the one step left.
 * The Advisor talks them through it and answers questions in any language
 * the site has. Signup is the invite's own form, so it stays pre-verified.
 */

const introKey = (code: string) => `invite-intro:${code}`;

export function AgentInviteExperience({ code, inv, form }: { code: string; inv: InviteWelcome; form: React.ReactNode }) {
  const lines = useMemo(() => agentScript(inv), [inv]);
  const features = useMemo(() => agentFeatures(inv), [inv]);
  const { state, panel } = useSpeakingGuide({
    storageKey: `invite-guide:${code}`, lines,
    ask: async (question, lang, history) => (await invitesApi.ask(code, { question, lang, history })).answer,
    fallback: (q) => agentAnswer(inv, q),
  });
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
    else document.getElementById('i-signup')?.scrollIntoView({ behavior: 'smooth' });
  };
  const first = firstNameOfInvite(inv);
  const slide = state.line?.section === 'i-features' ? state.line.slide ?? null : null;
  const backdrop = inv.showcase?.developments[0]?.heroImageUrl ?? null;

  return (
    <div className="min-h-screen bg-white font-google text-[#202124]">
      {intro && (
        <Intro image={backdrop} eyebrow={first ? L('Hi {name}', { name: first }) : 'A personal invitation'}
          title={L('{agency}, you’re invited to e-resi', { agency: inv.name })}
          line="Your website, the developments you can sell, and the buyers already looking. One step to all of it."
          onStart={() => closeIntro(true)} onSkip={() => closeIntro(false)} />
      )}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-black/[0.06] bg-white/90 px-5 backdrop-blur sm:px-8">
        <div className="flex items-center gap-4">
          <Link href="/" aria-label="e-resi home"><Logo markSize={26} textClassName="text-gray-900 text-[1.2rem]" /></Link>
          <span className="hidden h-5 w-px bg-[#dadce0] sm:block" />
          <span className="hidden text-sm text-[#5f6368] sm:inline">Partner invitation</span>
        </div>
        <div className="flex items-center gap-2">
          <LanguagePicker label />
          <a href="#i-signup" className="hidden rounded-full bg-[#202124] px-5 py-2.5 text-[14px] font-medium text-white sm:inline-flex">Sign up</a>
        </div>
      </header>

      <main className="pb-40">
        <WelcomeSection inv={inv} />
        <SiteSection inv={inv} />
        <MarketSection inv={inv} />
        <FeaturesSection features={features} guided={slide} heading="Everything you need to sell more, in one place." />
        <DashboardSection inv={inv} />
        <SignupSection form={form} />
      </main>

      <StickyCta label="One step to your website and dashboard" target="i-signup" />
      {intro === false && <GuidePanel g={panel} />}
      <style>{SHOWCASE_CSS}</style>
    </div>
  );
}

function Mark({ inv, size = 64 }: { inv: InviteWelcome; size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-black/[0.08] bg-[#f8f9fa]" style={{ width: size, height: size }}>
      {inv.logoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={cdnImage(inv.logoUrl, 128, 128, 'fit')} alt={inv.name} className="h-full w-full object-cover" />
        : <span className="text-[24px] font-medium text-[#5f6368]">{inv.name.slice(0, 1).toUpperCase()}</span>}
    </span>
  );
}

function WelcomeSection({ inv }: { inv: InviteWelcome }) {
  return (
    <section id="i-welcome" className="mx-auto max-w-6xl scroll-mt-16 px-5 pt-10 sm:px-8 lg:pt-16">
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <Reveal>
          <Eyebrow>A personal invitation</Eyebrow>
          <div className="mt-5 flex items-center gap-4"><Mark inv={inv} /><p className="text-[15px] text-[#5f6368]">{byTeam(inv) ? 'Invited by the e-resi team' : L('Invited by {referrer}, e-resi team', { referrer: inv.referrer })}</p></div>
          <h1 className="mt-6 text-[clamp(34px,5vw,60px)] font-light leading-[1.04] tracking-[-0.03em]">{L('{agency}, you’re invited to e-resi', { agency: inv.name })}</h1>
          <p className="mt-4 flex items-center gap-2 text-[16px] text-[#3c4043]"><ShieldCheck size={18} className="text-[#1e8e3e]" />Already verified. No documents and no waiting.</p>
        </Reveal>
        <Reveal delay={120}>
          <blockquote className="whitespace-pre-line border-l-2 border-[#202124] pl-6 text-[17px] leading-relaxed text-[#3c4043]" dir="auto">
            {inv.message}
            <footer className="mt-4 text-[14px] text-[#5f6368]">— {inv.referrer}</footer>
          </blockquote>
        </Reveal>
      </div>
    </section>
  );
}

function SiteSection({ inv }: { inv: InviteWelcome }) {
  const photo = inv.showcase?.developments.find((d) => d.heroImageUrl)?.heroImageUrl ?? null;
  return (
    <section id="i-site" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <Reveal>
        <Eyebrow>Your website</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">Your own website is ready to switch on. Free.</h2>
        {inv.siteAddress && <p className="mt-3 flex items-center gap-2 text-[16px] text-[#3c4043]"><Globe size={17} /><span translate="no" className="font-medium">{inv.siteAddress}</span></p>}
      </Reveal>
      <Reveal delay={120}>
        <div className="c-float mt-10 overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)]">
          <div className="flex h-10 items-center gap-1.5 border-b border-black/[0.06] bg-[#f8f9fa] px-4">
            <span className="h-2.5 w-2.5 rounded-full bg-black/10" /><span className="h-2.5 w-2.5 rounded-full bg-black/10" /><span className="h-2.5 w-2.5 rounded-full bg-black/10" />
            <span className="mx-auto rounded-full bg-white px-4 py-1 text-[12px] text-[#5f6368]" translate="no">{inv.siteAddress ?? 'yourname.e-resi.com'}</span>
          </div>
          <div className="flex items-center justify-between px-6 py-4">
            <span className="flex items-center gap-3"><Mark inv={inv} size={36} /><span className="text-[16px] font-medium">{inv.name}</span></span>
            <span className="hidden gap-6 text-[14px] text-[#5f6368] sm:flex"><span>For sale</span><span>To rent</span><span>Reels</span><span>Contact</span></span>
          </div>
          <div className="relative mx-4 overflow-hidden rounded-2xl bg-[#202124] sm:mx-6">
            {photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cdnImage(photo, 1400, 600)} alt="" className="c-kenburns h-56 w-full object-cover opacity-60 sm:h-72" />
            )}
            <div className={cn('absolute inset-0 flex flex-col justify-end p-6 text-white sm:p-8', !photo && 'relative h-56')}>
              <p className="text-[clamp(24px,3vw,36px)] font-light leading-tight">{L('Homes by {agency}', { agency: inv.name })}</p>
              <p className="mt-1 text-[14px] text-white/80">Find a home to buy or rent</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 p-4 sm:p-6">
            {[0, 1, 2].map((n) => (
              <div key={n} className="space-y-2">
                <div className="aspect-[4/3] rounded-xl bg-[#f1f3f4]" />
                <div className="h-2.5 w-3/4 rounded bg-[#e8eaed]" /><div className="h-2 w-1/2 rounded bg-[#f1f3f4]" />
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-center text-[13px] text-[#80868b]">Your listings, logo and colours appear here. Pick from ready-made designs any time.</p>
      </Reveal>
    </section>
  );
}

function MarketSection({ inv }: { inv: InviteWelcome }) {
  const s = inv.showcase;
  if (!s) return null;
  const items = [
    s.developersOffering ? { n: s.developersOffering, title: 'developers offering commission', text: 'Join an opportunity and register your buyers. They are protected for you.' } : null,
    s.liveDevelopments ? { n: s.liveDevelopments, title: 'developments live', text: 'Homes your clients can explore, with tours, floor plans and prices.' } : null,
    s.marketViews ? { n: s.marketViews, title: 'page views in 30 days', text: 'Buyers and tenants already looking on e-resi.' } : null,
    s.advisorChats ? { n: s.advisorChats, title: 'Advisor conversations', text: 'People asking our AI Advisor for homes, who it points to verified agents.' } : null,
  ].filter(Boolean) as { n: number; title: string; text: string }[];
  return (
    <section id="i-market" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <Reveal>
        <Eyebrow>Waiting for you</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">Developments to sell, and buyers already looking.</h2>
      </Reveal>
      {items.length > 0 && (
        <div className="mt-10 grid border-t border-black/[0.08] sm:grid-cols-2 lg:grid-cols-4">
          {items.map((it, i) => (
            <Reveal key={it.title} delay={i * 90} className="border-b border-black/[0.08] py-7 sm:pr-8 lg:border-b-0">
              <p className="text-[44px] font-light leading-none tracking-[-0.03em]"><Count to={it.n} /></p>
              <p className="mt-3 text-[16px] font-medium">{it.title}</p>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#5f6368]">{it.text}</p>
            </Reveal>
          ))}
        </div>
      )}
      {s.developments.length > 0 && (
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {s.developments.map((d, i) => (
            <Reveal key={d.slug} delay={i * 90}>
              <a href={`/${d.slug}`} target="_blank" rel="noreferrer" className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f1f3f4]">
                  {d.heroImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cdnImage(d.heroImageUrl, 640, 480)} alt={d.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  )}
                  <span className={cn('absolute left-3 top-3 rounded-full px-2.5 py-1 text-[12px] font-medium', d.opportunity ? 'bg-[#202124] text-white' : 'bg-white text-[#202124]')}>
                    {d.opportunity ? 'Commission offered' : 'Live on e-resi'}
                  </span>
                </div>
                <p className="mt-3 text-[15.5px] font-medium">{d.name}</p>
                {d.place && <p className="text-[14px] text-[#5f6368]">{d.place}</p>}
              </a>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

function DashboardSection({ inv }: { inv: InviteWelcome }) {
  const s = inv.showcase;
  const rail = [LayoutGrid, Home, Inbox, CalendarCheck, Handshake, Wallet, BarChart3, Settings];
  const devs = s?.developments.slice(0, 3) ?? [];
  return (
    <section id="i-dashboard" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <Reveal>
        <Eyebrow>Your dashboard</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">Listings, leads, viewings, deals and earnings. One place.</h2>
      </Reveal>
      <Reveal delay={120}>
        <div className="mt-10 overflow-hidden rounded-[24px] border border-black/[0.08] bg-white shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)]">
          <div className="flex h-10 items-center gap-1.5 border-b border-black/[0.06] bg-[#f8f9fa] px-4">
            <span className="h-2.5 w-2.5 rounded-full bg-black/10" /><span className="h-2.5 w-2.5 rounded-full bg-black/10" /><span className="h-2.5 w-2.5 rounded-full bg-black/10" />
            <span className="mx-auto rounded-full bg-white px-4 py-1 text-[12px] text-[#5f6368]" translate="no">e-resi.com/agent</span>
          </div>
          <div className="flex">
            <div className="hidden w-16 shrink-0 flex-col items-center gap-5 border-r border-black/[0.06] py-6 text-[#5f6368] sm:flex">
              {rail.map((Icon, n) => <Icon key={n} size={20} className={n === 0 ? 'text-[#202124]' : ''} />)}
            </div>
            <div className="min-w-0 flex-1 p-5 sm:p-8">
              <div className="flex flex-wrap items-center gap-3">
                <Mark inv={inv} size={36} />
                <p className="text-[22px] font-light tracking-[-0.01em]">{inv.name}</p>
                <span className="flex items-center gap-1 rounded-full bg-[#e8f0fe] px-2.5 py-0.5 text-[12px] font-medium text-[#1967d2]"><ShieldCheck size={13} />Verified</span>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl bg-[#f8f9fa] px-4 py-3">
                <span className="flex min-w-0 items-center gap-2 text-[14px]"><Globe size={16} className="shrink-0" /><span translate="no" className="truncate">{inv.siteAddress ?? 'yourname.e-resi.com'}</span></span>
                <span className="rounded-full bg-[#e6f4ea] px-2.5 py-0.5 text-[12px] font-medium text-[#137333]">Live</span>
              </div>
              <p className="mt-7 text-[14px] font-medium">Opportunities you can join</p>
              <ul className="mt-2 divide-y divide-black/[0.06]">
                {devs.length ? devs.map((d) => (
                  <li key={d.slug} className="flex items-center gap-3 py-3">
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[#e8eaed]">
                      {d.heroImageUrl && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cdnImage(d.heroImageUrl, 80, 80)} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px]">{d.name}</span>{d.place && <span className="block truncate text-[12.5px] text-[#5f6368]">{d.place}</span>}</span>
                    <span className="flex items-center gap-1 rounded-full border border-black/10 px-3 py-1 text-[12.5px] text-[#5f6368]"><Lock size={12} />Join</span>
                  </li>
                )) : <li className="py-4 text-[14px] text-[#5f6368]">Developers’ sales opportunities appear here.</li>}
              </ul>
              <div className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-2xl bg-black/[0.06]">
                {[['Leads', Inbox], ['Viewings', CalendarCheck], ['Wallet', Wallet]].map(([label, Icon]) => {
                  const I = Icon as typeof Inbox;
                  return <div key={label as string} className="bg-white p-4"><p className="flex items-center gap-1.5 text-[12.5px] text-[#5f6368]"><I size={14} />{label as string}</p><p className="mt-2 text-[13px] text-[#80868b]">Ready when you are</p></div>;
                })}
              </div>
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-[13px] text-[#80868b]">A preview of your dashboard, with developments live on e-resi today.</p>
      </Reveal>
    </section>
  );
}

function SignupSection({ form }: { form: React.ReactNode }) {
  const steps = [{ t: 'Invited and verified', done: true }, { t: 'Your account', now: true }, { t: 'Your website and dashboard' }];
  return (
    <section id="i-signup" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.15fr]">
        <Reveal>
          <Eyebrow>One step left</Eyebrow>
          <h2 className="mt-3 text-[clamp(30px,4vw,48px)] font-light leading-[1.06] tracking-[-0.03em]">You are one step away from your website and dashboard.</h2>
          <p className="mt-4 max-w-md text-[16px] leading-relaxed text-[#5f6368]">Your details are already filled in. Choose a password and your website goes live the moment you finish.</p>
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
          <p className="mt-8 flex items-center gap-2 text-[15px] text-[#3c4043]"><Building2 size={17} />No commissions to e-resi. Free to start.</p>
        </Reveal>
        <Reveal delay={120}>{form}</Reveal>
      </div>
    </section>
  );
}
