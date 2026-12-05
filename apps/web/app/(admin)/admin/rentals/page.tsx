'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminOpsApi, type AdminBooking, type AdminConversation, type AdminInquiry, type AdminRental } from '../../../../lib/api/admin';
import { ApiError } from '../../../../lib/api/client';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { Avatar, Chip, Empty, Loading, Note, PageHead, Table, Tabs, ago, btnInCard, card, day, fullName, money, useFromUrl, words } from '../../../../components/admin/ui';
import { cn } from '../../../../lib/utils';

type Tab = 'inquiries' | 'bookings' | 'rentals' | 'chat';

/** Every lead, viewing, rental and conversation across e-resi. */
export default function AdminOperations() {
  const [tab, setTab] = useState<Tab>('inquiries');
  useFromUrl('tab', (v) => { if (['inquiries', 'bookings', 'rentals', 'chat'].includes(v)) setTab(v as Tab); });
  return (
    <div>
      <PageHead title="Leads & rentals" sub="Enquiries, viewings, rentals and conversations from every developer and agent." />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'inquiries', label: 'Enquiries' }, { key: 'bookings', label: 'Viewings' }, { key: 'rentals', label: 'Rentals' }, { key: 'chat', label: 'Conversations' }]} />
      {tab === 'inquiries' && <Inquiries />}
      {tab === 'bookings' && <Bookings />}
      {tab === 'rentals' && <Rentals />}
      {tab === 'chat' && <Chats />}
    </div>
  );
}

function Inquiries() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-inquiries'], queryFn: () => adminOpsApi.inquiries({ limit: 100 }) });
  const [open, setOpen] = useState<AdminInquiry | null>(null);
  if (isLoading) return <Loading />;
  const rows = data?.data ?? [];
  const newCount = rows.filter((r) => r.status === 'NEW').length;
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className={card}>
        <p className="mb-2 text-[13.5px] text-[var(--s-muted)]">{rows.length} latest · <b className="text-[var(--s-ink)]">{newCount} not answered</b></p>
        <Table<AdminInquiry> rows={rows} rowKey={(r) => r.id} onRow={setOpen} empty="No enquiries yet."
          cols={[
            { label: 'From', cell: (r) => <span className="flex min-w-0 items-center gap-3"><Avatar name={r.name} size={34} /><span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{r.name}</span><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{r.message}</span></span></span> },
            { label: 'About', hideSm: true, cell: (r) => <span className="block max-w-[220px] truncate">{r.property?.name ?? '–'}</span> },
            { label: 'Status', cell: (r) => <Chip status={r.status} /> },
            { label: 'When', hideSm: true, cell: (r) => <span className="whitespace-nowrap text-[var(--s-muted)]">{ago(r.createdAt)}</span> },
          ]} />
      </div>
      <div className={cn(card, 'xl:sticky xl:top-36 xl:self-start')}>
        {!open ? <Empty>Pick an enquiry to read it.</Empty> : (
          <div>
            <div className="flex items-center gap-3"><Avatar name={open.name} size={44} /><div className="min-w-0"><p className="truncate text-[16px] font-bold text-[var(--s-ink)]">{open.name}</p><p className="truncate text-[13px] text-[var(--s-muted)]">{[open.email, open.phone].filter(Boolean).join(' · ')}</p></div></div>
            <p className="mt-4 whitespace-pre-wrap rounded-2xl rounded-tl-md bg-[var(--s-fill)] px-4 py-3 text-[14.5px] leading-[22px] text-[var(--s-ink)]">{open.message}</p>
            <p className="mt-3 text-[13px] text-[var(--s-muted)]">{day(open.createdAt)} · <Chip status={open.status} /></p>
            <div className="mt-4 flex flex-wrap gap-2">
              {open.property && <Link href={`/admin/properties/${open.property.slug}`} className={btnInCard}>Open {open.property.name}</Link>}
              {open.userId && <Link href={`/admin/users/${open.userId}`} className={btnInCard}>Open person</Link>}
              {open.email && <a href={`mailto:${open.email}`} className={btnInCard}><MaterialIcon name="mail" size={16} /> Email</a>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Bookings() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-bookings'], queryFn: () => adminOpsApi.bookings({ limit: 100 }) });
  if (isLoading) return <Loading />;
  const rows = data?.data ?? [];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const when = (b: AdminBooking) => (b.date ? new Date(b.date) : b.scheduledAt ? new Date(b.scheduledAt) : null);
  const coming = rows.filter((b) => (when(b) ?? today) >= today && b.status !== 'CANCELLED').length;
  return (
    <div className={card}>
      <p className="mb-2 text-[13.5px] text-[var(--s-muted)]">{rows.length} latest · <b className="text-[var(--s-ink)]">{coming} still to happen</b></p>
      <Table<AdminBooking> rows={rows} rowKey={(b) => b.id} href={(b) => (b.userId ? `/admin/users/${b.userId}` : undefined)} empty="No viewings booked."
        cols={[
          { label: 'Visitor', cell: (b) => { const n = b.name || fullName(b.user) || '–'; return <span className="flex items-center gap-3"><Avatar name={n} size={34} /><span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{n}</span><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{b.email ?? b.user?.email}</span></span></span>; } },
          { label: 'When', cell: (b) => { const d = when(b); return d ? <span className={cn('whitespace-nowrap', d < today ? 'text-[var(--s-faint)]' : 'font-semibold text-[var(--s-ink)]')}>{day(d.toISOString())}{b.time ? ` · ${b.time}` : ''}</span> : '–'; } },
          { label: 'Where', hideSm: true, cell: (b) => <span className="block max-w-[220px] truncate">{b.property?.name ?? '–'}</span> },
          { label: 'How', hideSm: true, cell: (b) => (b.type ? words(b.type) : '–') },
          { label: 'Status', cell: (b) => <Chip status={b.status} /> },
        ]} />
    </div>
  );
}

function Rentals() {
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['admin-rentals'], queryFn: () => adminOpsApi.rentals({ limit: 100 }) });
  const setStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminOpsApi.setRentalStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-rentals'] }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not change it.'),
  });
  if (isLoading) return <Loading />;
  const rows = data?.data ?? [];
  return (
    <div>
      <Note note={error ? { ok: false, text: error } : null} />
      {!rows.length ? <div className={card}><Empty>No rentals yet.</Empty></div> : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r: AdminRental) => {
            const free = (r.rentUnits ?? []).reduce((n, u) => n + u.available, 0);
            const all = (r.rentUnits ?? []).reduce((n, u) => n + u.total, 0);
            return (
              <li key={r.id} className="flex flex-col overflow-hidden rounded-2xl bg-[var(--s-card)]">
                <a href={`/rent/${r.slug}`} target="_blank" rel="noreferrer" className="relative block aspect-[16/9] bg-[var(--s-fill)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- uploaded host */}
                  {r.heroImageUrl && <img src={r.heroImageUrl} alt="" className={cn('h-full w-full object-cover', r.status === 'ARCHIVED' && 'opacity-50 grayscale')} />}
                  <span className="absolute left-2.5 top-2.5"><Chip status={r.status} /></span>
                </a>
                <div className="flex flex-1 flex-col p-3.5">
                  <p className="truncate text-[15px] font-bold text-[var(--s-ink)]">{r.name}</p>
                  <p className="truncate text-[13px] text-[var(--s-muted)]">{[r.developer?.companyName, r.neighborhood ?? r.city].filter(Boolean).join(' · ') || '–'}</p>
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <div>
                      <p className="text-[15px] font-bold text-[var(--s-ink)]">{r.priceFrom ? `${money(r.priceFrom, r.currency)}/mo` : 'Rent on request'}</p>
                      {all > 0 && <div className="mt-1.5 flex items-center gap-2 text-[12.5px] text-[var(--s-muted)]"><span className="block h-1.5 w-20 overflow-hidden rounded-full bg-[var(--s-fill)]"><span className="block h-full rounded-full bg-[var(--c1)]" style={{ width: `${(free / all) * 100}%` }} /></span>{free} of {all} free</div>}
                    </div>
                    <button type="button" onClick={() => setStatus.mutate({ id: r.id, status: r.status === 'ARCHIVED' ? 'AVAILABLE' : 'ARCHIVED' })} className={btnInCard}>{r.status === 'ARCHIVED' ? 'Put back' : 'Take down'}</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Chats() {
  const [open, setOpen] = useState<AdminConversation | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['admin-conversations'], queryFn: () => adminOpsApi.conversations({ limit: 100 }) });
  const { data: transcript, isLoading: reading } = useQuery({ queryKey: ['admin-transcript', open?.id], queryFn: () => adminOpsApi.transcript(open!.id), enabled: !!open });
  if (isLoading) return <Loading />;
  const rows = data?.data ?? [];
  if (!rows.length) return <div className={card}><Empty>No conversations yet.</Empty></div>;
  const a = (c: AdminConversation) => c.initiator ?? c.customer;
  const b = (c: AdminConversation) => c.counterparty ?? c.developer;
  const customerId = open ? a(open)?.id : undefined;
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <ul className={cn(card, '!p-2 lg:max-h-[640px] lg:overflow-y-auto')}>
        {rows.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setOpen(c)} className={cn('flex w-full cursor-pointer items-center gap-3 rounded-xl p-2.5 text-left hover:bg-[var(--s-fill)]', open?.id === c.id && 'bg-[var(--s-fill)]')}>
              <span className="relative shrink-0"><Avatar name={fullName(a(c))} size={40} /><span className="absolute -bottom-1 -right-1 rounded-full ring-2 ring-[var(--s-card)]"><Avatar name={c.agent?.displayName ?? fullName(b(c))} size={22} /></span></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px] font-semibold text-[var(--s-ink)]">{fullName(a(c))} <span className="font-normal text-[var(--s-faint)]">and</span> {c.agent?.displayName ?? fullName(b(c))}</span>
                <span className="block truncate text-[12.5px] text-[var(--s-muted)]">{c.property?.name ?? c.rentListing?.name ?? 'General'} · {c._count?.messages ?? 0} messages</span>
              </span>
              <span className="shrink-0 text-[12px] text-[var(--s-faint)]">{ago(c.lastMessageAt)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={cn(card, 'flex min-h-[420px] flex-col')}>
        {!open ? <div className="m-auto"><Empty>Pick a conversation to read it.</Empty></div> : reading ? <Loading /> : (
          <>
            <p className="mb-3 rounded-xl bg-[#fff1c2] px-3 py-2 text-[12.5px] font-semibold text-[#7a5300]">These are private messages. Opening one is written in the audit log.</p>
            <div className="flex-1 space-y-2 overflow-y-auto lg:max-h-[520px]">
              {(transcript?.messages ?? []).map((m) => {
                const mine = (m as { senderId?: string }).senderId ? (m as { senderId?: string }).senderId === customerId : fullName(m.sender) === fullName(a(open));
                return (
                  <div key={m.id} className={cn('flex flex-col', mine ? 'items-start' : 'items-end')}>
                    <p className={cn('max-w-[80%] rounded-2xl px-3.5 py-2 text-[14px] leading-[20px]', mine ? 'rounded-bl-md bg-[var(--s-fill)] text-[var(--s-ink)]' : 'rounded-br-md bg-[var(--s-ink)] text-[var(--s-card)]')}>{m.body}</p>
                    <span className="mt-0.5 px-1 text-[11.5px] text-[var(--s-faint)]">{fullName(m.sender)} · {new Date(m.createdAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
