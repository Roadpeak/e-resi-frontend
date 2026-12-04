'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { ChatButton } from '../../../../components/account/ChatButton';
import { Confirm } from '../../../../components/account/Confirm';
import { card, Nothing, PageTitle, Photo, primary, Problem, smallPlain, smallPrimary, Tag, Waiting } from '../../../../components/account/pieces';
import { STEPS, stepOf } from '../../../../components/account/purchase';
import { formatRent } from '../../../../components/rent/rent-filter';
import { ReservationDocuments } from '../../../../components/reservations/ReservationDocuments';
import { useCancelReservation, useMyReservations } from '../../../../lib/api/queries';
import type { Reservation } from '../../../../lib/api/reservations';
import { cn } from '../../../../lib/utils';

const on = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Reservations() {
  const { data, isLoading, isError, refetch } = useMyReservations({ limit: 50 });
  const all = (data?.items ?? []).filter((r) => r.stage !== 'CANCELLED');
  return (
    <>
      <PageTitle title="Reservations" note="Homes held for you, and what happens next." />
      {isLoading ? <Waiting /> : isError ? <Problem onRetry={() => void refetch()} /> : !all.length ? (
        <Nothing icon={KeyRound} title="Nothing reserved yet" body="When you reserve a home, its steps and paperwork live here until you have the keys."><Link href="/properties" className={primary}>Homes for sale</Link></Nothing>
      ) : <ul className="space-y-5">{all.map((r) => <Held key={r.id} r={r} />)}</ul>}
    </>
  );
}

function Held({ r }: { r: Reservation }) {
  const cancel = useCancelReservation();
  const [asking, setAsking] = useState(false);
  const rental = r.rentUnit;
  const home = rental ? { ...rental.rentListing, href: `/rent/${rental.rentListing.slug}` } : { ...r.unit.property, href: `/${r.unit.property.slug}` };
  const at = stepOf(r.stage);
  const next = rental ? null : STEPS[at + 1];
  const done = !rental && at === STEPS.length - 1;
  const ended = r.stage === 'RESERVED' && new Date(r.expiresAt) < new Date();
  const facts = [
    rental ? `${formatRent(rental.pricePerMonth, rental.currency)} a month` : formatRent(r.unit.price, r.unit.currency),
    r.unit.bedrooms ? `${r.unit.bedrooms} bed` : 'Studio', r.unit.sqm && `${Math.round(r.unit.sqm)} m²`, r.unit.floor != null && `Floor ${r.unit.floor}`,
  ].filter(Boolean);
  const about = rental ? { rentListingSlug: home.slug } : { propertySlug: home.slug };

  return (
    <li className={cn(card, 'overflow-hidden')}>
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:gap-6 sm:p-5">
        <Photo src={home.heroImageUrl} sizes="(max-width: 640px) 100vw, 240px" className="aspect-[16/9] w-full shrink-0 rounded-2xl sm:aspect-[4/3] sm:w-[240px]" />
        <div className="min-w-0 flex-1">
          <div className="mb-2">{done ? <Tag tone="good">Yours</Tag> : ended ? <Tag tone="off">Hold ended {on(r.expiresAt)}</Tag> : r.stage === 'RESERVED' ? <Tag tone="wait">Held until {on(r.expiresAt)}</Tag> : <Tag tone="good">On track</Tag>}</div>
          <Link href={home.href} className="text-[22px] font-extrabold leading-7 tracking-[-0.01em] hover:underline">{home.name}</Link>
          <p className="mt-0.5 text-[16px] font-semibold">{r.unit.name}</p>
          <p className="mt-1 text-[15px] text-[var(--s-muted)]">{facts.join(' · ')}</p>
          <p className="text-[15px] text-[var(--s-muted)]">Reserved {on(r.createdAt)}</p>
        </div>
      </div>

      <div className="border-t border-[var(--s-hair)] p-4 sm:p-5">
        {!rental && (
          <ol aria-label="Steps to buying this home" className="mb-5 grid gap-3 sm:grid-cols-5 sm:gap-2">
            {STEPS.map((s, i) => (
              <li key={s.stage} aria-current={i === at ? 'step' : undefined} className="flex items-center gap-3 sm:block">
                <span aria-hidden className={cn('hidden h-1.5 rounded-full sm:mb-2.5 sm:block', i <= at ? 'bg-black' : 'bg-[var(--s-hair)]')} />
                <span aria-hidden className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[13.5px] font-bold sm:hidden', i <= at ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-[var(--s-faint)]')}>{i <= at ? <Check size={16} strokeWidth={3} /> : i + 1}</span>
                <span className={cn('text-[14.5px] leading-[19px]', i <= at ? 'font-bold text-black' : 'text-[var(--s-faint)]')}>{s.label}{i <= at && <span className="sr-only"> (done)</span>}</span>
              </li>
            ))}
          </ol>
        )}
        {next && (
          <div className="rounded-2xl bg-[#fdec4f] p-4 text-black">
            <p className="text-[14px] font-bold">Next step</p>
            <p className="mb-3 text-[18px] font-extrabold leading-6">{next.next}</p>
            <div className="flex flex-wrap gap-2"><ChatButton about={about} label="Ask the seller" className={cn(smallPrimary, '!bg-black hover:!bg-[#2b2c31]')} /></div>
          </div>
        )}
        {r.documents && <ReservationDocuments reservationId={r.id} documents={r.documents} role="buyer" queryKey={['reservations', 'mine']} />}
        <div className="mt-5 flex flex-wrap gap-2">
          {!next && <ChatButton about={about} />}
          <Link href={home.href} className={smallPlain}>See the home</Link>
          {/* Once money has changed hands, calling it off is a conversation, not a button. */}
          {(rental || r.stage === 'RESERVED' || r.stage === 'AGREEMENT_SIGNED') && <button type="button" onClick={() => setAsking(true)} className={smallPlain}>Cancel</button>}
        </div>
      </div>
      {asking && <Confirm title="Cancel this reservation?" body={`${r.unit.name} at ${home.name} goes back on the market and someone else can take it.`} yes="Cancel reservation" busy={cancel.isPending} error={cancel.error?.message} onYes={() => cancel.mutate(r.id)} onNo={() => setAsking(false)} />}
    </li>
  );
}
