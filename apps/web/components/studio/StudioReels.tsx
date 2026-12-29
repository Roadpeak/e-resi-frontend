'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Clapperboard, Eye, EyeOff, Heart, Lock, MessageCircle, Play, Plus, Settings2, Volume2, VolumeX, X } from 'lucide-react';
import { compactCount, reelPoster, reelsApi, type Reel } from '../../lib/api/reels';
import { ReelComments } from '../reels/ReelComments';
import { StudioTabs, studioCard } from './studio';
import { dateLocale, tr } from '../../lib/i18n';
import { cn } from '../../lib/utils';

/**
 * The Reels half of the studio home, between Overview and Analytics: the
 * poster's own reels as a TikTok-style grid, each with its views, and a
 * full-screen player that scrolls through them from the one tapped.
 * `?open=<id>` opens the player on that reel (notifications link here).
 */
export function StudioReels({ side }: { side: 'agent' | 'developer' }) {
  const base = side === 'agent' ? '/agent' : '/dashboard';
  const params = useSearchParams();
  const router = useRouter();
  const { data: st } = useQuery({ queryKey: ['reels-state'], queryFn: reelsApi.state });
  const { data: reels = [], isLoading } = useQuery({ queryKey: ['reels-mine'], queryFn: reelsApi.mine, enabled: !!st?.unlocked });
  const [open, setOpen] = useState<string | null>(null);

  const wanted = params.get('open');
  useEffect(() => { if (wanted && reels.some((r) => r.id === wanted)) setOpen(wanted); }, [wanted, reels]);
  const close = () => { setOpen(null); if (wanted) router.replace(`${base}/reels/grid`, { scroll: false }); };

  const totals = reels.reduce((a, r) => ({ views: a.views + r.viewCount, likes: a.likes + r.likeCount, comments: a.comments + r.commentCount }), { views: 0, likes: 0, comments: 0 });

  return (
    <div className="studio-type">
      <h1 className="sr-only">{tr('Reels')}</h1>
      <StudioTabs base={base} />

      {st && !st.unlocked ? (
        <section className={cn(studioCard, 'mt-3 text-center')}>
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--s-fill)]"><Lock size={20} aria-hidden /></span>
          <h2 className="mt-3 text-[17px] font-bold">{tr('Post reels of your homes')}</h2>
          <p className="mx-auto mt-1 max-w-sm text-[14px] text-[var(--s-muted)]">{tr('Short vertical videos shown to buyers and tenants on e-resi, each linked to its listing.')}</p>
          <Link href={`${base}/reels`} className="mt-4 inline-flex h-10 items-center rounded-full bg-[var(--s-ink)] px-5 text-[14px] font-semibold text-[var(--s-card,#fff)]">{tr('Unlock reels')}</Link>
        </section>
      ) : (
        <>
          <div className="mt-4 flex items-center justify-around px-2 text-center">
            {[
              { n: reels.length, label: tr('Reels') },
              { n: totals.views, label: tr('Views') },
              { n: totals.likes, label: tr('Likes') },
              { n: totals.comments, label: tr('Comments') },
            ].map((x) => (
              <div key={x.label} className="min-w-0">
                <p className="text-[18px] font-bold tabular-nums leading-6">{compactCount(x.n)}</p>
                <p className="text-[13px] text-[var(--s-muted)]">{x.label}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-2 px-1 sm:px-0">
            <Link href={`${base}/reels?new=1`} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--s-red,#fe2c55)] text-[14.5px] font-semibold text-white sm:flex-none sm:px-6">
              <Plus size={17} aria-hidden /> {tr('Create reel')}
            </Link>
            <Link href={`${base}/reels`} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--s-fill)] text-[14.5px] font-semibold sm:flex-none sm:px-6">
              <Settings2 size={16} aria-hidden /> {tr('Manage')}
            </Link>
          </div>

          {isLoading ? (
            <div className="-mx-3 mt-4 grid grid-cols-3 gap-[2px] sm:mx-0">
              {Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse bg-[var(--s-fill)]" />)}
            </div>
          ) : reels.length === 0 ? (
            <div className="mt-10 text-center">
              <Clapperboard size={28} className="mx-auto text-[var(--s-faint)]" aria-hidden />
              <p className="mt-2 text-[15px] font-semibold">{tr('No reels yet')}</p>
              <p className="mt-1 text-[13.5px] text-[var(--s-muted)]">{tr('Your reels show here, with how many people watched each one.')}</p>
            </div>
          ) : (
            <ul className="-mx-3 mt-4 grid grid-cols-3 gap-[2px] sm:mx-0 sm:gap-1 lg:grid-cols-4 xl:grid-cols-5">
              {reels.map((r) => {
                const poster = reelPoster(r);
                return (
                  <li key={r.id}>
                    <button type="button" onClick={() => setOpen(r.id)} aria-label={r.title ?? r.caption ?? tr('Play reel')}
                      className="relative block aspect-[3/4] w-full cursor-pointer overflow-hidden bg-black sm:rounded-md">
                      {poster
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={poster} alt="" loading="lazy" className={cn('h-full w-full object-cover', r.status !== 'PUBLISHED' && 'opacity-50')} />
                        : <video src={`${r.videoUrl}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
                      <span aria-hidden className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/60 to-transparent" />
                      <span className="absolute bottom-1.5 left-2 flex items-center gap-1 text-[13px] font-semibold text-white">
                        <Play size={13} className="fill-current" aria-hidden /> {compactCount(r.viewCount)}
                      </span>
                      {r.status !== 'PUBLISHED' && (
                        <span className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded bg-black/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                          <EyeOff size={11} aria-hidden /> {r.status === 'HIDDEN' ? tr('Hidden') : tr('Removed')}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {open && <MyReelsPlayer reels={reels} start={open} base={base} onClose={close} />}
    </div>
  );
}

/**
 * Full screen, one reel per screen, scroll or swipe up for the next, like
 * TikTok. Shows the owner's own numbers on the side instead of a like button.
 */
function MyReelsPlayer({ reels, start, base, onClose }: { reels: Reel[]; start: string; base: string; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(start);
  const [muted, setMuted] = useState(true);
  const [comments, setComments] = useState<string | null>(null);
  const qc = useQueryClient();

  // Open on the reel that was tapped.
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-reel="${start}"]`);
    el?.scrollIntoView({ block: 'start' });
  }, [start]);

  // The reel filling most of the screen is the one playing.
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting && e.intersectionRatio > 0.6) setActive((e.target as HTMLElement).dataset.reel!);
    }, { root, threshold: [0.6] });
    root.querySelectorAll('[data-reel]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reels]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !comments) onClose(); };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', key); };
  }, [onClose, comments]);

  return (
    <div className="fixed inset-0 z-[80] bg-black text-white" role="dialog" aria-modal="true" aria-label={tr('Your reels')}>
      <div ref={box} className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none]">
        {reels.map((r) => (
          <section key={r.id} data-reel={r.id} className="relative flex h-[100dvh] snap-start snap-always items-center justify-center">
            <PlayerVideo reel={r} playing={active === r.id} muted={muted} />
            <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/75 to-transparent" />

            <div className="absolute bottom-0 right-2 z-10 flex flex-col items-center gap-5 pb-[max(env(safe-area-inset-bottom),28px)] sm:right-6">
              <Stat icon={<Eye size={26} aria-hidden />} n={r.viewCount} label={tr('views')} />
              <Stat icon={<Heart size={26} aria-hidden />} n={r.likeCount} label={tr('likes')} />
              <button type="button" onClick={() => setComments(r.id)} className="cursor-pointer">
                <Stat icon={<MessageCircle size={26} aria-hidden />} n={r.commentCount} label={tr('comments')} />
              </button>
            </div>

            {/* Stops short of the side numbers, and lets taps through, so a long caption never covers the comments button. */}
            <div className="pointer-events-none absolute bottom-0 left-0 right-20 pb-[max(env(safe-area-inset-bottom),22px)] pl-4 sm:right-24 sm:pl-6">
              <p className="text-[12.5px] text-white/70">
                {new Date(r.createdAt).toLocaleDateString(dateLocale('en-GB'), { day: 'numeric', month: 'short', year: 'numeric' })}
                {r.status !== 'PUBLISHED' && ` · ${r.status === 'HIDDEN' ? tr('Hidden') : tr('Removed by e-resi')}`}
              </p>
              {r.title && <p className="mt-1 line-clamp-2 text-[15.5px] font-semibold leading-snug">{r.title}</p>}
              {(r.caption || !!r.hashtags?.length) && (
                <p className="mt-0.5 line-clamp-3 text-[14px] leading-snug text-white/90">
                  {r.caption}{r.caption && r.hashtags?.length ? ' ' : ''}
                  {r.hashtags?.map((h) => <span key={h} className="font-semibold">#{h} </span>)}
                </p>
              )}
              {r.link && (
                <Link href={r.link.href} className="pointer-events-auto mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1.5 text-[13px] font-semibold backdrop-blur">
                  <span className="truncate">{r.link.name}</span><ArrowUpRight size={14} className="shrink-0" aria-hidden />
                </Link>
              )}
            </div>
          </section>
        ))}
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[max(env(safe-area-inset-top),12px)]">
        <button type="button" onClick={onClose} aria-label={tr('Close')} className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/35"><X size={22} /></button>
        <div className="pointer-events-auto flex items-center gap-2">
          <Link href={`${base}/reels`} className="flex h-10 items-center rounded-full bg-black/35 px-4 text-[13.5px] font-semibold">{tr('Manage')}</Link>
          <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? tr('Turn sound on') : tr('Turn sound off')}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/35">{muted ? <VolumeX size={19} /> : <Volume2 size={19} />}</button>
        </div>
      </div>

      {comments && (
        <ReelComments reelId={comments} onClose={() => { setComments(null); void qc.invalidateQueries({ queryKey: ['reels-mine'] }); }} />
      )}
    </div>
  );
}

function Stat({ icon, n, label }: { icon: React.ReactNode; n: number; label: string }) {
  return (
    <span className="flex flex-col items-center gap-1 drop-shadow">
      {icon}
      <span className="text-[13px] font-semibold tabular-nums">{compactCount(n)}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** One reel's video: plays only while on screen, loops inside its 45 seconds. */
function PlayerVideo({ reel: r, playing, muted }: { reel: Reel; playing: boolean; muted: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const from = r.trimStartSec ?? 0;
  const play = useCallback(() => { void ref.current?.play().catch(() => undefined); }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (playing) { if (v.currentTime < from) v.currentTime = from; play(); }
    else v.pause();
  }, [playing, from, play]);
  return (
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <video
      ref={ref}
      src={r.videoUrl}
      poster={reelPoster(r) ?? undefined}
      muted={muted}
      playsInline
      loop={!r.trimStartSec}
      preload={playing ? 'auto' : 'metadata'}
      onClick={(e) => { const v = e.currentTarget; if (v.paused) play(); else v.pause(); }}
      onTimeUpdate={(e) => { const v = e.currentTarget; if (r.trimStartSec != null && v.currentTime > from + 45) { v.currentTime = from; play(); } }}
      onEnded={(e) => { if (r.trimStartSec != null) { e.currentTarget.currentTime = from; play(); } }}
      className="h-full w-full object-contain"
    />
  );
}
