'use client';

import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { card, Nothing, PageTitle, Photo, plain, primary, Problem, smallPlain, smallPrimary, Tag, Waiting } from '../../../../components/account/pieces';
import type { Inquiry } from '../../../../lib/api/inquiries';
import { useMyInquiries } from '../../../../lib/api/queries';
import { cn } from '../../../../lib/utils';

const on = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export default function Enquiries() {
  const { data, isLoading, isError, refetch } = useMyInquiries({ limit: 50 });
  const all = data?.items ?? [];
  return (
    <>
      <PageTitle title="Enquiries" note="Questions you sent about a home, and the answers." />
      {isLoading ? <Waiting /> : isError ? <Problem onRetry={() => void refetch()} /> : !all.length ? (
        <Nothing icon={MessageCircle} title="No enquiries yet" body="Ask about a price, a payment plan or a viewing from any home. Answers land here.">
          <Link href="/properties" className={primary}>Homes for sale</Link><Link href="/rent" className={plain}>Homes to rent</Link>
        </Nothing>
      ) : <ul className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">{all.map((q) => <Enquiry key={q.id} q={q} />)}</ul>}
    </>
  );
}

function Enquiry({ q }: { q: Inquiry }) {
  const home = q.rentListing ? { ...q.rentListing, href: `/rent/${q.rentListing.slug}` } : q.property ? { ...q.property, href: `/${q.property.slug}` } : null;
  const replies = q.replies ?? [];
  return (
    <li className={cn(card, 'p-4 sm:p-5')}>
      <div className="flex items-center gap-3.5">
        <Photo src={home?.heroImageUrl} sizes="64px" className="h-16 w-16 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold">{home?.name ?? 'A home no longer listed'}</p>
          <p className="text-[14px] text-[var(--s-muted)]">Sent {on(q.createdAt)}</p>
        </div>
        {replies.length || q.status === 'REPLIED' ? <Tag tone="good">Answered</Tag> : q.status === 'CLOSED' ? <Tag tone="off">Closed</Tag> : <Tag tone="wait">Waiting</Tag>}
      </div>
      <div className="mt-4 space-y-2">
        <p className="ml-auto w-fit max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-black px-4 py-2.5 text-[15px] leading-[21px] text-white [overflow-wrap:anywhere]">{q.message}</p>
        {replies.map((r) => <p key={r.id} className="w-fit max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-bl-md bg-[var(--s-fill)] px-4 py-2.5 text-[15px] leading-[21px] [overflow-wrap:anywhere]">{r.message}</p>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {q.conversationId && <Link href={`/account/messages?c=${q.conversationId}`} className={smallPrimary}>Reply</Link>}
        {home && <Link href={home.href} className={smallPlain}>See the home</Link>}
      </div>
    </li>
  );
}
