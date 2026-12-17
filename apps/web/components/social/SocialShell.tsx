'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Clapperboard, Heart, House, Search, UserRound } from 'lucide-react';
import { Logo } from '../brand/Logo';
import { UserAvatar } from '../account/UserAvatar';
import { LocationChip } from './LocationChip';
import { NotificationBell } from '../notifications/NotificationBell';
import { FOOTER_COLUMNS } from '../layout/footer-links';
import { GetAppPill } from '../pwa/GetAppPill';
import { LanguagePicker } from '../../lib/i18n/site/LanguagePicker';
import { SocialLinks } from '../layout/SocialLinks';
import { homeLabelFor, homePathFor } from '../../lib/auth/role-home';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from '../advisor/AdvisorOrb';

export type SocialTab = 'home' | 'search' | 'saved' | 'me';
export type SocialSection = 'rent' | 'buy' | 'agents' | 'developers' | 'areas' | 'advisor' | 'notifications';

/**
 * The frame of e-resi's public browsing pages: an app-like top bar, and on
 * phones a bottom bar with Reels in the middle. Made for rent first; the sale
 * pages can pass their own links.
 */
export function SocialShell({
  section, links, tab, saved = 0, search, bottomBar = true, fullFooter = false, children,
}: {
  /** Which place this is in; none on someone's own account pages. */
  section?: SocialSection;
  links: { home: string; search: string; saved: string; reels: string };
  tab?: SocialTab;
  /** How many homes are saved, for the badge. */
  saved?: number;
  /** The search box in the desktop bar. */
  search?: React.ReactNode;
  /** Off where the page has its own bottom bar, such as Book a viewing. */
  bottomBar?: boolean;
  /** Every link on the site, for pages people reach from search. */
  fullFooter?: boolean;
  children: React.ReactNode;
}) {
  const { isAuthenticated, user } = useAuthStore();
  // Phones: the top bar slides away while scrolling down and back on the way up,
  // and bars pinned under it (filters, tabs) follow it via --bar-top.
  const [tucked, setTucked] = useState(false);
  useEffect(() => {
    let last = window.scrollY; let frame = 0;
    const look = () => {
      frame = 0;
      const y = window.scrollY; const d = y - last;
      if (window.innerWidth >= 1024 || y < 90) setTucked(false);
      else if (d > 8) setTucked(true);
      else if (d < -8) setTucked(false);
      if (Math.abs(d) > 8 || y < 90) last = y;
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(look); };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); if (frame) cancelAnimationFrame(frame); };
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty('--bar-top', tucked ? '0px' : '3.5rem');
    return () => { document.documentElement.style.removeProperty('--bar-top'); };
  }, [tucked]);
  const signedIn = isAuthenticated && user;
  const account = signedIn ? homePathFor(user.role) : `/login?redirect=${encodeURIComponent(links.home)}`;
  const places = [
    { key: 'rent', label: 'Rent', href: '/rent' }, { key: 'buy', label: 'Buy', href: '/' }, { key: 'agents', label: 'Agents', href: '/agents' },
    { key: 'developers', label: 'Developers', href: '/developers' }, { key: 'areas', label: 'Neighbourhoods', href: '/neighbourhoods' },
    { key: 'advisor', label: 'Advisor', href: '/advisor' },
  ];

  return (
    <div className="min-h-screen">
      <header className={cn('app-chrome sticky top-0 z-40 border-b border-[var(--s-hair)] bg-white transition-transform duration-300 ease-out', tucked && 'max-lg:-translate-y-full')}>
        <div className="mx-auto flex h-14 max-w-[1560px] items-center gap-2 px-4 sm:gap-4 sm:px-6 lg:px-12 lg:h-[72px] lg:gap-5 min-[1180px]:gap-6 xl:gap-8">
          <Link href="/" aria-label="e-resi home" className="shrink-0"><Logo markSize={28} textClassName="text-black text-[1.2rem]" /></Link>

          <nav aria-label="Main" className="hidden h-full items-center gap-3.5 lg:flex min-[1180px]:gap-5 xl:gap-7">
            {[...places.slice(0, 2), { key: 'reels', label: 'Reels', href: links.reels }, ...places.slice(2)].map((k) => (
              <Link key={k.key} href={k.href} aria-current={k.key === section ? 'page' : undefined}
                className={cn('flex h-full items-center gap-1.5 whitespace-nowrap border-b-[3px] pt-[3px] text-[14px] font-bold min-[1180px]:text-[15px] xl:text-[16px] transition-colors', k.key === section ? 'border-black text-black' : 'border-transparent text-[var(--s-faint)] hover:text-black')}>
                {k.key === 'advisor' ? <><AdvisorOrb size={22} />AI Advisor</> : k.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2 lg:flex-1 lg:justify-end lg:gap-1.5 min-[1180px]:gap-3">
            {/* Beside the menu; where they are, saved homes and the rest keep to the right. */}
            {search && <div className="mr-auto hidden min-w-0 max-w-[330px] flex-1 lg:block">{search}</div>}
            <GetAppPill />
            <LanguagePicker className="shrink-0" />
            <LocationChip />
            <Link href={links.saved} aria-label={saved ? `Saved homes, ${saved}` : 'Saved homes'} className="relative hidden h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-[var(--s-fill)] lg:flex">
              <Heart size={23} className={tab === 'saved' ? 'fill-black' : ''} aria-hidden /><Dot n={saved} />
            </Link>
            <NotificationBell size={44} plain />
            {signedIn ? (
              <>
                <Link href={account} aria-label={homeLabelFor(user.role)} className="shrink-0"><UserAvatar user={user} size={38} /></Link>
              </>
            ) : (
              <Link href={account} className="flex h-9 shrink-0 items-center rounded-full bg-[var(--s-red)] px-4 text-[14.5px] font-bold text-white transition-colors hover:bg-[var(--s-red-hover)] lg:h-11 lg:px-4 lg:text-[15.5px] min-[1180px]:px-6">Log in</Link>
            )}
          </div>
        </div>
      </header>

      {/* Phones get the same places in a row of their own, which scrolls away with the page. */}
      <nav aria-label="Main" className="app-chrome scrollbar-hide flex overflow-x-auto border-b border-[var(--s-hair)] px-2 sm:justify-center sm:gap-4 lg:hidden">
        {places.map((k) => (
          <Link key={k.key} href={k.href} aria-current={k.key === section ? 'page' : undefined}
            className={cn('-mb-px flex h-11 shrink-0 items-center border-b-[3px] px-[7px] pt-[3px] text-[14.5px] font-bold', k.key === section ? 'border-black text-black' : 'border-transparent text-[var(--s-faint)]')}>{k.label}</Link>
        ))}
      </nav>

      <main className={cn('mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-12', bottomBar ? 'pb-10' : 'pb-8')}>{children}</main>

      <footer className="app-chrome border-t border-[var(--s-hair)]">
        {fullFooter && (
          <nav aria-label="All pages" className="mx-auto grid max-w-[1560px] grid-cols-2 gap-x-6 gap-y-9 px-4 pb-4 pt-12 sm:grid-cols-3 sm:px-6 lg:grid-cols-5 lg:px-12">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <p className="text-[15px] font-bold">{col.heading}</p>
                <ul className="mt-3 space-y-2.5 text-[14.5px] text-[var(--s-muted)]">
                  {col.links.map((l) => <li key={l.href}><Link href={l.href} className="hover:text-black">{l.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </nav>
        )}
        <div className={cn('mx-auto flex max-w-[1560px] flex-wrap items-center justify-between gap-x-6 gap-y-4 px-4 pt-7 text-[14px] text-[var(--s-muted)] sm:px-6 lg:px-12 lg:pb-8', bottomBar ? 'pb-24' : 'pb-32')}>
          <span className="flex items-center gap-4">© {new Date().getFullYear()} e-resi <SocialLinks tone="light" /><LanguagePicker label up /></span>
          {!fullFooter && <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 font-medium">
            {[['/app', 'Get the app'], ['/contact', 'Help and contact'], ['/list-agency', 'List your homes'], ['/privacy', 'Privacy'], ['/terms', 'Terms']].map(([href, label]) => (
              <Link key={href} href={href} className="hover:text-black">{label}</Link>
            ))}
          </nav>}
        </div>
      </footer>

      {bottomBar && (
        <nav aria-label="Browse" className="app-chrome fixed inset-x-0 bottom-0 z-40 border-t border-[var(--s-hair)] bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="mx-auto flex h-14 max-w-lg items-stretch px-1">
            <Tab href={links.home} label="Home" on={tab === 'home'} icon={<House size={25} strokeWidth={tab === 'home' ? 2.6 : 2} className={tab === 'home' ? 'fill-black' : ''} />} />
            <Tab href={links.search} label="Search" on={tab === 'search'} icon={<Search size={25} strokeWidth={tab === 'search' ? 3 : 2} />} />
            <Link href={links.reels} aria-label="Reels" className="flex flex-1 items-center justify-center">
              <span className="flex h-9 w-[50px] items-center justify-center rounded-xl bg-[var(--s-red)] text-white"><Clapperboard size={22} strokeWidth={2.3} /></span>
            </Link>
            <Tab href={links.saved} label="Saved" on={tab === 'saved'} badge={saved} icon={<Heart size={25} strokeWidth={tab === 'saved' ? 2.6 : 2} className={tab === 'saved' ? 'fill-black' : ''} />} />
            <Tab href={account} label={signedIn ? 'Me' : 'Log in'} on={tab === 'me'} icon={signedIn ? <UserAvatar user={user} size={25} /> : <UserRound size={25} />} />
          </div>
        </nav>
      )}
    </div>
  );
}

function Dot({ n }: { n: number }) {
  if (!n) return null;
  return <span aria-hidden className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[var(--s-red)] px-1 text-[11px] font-bold text-white ring-2 ring-white">{n > 99 ? '99+' : n}</span>;
}

function Tab({ href, label, icon, on = false, badge = 0 }: { href: string; label: string; icon: React.ReactNode; on?: boolean; badge?: number }) {
  return (
    <Link href={href} aria-current={on ? 'page' : undefined} className={cn('flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] leading-[14px]', on ? 'font-bold text-black' : 'font-medium text-[var(--s-faint)]')}>
      <span className="relative">{icon}{badge > 0 && <span className="absolute -right-2.5 -top-1"><Dot n={badge} /></span>}</span>{label}
    </Link>
  );
}
