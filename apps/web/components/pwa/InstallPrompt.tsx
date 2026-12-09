'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Share, SquarePlus, X } from 'lucide-react';
import { fetchAndroidRelease } from '../../lib/api/app-release';

/**
 * "Add e-resi to your home screen", asked politely: only on a phone, only on
 * e-resi's own browsing pages, only to someone who has come back (a second
 * visit, or a good look around), only after they've spent a moment on the
 * page, at most once a visit, and never again after two "Not now"s. Phones
 * that can install directly (Android) get an Add button; iPhones get the two
 * taps to do it from Safari's Share menu.
 *
 * It also adds the app manifest and service worker, on e-resi's own hosts
 * only, so an agent's site or a developer's domain is never installed as e-resi.
 */

const KEY = 'eresi-install';
const SESSION_GAP = 30 * 60_000;
const COOL_OFF = 21 * 86_400_000;
const WAIT_ON_PAGE = 20_000;
/** Places people browse. Never sign-in, portals, admin, checkout, or a development's own page. */
const BROWSE = new Set(['', 'properties', 'apartments', 'villas', 'commercial', 'rent', 'agents', 'developers', 'neighbourhoods', 'reels', 'advisor', 'map']);

interface State { visits: number; pages: number; last: number; shownSession: number; dismissed: number; dismissedAt: number; installed: boolean }
interface BeforeInstall extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const read = (): State => {
  try { return { visits: 0, pages: 0, last: 0, shownSession: 0, dismissed: 0, dismissedAt: 0, installed: false, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch { return { visits: 0, pages: 0, last: 0, shownSession: 0, dismissed: 0, dismissedAt: 0, installed: false }; }
};
const write = (s: State) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };

const ownHost = (h: string) => /^((www|app)\.)?e-resi\.com$/.test(h) || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h);
const standalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const phone = () => window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 1024;
/** Safari on an iPhone or iPad: the only iOS browser where adding to the home screen is simple to explain. */
const iosSafari = () => {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && /safari/i.test(ua) && !/crios|fxios|edgios|opios|fbav|fban|instagram|line|gsa|twitter|tiktok/i.test(ua);
};

function addHead() {
  const add = (tag: string, attrs: Record<string, string>) => {
    const sel = `${tag}[${Object.entries(attrs).slice(0, 1).map(([k, v]) => `${k}="${v}"`).join('')}]`;
    if (document.head.querySelector(sel)) return;
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
  };
  add('link', { rel: 'manifest', href: '/manifest.webmanifest' });
  add('link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'e-resi' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
}

export function InstallPrompt() {
  const path = usePathname() ?? '/';
  const [own, setOwn] = useState(false);
  const [show, setShow] = useState<null | 'android' | 'ios' | 'app'>(null);
  /** On Android, once a build is published, we offer the real app instead. */
  const appReady = useRef(false);
  const deferred = useRef<BeforeInstall | null>(null);
  const counted = useRef<string | null>(null);

  // Once: manifest, service worker, and the browser's install event.
  useEffect(() => {
    // The phone app is already installed, and has nothing to add to a home screen.
    if (!ownHost(window.location.host) || document.documentElement.classList.contains('in-app')) return;
    setOwn(true);
    addHead();
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined); }, { once: true });
      if (document.readyState === 'complete') void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
    const onPrompt = (e: Event) => { e.preventDefault(); deferred.current = e as BeforeInstall; };
    const onInstalled = () => { write({ ...read(), installed: true }); setShow(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    if (standalone()) write({ ...read(), installed: true });
    if (/android/i.test(navigator.userAgent)) void fetchAndroidRelease().then((r) => { appReady.current = !!r; });
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);

  // Each page: count it, then maybe ask after a while on the page.
  useEffect(() => {
    if (!own || counted.current === path) return;
    counted.current = path;
    const now = Date.now();
    const s = read();
    if (now - s.last > SESSION_GAP) s.visits += 1;
    s.pages += 1;
    s.last = now;
    write(s);

    const section = path.split('/')[1] ?? '';
    if (!BROWSE.has(section) || s.installed || standalone() || !phone()) return;
    if (s.dismissed >= 2 || now - s.dismissedAt < COOL_OFF) return;
    if (s.shownSession && now - s.shownSession < SESSION_GAP) return;
    if (s.visits < 2 && s.pages < 6) return;

    const t = setTimeout(() => {
      const kind = appReady.current ? 'app' : deferred.current ? 'android' : iosSafari() ? 'ios' : null;
      if (!kind || document.visibilityState !== 'visible') return;
      write({ ...read(), shownSession: Date.now() });
      setShow(kind);
    }, WAIT_ON_PAGE);
    return () => clearTimeout(t);
  }, [own, path]);

  const notNow = () => { const s = read(); write({ ...s, dismissed: s.dismissed + 1, dismissedAt: Date.now() }); setShow(null); };
  const add = async () => {
    const e = deferred.current;
    if (!e) { setShow(null); return; }
    deferred.current = null;
    await e.prompt();
    const { outcome } = await e.userChoice;
    if (outcome === 'accepted') write({ ...read(), installed: true });
    else { const s = read(); write({ ...s, dismissed: s.dismissed + 1, dismissedAt: Date.now() }); }
    setShow(null);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div role="dialog" aria-label="Add e-resi to your home screen"
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ duration: 0.22 }}
          className="fixed inset-x-3 bottom-[calc(78px+env(safe-area-inset-bottom))] z-[65] mx-auto max-w-[420px] rounded-[24px] bg-white p-4 shadow-[0_12px_40px_rgba(0,0,0,0.22)] ring-1 ring-black/5">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-[13px]" />
            <div className="min-w-0 flex-1">
              <p className="text-[16px] font-bold leading-6 text-black">{show === 'app' ? 'Get the e-resi app' : 'Add e-resi to your home screen'}</p>
              <p className="text-[14px] leading-5 text-[#55575d]">{show === 'app' ? 'Homes, reels and your saves, faster, in one tap.' : 'Open homes, saves and chats in one tap, full screen.'}</p>
            </div>
            <button type="button" onClick={notNow} aria-label="Close" className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#55575d] hover:bg-[#f1f1f2]"><X size={18} /></button>
          </div>
          {show === 'app' ? (
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={notNow} className="h-11 flex-1 cursor-pointer rounded-full bg-[#f1f1f2] text-[15px] font-bold text-black">Not now</button>
              <a href="/app" onClick={() => { write({ ...read(), dismissedAt: Date.now() }); setShow(null); }} className="flex h-11 flex-1 items-center justify-center rounded-full bg-[#fe2c55] text-[15px] font-bold text-white">Get the app</a>
            </div>
          ) : show === 'android' ? (
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={notNow} className="h-11 flex-1 cursor-pointer rounded-full bg-[#f1f1f2] text-[15px] font-bold text-black">Not now</button>
              <button type="button" onClick={() => void add()} className="h-11 flex-1 cursor-pointer rounded-full bg-[#fe2c55] text-[15px] font-bold text-white">Add</button>
            </div>
          ) : (
            <div className="mt-3 rounded-2xl bg-[#f6f6f7] px-3.5 py-3 text-[14px] leading-6 text-black">
              <p className="flex items-center gap-1.5">1. Tap <Share size={17} className="text-[#0a84ff]" aria-label="Share" /> at the bottom of Safari</p>
              <p className="flex items-center gap-1.5">2. Choose <b>Add to Home Screen</b> <SquarePlus size={17} aria-hidden /></p>
              <button type="button" onClick={notNow} className="mt-2 h-10 w-full cursor-pointer rounded-full bg-black text-[15px] font-bold text-white">Got it</button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
