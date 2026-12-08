'use client';

import Image from 'next/image';
import { BadgeCheck, Bell, CalendarDays, Check, CircleDollarSign, Copy, Globe, Heart, Link2, Lock, MessageCircle, Palette, Play, Search, Send, Sparkles, Star, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { WhatsAppGlyph } from '../social/actions';
import { Phone } from './kit';

/**
 * The screens of the feature stories on the "join us" pages. Every name, home,
 * number and message is an example. Nothing here shows how e-resi is built.
 */

const PIC = { villa: '/images/prop4.jpg', house: '/images/prop3.jpg', dusk: '/images/prop1.jpg', wood: '/images/prop2.jpg', pool: '/images/prop5.jpg', tower: '/images/hero-mobile-tower.jpg' };

function Pic({ src, className }: { src: string; className?: string }) {
  return <span className={cn('relative block overflow-hidden bg-[#e9e9ea]', className)}><Image src={src} alt="" fill sizes="280px" className="object-cover" /></span>;
}
const Bar = ({ children }: { children: React.ReactNode }) => <div className="flex shrink-0 items-center gap-2 border-b border-[#ebebec] px-3.5 pb-2.5 pt-9">{children}</div>;
const Title = ({ children }: { children: React.ReactNode }) => <span className="text-[17px] font-extrabold">{children}</span>;
const Red = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#fe2c55] text-[13px] font-bold text-white', className)}>{children}</span>;
const Grey = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#f2f2f2] text-[13px] font-bold', className)}>{children}</span>;
const Tick = ({ className }: { className?: string }) => <BadgeCheck size={15} className={cn('shrink-0 fill-[#20d5ec] text-white', className)} aria-label="Verified" />;
const first = (n: string) => n.trim().split(/\s+/)[0] || 'You';

// ─── Reels ───────────────────────────────────────────────────────────────────

export function FilmScreen() {
  return (
    <Phone label="Filming a short video of a home on a phone" dark>
      <Pic src={PIC.villa} className="absolute inset-0" />
      <span className="absolute inset-0 bg-black/15" />
      <span className="absolute left-1/2 top-11 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-3 py-1 text-[12.5px] font-bold"><span className="h-2 w-2 animate-pulse rounded-full bg-[#fe2c55]" /> 0:32</span>
      <span className="absolute inset-x-0 bottom-7 flex flex-col items-center gap-3">
        <span className="rounded-full bg-black/45 px-3 py-1 text-[12px]">Up to 45 seconds</span>
        <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white"><span className="h-8 w-8 rounded-lg bg-[#fe2c55]" /></span>
      </span>
    </Phone>
  );
}

export function LinkHomeScreen() {
  const rows: [string, string, string, boolean][] = [[PIC.house, '4 bedroom house', 'Karen · For sale', true], [PIC.wood, '2 bedroom apartment', 'Kilimani · To rent', false], [PIC.tower, '3 bedroom penthouse', 'Westlands · For sale', false]];
  return (
    <Phone label="Choosing which home a reel shows">
      <Bar><Title>Which home is this?</Title></Bar>
      <ul className="space-y-2 px-3 pt-3">
        {rows.map(([p, t, s, on]) => (
          <li key={t} className={cn('flex items-center gap-3 rounded-2xl border-2 p-2', on ? 'border-black' : 'border-[#ebebec]')}>
            <Pic src={p} className="h-12 w-12 shrink-0 rounded-xl" />
            <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-bold">{t}</span><span className="block text-[11.5px] text-[#5c5d63]">{s}</span></span>
            <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full', on ? 'bg-black text-white' : 'border-2 border-[#d4d4d6]')}>{on && <Check size={14} strokeWidth={3} />}</span>
          </li>
        ))}
      </ul>
      <span className="mt-auto px-3.5 pb-6"><Red>Post reel</Red></span>
    </Phone>
  );
}

export function ReelPostedScreen({ name }: { name: string }) {
  return (
    <Phone label={`${name}'s reel in the feed, with a button to see the home`} dark>
      <Pic src={PIC.house} className="absolute inset-0" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />
      <span className="absolute left-1/2 top-[42%] flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/35"><Play size={24} className="ml-1 fill-white" /></span>
      <span className="absolute bottom-[122px] right-3.5 flex flex-col items-center gap-4 text-[11px] font-bold">
        <span className="flex flex-col items-center gap-0.5"><Heart size={27} className="fill-[#fe2c55] text-[#fe2c55]" />1.2K</span>
        <span className="flex flex-col items-center gap-0.5"><MessageCircle size={26} className="fill-white" />48</span>
        <span className="flex flex-col items-center gap-0.5"><Send size={24} />Share</span>
      </span>
      <span className="absolute inset-x-4 bottom-6">
        <span className="block truncate pr-12 text-[14.5px] font-bold">{name}</span>
        <span className="mt-0.5 block pr-12 text-[12.5px]">4 bedroom house in Karen 🌿</span>
        <span className="mt-3 flex h-10 items-center justify-between rounded-full bg-white pl-3 pr-1 text-[13px] font-bold text-black">
          <span className="flex items-center gap-2"><Pic src={PIC.house} className="h-7 w-7 rounded-full" /> See this home</span>
          <span className="rounded-full bg-[#fe2c55] px-3 py-1.5 text-white">KES 38M</span>
        </span>
      </span>
    </Phone>
  );
}

export function TapThroughScreen({ name, rent = false }: { name: string; rent?: boolean }) {
  return (
    <Phone label="The home's page, opened from the reel, with buttons to book a viewing or ask">
      <Pic src={PIC.house} className="h-[46%] shrink-0" />
      <div className="flex flex-1 flex-col px-4 pt-3">
        <span className="w-fit rounded-full bg-[#ffc2d1] px-2.5 py-0.5 text-[11px] font-bold">From {first(name)}’s reel</span>
        <span className="mt-1.5 text-[17px] font-extrabold leading-5">4 bedroom house</span>
        <span className="text-[12.5px] text-[#5c5d63]">Karen, Nairobi</span>
        <span className="mt-1.5 text-[20px] font-extrabold">{rent ? 'KES 250K a month' : 'KES 38M'}</span>
        <span className="mt-2 flex gap-1.5 text-[11.5px] font-bold">{['3D tour', 'Video', 'Garden'].map((c) => <span key={c} className="rounded-full bg-[#f2f2f2] px-2.5 py-1">{c}</span>)}</span>
        <span className="mt-auto grid grid-cols-2 gap-2 pb-6"><Grey><MessageCircle size={15} /> Ask</Grey><Red><CalendarDays size={15} /> {rent ? 'Book a viewing' : 'Book a visit'}</Red></span>
      </div>
    </Phone>
  );
}

export function ShareReelScreen({ name }: { name: string }) {
  const apps: [React.ReactNode, string, string][] = [[<WhatsAppGlyph key="w" size={22} />, 'WhatsApp', '#c9ecb4'], [<span key="i" className="text-[15px] font-extrabold">IG</span>, 'Instagram', '#ffc2d1'], [<span key="f" className="text-[17px] font-extrabold">f</span>, 'Facebook', '#cfe0ff'], [<Copy key="c" size={19} />, 'Copy link', '#f2f2f2']];
  return (
    <Phone label="Sharing a reel to chat apps and social media" dark>
      <Pic src={PIC.house} className="absolute inset-0" />
      <span className="absolute inset-0 bg-black/55" />
      <span className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white px-4 pb-7 pt-4 text-black">
        <span className="mx-auto block h-1 w-10 rounded-full bg-[#d4d4d6]" />
        <span className="mt-3 block text-center text-[14.5px] font-extrabold">Share this reel</span>
        <span className="mt-4 grid grid-cols-4 gap-2 text-center text-[10.5px] font-bold">
          {apps.map(([icon, label, bg]) => <span key={label} className="flex flex-col items-center gap-1.5"><span className="flex h-12 w-12 items-center justify-center rounded-full" style={{ background: bg }}>{icon}</span>{label}</span>)}
        </span>
        <span className="mt-4 flex items-center gap-2 rounded-2xl bg-[#f2f2f2] px-3 py-2.5 text-[12px]"><Link2 size={14} className="shrink-0" /><span className="truncate">Your name and link go with it, {first(name)}</span></span>
      </span>
    </Phone>
  );
}

export function LeadScreen({ name }: { name: string }) {
  const rows: [string, string, string, string][] = [['W', 'Wanjiku booked a visit', 'Saturday 10:00 · 4 bedroom house', '#c9ecb4'], ['B', 'Brian asked about the price', '4 bedroom house', '#ffc2d1'], ['K', 'Kevin saved the home', 'from a shared reel', '#82e0e5']];
  return (
    <Phone label={`New buyers reaching ${name} from a reel`}>
      <Bar><Bell size={18} /><Title>For you, {first(name)}</Title></Bar>
      <ul className="space-y-2.5 px-3 pt-3">
        {rows.map(([i, t, s, bg]) => (
          <li key={t} className="flex items-center gap-3 rounded-2xl border border-[#ebebec] p-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold" style={{ background: bg }}>{i}</span>
            <span className="min-w-0 flex-1"><span className="block text-[13px] font-bold leading-4">{t}</span><span className="block truncate text-[11.5px] text-[#5c5d63]">{s}</span></span>
          </li>
        ))}
      </ul>
      <span className="mx-3 mt-3 flex items-center gap-2 rounded-2xl bg-[#fbeb4f] p-3 text-[12.5px] font-bold"><Sparkles size={16} /> All from one reel</span>
    </Phone>
  );
}

// ─── Websites ────────────────────────────────────────────────────────────────

export function TemplatesScreen() {
  const looks: [string, string, boolean, boolean][] = [[PIC.villa, 'Classic', true, false], [PIC.tower, 'Bold', false, false], [PIC.pool, 'Calm', false, false], [PIC.dusk, 'Luxe', false, true]];
  return (
    <Phone label="Choosing a look for a website">
      <Bar><Title>Pick a look</Title></Bar>
      <div className="grid grid-cols-2 gap-2.5 px-3 pt-3">
        {looks.map(([p, n, on, premium]) => (
          <span key={n} className={cn('overflow-hidden rounded-2xl border-2', on ? 'border-black' : 'border-transparent')}>
            <span className="relative block"><Pic src={p} className="h-[118px]" />{premium && <span className="absolute left-1.5 top-1.5 rounded-full bg-black px-2 py-0.5 text-[10px] font-bold text-white">Premium</span>}{on && <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black text-white"><Check size={14} strokeWidth={3} /></span>}</span>
            <span className="block bg-[#f7f7f8] px-2.5 py-1.5 text-[12.5px] font-bold">{n}</span>
          </span>
        ))}
      </div>
      <span className="mt-auto px-3.5 pb-6"><Red>Use Classic</Red></span>
    </Phone>
  );
}

export function EditorScreen({ name }: { name: string }) {
  const colours = ['#fe2c55', '#111111', '#2f6bff', '#1f8a5b', '#c8962d'];
  return (
    <Phone label={`Changing the colour, words and photo of ${name}'s website`}>
      <Bar><Palette size={18} /><Title>Make it yours</Title></Bar>
      <span className="relative mx-3 mt-3 block h-[130px] overflow-hidden rounded-2xl">
        <Pic src={PIC.villa} className="absolute inset-0" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
        <span className="absolute inset-x-3 bottom-3 text-white"><span className="block truncate text-[16px] font-extrabold">{name}</span><span className="mt-1 inline-flex h-7 items-center rounded-full bg-[#2f6bff] px-3 text-[11px] font-bold">See the homes</span></span>
      </span>
      <div className="space-y-3 px-3.5 pt-3.5 text-[12.5px]">
        <span className="block"><span className="font-bold">Colour</span><span className="mt-1.5 flex gap-2">{colours.map((c, i) => <span key={c} className={cn('h-7 w-7 rounded-full', i === 2 && 'ring-2 ring-black ring-offset-2')} style={{ background: c }} />)}</span></span>
        <span className="block"><span className="font-bold">Your line</span><span className="mt-1.5 block rounded-xl bg-[#f2f2f2] px-3 py-2">Homes in Karen and Lavington</span></span>
        <span className="flex items-center justify-between"><span className="font-bold">Show my reels</span><span className="h-6 w-10 rounded-full bg-black p-0.5"><span className="ml-auto block h-5 w-5 rounded-full bg-white" /></span></span>
      </div>
    </Phone>
  );
}

export function AddressScreen({ address }: { address: string }) {
  return (
    <Phone label="Choosing a web address: a free e-resi one, or your own">
      <Bar><Globe size={18} /><Title>Your address</Title></Bar>
      <div className="space-y-2.5 px-3 pt-3.5">
        <span className="block rounded-2xl border-2 border-black p-3.5">
          <span className="flex items-center justify-between"><b className="text-[13.5px]">{address}.e-resi.com</b><span className="rounded-full bg-[#c9ecb4] px-2 py-0.5 text-[10.5px] font-bold">Free</span></span>
          <span className="mt-1 block text-[12px] text-[#5c5d63]">Ready the moment you join</span>
        </span>
        <span className="block rounded-2xl border-2 border-[#ebebec] p-3.5">
          <b className="block text-[13.5px]">{address}.co.ke</b>
          <span className="mt-1 block text-[12px] text-[#5c5d63]">Your very own address</span>
          <span className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11.5px] font-bold"><span className="rounded-full bg-[#f2f2f2] py-1.5 text-center">Get a new one</span><span className="rounded-full bg-[#f2f2f2] py-1.5 text-center">Use mine</span></span>
        </span>
      </div>
    </Phone>
  );
}

export function NewDomainScreen({ address }: { address: string }) {
  return (
    <Phone label={`Getting a new web address, ${address}.co.ke, through e-resi`}>
      <Bar><Title>Get a new address</Title></Bar>
      <div className="px-3.5 pt-3.5">
        <span className="flex h-11 items-center gap-2 rounded-full bg-[#f2f2f2] px-4 text-[13px]"><Search size={16} /> {address}</span>
        <ul className="mt-3 space-y-2 text-[13px]">
          {[['.co.ke', true], ['.com', true], ['.ke', false]].map(([end, free]) => (
            <li key={String(end)} className={cn('flex items-center justify-between rounded-2xl border p-3', free === true && end === '.co.ke' ? 'border-black' : 'border-[#ebebec]')}>
              <b>{address}{end}</b>{free ? <span className="flex items-center gap-1 text-[12px] font-bold text-[#1f8a5b]"><Check size={14} strokeWidth={3} /> Available</span> : <span className="text-[12px] text-[#6f7076]">Taken</span>}
            </li>
          ))}
        </ul>
        <span className="mt-4 flex items-center gap-2 rounded-2xl bg-[#c9ecb4] p-3 text-[12.5px] font-bold"><Sparkles size={16} className="shrink-0" /> We set everything up for you</span>
      </div>
      <span className="mt-auto px-3.5 pb-6"><Red>Get {address}.co.ke</Red></span>
    </Phone>
  );
}

export function OwnDomainScreen({ address }: { address: string }) {
  return (
    <Phone label={`Connecting a web address you already own, ${address}.com`}>
      <Bar><Title>Use one you own</Title></Bar>
      <div className="px-3.5 pt-3.5">
        <span className="flex h-11 items-center gap-2 rounded-full bg-[#f2f2f2] px-4 text-[13px] font-bold"><Globe size={16} /> {address}.com</span>
        <ul className="mt-4 space-y-3 text-[13px]">
          {['We show you what to change, step by step', 'Or our team does it with you', 'We check it and tell you when it’s live'].map((t) => (
            <li key={t} className="flex items-start gap-2.5"><span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black text-white"><Check size={12} strokeWidth={3} /></span>{t}</li>
          ))}
        </ul>
        <span className="mt-5 flex items-center gap-2 rounded-2xl bg-[#c9ecb4] p-3 text-[12.5px] font-bold"><Lock size={15} className="shrink-0" /> {address}.com is connected</span>
      </div>
    </Phone>
  );
}

// ─── Working together ────────────────────────────────────────────────────────

export function PoolScreen() {
  const rows: [string, string, string, string][] = [[PIC.tower, 'Riverside Gardens', 'Riverside · Off-plan', '3%'], [PIC.villa, 'The Palms', 'Lavington · Ready', '2.5%'], [PIC.pool, 'Azure Heights', 'Kilimani · Off-plan', '3%']];
  return (
    <Phone label="Developments open to agents, each showing its commission">
      <Bar><Title>Open to agents</Title></Bar>
      <ul className="space-y-2.5 px-3 pt-3">
        {rows.map(([p, t, s, c], i) => (
          <li key={t} className="flex items-center gap-3 rounded-2xl border border-[#ebebec] p-2">
            <Pic src={p} className="h-14 w-14 shrink-0 rounded-xl" />
            <span className="min-w-0 flex-1"><span className="flex items-center gap-1 truncate text-[13px] font-bold">{t} <Tick /></span><span className="block text-[11.5px] text-[#5c5d63]">{s}</span><span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#c9ecb4] px-2 py-0.5 text-[11px] font-bold"><CircleDollarSign size={12} /> {c} commission</span></span>
            {i === 0 && <span className="rounded-full bg-black px-2.5 py-1.5 text-[11px] font-bold text-white">Ask</span>}
          </li>
        ))}
      </ul>
    </Phone>
  );
}

export function PitchScreen({ name }: { name: string }) {
  return (
    <Phone label={`${name} asking a developer to let them sell a development`}>
      <Pic src={PIC.tower} className="h-[34%] shrink-0" />
      <div className="flex flex-1 flex-col px-4 pt-3">
        <span className="flex items-center gap-1 text-[16px] font-extrabold">Riverside Gardens <Tick /></span>
        <span className="text-[12px] text-[#5c5d63]">3% commission · paid on completion</span>
        <span className="mt-3 text-[12.5px] font-bold">Why you?</span>
        <span className="mt-1.5 block rounded-2xl bg-[#f2f2f2] p-3 text-[12.5px] leading-[17px]">I’ve sold 12 homes in Riverside this year, and I have buyers asking for 2 bedrooms right now.</span>
        <span className="mt-auto pb-6"><Red><Send size={15} /> Ask to sell it</Red></span>
      </div>
    </Phone>
  );
}

export function AcceptedScreen({ name, address }: { name: string; address: string }) {
  return (
    <Phone label={`The developer accepted ${name}; the development is now in their listings with their own link`}>
      <div className="flex flex-1 flex-col items-center px-5 pt-16 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#c9ecb4]"><Check size={32} strokeWidth={3} /></span>
        <span className="mt-4 text-[20px] font-extrabold leading-6">You’re in, {first(name)}!</span>
        <span className="mt-1.5 text-[13px] leading-[18px] text-[#5c5d63]">Riverside Gardens accepted you. It’s now in your listings.</span>
        <span className="mt-5 w-full rounded-2xl border border-[#ebebec] p-3 text-left">
          <span className="text-[11.5px] font-bold text-[#6f7076]">Your own link</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[12.5px] font-bold"><Link2 size={14} className="shrink-0" /><span className="truncate">{address}.e-resi.com/riverside-gardens</span></span>
        </span>
        <span className="mt-3 w-full rounded-2xl bg-[#fbeb4f] p-3 text-left text-[12.5px] font-bold leading-4">Buyers who come through your link are yours.</span>
      </div>
    </Phone>
  );
}

export function OpenToAgentsScreen({ name }: { name: string }) {
  return (
    <Phone label={`Opening ${name} to agents, with the commission stated`}>
      <Bar><Title>Agents</Title></Bar>
      <div className="space-y-3 px-3.5 pt-3.5 text-[13px]">
        <span className="flex items-center justify-between rounded-2xl border-2 border-black p-3.5"><span><b className="block">Open to agents</b><span className="text-[12px] text-[#5c5d63]">Verified agents can ask to sell {name}</span></span><span className="h-6 w-10 shrink-0 rounded-full bg-[#1f8a5b] p-0.5"><span className="ml-auto block h-5 w-5 rounded-full bg-white" /></span></span>
        <span className="flex items-center justify-between rounded-2xl bg-[#f2f2f2] p-3.5"><b>Commission</b><span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white font-bold">−</span><b className="text-[16px]">3%</b><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white font-bold">+</span></span></span>
        <span className="flex items-center justify-between rounded-2xl bg-[#f2f2f2] p-3.5"><b>How many agents</b><span className="font-bold">Up to 10</span></span>
        <span className="block rounded-2xl bg-[#f2f2f2] p-3.5"><b className="block">Your terms</b><span className="text-[12px] text-[#5c5d63]">Paid on completion of each sale</span></span>
      </div>
    </Phone>
  );
}

export function RequestsScreen() {
  const rows: [string, string, string, string, boolean][] = [['A', 'Amina Homes', '4.9 · 31 sales', '#ffc2d1', true], ['K', 'Kevin Mwangi', '4.8 · 12 sales', '#82e0e5', false], ['G', 'Grace Realty', '4.7 · 18 sales', '#fbeb4f', false]];
  return (
    <Phone label="Verified agents asking to sell a development, with accept buttons">
      <Bar><Title>Agents asking</Title><span className="ml-auto rounded-full bg-[#fe2c55] px-2 py-0.5 text-[11px] font-bold text-white">3 new</span></Bar>
      <ul className="space-y-2.5 px-3 pt-3">
        {rows.map(([i, n, s, bg, done]) => (
          <li key={n} className="rounded-2xl border border-[#ebebec] p-2.5">
            <span className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold" style={{ background: bg }}>{i}</span>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1 text-[13px] font-bold">{n} <Tick /></span><span className="flex items-center gap-1 text-[11.5px] text-[#5c5d63]"><Star size={11} className="fill-current" /> {s}</span></span>
            </span>
            {done
              ? <span className="mt-2 flex h-8 items-center justify-center gap-1 rounded-full bg-[#c9ecb4] text-[12px] font-bold"><Check size={14} strokeWidth={3} /> Working with you</span>
              : <span className="mt-2 grid grid-cols-2 gap-1.5 text-[12px] font-bold"><span className="flex h-8 items-center justify-center gap-1 rounded-full bg-[#f2f2f2]"><X size={13} /> Not now</span><span className="flex h-8 items-center justify-center rounded-full bg-black text-white">Accept</span></span>}
          </li>
        ))}
      </ul>
    </Phone>
  );
}

export function BroughtScreen({ name }: { name: string }) {
  const rows: [string, number, string][] = [['Amina Homes', 9, '#ffc2d1'], ['Your own team', 7, '#82e0e5'], ['Grace Realty', 4, '#fbeb4f'], ['Kevin Mwangi', 3, '#c9ecb4']];
  return (
    <Phone label={`An example of which agents brought buyers to ${name}`}>
      <Bar><Title>Who brought buyers</Title></Bar>
      <div className="px-4 pt-4">
        <span className="text-[12px] font-bold text-[#6f7076]">Example · this month</span>
        {rows.map(([n, v, c]) => (
          <span key={n} className="mt-3.5 block">
            <span className="flex justify-between text-[13px] font-bold"><span>{n}</span><span>{v} buyers</span></span>
            <span className="mt-1.5 block h-3.5 rounded-full" style={{ width: `${(v / 9) * 100}%`, background: c }} />
          </span>
        ))}
        <span className="mt-6 flex items-center gap-2 rounded-2xl bg-[#f2f2f2] p-3 text-[12.5px] font-bold"><Check size={15} strokeWidth={3} /> Every buyer is linked to who sent them</span>
      </div>
    </Phone>
  );
}

// ─── Buying ──────────────────────────────────────────────────────────────────

export function ReserveScreen() {
  const units: [string, string, boolean][] = [['A-101', 'Free', false], ['A-305', 'Yours', true], ['B-507', 'Free', false]];
  return (
    <Phone label="Reserving a chosen home">
      <Bar><Title>Riverside Gardens</Title></Bar>
      <div className="px-3.5 pt-3.5">
        <span className="text-[12.5px] font-bold">Pick your home</span>
        <ul className="mt-2 space-y-2">
          {units.map(([n, s, mine]) => <li key={n} className={cn('flex items-center justify-between rounded-2xl border-2 p-3 text-[13px]', mine ? 'border-black' : 'border-[#ebebec]')}><b>{n} · 2 bedroom</b><span className={cn('rounded-full px-2.5 py-0.5 text-[11.5px] font-bold', mine ? 'bg-black text-white' : 'bg-[#c9ecb4]')}>{s}</span></li>)}
        </ul>
        <span className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#c9ecb4] p-3 text-[12.5px] font-bold leading-4"><Check size={16} strokeWidth={3} className="shrink-0" /> Reserved for you. Your advocate checks the papers next.</span>
      </div>
      <span className="mt-auto px-3.5 pb-6"><Grey>Message the developer</Grey></span>
    </Phone>
  );
}
