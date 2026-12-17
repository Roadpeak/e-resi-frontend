'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { gsap } from 'gsap';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from '../advisor/AdvisorOrb';
import { useAuthStore } from '../../lib/stores/auth.store';
import { Logo } from '../brand/Logo';
import { homeLabelFor, homePathFor } from '../../lib/auth/role-home';
import { HERO_BLUE_EVENT } from '../../lib/hero-blue';

const links = [
  { href: '/', label: 'Properties' },
  { href: '/?status=off_plan', label: 'Off-Plan' },
  // The public directory, not /dashboard — that is the signed-in developer's
  // own workspace, so visitors clicking this were sent to a login wall.
  { href: '/developers', label: 'Developers' },
  { href: '/rent', label: 'Rent' },
  { href: '/agents', label: 'Agents' },
  { href: '/neighbourhoods', label: 'Neighbourhoods' },
  { href: '/advisor', label: 'Advisor' },
  { href: '/reels', label: 'Reels' },
  // Rendered as a small soft pill: the live 3D demo.
  { href: '/3d-demo', label: '360-3D Demo' },
];

/** Full-width buttons in the phone menu. */
const menuButton = 'flex min-h-12 items-center justify-center rounded-xl px-5 text-[16px] font-bold transition-colors';

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  // True while the homepage hero's blue step fills the screen: the bar goes clear so the blue runs to the top.
  const [overBlue, setOverBlue] = useState(false);
  useEffect(() => {
    const on = (e: Event) => setOverBlue(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener(HERO_BLUE_EVENT, on);
    return () => window.removeEventListener(HERO_BLUE_EVENT, on);
  }, []);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuthStore();

  async function handleLogout() {
    await logout();
    router.push('/');
  }

  // Scroll detection
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Initial GSAP entrance
  useEffect(() => {
    gsap.fromTo(navRef.current,
      { y: -20, opacity: 0 },
      { y: 0, opacity: 1, duration: 1, delay: 0.5, ease: 'power3.out', clearProps: 'all' }
    );
  }, []);

  // Mobile menu animation
  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    if (menuOpen) {
      gsap.fromTo(menu,
        { opacity: 0, y: -12 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out', display: 'flex' }
      );
    } else {
      gsap.to(menu, {
        opacity: 0, y: -8, duration: 0.25, ease: 'power2.in',
        onComplete: () => gsap.set(menu, { display: 'none' }),
      });
    }
  }, [menuOpen]);

  return (
    <>
      <nav
        ref={navRef}
        style={{ opacity: 0 }}
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-500',
          scrolled && !overBlue
            ? 'bg-ink/90 backdrop-blur-xl border-b border-white/[0.06]'
            : 'bg-transparent',
        )}
      >
        <div className="flex h-16 sm:h-18 items-center justify-between px-6 sm:px-10 xl:px-16">

          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <Logo markSize={30} onDark textClassName="text-chalk text-[1.35rem]" />
          </Link>

          {/* Desktop links */}
          <div className="hidden lg:flex items-center gap-5 min-[1440px]:gap-7">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'whitespace-nowrap text-xs tracking-[0.1em] uppercase transition-colors duration-300',
                  // Both are in the page below too, so they give way on narrower screens.
                  (l.href === '/3d-demo' || l.label === 'Off-Plan') && 'hidden min-[1400px]:block',
                  l.href === '/3d-demo'
                    ? 'rounded-full bg-white/[0.16] px-3.5 py-2 text-white hover:bg-white/30'
                    : pathname === l.href ? 'text-chalk' : 'text-chalk/80 hover:text-chalk',
                )}
              >
                {l.href === '/advisor' ? <span className="flex items-center gap-1.5"><AdvisorOrb size={20} />AI Advisor</span> : l.label}
              </Link>
            ))}
          </div>

          {/* Right actions */}
          <div className="hidden lg:flex items-center gap-5 whitespace-nowrap">
            {isAuthenticated && user ? (
              <>
                <Link
                  href={homePathFor(user.role)}
                  className="text-xs tracking-[0.15em] uppercase text-chalk/80 hover:text-chalk transition-colors duration-300"
                >
                  {user.firstName}
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-xs tracking-[0.15em] uppercase text-chalk/80 hover:text-chalk transition-colors duration-300 cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-xs tracking-[0.15em] uppercase text-chalk/80 hover:text-chalk transition-colors duration-300">
                  Sign In
                </Link>
                <Link
                  href="/list-development"
                  className="rounded-full bg-white px-5 py-2.5 text-[15px] font-semibold text-[#14120a] transition-colors duration-300 hover:bg-white/85"
                >
                  List property
                </Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="-mr-2 flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-1.5 lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <span className={cn('block w-6 h-px bg-chalk transition-all duration-300', menuOpen && 'rotate-45 translate-y-[5px]')} />
            <span className={cn('block w-4 h-px bg-chalk/50 transition-all duration-300', menuOpen && 'opacity-0')} />
            <span className={cn('block w-6 h-px bg-chalk transition-all duration-300', menuOpen && '-rotate-45 -translate-y-[5px]')} />
          </button>
        </div>
      </nav>

      {/* Mobile menu. Plus Jakarta Sans: the rounded, friendly look of social apps, without Instagram's own licensed face. */}
      <div
        ref={menuRef}
        className="fixed inset-x-0 top-16 z-40 hidden max-h-[calc(100dvh-4rem)] flex-col overflow-y-auto overscroll-contain border-b border-white/[0.08] bg-ink/95 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 font-[family-name:var(--font-jakarta)] backdrop-blur-xl lg:hidden"
      >
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={() => setMenuOpen(false)}
            aria-current={pathname === l.href ? 'page' : undefined}
            className="flex min-h-12 items-center text-[20px] font-semibold tracking-[-0.01em] text-white transition-colors active:text-white/60"
          >
            {l.label}
          </Link>
        ))}

        <div className="mt-4 flex flex-col gap-3 border-t border-white/[0.12] pt-5">
          {/* Same sign-in awareness as the desktop bar: the phone menu used to say "Sign In" to everyone. */}
          {isAuthenticated && user ? (
            <>
              <p className="text-[14px] font-medium text-white/65">Signed in as {user.firstName}</p>
              <Link href={homePathFor(user.role)} onClick={() => setMenuOpen(false)} className={cn(menuButton, 'bg-[#3457E0] text-white active:bg-[#2a48c4]')}>
                {homeLabelFor(user.role)}
              </Link>
              <button type="button" onClick={() => { setMenuOpen(false); void handleLogout(); }} className={cn(menuButton, 'cursor-pointer border border-white/45 text-white active:bg-white/10')}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/register" onClick={() => setMenuOpen(false)} className={cn(menuButton, 'bg-[#3457E0] text-white active:bg-[#2a48c4]')}>
                Sign up
              </Link>
              <Link href="/login" onClick={() => setMenuOpen(false)} className={cn(menuButton, 'bg-white text-[#14120a] active:bg-white/85')}>
                Log in
              </Link>
              <Link href="/list-development" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center justify-center text-[15px] font-semibold text-white/85 active:text-white/60">
                List your property
              </Link>
            </>
          )}
        </div>
      </div>
    </>
  );
}
