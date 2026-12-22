'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
      {intro && <Intro v={v} onStart={() => closeIntro(true)} onSkip={() => closeIntro(false)} />}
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
        <FeaturesSection features={features} guided={slide} />
        <DashboardSection v={v} />
        <SignupSection v={v} form={form} />
      </main>

      <StickyCta />
      {intro === false && <ClaimGuidePanel g={panel} />}
      <style>{CSS}</style>
    </div>
  );
}

/* ── Opening ────────────────────────────────────────────────────── */

function Intro({ v, onStart, onSkip }: { v: ClaimView; onStart: () => void; onSkip: () => void }) {
  const first = firstNameOf(v);
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 3600); return () => clearTimeout(t); }, []);
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black text-white">
      {v.heroImageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={cdnImage(v.heroImageUrl, 1920, 1200)} alt="" className="c-intro-zoom absolute inset-0 h-full w-full object-cover opacity-0" />
      )}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.3),rgba(0,0,0,0.92))]" />
      <div aria-hidden className="c-intro-sweep absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
      <div className="relative max-w-3xl px-6 text-center">
        <p className="c-line text-[13px] font-semibold uppercase tracking-[0.35em] text-white/70" style={{ animationDelay: '0.3s' }}>
          {first ? L('Hi {name}', { name: first }) : 'Welcome'}
        </p>
        <h1 className="c-line mt-4 text-[clamp(34px,6vw,76px)] font-light leading-[1.02] tracking-[-0.03em]" style={{ animationDelay: '0.9s' }}>
          {L('{listing} is live on e-resi', { listing: v.name })}
        </h1>
        <p className="c-line mx-auto mt-6 max-w-xl text-[17px] leading-7 text-white/80" style={{ animationDelay: '1.8s' }}>
          Here is everything already waiting for you, and the one step left to your dashboard.
        </p>
        <div className="c-line mx-auto mt-10 h-[3px] w-56 overflow-hidden rounded-full bg-white/15" style={{ animationDelay: '2.2s' }}>
          <div className="c-bar h-full bg-white" />
        </div>
        <div className={cn('mt-10 flex flex-col items-center justify-center gap-3 transition-all duration-700 sm:flex-row', ready ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0')}>
          <button type="button" onClick={onStart} className="rounded-full bg-white px-8 py-3.5 text-[16px] font-medium text-black hover:bg-white/90">Show me around</button>
          <button type="button" onClick={onSkip} className="rounded-full px-6 py-3.5 text-[15px] text-white/80 hover:text-white">Skip to sign up</button>
        </div>
        <p className={cn('mt-4 text-[13px] text-white/50 transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0')}>The Advisor will talk you through it. Turn your sound on.</p>
      </div>
    </div>
  );
}

/* ── Sections ───────────────────────────────────────────────────── */

function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={cn('c-reveal', shown && 'c-shown', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/** Counts up when it comes into view. */
function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => { const p = Math.min(1, (t - t0) / 1400); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <span ref={ref} translate="no">{n.toLocaleString('en-US')}</span>;
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="flex items-center gap-2 text-[13px] font-medium text-[#5f6368]"><span className="h-1.5 w-1.5 rounded-full bg-[#1a73e8]" />{children}</p>;
}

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

function FeaturesSection({ features, guided }: { features: ReturnType<typeof featuresFor>; guided: number | null }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => { if (guided !== null) setI(guided); }, [guided]);
  useEffect(() => {
    if (guided !== null || paused) return;
    const t = setTimeout(() => setI((x) => (x + 1) % features.length), 6000);
    return () => clearTimeout(t);
  }, [i, guided, paused, features.length]);
  const f = features[i];
  if (!f) return null;
  return (
    <section id="c-features" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-24 sm:px-8" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <Reveal>
        <Eyebrow>What you get</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-[clamp(28px,3.6vw,44px)] font-light leading-[1.1] tracking-[-0.025em]">Everything you need to sell it, in one place.</h2>
      </Reveal>
      <Reveal delay={100}>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1.35fr] lg:items-center">
          <div>
            <div className="flex gap-1.5" role="tablist" aria-label="Features">
              {features.map((x, n) => (
                <button key={x.id} type="button" role="tab" aria-selected={n === i} aria-label={x.title} onClick={() => setI(n)} className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
                  <span key={`${i}-${n}`} className={cn('block h-full bg-[#202124]', n < i && 'w-full', n === i && (guided === null && !paused ? 'c-progress' : 'w-full'), n > i && 'w-0')} />
                </button>
              ))}
            </div>
            <div key={f.id} className="c-fade mt-8">
              <p className="text-[14px] text-[#5f6368]" translate="no">{String(i + 1).padStart(2, '0')} / {String(features.length).padStart(2, '0')}</p>
              <h3 className="mt-2 text-[30px] font-light leading-tight tracking-[-0.02em]">{f.title}</h3>
              <p className="mt-3 text-[16px] leading-relaxed text-[#3c4043]">{f.text}</p>
            </div>
          </div>
          <div className="relative aspect-[1040/640] overflow-hidden rounded-[28px] bg-[#f1f3f4]">
            {features.map((x, n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={x.id} src={`/email/features/${x.image}.jpg`} alt={n === i ? x.title : ''} loading="lazy"
                className={cn('absolute inset-0 h-full w-full object-cover transition-all duration-[900ms] ease-out', n === i ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0')} />
            ))}
          </div>
        </div>
      </Reveal>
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

function StickyCta() {
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const el = document.getElementById('c-signup');
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHide(e.isIntersecting), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div className={cn('fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.08] bg-white px-4 py-3 transition-transform duration-300 lg:hidden', hide && 'translate-y-full')}>
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-[14px] leading-tight text-[#3c4043]">One step to your dashboard</p>
        <a href="#c-signup" className="rounded-full bg-[#202124] px-5 py-2.5 text-[15px] font-medium text-white">Sign up</a>
      </div>
    </div>
  );
}

const CSS = `
@keyframes c-intro-zoom { 0% { opacity: 0; transform: scale(1.25); } 30% { opacity: .55; } 100% { opacity: .55; transform: scale(1.05); } }
.c-intro-zoom { animation: c-intro-zoom 6s ease-out forwards; }
@keyframes c-line { from { opacity: 0; transform: translateY(18px); filter: blur(6px); } to { opacity: 1; transform: none; filter: none; } }
.c-line { opacity: 0; animation: c-line 1.1s cubic-bezier(.2,.7,.2,1) forwards; }
@keyframes c-bar { from { transform: translateX(-100%); } to { transform: translateX(0); } }
.c-bar { animation: c-bar 1.4s 2.3s ease-in-out forwards; transform: translateX(-100%); }
@keyframes c-intro-sweep { from { transform: translateX(0); } to { transform: translateX(400%); } }
.c-intro-sweep { animation: c-intro-sweep 3.5s 1s ease-in-out; }
.c-reveal { opacity: 0; transform: translateY(24px); filter: blur(6px); transition: opacity .9s cubic-bezier(.2,.7,.2,1), transform .9s cubic-bezier(.2,.7,.2,1), filter .9s; }
.c-reveal.c-shown { opacity: 1; transform: none; filter: none; }
@keyframes c-kenburns { from { transform: scale(1.08); } to { transform: scale(1); } }
.c-kenburns { animation: c-kenburns 9s ease-out forwards; }
@keyframes c-progress { from { width: 0; } to { width: 100%; } }
.c-progress { animation: c-progress 6s linear forwards; }
@keyframes c-fade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
.c-fade { animation: c-fade .6s ease-out; }
@keyframes c-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }
.c-float { animation: c-float 7s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .c-intro-zoom, .c-line, .c-bar, .c-intro-sweep, .c-kenburns, .c-progress, .c-fade, .c-float { animation: none !important; opacity: 1; transform: none; }
  .c-reveal { opacity: 1; transform: none; filter: none; transition: none; }
}
`;
