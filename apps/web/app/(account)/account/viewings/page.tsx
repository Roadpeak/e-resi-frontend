'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, MapPin, Video } from 'lucide-react';
import { ChatButton } from '../../../../components/account/ChatButton';
import { Confirm } from '../../../../components/account/Confirm';
import { card, Nothing, PageTitle, Photo, plain, primary, Problem, smallPlain, smallPrimary, Tag, Waiting } from '../../../../components/account/pieces';
import { bySoonest, isComing, placeOf, whenOf } from '../../../../components/account/viewings';
import { bookingsListApi, type Booking } from '../../../../lib/api/bookings-api';
import { useMyBookings } from '../../../../lib/api/queries';
import { cn } from '../../../../lib/utils';

export default function Viewings() {
  const { data, isLoading, isError, refetch } = useMyBookings({ limit: 50 });
  const all = data?.items ?? [];
  const coming = all.filter(isComing).sort(bySoonest);
  const past = all.filter((b) => !isComing(b)).sort((a, b) => bySoonest(b, a));

  return (
    <>
      <PageTitle title="Viewings" note="Homes you asked to see, in person or by video." />
      {isLoading ? <Waiting /> : isError ? <Problem onRetry={() => void refetch()} /> : !all.length ? (
        <Nothing icon={CalendarDays} title="No viewings yet" body="Open a home you like, tap Book, and pick a day and time.">
          <Link href="/properties" className={primary}>Homes for sale</Link><Link href="/rent" className={plain}>Homes to rent</Link>
        </Nothing>
      ) : (
        <>
          <section>
            <h2 className="mb-4 text-[20px]">Coming up</h2>
            {coming.length ? <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">{coming.map((b) => <Viewing key={b.id} b={b} />)}</ul> : <p className="rounded-3xl bg-[var(--s-fill)] p-6 text-[15.5px] text-[var(--s-muted)]">Nothing booked right now.</p>}
          </section>
          {past.length > 0 && <section className="mt-10"><h2 className="mb-4 text-[20px]">Earlier</h2><ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">{past.map((b) => <Viewing key={b.id} b={b} past />)}</ul></section>}
        </>
      )}
    </>
  );
}

function Viewing({ b, past = false }: { b: Booking; past?: boolean }) {
  const qc = useQueryClient();
  const [asking, setAsking] = useState(false);
  const cancel = useMutation({
    mutationFn: () => bookingsListApi.cancel(b.id),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['bookings'] }); setAsking(false); },
  });
  const p = placeOf(b);
  const when = whenOf(b);
  const virtual = b.type === 'VIRTUAL';
  const name = <span className="line-clamp-2 text-[18px] font-bold leading-[23px]">{p.name}</span>;

  return (
    <li className={cn(card, 'flex flex-col p-4 sm:p-5')}>
      <div className="flex gap-4">
        <span className={cn('flex h-[92px] w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl text-black', past ? 'bg-[#e9e9ea]' : b.status === 'CONFIRMED' ? 'bg-[#85e0e6]' : 'bg-[#fdec4f]')}>
          <span className="text-[13.5px] font-bold">{when.day}</span><span className="text-[30px] font-extrabold leading-8">{when.num}</span><span className="text-[13.5px] font-bold">{when.month}</span>
        </span>
        <div className="min-w-0 flex-1">
          <div className="mb-1.5">{b.status === 'CONFIRMED' && !past ? <Tag tone="good">Confirmed</Tag> : b.status === 'PENDING' && !past ? <Tag tone="wait">Waiting for a reply</Tag>
            : <Tag tone="off">{b.status === 'CANCELLED' ? 'Cancelled' : b.status === 'NO_SHOW' ? 'Missed' : b.status === 'PENDING' ? 'Not confirmed' : 'Done'}</Tag>}</div>
          {p.href ? <Link href={p.href} className="hover:underline">{name}</Link> : name}
          <p className="mt-1 text-[15px] font-semibold">{when.full}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[14.5px] text-[var(--s-muted)]">{virtual ? <Video size={16} aria-hidden /> : <MapPin size={16} aria-hidden />}{virtual ? 'Video call' : p.where ? `In person, ${p.where}` : 'In person'}</p>
        </div>
        <Photo src={p.image} sizes="120px" className="hidden h-[92px] w-[92px] shrink-0 rounded-2xl sm:block" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {!past && virtual && b.status === 'CONFIRMED' && b.meetingUrl && <a href={b.meetingUrl} target="_blank" rel="noopener noreferrer" className={smallPrimary}><Video size={17} aria-hidden /> Join the call</a>}
        {p.chat && !past && <ChatButton about={p.chat} />}
        {past && p.href && <Link href={p.href} className={smallPlain}>See the home</Link>}
        {!past && <button type="button" onClick={() => setAsking(true)} className={smallPlain}>Cancel</button>}
      </div>
      {asking && <Confirm title="Cancel this viewing?" body={`${p.name}, ${when.full}. We will let them know you are not coming.`} yes="Cancel viewing" busy={cancel.isPending} error={cancel.error?.message} onYes={() => cancel.mutate()} onNo={() => setAsking(false)} />}
    </li>
  );
}
