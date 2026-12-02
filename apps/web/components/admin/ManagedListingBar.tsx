'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../lib/api/client';
import { managedListingsApi } from '../../lib/api/managed-listings';
import { tr } from '../../lib/i18n';

/** On a listing's manage page in the admin portal: whose it is, publish, and hand over. */
export function ManagedListingBar({ kind, slug }: { kind: 'property' | 'rental'; slug: string }) {
  const qc = useQueryClient();
  const [err, setErr] = useState('');
  const { data: m } = useQuery({
    queryKey: ['managed-listing', kind, slug],
    queryFn: async () => managedListingsApi.get((await managedListingsApi.findFor(kind, slug)).id),
    retry: false,
  });
  const publish = useMutation({
    mutationFn: () => managedListingsApi.publish(m!.id),
    onSuccess: () => { setErr(''); void qc.invalidateQueries(); },
    onError: (e) => setErr(e instanceof ApiError ? tr(e.message) : tr('Could not publish')),
  });
  if (!m) return null;

  const handed = m.status === 'TRANSFERRED';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#dadce0] bg-white p-5">
      <div className="min-w-0">
        <p className="text-[15px] font-medium text-[#202124]">
          {handed ? tr('Handed over to {companyName}', { companyName: m.transferredTo?.companyName ?? tr('a developer') }) : tr('Listed for {ownerName}', { ownerName: m.ownerName })}
        </p>
        <p className="text-[14px] text-[#5f6368]">
          {handed ? tr('They manage it and pay its fees now.')
            : m.live ? tr('Run by e-resi, no fees.{x}', { x: m.listedEmailAt ? ' ' + tr('They have been told it is live.') : '' })
              : tr('Not public yet. Publishing puts it live and emails them.')}
        </p>
        {err && <p className="mt-1 text-[13px] text-[#c5221f]">{tr(err)}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/admin/listings/${m.id}`} className="rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff]">
          {handed ? tr('Details') : tr('Contact and transfer')}
        </Link>
        {!handed && !m.live && (
          <button type="button" onClick={() => publish.mutate()} disabled={publish.isPending}
            className="rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50">
            {publish.isPending ? tr('Publishing…') : tr('Publish')}
          </button>
        )}
      </div>
    </div>
  );
}
