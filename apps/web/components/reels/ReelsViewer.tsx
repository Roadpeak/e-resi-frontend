'use client';

import { VerifiedBadge } from '../social/VerifiedBadge';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  ArrowLeft, ArrowUpRight, ChevronDown, ChevronUp, Heart, Loader2, MapPin, MessageCircle, Share2, Volume2, VolumeX, Clapperboard, Maximize2,
} from 'lucide-react';
import { compactCount, reelBackdrop, reelPoster, reelsApi, type FeedParams, type Reel } from '../../lib/api/reels';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn, formatPrice } from '../../lib/utils';
import { ReelComments } from './ReelComments';
import { ReelAdvisorPanel } from './ReelAdvisorPanel';
import { AdvisorOrb } from '../advisor/AdvisorOrb';
import { ReelFilters, type ReelFilterState } from './ReelFilters';
import { ReelPlayerBar } from './ReelPlayerBar';
import { ReelsSideMenu } from './ReelsSideMenu';
import { cdnImage } from '../../lib/media/cdn';

/**
 * The full-screen reels feed: one vertical video per screen, swipe or
 * scroll to the next, like Instagram Reels. The visible reel plays, the
 * rest pause; watch time is reported when a reel leaves the screen, which
 * is what the feed's recommender learns from.
 *
 * On a computer it becomes a page: a side menu, a wide stage with the video at
 * full height and the words beside it, playback controls, and comments in a
 * panel that stays open and follows the reel on screen.
 */
export function ReelsViewer({ params, filters, filtered, onFilters, hrefFor, backHref = '/' }: {
  params: Omit<FeedParams, 'offset' | 'limit'>;
  filters: ReelFilterState;
  /** An area or a price is set. */
  filtered: boolean;
  onFilters: (next: ReelFilterState) => void;
  hrefFor: (next: ReelFilterState) => string;
  backHref?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  // Sound on by default. Browsers only allow that after the visitor has
  // interacted with the site (tapping a reel to get here counts); on a cold
  // open we fall back to muted and show a tap-for-sound prompt.
  const [muted, setMuted] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [landscape, setLandscape] = useState<Record<string, boolean>>({});
  /** Width over height of each landscape reel, so it is drawn the right size before the video loads. */
  const [ratio, setRatio] = useState<Record<string, number>>({});
  const markShape = useCallback((id: string, w: number, h: number) => {
    if (!w || !h || w <= h * 1.05) return;
    setLandscape((l) => (l[id] ? l : { ...l, [id]: true }));
    setRatio((r) => (r[id] ? r : { ...r, [id]: w / h }));
  }, []);
  const [active, setActive] = useState(0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  /** The advisor for the reel on screen; only one panel is open at a time. */
  const [askOpen, setAskOpen] = useState(false);
  const desktop = useDesktop();
  /** The reel on screen, for the desktop player bar. */
  const [activeVideo, setActiveVideo] = useState<HTMLVideoElement | null>(null);
  const [toast, setToast] = useState('');
  const [overrides, setOverrides] = useState<Record<string, Partial<Reel>>>({});
  const videos = useRef<Map<number, HTMLVideoElement>>(new Map());
  const slides = useRef<Map<number, HTMLElement>>(new Map());
  /** Snap to a reel by index — the desktop arrows and keyboard use this. */
  const goTo = (idx: number) => slides.current.get(idx)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const activeRef = useRef(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') { e.preventDefault(); goTo(activeRef.current + 1); }
      if (e.key === 'Escape') { setCommentsOpen(false); setAskOpen(false); }
      // A focused button or link keeps its own space bar.
      if (e.key === ' ' && !t?.closest('button, a, [role="dialog"]')) {
        e.preventDefault();
        const v = videos.current.get(activeRef.current);
        if (v?.paused) void v.play().catch(() => undefined); else v?.pause();
      }
      if (e.key === 'm' && !e.metaKey && !e.ctrlKey) { setSoundBlocked(false); setMuted((m) => !m); }
      if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') { e.preventDefault(); goTo(activeRef.current - 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const startedAt = useRef<{ idx: number; at: number } | null>(null);
  // Adaptive streaming: Safari and iOS play the stream natively, everything
  // else goes through hls.js. Recent Chrome says it can play HLS itself but
  // fails on these streams, so only Apple's player is trusted. One instance
  // per nearby reel, destroyed as it scrolls away. If a stream fails, the
  // plain MP4 plays instead.
  type HlsLike = {
    loadSource(u: string): void; attachMedia(v: HTMLVideoElement): void; destroy(): void;
    on(event: string, cb: (event: string, data: { fatal?: boolean }) => void): void;
  };
  type HlsCtor = { new (cfg: Record<string, unknown>): HlsLike; isSupported(): boolean };
  const HlsRef = useRef<HlsCtor | null>(null);
  const hlsByIdx = useRef<Map<number, HlsLike>>(new Map());
  const [hlsReady, setHlsReady] = useState(false);
  useEffect(() => {
    let live = true;
    import('hls.js').then((m) => { if (live) { HlsRef.current = m.default as unknown as HlsCtor; setHlsReady(true); } }).catch(() => { if (live) setHlsReady(true); });
    const map = hlsByIdx.current;
    return () => { live = false; map.forEach((h) => h.destroy()); map.clear(); };
  }, []);

  /** Start the on-screen reel, with sound unless the browser refuses it. */
  const playActive = useCallback((v: HTMLVideoElement, start: number) => {
    if (Math.abs(v.currentTime - start) > 0.5) v.currentTime = start;
    v.muted = muted;
    v.play().catch((err: unknown) => {
      // Only an autoplay refusal means "no sound allowed"; a source still loading is not.
      if ((err as { name?: string })?.name !== 'NotAllowedError') return;
      v.muted = true;
      setMuted(true);
      setSoundBlocked(true);
      void v.play().catch(() => undefined);
    });
  }, [muted]);

  const feedKey = ['reels-feed', params];
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } = useInfiniteQuery({
    queryKey: feedKey,
    queryFn: ({ pageParam }) => reelsApi.feed({ ...params, offset: pageParam, limit: 8 }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
  const seen = new Set<string>();
  const reels = (data?.pages.flatMap((p) => p.items) ?? [])
    .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    .map((r) => ({ ...r, ...overrides[r.id] }));

  const flash = (m: string) => { setToast(m); window.setTimeout(() => setToast(''), 2200); };

  // Report watch time for the reel that just left the screen.
  const report = useCallback(() => {
    const s = startedAt.current;
    if (!s) return;
    const r = reels[s.idx];
    if (r) void reelsApi.view(r.id, Date.now() - s.at).catch(() => undefined);
    startedAt.current = null;
  }, [reels]);

  // Which slide is on screen.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && e.intersectionRatio >= 0.6) {
          const idx = Number((e.target as HTMLElement).dataset.idx);
          setActive(idx);
          activeRef.current = idx;
        }
      }
    }, { threshold: [0.6] });
    slides.current.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reels.length]);

  // Play the active one, pause the rest; start its watch clock.
  useEffect(() => {
    report();
    setActiveVideo(videos.current.get(active) ?? null);
    videos.current.forEach((v, idx) => {
      if (idx === active) {
        v.currentTime = reels[idx]?.trimStartSec ?? 0;
        playActive(v, reels[idx]?.trimStartSec ?? 0);
      } else v.pause();
    });
    if (reels[active]) startedAt.current = { idx: active, at: Date.now() };
    if (hasNextPage && !isFetchingNextPage && active >= reels.length - 3) void fetchNextPage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reels.length]);

  // Attach adaptive streams to the on-screen reel and the next one (so a
  // swipe starts instantly), and release the rest.
  useEffect(() => {
    if (!hlsReady) return;
    const Hls = HlsRef.current;
    videos.current.forEach((v, idx) => {
      const r = reels[idx];
      if (!r?.hlsUrl) return;
      const near = idx === active || idx === active + 1;
      const native = navigator.vendor.startsWith('Apple') && v.canPlayType('application/vnd.apple.mpegurl') !== '';
      const existing = hlsByIdx.current.get(idx);
      if (native) {
        if (near && !v.getAttribute('src')) { v.src = r.hlsUrl; if (idx === active) playActive(v, r.trimStartSec ?? 0); }
        return;
      }
      if (near && !existing && !v.getAttribute('src')?.endsWith('.mp4')) {
        if (Hls?.isSupported()) {
          const h = new Hls({ capLevelToPlayerSize: true, startLevel: -1, maxBufferLength: idx === active ? 30 : 8 });
          h.on('hlsError', (_e, data) => {
            if (!data.fatal || hlsByIdx.current.get(idx) !== h) return;
            h.destroy();
            hlsByIdx.current.delete(idx);
            v.src = r.videoUrl;
            if (idx === activeRef.current) playActive(v, r.trimStartSec ?? 0);
          });
          h.loadSource(r.hlsUrl);
          h.attachMedia(v);
          hlsByIdx.current.set(idx, h);
        } else if (!v.getAttribute('src')) {
          v.src = r.videoUrl; // no HLS support at all: the single MP4
        }
        if (idx === active) playActive(v, r.trimStartSec ?? 0);
      } else if (!near && existing && Math.abs(idx - active) > 2) {
        existing.destroy();
        hlsByIdx.current.delete(idx);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reels.length, hlsReady]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') report(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); report(); };
  }, [report]);

  useEffect(() => { videos.current.forEach((v) => { v.muted = muted; }); }, [muted]);

  // Read each nearby reel's shape from its still, so a landscape reel shows as
  // landscape straight away instead of cropped to fill a portrait screen.
  const probed = useRef<Set<string>>(new Set());
  useEffect(() => {
    reels.slice(Math.max(0, active - 1), active + 4).forEach((r) => {
      const src = reelPoster(r);
      if (!src || probed.current.has(r.id)) return;
      probed.current.add(r.id);
      const img = new Image();
      img.onload = () => markShape(r.id, img.naturalWidth, img.naturalHeight);
      img.src = src;
    });
  }, [reels, active, markShape]);

  // Leaving full screen hands the screen's rotation back to the phone.
  useEffect(() => {
    const off = () => { if (!document.fullscreenElement) (screen.orientation as ScreenOrientation & { unlock?: () => void })?.unlock?.(); };
    document.addEventListener('fullscreenchange', off);
    return () => document.removeEventListener('fullscreenchange', off);
  }, []);

  async function toggleLike(r: Reel) {
    if (!isAuthenticated) { flash('Sign in to like reels'); return; }
    const on = !r.likedByMe;
    setOverrides((o) => ({ ...o, [r.id]: { ...o[r.id], likedByMe: on, likeCount: r.likeCount + (on ? 1 : -1) } }));
    try {
      const res = await reelsApi.like(r.id, on);
      setOverrides((o) => ({ ...o, [r.id]: { ...o[r.id], likedByMe: res.liked, likeCount: res.likeCount } }));
    } catch {
      setOverrides((o) => ({ ...o, [r.id]: { ...o[r.id], likedByMe: r.likedByMe, likeCount: r.likeCount } }));
    }
  }

  async function share(r: Reel) {
    const url = `${window.location.origin}/reels?start=${r.id}`;
    try {
      if (navigator.share) { await navigator.share({ title: r.title ?? r.caption ?? 'Property reel on e-resi', url }); return; }
      await navigator.clipboard.writeText(url);
      flash('Link copied');
    } catch { /* dismissed */ }
  }

  const activeReel = reels[active];
  const onCommentCount = (d: number) => {
    if (activeReel) setOverrides((o) => ({ ...o, [activeReel.id]: { ...o[activeReel.id], commentCount: Math.max(0, activeReel.commentCount + d) } }));
  };
  const sideComments = desktop && commentsOpen && !!activeReel;
  const sideAsk = desktop && askOpen && !!activeReel;
  /** Jump the reel on screen to a moment the advisor found. */
  const seek = (sec: number) => {
    const v = videos.current.get(active);
    if (!v) return;
    v.currentTime = (activeReel?.trimStartSec ?? 0) + sec;
    void v.play().catch(() => undefined);
    if (!desktop) setAskOpen(false);
  };
  const feed = params.agentId || params.developerId ? 'other' as const : params.only ?? params.deal ?? 'all' as const;

  return (
    <div className="fixed inset-0 z-[70] bg-black font-google text-white lg:flex">
      <ReelsSideMenu feed={feed} tight={sideComments || sideAsk} />
      <div className="relative h-full w-full min-w-0 overflow-hidden lg:my-3 lg:mr-3 lg:h-[calc(100dvh-24px)] lg:w-auto lg:flex-1 lg:rounded-2xl lg:bg-[#161616]">
      {/* Top bar. The side menu and player controls replace it on a computer. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/65 to-transparent px-3 pb-8 pt-[max(env(safe-area-inset-top),12px)] sm:px-6 lg:hidden">
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => (history.length > 1 ? router.back() : router.push(backHref))} aria-label="Back"
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20">
          <ArrowLeft size={19} />
        </button>
        {/* The same three feeds as the side menu on a computer. Switching keeps the area, not the price. */}
        <nav aria-label="Reels feeds" className="pointer-events-auto flex items-center gap-1">
          {([[undefined, 'For you'], ['SALE', 'For sale'], ['RENT', 'To rent']] as const).map(([only, label]) => {
            const on = (filters.only ?? undefined) === only;
            return (
              <Link key={label} href={hrefFor({ only, areas: filters.areas })} replace aria-current={on ? 'page' : undefined}
                onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onFilters({ only, areas: filters.areas }); }}
                className={cn('relative flex h-10 items-center whitespace-nowrap px-1.5 text-[14px] font-semibold min-[360px]:px-2 min-[360px]:text-[15.5px] drop-shadow', on ? 'text-white after:absolute after:inset-x-3 after:bottom-1 after:h-[2.5px] after:rounded-full after:bg-white' : 'text-white/70')}>
                {label}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={() => { setSoundBlocked(false); setMuted((m) => !m); }} aria-label={muted ? 'Unmute' : 'Mute'}
          className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm hover:bg-white/20">
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
      </div>
        <ReelFilters value={filters} agentId={params.agentId} onChange={onFilters} className="pointer-events-auto mt-2.5 justify-center" />
      </div>
      <ReelFilters value={filters} agentId={params.agentId} onChange={onFilters} className="absolute left-5 top-5 z-20 hidden lg:flex" />

      {isLoading ? (
        <div className="flex h-full items-center justify-center"><Loader2 size={26} className="animate-spin text-white/60" /></div>
      ) : reels.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
          <Clapperboard size={34} className="text-white/40" />
          <p className="text-[17px] font-medium">
            {filtered ? 'No reels match' : params.only === 'SALE' ? 'No reels of homes for sale yet' : params.only === 'RENT' ? 'No reels of homes to rent yet' : 'No reels yet'}
          </p>
          <p className="max-w-xs text-[14px] text-white/60">{filtered ? 'Try another area or a wider price.' : 'Agents and developers are filming their homes. Check back soon.'}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2.5">
            {filtered && <button type="button" onClick={() => onFilters({ only: filters.only, areas: [] })} className="cursor-pointer rounded-full bg-white px-5 py-2.5 text-[14px] font-medium text-black">Clear filters</button>}
            {params.only && !filtered && <Link href="/reels" className="rounded-full bg-white px-5 py-2.5 text-[14px] font-medium text-black">Watch all reels</Link>}
            <Link href={backHref} className={cn('rounded-full px-5 py-2.5 text-[14px] font-medium', params.only || filtered ? 'bg-white/15 text-white' : 'bg-white text-black')}>
              {params.only === 'RENT' ? 'Browse rentals' : 'Browse properties'}
            </Link>
          </div>
        </div>
      ) : (
        // data-lenis-prevent: the site-wide smooth scroller swallows wheel and trackpad
        // events, so without it this feed could not be scrolled on a computer at all.
        <div data-lenis-prevent className="h-full snap-y snap-mandatory overflow-y-scroll overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {reels.map((r, idx) => (
            <section key={r.id} data-idx={idx} ref={(el) => { if (el) slides.current.set(idx, el); else slides.current.delete(idx); }}
              className="relative isolate flex h-[100dvh] w-full snap-start snap-always items-center justify-center overflow-hidden lg:h-full">
              {/* The stage takes its colour from the video, so the space beside it is not a black hole. */}
              {reelBackdrop(r) && Math.abs(idx - active) <= 1 && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={reelBackdrop(r) ?? undefined} alt="" aria-hidden className={cn('absolute inset-0 -z-10 h-full w-full object-cover opacity-30', landscape[r.id] ? 'max-sm:block max-sm:opacity-40 sm:hidden lg:block' : 'hidden lg:block')} />
              )}
              {/* Static on a computer, so the words and buttons below place themselves on the stage, not the video. */}
              <div className={cn('relative h-full w-full sm:h-[calc(100dvh-32px)] sm:w-auto sm:aspect-[9/16] sm:overflow-hidden sm:rounded-2xl lg:static lg:h-full lg:rounded-none',
                landscape[r.id] && 'lg:aspect-auto lg:w-full')}>
                <video
                  ref={(el) => { if (el) videos.current.set(idx, el); else videos.current.delete(idx); }}
                  // Streams are attached in an effect; plain MP4s load for nearby reels.
                  src={!r.hlsUrl && Math.abs(idx - active) <= 2 ? r.videoUrl : undefined}
                  poster={reelPoster(r) ?? undefined}
                  className={cn('h-full w-full bg-black', landscape[r.id] && 'lg:bg-transparent', landscape[r.id] ? 'object-contain' : 'object-cover',
                    // Phones: full width and a little above the middle, like TikTok, on the blurred stage.
                    landscape[r.id] && 'max-sm:absolute max-sm:inset-x-0 max-sm:top-1/2 max-sm:h-auto max-sm:-translate-y-[60%] max-sm:bg-transparent')}
                  style={landscape[r.id] && ratio[r.id] ? { aspectRatio: String(ratio[r.id]) } : undefined}
                  // Never more than 45 seconds: an untrimmed upload plays its chosen window, then loops it.
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    const start = r.trimStartSec ?? 0;
                    if (v.currentTime >= start + 45 || v.currentTime < start - 0.5) v.currentTime = start;
                  }}
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    if (r.trimStartSec) v.currentTime = r.trimStartSec;
                    markShape(r.id, v.videoWidth, v.videoHeight);
                  }}
                  playsInline loop preload={idx === active || idx === active + 1 ? 'auto' : 'metadata'}
                  onClick={(e) => { const v = e.currentTarget; if (v.paused) void v.play(); else v.pause(); }}
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                {landscape[r.id] && (
                  <button type="button" onClick={() => void fullScreen(videos.current.get(idx))}
                    style={{ top: `calc(50% + ${(40 / (ratio[r.id] ?? 16 / 9)).toFixed(2)}vw + 14px)` }}
                    className="absolute left-1/2 z-10 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-black/40 px-4 py-2 text-[14px] font-semibold text-white backdrop-blur-sm sm:hidden">
                    <Maximize2 size={16} /> Full screen
                  </button>
                )}

                {/* Right rail */}
                <div className="absolute bottom-28 right-3 flex flex-col items-center gap-5 sm:bottom-24 lg:bottom-[76px] lg:right-5 lg:gap-4">
                  <button type="button" onClick={() => { setCommentsOpen(false); setAskOpen((o) => !o); }} aria-label="Ask the advisor about this home" aria-expanded={askOpen} className="flex flex-col items-center gap-1">
                    <span className={cn('flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-sm transition-colors', askOpen ? 'bg-white/30' : 'bg-black/25')}><AdvisorOrb size={30} /></span>
                    <span className="text-[12.5px] font-medium">Ask</span>
                  </button>
                  <button type="button" onClick={() => toggleLike(r)} aria-pressed={r.likedByMe} aria-label="Like" className="flex flex-col items-center gap-1">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/25 backdrop-blur-sm">
                      <Heart size={24} className={cn(r.likedByMe ? 'fill-[#ff3040] text-[#ff3040]' : 'text-white')} />
                    </span>
                    <span className="text-[12.5px] font-medium">{compactCount(r.likeCount)}</span>
                  </button>
                  <button type="button" onClick={() => { setAskOpen(false); setCommentsOpen((o) => !o); }} aria-label="Comments" aria-expanded={commentsOpen} className="flex flex-col items-center gap-1">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/25 backdrop-blur-sm"><MessageCircle size={23} /></span>
                    <span className="text-[12.5px] font-medium">{compactCount(r.commentCount)}</span>
                  </button>
                  <button type="button" onClick={() => share(r)} aria-label="Share" className="flex flex-col items-center gap-1">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/25 backdrop-blur-sm"><Share2 size={21} /></span>
                    <span className="text-[12.5px] font-medium">Share</span>
                  </button>
                </div>

                {/* Bottom: who, what, where, and the way to the listing */}
                <div className="absolute inset-x-0 bottom-0 px-4 pb-[max(env(safe-area-inset-bottom),18px)] pr-20 lg:bottom-[68px] lg:right-auto lg:w-[340px] lg:pb-0 lg:pl-6 lg:pr-0">
                  {r.owner && (
                    <Link href={r.owner.href} className="mb-2 inline-flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-white text-[13px] font-medium text-black">
                        {r.owner.imageUrl
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={cdnImage(r.owner.imageUrl, 32)} alt="" className="h-full w-full object-cover" />
                          : r.owner.name.slice(0, 1)}
                      </span>
                      <span className="text-[14.5px] font-semibold">{r.owner.name}</span>{r.owner.verified && <VerifiedBadge size={15} />}
                    </Link>
                  )}
                  {r.title && <p className="mb-0.5 line-clamp-2 text-[15px] font-semibold leading-snug">{r.title}</p>}
                  {(r.caption || !!r.hashtags?.length) && (
                    <p className="line-clamp-3 whitespace-pre-line text-[14px] leading-snug text-white/95">
                      {r.caption}{r.caption && r.hashtags?.length ? ' ' : ''}
                      {r.hashtags?.map((h) => <span key={h} className="font-semibold">#{h} </span>)}
                    </p>
                  )}
                  {(r.neighborhood || r.city) && (
                    <p className="mt-1.5 flex items-center gap-1 text-[13px] text-white/80"><MapPin size={13} className="text-[#f9ab00]" /> {[r.neighborhood, r.city].filter(Boolean).join(', ')}</p>
                  )}
                  {r.link && (
                    <Link href={r.link.href}
                      className="mt-3 flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl bg-white/95 px-4 py-2.5 text-[#18181b] hover:bg-white">
                      <span className="min-w-0">
                        <span className="block text-[11.5px] font-medium uppercase tracking-wide text-[#5f6368]">{r.link.deal === 'RENT' ? 'For rent' : 'For sale'}</span>
                        <span className="block truncate text-[14.5px] font-semibold">{r.link.name}</span>
                        {!!r.link.priceFrom && (
                          <span className="block text-[13px] text-[#3c4043]">
                            {r.link.deal === 'RENT' ? '' : 'From '}{formatPrice(r.link.priceFrom, r.link.currency)}{r.link.deal === 'RENT' ? ' / month' : ''}
                          </span>
                        )}
                      </span>
                      <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#f9ab00] px-3 py-1.5 text-[13px] font-semibold">
                        View <ArrowUpRight size={14} />
                      </span>
                    </Link>
                  )}
                </div>
              </div>
            </section>
          ))}
          {isFetchingNextPage && <div className="flex h-24 items-center justify-center"><Loader2 size={20} className="animate-spin text-white/60" /></div>}
        </div>
      )}

      {/* Desktop: previous / next buttons beside the reel (keyboard arrows do the same). */}
      {reels.length > 1 && (
        <div className="absolute right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 md:flex lg:right-5 lg:top-[34%]">
          <button type="button" onClick={() => goTo(active - 1)} disabled={active === 0} aria-label="Previous reel"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-30">
            <ChevronUp size={22} />
          </button>
          <button type="button" onClick={() => goTo(active + 1)} disabled={active >= reels.length - 1} aria-label="Next reel"
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-30">
            <ChevronDown size={22} />
          </button>
        </div>
      )}

      {soundBlocked && muted && reels.length > 0 && (
        <button type="button" onClick={() => { setSoundBlocked(false); setMuted(false); const v = videos.current.get(active); if (v) { v.muted = false; void v.play(); } }}
          className="absolute left-1/2 top-32 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2 text-[13.5px] font-medium text-black shadow-lg">
          <VolumeX size={15} /> Tap for sound
        </button>
      )}

      {toast && (
        <div className="absolute left-1/2 top-32 z-30 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[13.5px] font-medium text-black shadow-lg">
          {toast === 'Sign in to like reels'
            ? <Link href={`/login?redirect=${encodeURIComponent(`${pathname}${typeof window !== 'undefined' ? window.location.search : ''}`)}`}>Sign in to like reels</Link>
            : toast}
        </div>
      )}

      {activeReel && (
        <ReelPlayerBar video={activeVideo} start={activeReel.trimStartSec ?? 0} muted={muted}
          onToggleMute={() => { setSoundBlocked(false); setMuted((m) => !m); }} />
      )}
      </div>

      {sideComments && (
        <ReelComments key={activeReel.id} reelId={activeReel.id} side onClose={() => setCommentsOpen(false)} onCountChange={onCommentCount} />
      )}
      {sideAsk && <ReelAdvisorPanel key={activeReel.id} reel={activeReel} side onClose={() => setAskOpen(false)} onSeek={seek} />}
      {!desktop && askOpen && activeReel && <ReelAdvisorPanel reel={activeReel} onClose={() => setAskOpen(false)} onSeek={seek} />}
      {!desktop && commentsOpen && activeReel && (
        <ReelComments reelId={activeReel.id} onClose={() => setCommentsOpen(false)} onCountChange={onCommentCount} />
      )}
    </div>
  );
}

/** Tailwind's `lg`: wide enough for the menu and a comments panel. */
function useDesktop() {
  const [is, setIs] = useState(false);
  useEffect(() => {
    const q = window.matchMedia('(min-width: 1024px)');
    const on = () => setIs(q.matches);
    on();
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return is;
}

/** Plays a landscape reel across the whole screen, turned sideways where the phone allows. */
async function fullScreen(v?: HTMLVideoElement) {
  if (!v) return;
  const ios = v as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
  try {
    if (v.requestFullscreen) {
      await v.requestFullscreen();
      await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> })?.lock?.('landscape').catch(() => undefined);
    } else ios.webkitEnterFullscreen?.();
  } catch {
    ios.webkitEnterFullscreen?.();
  }
  if (v.paused) void v.play().catch(() => undefined);
}
