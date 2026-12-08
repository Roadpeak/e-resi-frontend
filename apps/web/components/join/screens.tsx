'use client';

import Image from 'next/image';
import { ArrowLeft, Box, CalendarDays, Camera, Check, Clapperboard, Globe, Heart, Link2, Lock, MessageCircle, Mic, Phone as Call, Play, Plus, Send, Video } from 'lucide-react';
import { cn } from '../../lib/utils';
import { WhatsAppGlyph } from '../social/actions';
import { Phone } from './kit';

/**
 * What e-resi looks like with the visitor's own name on it. Everything here is
 * an example: no real person's homes, messages or numbers.
 */

const PIC = { villa: '/images/prop4.jpg', house: '/images/prop3.jpg', dusk: '/images/prop1.jpg', wood: '/images/prop2.jpg', pool: '/images/prop5.jpg', tower: '/images/hero-mobile-tower.jpg' };

function Pic({ src, className }: { src: string; className?: string }) {
  return <span className={cn('relative block overflow-hidden bg-[#e9e9ea]', className)}><Image src={src} alt="" fill sizes="280px" className="object-cover" /></span>;
}
function Initial({ name, size = 40, className }: { name: string; size?: number; className?: string }) {
  return <span style={{ width: size, height: size, fontSize: size * 0.42 }} className={cn('flex shrink-0 items-center justify-center rounded-full bg-[#fe2c55] font-extrabold text-white', className)}>{name.trim().charAt(0).toUpperCase() || 'Y'}</span>;
}
const Bar = ({ children }: { children: React.ReactNode }) => <div className="flex shrink-0 items-center gap-2 border-b border-[#ebebec] px-3.5 pb-2.5 pt-9">{children}</div>;
const Them = ({ children }: { children: React.ReactNode }) => <span className="block w-fit max-w-[84%] rounded-[18px] rounded-bl-md bg-[#f2f2f2] px-3.5 py-2 text-[13px] leading-[18px]">{children}</span>;
const Me = ({ children }: { children: React.ReactNode }) => <span className="ml-auto block w-fit max-w-[84%] rounded-[18px] rounded-br-md bg-black px-3.5 py-2 text-[13px] leading-[18px] text-white">{children}</span>;
const Type = () => <div className="mt-auto flex items-center gap-2 px-3.5 pb-5 pt-2"><span className="flex h-9 flex-1 items-center rounded-full bg-[#f2f2f2] px-4 text-[12.5px] text-[#6f7076]">Message</span><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fe2c55] text-white"><Send size={16} /></span></div>;

/** An agent's page on e-resi. */
export function ProfileScreen({ name, address, team }: { name: string; address: string; team: boolean }) {
  return (
    <Phone label={`An example of ${name}'s page on e-resi, with their homes and a message button`} className="w-[292px]">
      <div className="flex flex-col items-center px-4 pt-11 text-center">
        <span className="rounded-full border-[3px] border-[#fe2c55] p-[3px]"><Initial name={name} size={76} /></span>
        <span className="mt-2.5 line-clamp-2 text-[19px] font-extrabold leading-[22px] [overflow-wrap:anywhere]">{name}</span>
        <span className="mt-0.5 text-[12.5px] text-[#5c5d63]">{team ? 'Property agency' : 'Property agent'} · Nairobi</span>
        <span className="mt-1.5 flex max-w-full items-center gap-1 text-[12.5px] font-bold"><Link2 size={13} className="shrink-0" /><span className="truncate">{address}.e-resi.com</span></span>
        <span className="mt-3 flex w-full gap-2 text-[13px] font-bold">
          <span className="flex h-9 flex-1 items-center justify-center rounded-full bg-[#fe2c55] text-white">Message</span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f2f2f2]"><Call size={16} /></span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f2f2f2]"><WhatsAppGlyph size={17} /></span>
        </span>
      </div>
      <div className="mt-3.5 flex border-b border-[#ebebec] text-center text-[12.5px] font-bold text-[#6f7076]">
        <span className="flex-1 border-b-2 border-black pb-2 text-black">Homes</span><span className="flex-1 pb-2">Reels</span><span className="flex-1 pb-2">Reviews</span>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-[3px] pt-[3px]">
        {[PIC.villa, PIC.house, PIC.pool, PIC.dusk].map((p) => <Pic key={p} src={p} className="h-full min-h-[90px]" />)}
      </div>
    </Phone>
  );
}

/** A website with its own address. */
export function SiteScreen({ name, address, tower = false, line, host }: { name: string; address: string; tower?: boolean; line: string; /** A whole address, when it isn't on e-resi.com. */ host?: string }) {
  const at = host ?? `${address}.e-resi.com`;
  return (
    <Phone label={`An example website for ${name} at ${at}`}>
      <div className="flex shrink-0 items-center px-3.5 pb-2.5 pt-9">
        <span className="flex h-8 w-full items-center justify-center gap-1.5 rounded-full bg-[#f2f2f2] px-3 text-[12px] font-medium"><Lock size={11} className="shrink-0" /><span className="truncate">{at}</span></span>
      </div>
      <span className="relative block flex-1">
        <Pic src={tower ? PIC.tower : PIC.villa} className="absolute inset-0" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-black/20" />
        <span className="absolute inset-x-5 bottom-5 text-white">
          <span className="line-clamp-3 block text-[27px] font-extrabold leading-[29px] tracking-[-0.02em] [overflow-wrap:anywhere]">{name}</span>
          <span className="mt-1.5 block text-[13px]">{line}</span>
          <span className="mt-3.5 flex gap-2 whitespace-nowrap text-[12.5px] font-bold"><span className="flex h-9 items-center rounded-full bg-white px-3.5 text-black">See the homes</span><span className="flex h-9 items-center rounded-full bg-white/25 px-3.5">Book a visit</span></span>
        </span>
      </span>
      {!tower && <span className="grid h-[92px] shrink-0 grid-cols-3 gap-[3px] pt-[3px]">{[PIC.house, PIC.pool, PIC.wood].map((p) => <Pic key={p} src={p} />)}</span>}
    </Phone>
  );
}

/** A link sent in a chat app, with its picture. */
export function ShareScreen({ title, from, address, tower = false, text, reply }: { title: string; from: string; address: string; tower?: boolean; text: string; reply: string }) {
  return (
    <Phone label={`An example of a home shared in a WhatsApp chat by ${from}`}>
      <Bar><ArrowLeft size={18} /><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#82e0e5] text-[13px] font-bold">W</span><span className="text-[14px] font-bold">Wanjiku</span><span className="ml-auto flex gap-3"><Video size={18} /><Call size={17} /></span></Bar>
      <div className="flex-1 space-y-2.5 bg-[#efe9e0] px-3 pt-4">
        <span className="ml-auto block w-[86%] overflow-hidden rounded-2xl rounded-tr-md bg-[#d8f8cc] p-1.5">
          <Pic src={tower ? PIC.tower : PIC.house} className="h-[128px] rounded-xl" />
          <span className="block px-1.5 pb-1 pt-2"><span className="line-clamp-2 block text-[13px] font-bold leading-4 [overflow-wrap:anywhere]">{title}</span><span className="block truncate text-[11px] text-[#4b5b46]">{address}.e-resi.com</span><span className="mt-1.5 block text-[13px] leading-[17px]">{text}</span></span>
        </span>
        <span className="block w-fit max-w-[84%] rounded-2xl rounded-tl-md bg-white px-3 py-2 text-[13px] leading-[17px]">{reply}</span>
      </div>
      <div className="flex items-center gap-2 bg-[#efe9e0] px-3 pb-5 pt-2"><span className="flex h-9 flex-1 items-center justify-between rounded-full bg-white px-3.5 text-[12.5px] text-[#6f7076]">Message <Camera size={16} /></span><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1fa855] text-white"><Mic size={16} /></span></div>
    </Phone>
  );
}

export function ReelScreen({ name }: { name: string }) {
  return (
    <Phone label={`An example property reel by ${name}`} dark>
      <Pic src={PIC.pool} className="absolute inset-0" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />
      <span className="absolute left-1/2 top-[45%] flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/35"><Play size={28} className="ml-1 fill-white" /></span>
      <span className="absolute bottom-[118px] right-3.5 flex flex-col items-center gap-5"><Initial name={name} size={42} className="ring-2 ring-white" /><Heart size={29} className="fill-[#fe2c55] text-[#fe2c55]" /><MessageCircle size={28} className="fill-white" /><Send size={26} /></span>
      <span className="absolute inset-x-4 bottom-6">
        <span className="line-clamp-1 block pr-14 text-[15px] font-bold [overflow-wrap:anywhere]">{name}</span>
        <span className="mt-0.5 block pr-14 text-[13px] leading-[17px]">Come and see the garden</span>
        <span className="mt-3 flex h-10 items-center justify-center rounded-full bg-white text-[13px] font-bold text-black">See this home</span>
      </span>
    </Phone>
  );
}

export function ChatScreen({ lines, from, about, tower = false }: { from: string; about: string; tower?: boolean; lines: [me: boolean, text: string][] }) {
  return (
    <Phone label={`An example chat with ${from}, who is asking about a home`}>
      <Bar><ArrowLeft size={18} /><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ffc2d1] text-[13px] font-bold">{from[0]}</span><span className="text-[14px] font-bold">{from}</span></Bar>
      <span className="mx-3 mt-3 flex items-center gap-2.5 rounded-2xl border border-[#ebebec] p-2"><Pic src={tower ? PIC.tower : PIC.wood} className="h-11 w-11 shrink-0 rounded-xl" /><span className="min-w-0"><span className="block truncate text-[12.5px] font-bold">{about}</span><span className="block text-[11.5px] text-[#5c5d63]">Asking about this home</span></span></span>
      <div className="space-y-2.5 px-3 pt-4">{lines.map(([me, t]) => (me ? <Me key={t}>{t}</Me> : <Them key={t}>{t}</Them>))}</div>
      <span className="mx-3 mt-4 flex items-center gap-2.5 rounded-2xl bg-[#fbeb4f] p-3 text-[12.5px] font-bold leading-4"><CalendarDays size={19} className="shrink-0" /> Visit booked, Saturday at 10:00</span>
      <Type />
    </Phone>
  );
}

export function TourScreen({ guide }: { guide: string }) {
  return (
    <Phone label="An example of walking a client through a home on a live call" dark>
      <Pic src={PIC.villa} className="absolute inset-0" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
      <span className="absolute left-4 top-11 flex items-center gap-1.5 rounded-full bg-[#fe2c55] px-3 py-1 text-[12px] font-bold"><Video size={14} /> Live tour</span>
      <span className="absolute right-3.5 top-11 w-[78px] overflow-hidden rounded-2xl ring-2 ring-white"><span className="flex h-[92px] items-center justify-center bg-[#82e0e5] text-[26px] font-extrabold text-black">W</span></span>
      {[['left-[26%] top-[46%]', 'Living room'], ['left-[48%] top-[62%]', 'Garden']].map(([at, t]) => <span key={t} className={cn('absolute flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-black', at)}><Box size={13} /> {t}</span>)}
      <span className="absolute inset-x-4 bottom-6"><span className="line-clamp-2 block text-[14px] font-bold leading-[18px] [overflow-wrap:anywhere]">{guide} is showing you around</span>
        <span className="mt-3 flex justify-center gap-3">{[Mic, Video, MessageCircle].map((I, i) => <span key={i} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/25"><I size={19} /></span>)}<span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#fe2c55]"><Call size={19} className="rotate-[135deg]" /></span></span></span>
    </Phone>
  );
}

export function DealScreen({ name }: { name: string }) {
  const rows = [['Home', '2 bedroom'], ['Price', 'KES 10M'], ['Your rate', '3%']];
  return (
    <Phone label={`An example sale record showing ${name}'s commission`}>
      <Bar><span className="text-[19px] font-extrabold">Your sales</span></Bar>
      <div className="px-3.5 pt-4">
        <div className="overflow-hidden rounded-3xl border border-[#ebebec]">
          <Pic src={PIC.tower} className="h-[118px]" />
          <div className="p-4">
            <span className="text-[12px] font-bold text-[#6f7076]">Example</span>
            {rows.map(([a, b]) => <span key={a} className="mt-1.5 flex justify-between text-[13.5px]"><span className="text-[#5c5d63]">{a}</span><b>{b}</b></span>)}
            <span className="mt-3 block border-t border-[#ebebec] pt-3 text-[13px] text-[#5c5d63]">Your commission</span>
            <span className="block text-[26px] font-extrabold leading-8 tracking-[-0.02em]">KES 300,000</span>
          </div>
        </div>
        <span className="mt-3 flex items-center gap-2 rounded-2xl bg-[#c9ecb4] p-3 text-[12.5px] font-bold leading-4"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black text-white"><Check size={14} strokeWidth={3} /></span> You and the developer see the same record</span>
      </div>
    </Phone>
  );
}

/** A development's homes, with what is still free. */
export function HomesScreen({ name }: { name: string }) {
  const rows: [string, string, string, string][] = [['A-101', '1 bedroom', 'Free', '#c9ecb4'], ['A-204', '2 bedroom', 'Reserved', '#fbeb4f'], ['A-305', '2 bedroom', 'Free', '#c9ecb4'], ['B-402', '3 bedroom', 'Sold', '#e9e9ea'], ['B-507', '3 bedroom', 'Free', '#c9ecb4'], ['B-801', 'Penthouse', 'Reserved', '#fbeb4f']];
  return (
    <Phone label={`An example list of the homes in ${name}, each marked free, reserved or sold`}>
      <Bar><span className="line-clamp-1 text-[18px] font-extrabold [overflow-wrap:anywhere]">{name}</span><span className="ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fe2c55] text-white"><Plus size={17} strokeWidth={3} /></span></Bar>
      <ul className="px-3.5">
        {rows.map(([n, t, s, c]) => <li key={n} className="flex items-center gap-3 border-b border-[#ebebec] py-3"><span className="flex-1"><span className="block text-[14px] font-bold">{n}</span><span className="block text-[12px] text-[#5c5d63]">{t}</span></span><span className="rounded-full px-3 py-1 text-[12px] font-bold" style={{ background: c }}>{s}</span></li>)}
      </ul>
    </Phone>
  );
}

/** Building progress, as posts. */
export function ProgressScreen({ name }: { name: string }) {
  return (
    <Phone label={`Example building updates from ${name}`}>
      <Bar><Initial name={name} size={32} /><span className="line-clamp-1 text-[14px] font-bold [overflow-wrap:anywhere]">{name}</span></Bar>
      {[[PIC.villa, 'The terrace is ready', 'Today'], [PIC.tower, 'The garden is planted', 'Last month']].map(([p, t, w]) => (
        <div key={t} className="px-3.5 pt-3.5"><Pic src={p} className="h-[178px] rounded-2xl" /><span className="mt-2 flex items-baseline justify-between"><b className="text-[14px]">{t}</b><span className="text-[12px] text-[#5c5d63]">{w}</span></span></div>
      ))}
    </Phone>
  );
}

/** Where visitors came from, without inventing numbers. */
export function VisitorsScreen({ name }: { name: string }) {
  const rows: [typeof Globe | typeof WhatsAppGlyph, string, number, string][] = [[WhatsAppGlyph, 'WhatsApp', 82, '#c9ecb4'], [Globe, 'Google', 58, '#82e0e5'], [Clapperboard, 'Reels', 44, '#ffc2d1'], [Link2, 'Your agents', 30, '#fbeb4f']];
  return (
    <Phone label={`An example of where people looking at ${name} came from`}>
      <Bar><span className="text-[18px] font-extrabold">Who is looking</span></Bar>
      <div className="px-4 pt-4"><span className="text-[12px] font-bold text-[#6f7076]">Example</span>
        {rows.map(([I, t, w, c]) => <span key={t} className="mt-3.5 block"><span className="flex items-center gap-2 text-[13.5px] font-bold"><I size={16} /> {t}</span><span className="mt-1.5 block h-3.5 rounded-full" style={{ width: `${w}%`, background: c }} /></span>)}
        <span className="mt-7 block text-[14px] font-bold">Looking from</span>
        <span className="mt-2.5 flex flex-wrap gap-2 text-[12.5px] font-bold">{['Nairobi', 'London', 'Dubai', 'Mombasa', 'Atlanta'].map((c) => <span key={c} className="rounded-full bg-[#f2f2f2] px-3 py-1.5">{c}</span>)}</span>
      </div>
    </Phone>
  );
}
