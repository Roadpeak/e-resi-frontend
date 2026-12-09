'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Heart, Menu, Share, X } from 'lucide-react';
import { useRemoveSavedProperty, useSaveProperty, useSavedProperties } from '../../../lib/api/queries';
import { usePropertyAgent } from '../../../lib/api/use-property-agent';
import { track } from '../../../lib/analytics/track';
import type { NavbarPalette } from '../../../lib/branding/theme';
import { useAuthStore } from '../../../lib/stores/auth.store';
import type { Property } from '../../../lib/types';
import { cn, formatPrice } from '../../../lib/utils';
import { ChatWithDeveloper } from '../../chat/ChatWithDeveloper';
import { BROWSE_RETURN_KEY } from '../BackToBrowse';
import { Brand } from '../BrandLogo';
import { heading, solid, toBooking } from './ui';
import { CallSeller } from '../CallSeller';

/** The few places a buyer goes to. The rest is found by scrolling, or in the footer. */
const LINKS: [string, string][] = [['overview', 'Overview'], ['gallery', 'Photos'], ['tours', 'Tours'], ['units', 'Homes'], ['location', 'Location']];

interface Props { property: Property; ctaLabel: string; navbarStyle: string; navbar: NavbarPalette; /** Sections that are on this page. */ sections: string[]; /** In the dashboard's preview nothing is saved, shared or left. */ preview?: boolean }

export function ClassicNav({ property, ctaLabel, navbarStyle, navbar, sections, preview }: Props) {
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [back, setBack] = useState<string | null>(null);
  const router = useRouter();
  const path = usePathname();
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const { data: list } = useSavedProperties();
  const save = useSaveProperty();
  const drop = useRemoveSavedProperty();
  const saved = list?.some((s) => s.property.id === property.id) ?? false;
  const links = LINKS.filter(([id]) => sections.includes(id));
  const ids = links.map(([id]) => id).join();

  // Only someone who came through our lists gets a way back to them. A link the
  // developer shared opens as the developer's own page.
  useEffect(() => { try { if (!preview) setBack(sessionStorage.getItem(BROWSE_RETURN_KEY)); } catch { /* no storage, no link */ } }, [preview]);

  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) setActive(e.target.id);
      else setActive((a) => (a === e.target.id ? '' : a));
    }), { rootMargin: '-35% 0px -60% 0px' });
    ids.split(',').forEach((id) => { const el = id && document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids]);

  function toggle() {
    if (preview) return;
    if (!signedIn) router.push(`/login?redirect=${encodeURIComponent(path)}`);
    else if (saved) drop.mutate(property.slug);
    else save.mutate(property.slug);
  }

  async function share() {
    if (preview) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: property.name, text: property.tagline || property.name, url });
        track({ type: 'SHARE', propertyId: property.id, metadata: { method: 'native' } });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNote('Link copied');
      setTimeout(() => setNote(''), 2000);
      track({ type: 'SHARE', propertyId: property.id, metadata: { method: 'clipboard' } });
    } catch { /* closed without sharing */ }
  }

  const floating = navbarStyle === 'FLOATING';
  const round = cn('relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors disabled:opacity-50', navbar.onDark ? 'hover:bg-white/15' : 'hover:bg-black/[0.06]');
  const go = (id: string) => { setOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };

  return (
    <header className={cn('fixed z-50', floating ? 'inset-x-3 top-3 sm:inset-x-6' : 'inset-x-0 top-0')}>
      <div className={cn('backdrop-blur-xl', floating ? 'rounded-[22px] shadow-[0_8px_30px_rgb(0_0_0/0.10)]' : 'border-b')} style={{ background: navbar.background, color: navbar.foreground, borderColor: navbar.border }}>
        <div className={cn('mx-auto flex h-[68px] items-center gap-3 lg:h-[76px]', floating ? 'px-4 sm:px-5' : 'max-w-[1440px] px-4 sm:px-10')}>
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {back && <Link href={back} aria-label="Back to all properties" title="Back to all properties" className={cn(round, '-ml-2 shrink-0')}><ArrowLeft size={21} aria-hidden /></Link>}
            <a href="#top" className="flex min-w-0 items-center gap-2.5" aria-label={property.name}>
              <Brand name={property.name} logoUrl={property.logoUrl} size={38} onDark={navbar.onDark} fallback={null} className="text-[19px] font-semibold tracking-[-0.02em]" style={{ ...heading, color: navbar.foreground }} />
            </a>
          </div>

          <nav aria-label={property.name} className="hidden items-center gap-1 lg:flex">
            {links.map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }} aria-current={active === id ? 'true' : undefined}
                className={cn('rounded-full px-4 py-2.5 text-[16px] font-medium transition-colors', active === id ? (navbar.onDark ? 'bg-white/15' : 'bg-black/[0.06]') : 'hover:opacity-100')} style={{ color: active === id ? navbar.foreground : navbar.muted }}>{label}</a>
            ))}
          </nav>

          <div className="flex flex-1 items-center justify-end gap-0.5">
            <button type="button" onClick={share} aria-label="Share" className={round}>
              <Share size={20} strokeWidth={1.8} aria-hidden />
              {note && <span role="status" className="absolute right-0 top-full mt-2 whitespace-nowrap rounded-[10px] bg-[#141414] px-3 py-1.5 text-[14px] text-white">{note}</span>}
            </button>
            <button type="button" onClick={toggle} disabled={save.isPending || drop.isPending} aria-pressed={saved} aria-label={saved ? 'Remove from saved' : 'Save'} className={round}><Heart size={21} strokeWidth={1.8} aria-hidden className={saved ? 'fill-[#fe2c55] text-[#fe2c55]' : ''} /></button>
            <button type="button" onClick={toBooking} className={cn(solid, 'ml-2.5 !hidden !h-11 !px-5 !text-[15px] sm:!inline-flex')} style={navbar.background.startsWith('rgba(255') ? undefined : { background: navbar.foreground, color: navbar.onDark ? '#141414' : '#ffffff' }}>{ctaLabel}</button>
            {links.length > 0 && <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={open ? 'Close menu' : 'Menu'} className={cn(round, 'lg:hidden')}>{open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}</button>}
          </div>
        </div>
      </div>
      {open && (
        <nav aria-label="Sections" className={cn('bg-white px-5 pb-6 pt-2 text-[#141414] shadow-[0_20px_40px_rgb(0_0_0/0.12)] lg:hidden', floating && 'mt-2 rounded-[22px]')}>
          {links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }} className="block border-b border-[#e4e4e1] py-4 text-[22px] font-semibold tracking-[-0.02em]" style={heading}>{label}</a>)}
          <button type="button" onClick={() => { setOpen(false); toBooking(); }} className={cn(solid, 'mt-5 w-full')}>{ctaLabel}</button>
        </nav>
      )}
    </header>
  );
}

/**
 * On a phone, the price and the two ways to act stay at hand once the top of the
 * page has gone, and step aside for the booking form itself. An agent whose link
 * brought the visitor has a bar of their own there instead.
 */
export function PhoneBar({ property, ctaLabel }: { property: Property; ctaLabel: string }) {
  const agent = usePropertyAgent(property.slug);
  const [past, setPast] = useState(false);
  const [booking, setBooking] = useState(false);
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.7);
    on();
    window.addEventListener('scroll', on, { passive: true });
    const el = document.getElementById('booking');
    const io = new IntersectionObserver(([e]) => setBooking(!!e?.isIntersecting));
    if (el) io.observe(el);
    return () => { window.removeEventListener('scroll', on); io.disconnect(); };
  }, []);
  if (agent) return null;
  const show = past && !booking;
  return (
    <div inert={!show} className={cn('fixed inset-x-0 bottom-0 z-40 flex items-center gap-2.5 border-t border-[#e4e4e1] bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 transition-transform duration-300 sm:hidden', show ? 'translate-y-0' : 'translate-y-full')}>
      <p className="min-w-0 flex-1 leading-tight">
        {property.priceFrom > 0
          ? <><span className="block text-[13.5px] text-[#63635f]">Homes from</span><span className="block truncate text-[18px] font-semibold tracking-[-0.02em]">{formatPrice(property.priceFrom, property.currency)}</span></>
          : <span className="block truncate text-[16px] font-semibold">{property.name}</span>}
      </p>
      <ChatWithDeveloper propertySlug={property.slug} variant="icon" label="Chat with the developer" />
      <CallSeller property={property} />
      <button type="button" onClick={toBooking} className={cn(solid, '!h-12 !px-5 !text-[15.5px]')}>{ctaLabel}</button>
    </div>
  );
}
