'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Inbox, MessageCircle, Phone } from 'lucide-react';
import { landlordApi } from '../../../../lib/api/landlord';
import { card, Nothing, PageTitle, Problem, Waiting } from '../../../../components/account/pieces';
import { cn } from '../../../../lib/utils';

/** Everyone who asked about a landlord's homes, or left their number to see theirs. */
export default function LandlordLeadsPage() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['landlord-leads'], queryFn: landlordApi.leads });
  return (
    <div>
      <PageTitle title="Leads" note="People who asked about your homes or opened your number. Call them back soon: whoever answers first usually gets the tenant." />
      {isLoading ? <Waiting rows={3} /> : isError ? <Problem onRetry={() => void refetch()} /> : !data?.length ? (
        <Nothing icon={Inbox} title="No leads yet" body="When a tenant opens your number or sends an enquiry, they appear here with their contacts." />
      ) : (
        <ul className="space-y-3">
          {data.map((q) => {
            const unlock = q.message?.startsWith('Asked to see your phone number');
            return (
              <li key={q.id} className={cn(card, 'p-4')}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold">{q.name}{q.userId && <span className="ml-2 rounded-full bg-[var(--s-fill)] px-2 py-0.5 text-[12px] font-semibold text-[var(--s-muted)]">e-resi member</span>}</p>
                    <p className="text-[13.5px] text-[var(--s-muted)]">{unlock ? 'Opened your number' : 'Sent an enquiry'} · {q.rentListing ? <Link href={`/rent/${q.rentListing.slug}`} className="underline">{q.rentListing.name}</Link> : 'your listing'} · {new Date(q.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
                  </div>
                  <div className="flex gap-2">
                    {q.phone && <a href={`tel:${q.phone.replace(/\s/g, '')}`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-black px-4 text-[14px] font-bold text-white"><Phone size={15} /> Call</a>}
                    {q.phone && <a href={`https://wa.me/${q.phone.replace(/[^\d]/g, '').replace(/^0/, '254')}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#25d366] px-4 text-[14px] font-bold text-white"><MessageCircle size={15} /> WhatsApp</a>}
                  </div>
                </div>
                {!unlock && q.message && <p className="mt-2.5 whitespace-pre-line rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[14.5px]">{q.message}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
