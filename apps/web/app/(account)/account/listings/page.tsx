'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Eye, Film, MessageCircle, Plus, Signpost } from 'lucide-react';
import { landlordApi, type LandlordListing } from '../../../../lib/api/landlord';
import { useAuthStore } from '../../../../lib/stores/auth.store';
import { card, Nothing, PageTitle, Photo, Problem, smallPrimary, Tag, Waiting } from '../../../../components/account/pieces';
import { BecomeLandlord } from '../../../../components/landlord/BecomeLandlord';
import { cn } from '../../../../lib/utils';

const STATUS: Record<LandlordListing['status'], { label: string; tone: 'good' | 'wait' | 'off' }> = {
  AVAILABLE: { label: 'Live', tone: 'good' }, PARTIALLY_AVAILABLE: { label: 'Live', tone: 'good' },
  PENDING_PAYMENT: { label: 'Waiting for payment', tone: 'wait' }, FULLY_LET: { label: 'Let', tone: 'off' }, ARCHIVED: { label: 'Taken down', tone: 'off' },
};

/** A landlord's homes: what's live, what's waiting for its fee, and how each is doing. */
export default function LandlordListingsPage() {
  const role = useAuthStore((s) => s.user?.role);
  const landlord = role === 'LANDLORD';
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['landlord-listings'], queryFn: landlordApi.mine, enabled: landlord });
  if (!landlord) return <><PageTitle title="My listings" /><BecomeLandlord /></>;
  return (
    <div>
      <PageTitle title="My listings" note="Your homes for rent on e-resi." action={<Link href="/account/listings/new" className={smallPrimary}><Plus size={17} /> Add a home</Link>} />
      {isLoading ? <Waiting rows={3} /> : isError ? <Problem onRetry={() => void refetch()} /> : !data?.length ? (
        <Nothing icon={Signpost} title="List your first home" body="Add your unit or house with a few photos. Tenants reach you straight from your listing.">
          <Link href="/account/listings/new" className={smallPrimary}><Plus size={17} /> Add a home</Link>
        </Nothing>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {data.map((l) => (
            <li key={l.id}>
              <Link href={`/account/listings/${l.id}`} className={cn(card, 'block overflow-hidden transition-shadow hover:shadow-md')}>
                <div className="relative aspect-[16/10]">
                  <Photo src={l.heroImageUrl} sizes="(max-width: 640px) 100vw, 400px" className="h-full w-full" />
                  <span className="absolute left-3 top-3"><Tag tone={STATUS[l.status].tone}>{STATUS[l.status].label}</Tag></span>
                </div>
                <div className="p-4">
                  <p className="truncate text-[16px] font-bold">{l.name}</p>
                  <p className="truncate text-[14px] text-[var(--s-muted)]">{[l.neighborhood, l.city].filter(Boolean).join(', ')}{l.priceFrom ? ` · KES ${l.priceFrom.toLocaleString()} a month` : ''}</p>
                  {l.status === 'PENDING_PAYMENT' && l.fee
                    ? <p className="mt-2.5 text-[14px] font-bold text-[#b06000]">Pay {l.fee.currency} {l.fee.amount.toLocaleString()} to go live ›</p>
                    : (
                      <p className="mt-2.5 flex gap-4 text-[13.5px] text-[var(--s-muted)]">
                        <span className="flex items-center gap-1"><Eye size={14} /> {l.stats.views}</span>
                        <span className="flex items-center gap-1"><MessageCircle size={14} /> {l.stats.enquiries}</span>
                        <span className="flex items-center gap-1"><Film size={14} /> {l.stats.reels}</span>
                      </p>
                    )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
