'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, CalendarDays, ChevronRight, FileSignature, KeyRound, MessagesSquare, Settings, type LucideIcon } from 'lucide-react';
import { Badge, useAccountBadges } from '../../../components/account/AccountShell';
import { menuFor, ROLE_LABEL } from '../../../components/account/menu';
import { HomesRow, plain, primary, rentTile, saleTile } from '../../../components/account/pieces';
import { toSign, STEPS, stepOf } from '../../../components/account/purchase';
import { UserAvatar } from '../../../components/account/UserAvatar';
import { bySoonest, isComing, placeOf, whenOf } from '../../../components/account/viewings';
import { useSavedRentals } from '../../../components/rent/RentShell';
import { useSavedHomes } from '../../../components/sale/saved';
import { ownershipsApi } from '../../../lib/api/ownerships';
import { useMyBookings, useMyInquiries, useMyReservations, useProperties, useRentListings } from '../../../lib/api/queries';
import { useAuthStore } from '../../../lib/stores/auth.store';
import type { Property } from '../../../lib/types';
import { cn } from '../../../lib/utils';

/** Someone's own page: who they are, what is coming up, and the homes they like. */
export default function Profile() {
  const user = useAuthStore((s) => s.user);
  const badges = useAccountBadges();
  const { data: bookings } = useMyBookings({ limit: 50 });
  const { data: enquiries } = useMyInquiries({ limit: 50 });
  const { data: reservations } = useMyReservations({ limit: 50 });
  const { data: owned } = useQuery({ queryKey: ['my-ownerships'], queryFn: ownershipsApi.mine });
  const { data: sale } = useProperties({ limit: 100 });
  const { data: rent } = useRentListings({ limit: 100 });
  const { slugs } = useSavedHomes();
  const { ids } = useSavedRentals();
  if (!user) return null;

  const tenant = user.role === 'TENANT';
  const forSale = (sale?.items ?? []) as unknown as Property[];
  const toRent = rent?.items ?? [];
  const savedTiles = [...forSale.filter((p) => slugs.includes(p.slug)).map(saleTile), ...toRent.filter((l) => ids.includes(l.id)).map(rentTile)];
  if (tenant) savedTiles.sort((a, b) => Number(b.href.startsWith('/rent/')) - Number(a.href.startsWith('/rent/')));
  const fresh = tenant
    ? toRent.filter((l) => l.status !== 'fully_let' && !ids.includes(l.id)).map(rentTile)
    : forSale.filter((p) => p.status !== 'SOLD_OUT' && !slugs.includes(p.slug)).map(saleTile);

  const coming = (bookings?.items ?? []).filter(isComing).sort(bySoonest);
  const active = (reservations?.items ?? []).filter((r) => r.stage !== 'CANCELLED' && r.stage !== 'TITLE_TRANSFERRED');
  const unsigned = active.reduce((n, r) => n + toSign(r), 0);

  const stats = [
    { n: slugs.length + ids.length, label: 'Saved', href: '/account/saved' },
    { n: bookings?.total ?? 0, label: 'Viewings', href: '/account/viewings' },
    { n: enquiries?.total ?? 0, label: 'Enquiries', href: '/account/inquiries' },
    user.role === 'INVESTOR' || owned?.length ? { n: owned?.length ?? 0, label: 'Homes', href: '/account/units' } : { n: active.length, label: 'Reserved', href: '/account/reservations' },
  ];

  const next: CardProps[] = [];
  if (coming[0]) {
    const p = placeOf(coming[0]);
    next.push({ href: '/account/viewings', tint: 'bg-[#85e0e6]', icon: CalendarDays, kicker: coming[0].status === 'CONFIRMED' ? 'Your next viewing' : 'Viewing, not confirmed yet', title: whenOf(coming[0]).full, body: coming.length > 1 ? `${p.name}, and ${coming.length - 1} more` : p.name });
  }
  if (badges.messages) next.push({ href: '/account/messages', tint: 'bg-[#c9ecb4]', icon: MessagesSquare, kicker: 'Messages', title: badges.messages === 1 ? '1 new message' : `${badges.messages} new messages`, body: 'Tap to read and reply' });
  if (unsigned) next.push({ href: '/account/reservations', tint: 'bg-[#ffc2d1]', icon: FileSignature, kicker: 'Paperwork', title: unsigned === 1 ? '1 paper to sign' : `${unsigned} papers to sign`, body: 'Download it, sign it and send it back' });
  for (const r of active.slice(0, 1)) {
    const at = stepOf(r.stage);
    next.push({ href: '/account/reservations', tint: 'bg-[#fdec4f]', icon: KeyRound, kicker: r.rentUnit ? 'Reserved to rent' : `Step ${at + 1} of ${STEPS.length}`, title: r.rentUnit ? r.rentUnit.rentListing.name : STEPS[at]?.label ?? 'Reserved', body: `${r.unit.name}, ${r.unit.property.name}`, steps: r.rentUnit ? undefined : at });
  }

  return (
    <>
      <header className="flex flex-col items-center pt-3 text-center sm:flex-row sm:gap-8 sm:pt-0 sm:text-left">
        <Link href="/account/settings" aria-label="Change your photo" className="rounded-full border-[3px] border-[var(--s-red)] p-1"><UserAvatar user={user} size={112} /></Link>
        <div className="w-full min-w-0 flex-1">
          <h1 className="mt-3 flex items-center justify-center gap-2 text-[26px] font-extrabold leading-8 tracking-[-0.01em] sm:mt-0 sm:justify-start lg:text-[34px] lg:leading-10">
            <span className="min-w-0 [overflow-wrap:anywhere]">{user.firstName} {user.lastName}</span>
            {user.emailVerified && <BadgeCheck className="h-6 w-6 shrink-0 fill-[#20a7f4] text-white" aria-label="Email confirmed" />}
          </h1>
          <p className="mt-0.5 truncate text-[15.5px] text-[var(--s-muted)]">{[ROLE_LABEL[user.role], user.email].filter(Boolean).join(' · ')}</p>
          <ul className="mt-4 flex justify-center gap-2 sm:-ml-3 sm:justify-start sm:gap-3">
            {stats.map((s) => (
              <li key={s.label}><Link href={s.href} className="block rounded-xl px-3 py-1 text-center hover:bg-[var(--s-fill)]"><b className="block text-[21px] leading-7 tabular-nums">{s.n}</b><span className="text-[14px] text-[var(--s-muted)]">{s.label}</span></Link></li>
            ))}
          </ul>
        </div>
        <Link href="/account/settings" className={cn(plain, 'mt-4 w-full max-w-[360px] sm:w-auto sm:self-start')}><Settings size={18} aria-hidden /> Edit profile</Link>
      </header>

      <section className="mt-8 lg:mt-10">
        <h2 className="mb-4 text-[21px] leading-7 lg:text-[24px]">Coming up</h2>
        {next.length ? (
          <div className={cn('grid gap-3 sm:grid-cols-2 lg:gap-4', next.length === 3 ? 'xl:grid-cols-3' : next.length > 3 && 'xl:grid-cols-4')}>{next.map((c) => <NextCard key={c.kicker + c.title} {...c} />)}</div>
        ) : (
          <div className="rounded-3xl bg-[var(--s-fill)] p-6 sm:p-8">
            <p className="text-[21px] font-bold leading-7">{tenant ? 'Find your next home' : user.role === 'INVESTOR' ? 'Find your next investment' : 'Find a home to call yours'}</p>
            <p className="mt-1 max-w-[46ch] text-[15.5px] text-[var(--s-muted)]">Viewings, replies and paperwork show up here once you get started.</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Link href={tenant ? '/rent' : '/properties'} className={primary}>{tenant ? 'Homes to rent' : 'Homes for sale'}</Link>
              <Link href={tenant ? '/reels?deal=RENT' : '/reels'} className="inline-flex h-12 items-center rounded-full bg-white px-6 text-[15.5px] font-bold hover:bg-[var(--s-fill-hover)]">Watch reels</Link>
            </div>
          </div>
        )}
      </section>

      {/* Phones have no side menu, so the pages are listed here. */}
      <nav aria-label="My account" className="mt-8 lg:hidden">
        <ul className="grid grid-cols-1 sm:grid-cols-2 sm:gap-x-6">
          {menuFor(user.role).filter((m) => m.key !== 'profile').map((m) => (
            <li key={m.key}>
              <Link href={m.href} className="flex h-[64px] items-center gap-3.5 border-b border-[var(--s-hair)] text-[16.5px] font-bold">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-black" style={{ background: m.tint }}><m.icon size={20} strokeWidth={2.2} aria-hidden /></span>
                <span className="min-w-0 flex-1 truncate">{m.label}</span><Badge n={badges[m.key] ?? 0} /><ChevronRight size={20} className="text-[var(--s-faint)]" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <HomesRow title="Homes you saved" more="/account/saved" tiles={savedTiles} />
      <HomesRow title={tenant ? 'More homes to rent' : 'More homes for sale'} more={tenant ? '/rent' : '/properties'} tiles={fresh} />
    </>
  );
}

interface CardProps { href: string; tint: string; icon: LucideIcon; kicker: string; title: string; body: string; /** How many steps are behind, for a purchase. */ steps?: number }

function NextCard({ href, tint, icon: Icon, kicker, title, body, steps }: CardProps) {
  return (
    <Link href={href} className={cn('group flex min-h-[168px] flex-col rounded-3xl p-5 text-black transition-transform hover:-translate-y-0.5', tint)}>
      <span className="flex items-center justify-between text-[15px] font-bold">{kicker}<Icon size={24} strokeWidth={2.1} aria-hidden /></span>
      <span className="mt-auto block pt-6 text-[22px] font-extrabold leading-[27px] tracking-[-0.01em]">{title}</span>
      <span className="mt-1 block truncate text-[15px] font-medium">{body}</span>
      {steps !== undefined && <span aria-hidden className="mt-3 flex gap-1">{STEPS.map((s, i) => <span key={s.stage} className={cn('h-1.5 flex-1 rounded-full', i <= steps ? 'bg-black' : 'bg-black/15')} />)}</span>}
    </Link>
  );
}
