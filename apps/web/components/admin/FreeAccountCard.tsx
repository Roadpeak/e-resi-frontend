'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/api/client';
import { Card, Chip, day, btnInCard, btnRed } from './ui';

export interface FreeAccount { userId: string; free: boolean; since: string | null; until: string | null; note: string | null; ended: boolean; waived?: number; freed?: number }
export const freeAccountsApi = {
  get: (userId: string) => apiClient.get<FreeAccount>(`/admin/billing/free-accounts/${userId}`),
  set: (userId: string, body: { free: boolean; until?: string | null; note?: string | null; announce?: boolean }) =>
    apiClient.patch<FreeAccount>(`/admin/billing/free-accounts/${userId}`, body),
};

/**
 * Switch charges off for one agency, agent or developer while everyone else
 * keeps paying. Production work is still charged.
 */
export function FreeAccountCard({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['free-account', userId], queryFn: () => freeAccountsApi.get(userId) });
  const [editing, setEditing] = useState(false);
  const [until, setUntil] = useState('');
  const [note, setNote] = useState('');
  const [announce, setAnnounce] = useState(true);
  const [done, setDone] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (free: boolean) => freeAccountsApi.set(userId, free
      ? { free, until: until ? new Date(`${until}T23:59:59+03:00`).toISOString() : null, note: note.trim() || null, announce }
      : { free }),
    onSuccess: (r, free) => {
      qc.setQueryData(['free-account', userId], r);
      setEditing(false);
      setDone(free
        ? [`Charges are off.`, r.waived ? `${r.waived} open bill${r.waived === 1 ? '' : 's'} waived.` : '', r.freed ? `${r.freed} listing${r.freed === 1 ? '' : 's'} put live.` : '', announce && !data?.free ? 'They’ve been told.' : ''].filter(Boolean).join(' ')
        : 'Charges are back on. New charges apply from now.');
    },
  });

  if (!data) return null;
  const today = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  return (
    <Card title="Charges" action={data.free ? <Chip tone="good">Free account</Chip> : <Chip tone="quiet">Paying</Chip>}>
      <p className="text-[13.5px] leading-5 text-[var(--s-muted)]">
        {data.free
          ? <>Nothing is charged{data.until ? ` until ${day(data.until)}` : ' until you switch it back'}: listing fees, templates, reels, websites and domains are free. Production work is still charged.{data.note ? ` Note: ${data.note}` : ''}</>
          : <>They pay like everyone else.{data.ended && data.until ? ` Their free time ended ${day(data.until)}.` : ''} Make them free to stop every charge except production work.</>}
      </p>
      {done && <p role="status" className="mt-2 text-[13px] font-semibold text-[#11632b]">{done}</p>}
      {save.isError && <p className="mt-2 text-[13px] font-semibold text-[var(--s-red-text)]">{(save.error as Error).message}</p>}
      {editing ? (
        <div className="mt-3 space-y-2.5">
          <label className="block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">Free until (leave empty for no end)</span>
            <input type="date" min={today} value={until} onChange={(e) => setUntil(e.target.value)} className="h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]" /></label>
          <label className="block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">Why (for the team)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="Launch partner" className="h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]" /></label>
          {!data.free && <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={announce} onChange={(e) => setAnnounce(e.target.checked)} /> Tell them (notification and email)</label>}
          <div className="flex gap-2">
            <button type="button" onClick={() => save.mutate(true)} disabled={save.isPending} className={btnRed}>{save.isPending ? 'Saving…' : data.free ? 'Save' : 'Make free'}</button>
            <button type="button" onClick={() => setEditing(false)} className={btnInCard}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { setUntil(data.until && data.free ? data.until.slice(0, 10) : ''); setNote(data.note ?? ''); setDone(null); setEditing(true); }} className={data.free ? btnInCard : btnRed}>
            {data.free ? 'Change' : 'Make free'}
          </button>
          {data.free && <button type="button" onClick={() => save.mutate(false)} disabled={save.isPending} className={btnInCard}>Start charging again</button>}
        </div>
      )}
    </Card>
  );
}
