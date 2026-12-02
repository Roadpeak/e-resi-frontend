'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { Pagination } from '../../../../components/ui/Pagination';
import { managedListingsApi, type ManagedListing } from '../../../../lib/api/managed-listings';
import { cdnImage } from '../../../../lib/media/cdn';
import { cn } from '../../../../lib/utils';

/**
 * Developments and rentals the team lists for other people. Free while we
 * run them; once handed over, the developer manages and pays for them.
 */

const pill = (on: boolean) => cn(
  'rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
  on ? 'bg-[#202124] text-white' : 'bg-[#f1f3f4] text-[#3c4043] hover:bg-[#e8eaed]',
);

function stateOf(m: ManagedListing): [string, string] {
  if (m.status === 'TRANSFERRED') return ['Handed over', 'bg-[#e8f0fe] text-[#1967d2]'];
  if (m.live) return ['Live', 'bg-[#e6f4ea] text-[#188038]'];
  return m.listingStatus === 'ARCHIVED' ? ['Archived', 'bg-[#f1f3f4] text-[#5f6368]'] : ['Draft', 'bg-[#fef7e0] text-[#b06000]'];
}

function ownerLine(m: ManagedListing) {
  if (m.status === 'TRANSFERRED') return `Now with ${m.transferredTo?.companyName ?? 'a developer'}`;
  if (!m.email) return 'No email. Share their link by WhatsApp.';
  if (m.unsubscribedAt) return 'Asked to stop emails';
  if (m.openedAt) return 'Opened their link';
  return m.listedEmailAt ? 'Emailed, link not opened' : 'Not emailed yet';
}

function Listings() {
  const params = useSearchParams();
  const [type, setType] = useState(params.get('type') ?? '');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => {
    const t = setTimeout(() => { setQ(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['managed-listings', type, status, q, page],
    queryFn: () => managedListingsApi.list({ type, status, q, page, limit: 20 }),
    placeholderData: (prev) => prev,
  });
  const rows = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-normal text-[#202124]">Listings</h1>
          <p className="mt-1 max-w-2xl text-[15px] text-[#5f6368]">
            Developments and homes we list for developers and landlords. They are free while we run them. Once handed over, the owner manages them and the usual fees apply.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/listings/messages" className="rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8f9fa]">Messages</Link>
          <Link href="/admin/listings/rentals/new" className="rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8f9fa]">List a rental</Link>
          <Link href="/admin/listings/developments/new" className="rounded-full bg-[#1a73e8] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[#1765cc]">List a development</Link>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:max-w-xl">
        {[
          ['Run by us', data?.counts.managed], ['Opened their link', data?.counts.opened], ['Handed over', data?.counts.transferred],
        ].map(([label, value]) => (
          <div key={label as string} className="rounded-3xl border border-[#dadce0] bg-white p-4">
            <p className="text-[13px] text-[#5f6368]">{label}</p>
            <p className="mt-1 text-[24px] font-normal text-[#202124]">{value ?? '–'}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[['', 'All'], ['SALE', 'For sale'], ['RENT', 'For rent']].map(([v, l]) => (
          <button key={v} type="button" className={pill(type === v)} onClick={() => { setType(v); setPage(1); }}>{l}</button>
        ))}
        <span className="mx-1 h-5 w-px bg-[#dadce0]" />
        {[['MANAGED', 'Run by us'], ['TRANSFERRED', 'Handed over']].map(([v, l]) => (
          <button key={v} type="button" className={pill(status === v)} onClick={() => { setStatus(status === v ? '' : v); setPage(1); }}>{l}</button>
        ))}
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search property, owner or email" aria-label="Search listings"
          className="w-full rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] text-[#202124] outline-none placeholder:text-[#80868b] focus:border-[#1a73e8] sm:ml-auto sm:w-72" />
      </div>

      {isError ? (
        <p className="rounded-2xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">Listings could not be loaded. Refresh to try again.</p>
      ) : isLoading ? (
        <p className="py-16 text-center text-[14px] text-[#5f6368]">Loading listings…</p>
      ) : rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#dadce0] bg-white px-6 py-14 text-center">
          <p className="text-[16px] text-[#202124]">{q || type || status ? 'Nothing matches that' : 'No listings yet'}</p>
          <p className="mx-auto mt-1 max-w-md text-[14px] text-[#5f6368]">
            {q || type || status ? 'Try another filter or search.' : 'List a development for a developer, or one home for a landlord looking for a tenant.'}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#f1f3f4] overflow-hidden rounded-3xl border border-[#dadce0] bg-white">
          {rows.map((m) => {
            const [label, cls] = stateOf(m);
            return (
              <li key={m.id}>
                <Link href={`/admin/listings/${m.id}`} className="grid items-center gap-x-5 gap-y-2 p-4 transition-colors hover:bg-[#f8f9fa] md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
                  <span className="flex min-w-0 items-center gap-4">
                    <span className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f1f3f4]">
                      {m.heroImageUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={cdnImage(m.heroImageUrl, 160, 112)} alt="" className="h-full w-full object-cover" />
                        : <MaterialIcon name={m.type === 'SALE' ? 'apartment' : 'key'} size={20} className="text-[#80868b]" />}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-medium text-[#202124]">{m.name}</span>
                        <span className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-[12px] font-medium', cls)}>{label}</span>
                      </span>
                      <span className="block text-[13px] text-[#5f6368]">{m.type === 'SALE' ? 'For sale' : 'For rent'}</span>
                    </span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] text-[#202124]">{m.ownerName}</span>
                    <span className="block truncate text-[13px] text-[#5f6368]">{ownerLine(m)}</span>
                  </span>
                  <span className="flex gap-6 text-[13px] text-[#5f6368] md:text-right">
                    <span><span className="block text-[16px] text-[#202124]">{m.stats.total.views.toLocaleString()}</span>views</span>
                    <span><span className="block text-[16px] text-[#202124]">{m.stats.week.views.toLocaleString()}</span>this week</span>
                    <span><span className="block text-[16px] text-[#202124]">{(m.stats.total.enquiries + m.stats.total.viewings).toLocaleString()}</span>leads</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {(data?.meta.totalPages ?? 1) > 1 && <Pagination page={page} totalPages={data!.meta.totalPages} onChange={setPage} />}
    </div>
  );
}

export default function AdminListingsPage() {
  return <Suspense><Listings /></Suspense>;
}
