'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Globe, Play, SquarePlay, type LucideIcon } from 'lucide-react';
import { compactCount, reelPoster, type Reel } from '../../lib/api/reels';
import { avatarImage } from '../../lib/media/cdn';
import { cn } from '../../lib/utils';
import { FacebookIcon, InstagramIcon, LinkedinIcon, TwitterIcon } from '../directory/SocialIcons';
import { PosterAvatar } from './actions';

export interface ProfileTab { key: string; label: string; n?: number; icon: LucideIcon; content: React.ReactNode }
export interface ProfileStat { n: string; label: string; to?: string }

/**
 * A company's or person's page, the way a profile works on a social app: who
 * they are and how to reach them, then tabs of what they have posted. Every
 * tab is in the page from the start, so search engines read all of it.
 */
export function Profile({ name, image, verified, meta, stats, actions, bio, site, website, socials, reelsHref, tabs, wide = false }: {
  name: string; image?: string | null; verified: boolean; meta: string; stats: ProfileStat[]; actions: React.ReactNode;
  bio?: string | null; website?: string | null;
  /** Their own website that e-resi runs for them. Shown first. */
  site?: string | null; socials?: Partial<Record<string, string>> | null;
  /** Rings the picture and opens their reels. */
  reelsHref?: string;
  tabs: ProfileTab[];
  /** For tabs of full-size posts. */
  wide?: boolean;
}) {
  const [picked, setPicked] = useState<string>();
  const top = useRef<HTMLDivElement>(null);
  const tab = tabs.some((t) => t.key === picked) ? picked! : tabs[0].key;
  function pick(key: string) {
    setPicked(key);
    // Deep in a long list, start the next one from its top.
    const el = top.current;
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView();
  }
  const avatar = <PosterAvatar name={name} imageUrl={avatarImage(image, 150)} size={150} />;
  const ring = 'block w-fit shrink-0 rounded-full border-[3px] p-1 [&>span]:!h-[104px] [&>span]:!w-[104px] sm:[&>span]:!h-[150px] sm:[&>span]:!w-[150px]';

  return (
    <div className={cn('mx-auto', wide ? 'max-w-[1360px]' : 'max-w-[1160px]')}>
      <header className="flex flex-col items-center pb-5 pt-6 text-center sm:flex-row sm:items-start sm:gap-10 sm:pb-9 sm:pt-10 sm:text-left lg:pt-12">
        {reelsHref
          ? <Link href={reelsHref} aria-label={`Watch reels by ${name}`} className={cn(ring, 'border-[var(--s-red)]')}>{avatar}</Link>
          : <span className={cn(ring, 'border-[var(--s-hair)]')}>{avatar}</span>}

        <div className="w-full min-w-0 flex-1">
          <h1 className="mt-3 flex items-center justify-center gap-2 text-[25px] font-extrabold leading-8 tracking-[-0.01em] sm:mt-1 sm:justify-start sm:text-[34px] sm:leading-10">
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>{verified && <BadgeCheck className="h-6 w-6 shrink-0 fill-[#20a7f4] text-white sm:h-7 sm:w-7" aria-label="Verified" />}
          </h1>
          <p className="mt-0.5 text-[15.5px] text-[var(--s-muted)] sm:text-[16.5px]">{meta}</p>

          {stats.length > 0 && (
            <ul className="mt-4 flex justify-center gap-7 sm:justify-start sm:gap-8">
              {stats.slice(0, 4).map((s) => {
                const body = <><b className="block text-[20px] leading-6 tabular-nums sm:inline sm:text-[18px]">{s.n}</b> <span className="text-[14px] text-[var(--s-muted)] sm:text-[16px]">{s.label}</span></>;
                return <li key={s.label}>{s.to ? <button type="button" onClick={() => pick(s.to!)} className="cursor-pointer text-center hover:opacity-70">{body}</button> : body}</li>;
              })}
            </ul>
          )}

          <div className="mt-5 flex items-start justify-center gap-2 sm:justify-start">{actions}</div>
          {bio?.trim() && <Bio text={bio.trim()} />}
          <Links site={site} website={website} socials={socials} />
        </div>
      </header>

      <div ref={top} className="scroll-mt-14 lg:scroll-mt-[72px]" />
      <div role="tablist" aria-label={name} className="sticky top-[var(--bar-top,3.5rem)] z-30 transition-[top] duration-300 ease-out -mx-4 flex border-b border-[var(--s-hair)] bg-white px-1 sm:mx-0 sm:px-0 lg:top-[72px]"
        onKeyDown={(e) => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          const next = tabs[(tabs.findIndex((t) => t.key === tab) + step + tabs.length) % tabs.length].key;
          pick(next);
          document.getElementById(`tab-${next}`)?.focus();
        }}>
        {tabs.map((t) => (
          <button key={t.key} id={`tab-${t.key}`} type="button" role="tab" aria-selected={tab === t.key} aria-controls={`panel-${t.key}`} tabIndex={tab === t.key ? 0 : -1} onClick={() => pick(t.key)}
            className={cn('-mb-px flex h-[60px] min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-b-[3px] text-[12.5px] font-bold sm:h-14 sm:flex-row sm:gap-2 sm:text-[15.5px]',
              tab === t.key ? 'border-black text-black' : 'border-transparent text-[var(--s-faint)] hover:text-black')}>
            <t.icon size={20} strokeWidth={2.2} aria-hidden /><span className="whitespace-nowrap">{t.label}{t.n ? <span className="ml-1 font-medium tabular-nums">{t.n}</span> : null}</span>
          </button>
        ))}
      </div>

      <div className="min-h-[40vh] pt-5 sm:pt-7">
        {tabs.map((t) => <div key={t.key} role="tabpanel" id={`panel-${t.key}`} aria-labelledby={`tab-${t.key}`} hidden={tab !== t.key}>{t.content}</div>)}
      </div>
    </div>
  );
}

/** The main red button in a profile's row of actions. */
export const mainAction = 'flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--s-red)] px-3 text-[16px] font-bold text-white transition-colors hover:bg-[var(--s-red-hover)] disabled:opacity-50';
/** Tags on an About tab. */
export const tag = 'flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--s-fill)] px-4 text-[14.5px] font-semibold';

/** Three lines, then the rest on a tap. */
function Bio({ text }: { text: string }) {
  const el = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  useEffect(() => { if (el.current) setLong(el.current.scrollHeight > el.current.clientHeight + 2); }, [text]);
  return (
    <div className="mt-4 text-[15.5px] leading-[23px] text-[var(--s-text)]">
      <p ref={el} className={cn('whitespace-pre-line', !open && 'line-clamp-3')}>{text}</p>
      {long && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="cursor-pointer py-1 font-bold text-black">{open ? 'Less' : 'More'}</button>}
    </div>
  );
}

const NETWORKS = [
  { key: 'instagram', label: 'Instagram', host: 'instagram.com/', icon: InstagramIcon },
  { key: 'tiktok', label: 'TikTok', host: 'tiktok.com/@', icon: SquarePlay },
  { key: 'facebook', label: 'Facebook', host: 'facebook.com/', icon: FacebookIcon },
  { key: 'twitter', label: 'X', host: 'x.com/', icon: TwitterIcon },
  { key: 'linkedin', label: 'LinkedIn', host: 'linkedin.com/in/', icon: LinkedinIcon },
] as const;

/** Agents type a full address, one without https, or just their handle. Only web addresses become links. */
function webAddress(value: string | null | undefined, host?: string): URL | null {
  const v = value?.trim();
  if (!v) return null;
  const full = /^https?:\/\//i.test(v) ? v : host && !v.includes('/') && !/\.(com|co|ke|net|org)\b/i.test(v) ? `https://${host}${v.replace(/^@/, '')}` : `https://${v}`;
  try {
    const u = new URL(full);
    return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u : null;
  } catch { return null; }
}

function Links({ site, website, socials: given }: { site?: string | null; website?: string | null; socials?: Partial<Record<string, string>> | null }) {
  const host = (u: URL) => u.hostname.replace(/^www\./, '');
  const own = webAddress(site);
  const other = webAddress(website);
  // Some agents typed the same address in twice.
  const sites = [own, other && (!own || host(other) !== host(own)) ? other : null].filter((u): u is URL => !!u);
  const socials = NETWORKS.flatMap((n) => { const u = webAddress(given?.[n.key], n.host); return u ? [{ ...n, href: u.href }] : []; });
  if (!sites.length && socials.length === 0) return null;
  const item = 'flex min-h-9 items-center gap-1.5 text-[15px] font-bold hover:opacity-70';
  return (
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-5 sm:justify-start">
      {sites.map((u) => <a key={u.href} href={u.href} target="_blank" rel={u === own ? 'noopener' : 'nofollow noopener noreferrer'} className={item}><Globe size={17} className="shrink-0" aria-hidden /> <span className="[overflow-wrap:anywhere]">{host(u)}</span></a>)}
      {socials.map((s) => <a key={s.key} href={s.href} target="_blank" rel="nofollow noopener noreferrer" className={item}><s.icon size={17} /> {s.label}</a>)}
    </p>
  );
}

export function ReelGrid({ reels, total, query }: { reels: Reel[]; total: number; /** Keeps the viewer to these reels, e.g. agent=abc. */ query: string }) {
  return (
    <>
      <ul className="-mx-4 grid grid-cols-3 gap-0.5 sm:mx-0 sm:gap-3 lg:grid-cols-4">
        {reels.map((r) => {
          const poster = reelPoster(r);
          return (
            <li key={r.id}>
              <Link href={`/reels?start=${r.id}&${query}`} aria-label={`Watch: ${r.caption || r.link?.name || 'property reel'}`} className="group relative block aspect-[9/16] overflow-hidden bg-black sm:rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {poster && <img src={poster} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />}
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/60 to-transparent" />
                <span className="absolute bottom-2 left-2 flex items-center gap-1 text-[13.5px] font-bold text-white"><Play size={14} className="fill-white" aria-hidden /> {compactCount(r.viewCount)}<span className="sr-only"> views</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
      {total > reels.length && <Link href={`/reels?${query}`} className="mx-auto mt-6 flex h-12 w-fit items-center rounded-full bg-[var(--s-fill)] px-6 text-[15.5px] font-bold hover:bg-[var(--s-fill-hover)]">Watch all {total}</Link>}
    </>
  );
}

export function ProfileSkeleton() {
  return (
    <div aria-hidden className="mx-auto flex max-w-[980px] animate-pulse flex-col items-center pt-6 sm:flex-row sm:gap-10 sm:pt-12">
      <span className="h-[118px] w-[118px] shrink-0 rounded-full bg-[var(--s-fill)] sm:h-[164px] sm:w-[164px]" />
      <span className="mt-4 flex w-full flex-col items-center gap-3 sm:items-start"><span className="h-8 w-56 rounded bg-[var(--s-fill)]" /><span className="h-4 w-40 rounded bg-[var(--s-fill)]" /><span className="h-12 w-full max-w-[360px] rounded-full bg-[var(--s-fill)]" /></span>
    </div>
  );
}
