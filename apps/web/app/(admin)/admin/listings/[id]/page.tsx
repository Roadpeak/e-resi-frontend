'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  OwnerContactFields, ownerFormOf, ownerPayload, ownerProblem, type OwnerForm,
} from '../../../../../components/admin/OwnerContactFields';
import { ApiError } from '../../../../../lib/api/client';
import { managedListingsApi, type ManagedListingDetail, type TransferTarget } from '../../../../../lib/api/managed-listings';
import { cdnImage } from '../../../../../lib/media/cdn';

const card = 'rounded-3xl border border-[#dadce0] bg-white p-5 sm:p-6';
const outline = 'rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8f9fa] disabled:opacity-50';
const solid = 'rounded-full bg-[#1a73e8] px-5 py-2 text-[14px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50';
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const KIND: Record<string, string> = {
  LISTED: 'Listed', WEEKLY: 'Weekly numbers', MILESTONE: 'View milestone', LEAD: 'Someone interested', VIEWER: 'Registered viewer',
};

export default function ManagedListingPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const { data: m, isLoading } = useQuery({ queryKey: ['managed-listing', id], queryFn: () => managedListingsApi.get(id), retry: false });
  const [form, setForm] = useState<OwnerForm | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { if (m) setForm(ownerFormOf(m)); }, [m]);

  const done = (text: string) => () => { setNote({ ok: true, text }); void qc.invalidateQueries(); };
  const failed = (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'Something went wrong. Try again.' });
  const save = useMutation({ mutationFn: () => managedListingsApi.update(id, ownerPayload(form!)), onSuccess: done('Details saved.'), onError: failed });
  const publish = useMutation({ mutationFn: () => managedListingsApi.publish(id), onSuccess: done('It is live.'), onError: failed });
  const email = useMutation({ mutationFn: (k: 'LISTED' | 'WEEKLY') => managedListingsApi.sendEmail(id, k), onSuccess: done('Email sent.'), onError: failed });

  if (isLoading) return <p className="py-24 text-center text-[14px] text-[#5f6368]">Loading…</p>;
  if (!m || !form) {
    return (
      <div className="py-24 text-center">
        <p className="text-[15px] text-[#5f6368]">This listing could not be found.</p>
        <Link href="/admin/listings" className="mt-3 inline-block text-[14px] font-medium text-[#1a73e8]">All listings</Link>
      </div>
    );
  }

  const rental = m.type === 'RENT';
  const handed = m.status === 'TRANSFERRED';
  const manage = rental ? `/admin/listings/rentals/${m.slug}` : `/admin/listings/developments/${m.slug}`;
  const canEmail = !!m.email && m.emailsEnabled && !m.unsubscribedAt && m.live;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = ownerProblem(form!, rental);
    if (problem) { setNote({ ok: false, text: problem }); return; }
    const newEmail = form!.email.trim().toLowerCase() !== (m!.email ?? '');
    if (newEmail && m!.email && !window.confirm('Change the email?\n\nThe link already sent to the old address stops working, and the new address gets its own.')) return;
    save.mutate();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {m.heroImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cdnImage(m.heroImageUrl, 192, 144)} alt="" className="h-16 w-24 shrink-0 rounded-2xl object-cover" />
          )}
          <div className="min-w-0">
            <Link href="/admin/listings" className="text-[14px] font-medium text-[#1a73e8] hover:text-[#1765cc]">Listings</Link>
            <h1 className="text-[26px] font-normal leading-tight text-[#202124]">{m.name}</h1>
            <p className="text-[14px] text-[#5f6368]">
              {rental ? 'For rent' : 'For sale'}{' · '}
              {handed ? `handed over to ${m.transferredTo?.companyName ?? 'a developer'}${m.transferredAt ? ` on ${when(m.transferredAt)}` : ''}` : m.live ? 'live, run by e-resi' : 'not public yet'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {m.live && <a href={rental ? `/rent/${m.slug}` : `/${m.slug}`} target="_blank" rel="noreferrer" className={outline}>View live</a>}
          <Link href={manage} className={outline}>Edit listing</Link>
          {!handed && !m.live && <button type="button" className={solid} disabled={publish.isPending} onClick={() => publish.mutate()}>{publish.isPending ? 'Publishing…' : 'Publish'}</button>}
        </div>
      </div>

      {note && <p role="status" className={`rounded-2xl px-4 py-3 text-[14px] ${note.ok ? 'bg-[#dff5e1] text-[#11632b]' : 'bg-[#ffe1e6] text-[#b3123a]'}`}>{note.text}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {([['views', 'Views'], ['visitors', 'Visitors'], ['enquiries', 'Enquiries'], ['viewings', 'Viewing requests'], ['contactTaps', 'Call and WhatsApp taps']] as const).map(([k, l]) => (
          <div key={k} className="rounded-3xl border border-[#dadce0] bg-white p-4">
            <p className="text-[13px] text-[#5f6368]">{l}</p>
            <p className="mt-1 text-[24px] font-normal text-[#202124]">{m.stats.total[k].toLocaleString()}</p>
            <p className="text-[12.5px] text-[#80868b]">{m.stats.week[k].toLocaleString()} this week</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          {handed ? (
            <section className={card}>
              <h2 className="text-[17px] font-bold text-[var(--s-ink)]">Original contact</h2>
              <p className="mt-2 text-[14px] text-[#3c4043]">{[m.ownerName, m.contactName, m.email, m.phone].filter(Boolean).join(' · ')}</p>
            </section>
          ) : (
            <form onSubmit={submit} className={card}>
              <h2 className="mb-4 text-[17px] font-bold text-[var(--s-ink)]">{rental ? 'Landlord' : 'Developer'}</h2>
              <OwnerContactFields value={form} onChange={setForm} rental={rental} />
              <div className="mt-5 flex justify-end">
                <button type="submit" className={solid} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save details'}</button>
              </div>
            </form>
          )}

          <section className={card}>
            <h2 className="text-[17px] font-bold text-[var(--s-ink)]">Interested people</h2>
            {m.leads.length === 0 ? (
              <p className="mt-2 text-[14px] text-[#5f6368]">No enquiries or viewing requests yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#f1f3f4]">
                {m.leads.map((l) => (
                  <li key={l.id} className="py-3">
                    <p className="flex flex-wrap items-baseline justify-between gap-2 text-[14px] font-medium text-[#202124]">
                      {l.name}<span className="text-[12.5px] font-normal text-[#80868b]">{when(l.createdAt)}</span>
                    </p>
                    <p className="text-[13px] text-[#5f6368]">{[l.phone, l.email].filter(Boolean).join(' · ')}</p>
                    <p className="mt-1 line-clamp-3 text-[14px] text-[#3c4043]">{l.note}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5">
          {!handed && <HandOver m={m} onDone={(name) => done(`Handed over to ${name}.`)()} onError={failed} />}
          <section className={card}>
            <h2 className="text-[17px] font-bold text-[var(--s-ink)]">Emails to the owner</h2>
            {!handed && (
              <>
                <p className="mt-1 text-[14px] text-[#5f6368]">
                  {!m.email ? 'Add an email to keep them posted automatically.'
                    : m.unsubscribedAt ? 'They asked to stop these emails.'
                      : !m.emailsEnabled ? 'Emails are switched off for this listing.'
                        : 'Sent when it goes live, when someone is interested, at view milestones and every Monday.'}
                </p>
                {canEmail && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={outline} disabled={email.isPending} onClick={() => email.mutate('LISTED')}>{m.listedEmailAt ? 'Resend listed email' : 'Send listed email'}</button>
                    <button type="button" className={outline} disabled={email.isPending} onClick={() => email.mutate('WEEKLY')}>Send numbers now</button>
                  </div>
                )}
              </>
            )}
            {m.emails.length > 0 && (
              <ul className="mt-4 max-h-96 divide-y divide-[#f1f3f4] overflow-y-auto border-t border-[#f1f3f4]">
                {m.emails.map((e) => (
                  <li key={e.id} className="py-2.5">
                    <p className="text-[14px] text-[#202124]">{e.subject}</p>
                    <p className="text-[12.5px] text-[#80868b]">
                      {KIND[e.kind] ?? e.kind} · {when(e.createdAt)} · {e.ok ? e.sentTo : <span className="text-[#c5221f]">failed to send to {e.sentTo}</span>}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/** Two ways to give it to its owner: their own link, or an account they already have. */
function HandOver({ m, onDone, onError }: { m: ManagedListingDetail; onDone: (name: string) => void; onError: (e: unknown) => void }) {
  const [copied, setCopied] = useState(false);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<TransferTarget | null>(null);
  useEffect(() => { const t = setTimeout(() => setQ(search.trim()), 300); return () => clearTimeout(t); }, [search]);
  const { data: found } = useQuery({
    queryKey: ['transfer-targets', q], queryFn: () => managedListingsApi.developers(q), enabled: q.length >= 2 && !picked,
  });
  const transfer = useMutation({
    mutationFn: () => managedListingsApi.transfer(m.id, picked!.id),
    onSuccess: () => onDone(picked!.companyName),
    onError,
  });
  const rental = m.type === 'RENT';
  const first = (m.contactName || m.ownerName).split(' ')[0];
  const message = `Hi ${first}, we've listed ${m.name} on e-resi. You can sign up here to manage it yourself: ${m.claimUrl}`;
  const wa = (m.whatsapp || m.phone || '').replace(/\D/g, '').replace(/^0/, '254');

  return (
    <section className={card}>
      <h2 className="text-[17px] font-bold text-[var(--s-ink)]">Hand it over</h2>
      {m.movesWithDevelopment && (
        <p className="mt-2 rounded-2xl bg-[#e8f0fe] px-4 py-3 text-[14px] text-[#174ea6]">This rental is in a development we also run, so the two are handed over together.</p>
      )}

      <h3 className="mt-4 text-[15px] font-medium text-[#202124]">Invite them to join</h3>
      <p className="mt-1 text-[14px] text-[#5f6368]">
        Their personal link creates a developer account, or uses the one they have, and moves the listing into it.
        {m.openCount > 0 && ` Opened ${m.openCount} time${m.openCount === 1 ? '' : 's'}.`}
      </p>
      <p className="mt-2 break-all rounded-xl bg-[#f8f9fa] px-3.5 py-2.5 text-[13px] text-[#3c4043]">{m.claimUrl}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={outline} onClick={async () => {
          try { await navigator.clipboard.writeText(m.claimUrl!); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* the link is on screen */ }
        }}>{copied ? 'Copied' : 'Copy link'}</button>
        {wa && <a className={outline} target="_blank" rel="noreferrer" href={`https://wa.me/${wa}?text=${encodeURIComponent(message)}`}>Send on WhatsApp</a>}
      </div>

      <h3 className="mt-6 text-[15px] font-medium text-[#202124]">Transfer to an existing account</h3>
      {picked ? (
        <div className="mt-2 rounded-2xl border border-[#dadce0] p-4">
          <p className="text-[15px] font-medium text-[#202124]">{picked.companyName}</p>
          <p className="text-[13px] text-[#5f6368]">{picked.user.email}</p>
          <p className="mt-2 text-[14px] text-[#3c4043]">
            They take over the listing with its enquiries, chats and numbers.
            {rental && !m.movesWithDevelopment ? '' : ' Its listing fee becomes theirs straight away, and it pauses if unpaid after 7 days.'} You cannot undo this here.
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" className={solid} disabled={transfer.isPending} onClick={() => transfer.mutate()}>{transfer.isPending ? 'Transferring…' : 'Transfer listing'}</button>
            <button type="button" className={outline} disabled={transfer.isPending} onClick={() => setPicked(null)}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by company or email" aria-label="Search developer accounts"
            className="mt-2 w-full rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-[15px] text-[#202124] outline-none placeholder:text-[#80868b] focus:border-[#1a73e8]" />
          {q.length >= 2 && found && (
            <ul className="mt-2 divide-y divide-[#f1f3f4] overflow-hidden rounded-2xl border border-[#dadce0]">
              {found.length === 0 && <li className="px-4 py-3 text-[14px] text-[#5f6368]">No developer account matches. Send them their link instead.</li>}
              {found.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => setPicked(d)} className="block w-full px-4 py-2.5 text-left hover:bg-[#f8f9fa]">
                    <span className="block text-[14px] font-medium text-[#202124]">{d.companyName}</span>
                    <span className="block text-[13px] text-[#5f6368]">{d.user.email} · {d._count.properties} development{d._count.properties === 1 ? '' : 's'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
