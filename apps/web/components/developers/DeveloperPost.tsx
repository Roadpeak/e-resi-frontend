'use client';

import Link from 'next/link';
import { BadgeCheck, Phone } from 'lucide-react';
import type { DeveloperCard } from '../../lib/api/developers';
import { avatarImage, cdnImage } from '../../lib/media/cdn';
import { waHref } from '../agents/PhoneGate';
import { PosterAvatar, WhatsAppGlyph } from '../social/actions';

const TINTS = ['#82e0e5', '#fbeb4f', '#ffc2cf', '#c9e8b4'];

/** A developer as someone to follow: what they are building, then who they are. */
export function DeveloperPost({ developer: d, index = 0 }: { developer: DeveloperCard; index?: number }) {
  const n = d._count.properties;
  return (
    <article aria-label={d.companyName} className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl border border-[var(--s-hair)] bg-white">
      <div aria-hidden className="flex h-[190px] gap-0.5 overflow-hidden lg:h-[210px]" style={d.photos.length ? undefined : { background: TINTS[index % TINTS.length] }}>
        {d.photos.map((src) => (
          <span key={src} className="relative min-w-0 flex-1 bg-[var(--s-fill)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cdnImage(src, d.photos.length === 1 ? 400 : 220, 210)} alt="" loading={index > 2 ? 'lazy' : undefined} className="h-full w-full object-cover" />
          </span>
        ))}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5">
        <span className="relative -mt-11 w-fit rounded-full border-4 border-white bg-white">
          <PosterAvatar name={d.companyName} imageUrl={avatarImage(d.logoUrl, 84)} size={84} />
        </span>
        <h2 className="mt-2 text-[19px] leading-6">
          {/* The whole card opens the page; the buttons sit above this. */}
          <Link href={`/developers/${d.id}`} className="flex items-center gap-1.5 after:absolute after:inset-0 after:rounded-3xl">
            <span className="truncate">{d.companyName}</span>{d.verified && <BadgeCheck size={19} className="shrink-0 fill-[#20a7f4] text-white" aria-label="Verified" />}
          </Link>
        </h2>
        <p className="mt-0.5 truncate text-[14.5px] text-[var(--s-muted)]">{['Developer', d.areas.slice(0, 2).join(', ') || d.location].filter(Boolean).join(' · ')}</p>
        <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[14.5px] text-[var(--s-muted)]">
          <span><b className="text-black">{n}</b> development{n === 1 ? '' : 's'}</span>
          {d.reels > 0 && <span><b className="text-black">{d.reels}</b> reel{d.reels === 1 ? '' : 's'}</span>}
          {d.completedProjects > 0 && <span><b className="text-black">{d.completedProjects}</b> finished</span>}
        </p>
        {d.description && <p className="mt-2.5 line-clamp-2 text-[14.5px] leading-[21px] text-[var(--s-text)]">{d.description}</p>}
        <div className="relative z-10 mt-auto flex gap-2 pt-4">
          <Link href={`/developers/${d.id}`} tabIndex={-1} aria-hidden className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-full bg-black text-[15.5px] font-bold text-white transition-opacity hover:opacity-80">See their homes</Link>
          <DeveloperContact developer={d} />
        </div>
      </div>
    </article>
  );
}

/** Call and WhatsApp, where the developer's number is shown. */
export function DeveloperContact({ developer: d }: { developer: { companyName: string; phone: string | null; whatsapp: string | null } }) {
  return (
    <>
      {d.phone && <a href={`tel:${d.phone.replace(/[^\d+]/g, '')}`} aria-label={`Call ${d.companyName}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--s-fill)] hover:bg-[var(--s-fill-hover)]"><Phone size={19} strokeWidth={2.2} /></a>}
      {d.whatsapp && <a href={waHref(d.whatsapp, 'Hi, I found you on e-resi.')} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${d.companyName}`} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white hover:bg-[#1ebe5b]"><WhatsAppGlyph size={23} /></a>}
    </>
  );
}
