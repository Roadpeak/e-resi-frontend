'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { landlordApi } from '../../lib/api/landlord';
import { ApiError } from '../../lib/api/client';
import { btnRed } from './ui';

/** Admin: what a landlord pays once to put a rental live, and whether they pay at all. */
export function LandlordFeeCard() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-landlord-fee'], queryFn: landlordApi.settings });
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { if (data) setAmount(String(data.amount)); }, [data]);
  const save = useMutation({
    mutationFn: (b: { enabled?: boolean; amount?: number }) => landlordApi.saveSettings(b),
    onSuccess: (d) => { qc.setQueryData(['admin-landlord-fee'], d); setNote(d.enabled ? `Landlords pay ${d.currency} ${d.amount.toLocaleString()} once to go live.` : 'Landlord listings go live without paying. Any waiting have gone live.'); },
    onError: (e) => setNote(e instanceof ApiError ? e.message : 'That didn’t save.'),
  });
  if (!data) return null;
  return (
    <section className="mt-6 rounded-2xl border border-[var(--s-hair,#ebebec)] bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-bold">Landlord listings</h2>
          <p className="mt-0.5 max-w-xl text-[13.5px] text-[#5f6368]">A one-time fee a landlord pays before their rental goes live. Switch it off and new listings go live straight away; any waiting for payment go live too.</p>
        </div>
        <button type="button" role="switch" aria-checked={data.enabled} onClick={() => save.mutate({ enabled: !data.enabled })}
          className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors ${data.enabled ? 'bg-[#1aa34a]' : 'bg-[#dadce0]'}`}>
          <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${data.enabled ? 'left-[22px]' : 'left-0.5'}`} />
          <span className="sr-only">Charge the landlord listing fee</span>
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-[13px] font-medium text-[#5f6368]">Fee ({data.currency})
          <input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, '').slice(0, 7))} className="mt-1 block h-10 w-40 rounded-xl border border-[#dadce0] px-3 text-[15px] text-black" />
        </label>
        <button type="button" disabled={save.isPending || amount === String(data.amount)} onClick={() => save.mutate({ amount: Number(amount || 0) })} className={btnRed}>Save fee</button>
      </div>
      {note && <p className="mt-3 text-[13.5px] text-[#188038]">{note}</p>}
    </section>
  );
}
