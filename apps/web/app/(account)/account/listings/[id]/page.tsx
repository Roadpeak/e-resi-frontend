'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Eye, Film, MessageCircle, Pencil, Trash2 } from 'lucide-react';
import { landlordApi } from '../../../../../lib/api/landlord';
import { ApiError } from '../../../../../lib/api/client';
import { card, PageTitle, Photo, Problem, smallPlain, smallPrimary, Waiting } from '../../../../../components/account/pieces';
import { ListingForm } from '../../../../../components/landlord/ListingForm';
import { LandlordPay } from '../../../../../components/landlord/LandlordPay';
import { cn } from '../../../../../lib/utils';

/** One of a landlord's homes: pay to go live, see how it's doing, edit, mark it let, or take it down. */
export default function LandlordListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const fresh = useSearchParams().get('new') === '1';
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [err, setErr] = useState('');
  const { data: l, isLoading, isError, refetch } = useQuery({ queryKey: ['landlord-listing', id], queryFn: () => landlordApi.one(id) });
  const refresh = () => { void refetch(); void qc.invalidateQueries({ queryKey: ['landlord-listings'] }); };
  const status = useMutation({
    mutationFn: (s: 'AVAILABLE' | 'FULLY_LET' | 'ARCHIVED') => landlordApi.update(id, { status: s }),
    onSuccess: refresh, onError: (e) => setErr(e instanceof ApiError ? e.message : 'That didn’t work.'),
  });
  const remove = useMutation({ mutationFn: () => landlordApi.remove(id), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['landlord-listings'] }); router.push('/account/listings'); } });

  if (isLoading) return <Waiting rows={3} />;
  if (isError || !l) return <Problem onRetry={() => void refetch()} />;
  const live = l.status === 'AVAILABLE' || l.status === 'PARTIALLY_AVAILABLE';
  if (editing) return (
    <div className="max-w-[760px]">
      <PageTitle title="Edit listing" action={<button type="button" onClick={() => setEditing(false)} className={smallPlain}>Cancel</button>} />
      <ListingForm initial={l} onSaved={() => { setEditing(false); refresh(); }} />
    </div>
  );
  return (
    <div className="max-w-[760px] space-y-5">
      <PageTitle title={l.name} note={[l.neighborhood, l.city].filter(Boolean).join(', ')} />
      {fresh && l.status !== 'PENDING_PAYMENT' && <p className="rounded-2xl bg-[#e9f8ef] px-4 py-3 text-[14.5px] font-semibold text-[#156c3a]">Your home is live on e-resi. Share its link, and post a reel to reach more tenants.</p>}
      {l.status === 'PENDING_PAYMENT' && l.fee && <LandlordPay listing={l} onChanged={refresh} />}

      <section className={cn(card, 'overflow-hidden')}>
        <div className="grid grid-cols-3 gap-1 sm:grid-cols-4">
          {l.images.slice(0, 4).map((src, i) => <div key={src} className={cn('aspect-square', i === 0 && 'col-span-2 row-span-2 sm:col-span-2')}><Photo src={src} sizes="300px" className="h-full w-full" /></div>)}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 p-4 text-[14px] text-[var(--s-muted)]">
          <span className="text-[17px] font-extrabold text-black">KES {l.priceFrom?.toLocaleString()} <span className="text-[14px] font-normal text-[var(--s-muted)]">a month</span></span>
          <span className="flex items-center gap-1"><Eye size={15} /> {l.stats.views} views</span>
          <span className="flex items-center gap-1"><MessageCircle size={15} /> {l.stats.enquiries} enquiries</span>
          <span className="flex items-center gap-1"><Film size={15} /> {l.stats.reels} reels</span>
        </div>
      </section>

      <div className="flex flex-wrap gap-2">
        {l.status !== 'PENDING_PAYMENT' && <Link href={`/rent/${l.slug}`} className={smallPrimary}>See it live <ArrowUpRight size={15} /></Link>}
        <button type="button" onClick={() => setEditing(true)} className={smallPlain}><Pencil size={15} /> Edit</button>
        {live && <Link href="/account/reels?new=1" className={smallPlain}><Film size={15} /> Post a reel</Link>}
        {live && <button type="button" onClick={() => status.mutate('FULLY_LET')} className={smallPlain}>Mark as let</button>}
        {(l.status === 'FULLY_LET' || l.status === 'ARCHIVED') && <button type="button" onClick={() => status.mutate('AVAILABLE')} className={smallPlain}>Back on the market</button>}
        {l.status !== 'ARCHIVED' && l.status !== 'PENDING_PAYMENT' && <button type="button" onClick={() => status.mutate('ARCHIVED')} className={smallPlain}>Take down</button>}
        {confirm
          ? <button type="button" onClick={() => remove.mutate()} className={cn(smallPlain, '!bg-[#fff1f3] !text-[#d81e45]')}><Trash2 size={15} /> Yes, delete it for good</button>
          : <button type="button" onClick={() => setConfirm(true)} className={cn(smallPlain, '!text-[#d81e45]')}><Trash2 size={15} /> Delete</button>}
      </div>
      {err && <p role="alert" className="text-[14px] font-semibold text-[#b3123a]">{err}</p>}
    </div>
  );
}
