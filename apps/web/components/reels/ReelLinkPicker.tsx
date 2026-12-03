'use client';

import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Link2 } from 'lucide-react';
import { reelsApi, type LinkableListing, type Reel } from '../../lib/api/reels';
import { ApiError } from '../../lib/api/client';
import { tr } from '../../lib/i18n';

/**
 * Links a posted reel to the home it shows. That is what gives it a price, a
 * "View" button and a place in the For sale or To rent feed.
 *
 * Owners choose from their own listings; admins search every public one.
 */
export function ReelLinkPicker({ reel, admin = false, onDone }: { reel: Reel; admin?: boolean; onDone: (message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { const t = setTimeout(() => setQ(text.trim()), 250); return () => clearTimeout(t); }, [text]);
  const { data } = useQuery({
    queryKey: admin ? ['admin-reel-listings', q] : ['reels-linkable'],
    queryFn: () => (admin ? reelsApi.adminListings(q) : reelsApi.linkable()),
    enabled: open, placeholderData: keepPreviousData,
  });
  const save = useMutation({
    mutationFn: async (l: LinkableListing | null) => {
      const body = { propertyId: l?.deal === 'SALE' ? l.id : undefined, rentListingId: l?.deal === 'RENT' ? l.id : undefined };
      // The owner's endpoint needs an empty id to unlink.
      if (admin) await reelsApi.adminLink(reel.id, body);
      else await reelsApi.update(reel.id, l ? body : { propertyId: '' });
    },
    onSuccess: (_x, l) => { setOpen(false); setText(''); onDone(l ? tr('Reel linked') : tr('Reel unlinked')); },
  });

  if (!open) {
    return (
      <button type="button" onClick={() => { save.reset(); setOpen(true); }} className="mt-1.5 inline-flex cursor-pointer items-center gap-1 self-start text-[12.5px] font-medium text-[#1a73e8] hover:underline">
        <Link2 size={13} /> {reel.link ? tr('Change linked home') : tr('Link to a home')}
      </button>
    );
  }
  const shown = (data ?? []).filter((l) => admin || l.name.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 20);
  return (
    <div className="mt-2 space-y-1.5">
      <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={tr('Search by name')} aria-label={tr('Search by name')}
        className="w-full rounded-lg border border-[#dadce0] px-2.5 py-1.5 text-[13px] outline-none focus:border-[#1a73e8]" />
      <ul className="max-h-40 overflow-y-auto rounded-lg border border-[#e8eaed]">
        {shown.length === 0 && <li className="px-2.5 py-2 text-[12.5px] text-[#5f6368]">{data ? tr('No listings found') : tr('Loading…')}</li>}
        {shown.map((l) => (
          <li key={`${l.deal}-${l.id}`}>
            <button type="button" disabled={save.isPending} onClick={() => save.mutate(l)} className="block w-full cursor-pointer px-2.5 py-1.5 text-left text-[13px] text-[#202124] hover:bg-[#f1f3f4] disabled:opacity-50">
              {l.name} <span className="text-[#80868b]">· {l.deal === 'RENT' ? tr('Rent') : tr('Sale')}{l.neighborhood ? ` · ${l.neighborhood}` : ''}</span>
            </button>
          </li>
        ))}
      </ul>
      {save.isError && <p className="text-[12.5px] text-[#c5221f]">{save.error instanceof ApiError ? tr(save.error.message) : tr('Could not save')}</p>}
      <div className="flex gap-1.5">
        {reel.link && <button type="button" disabled={save.isPending} onClick={() => save.mutate(null)} className="cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium text-[#c5221f] hover:bg-[#fce8e6]">{tr('Unlink')}</button>}
        <button type="button" onClick={() => setOpen(false)} className="cursor-pointer rounded-full px-2.5 py-1 text-[12px] font-medium text-[#5f6368] hover:bg-[#f1f3f4]">{tr('Cancel')}</button>
      </div>
    </div>
  );
}
