'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Mail, Phone } from 'lucide-react';
import { peopleApi } from '../../../../../lib/api/admin';
import { ApiError } from '../../../../../lib/api/client';
import { ConfirmDelete } from '../../../../../components/admin/ConfirmDelete';
import {
  Avatar, Card, Chip, Empty, Facts, Loading, PageHead, Row, Stat, ago, btnInCard, btnQuiet, btnRed, day, fullName, money, words,
} from '../../../../../components/admin/ui';
import { FreeAccountCard } from '../../../../../components/admin/FreeAccountCard';

const ROLES = ['BUYER', 'INVESTOR', 'TENANT', 'LANDLORD', 'AGENT', 'DEVELOPER', 'ADMIN'];

export default function AdminUserPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [suspending, setSuspending] = useState(false);
  const [reason, setReason] = useState('');
  const [deleting, setDeleting] = useState(false);

  const { data: u, isLoading, error } = useQuery({ queryKey: ['admin-user', id], queryFn: () => peopleApi.user(id) });
  const done = (text: string) => { setNote({ ok: true, text }); void qc.invalidateQueries({ queryKey: ['admin-user', id] }); void qc.invalidateQueries({ queryKey: ['admin-users'] }); };
  const failed = (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'That didn’t work. Try again.' });

  const suspend = useMutation({ mutationFn: (on: boolean) => peopleApi.suspend(id, on, on ? reason.trim() || undefined : undefined), onSuccess: (r) => { setSuspending(false); setReason(''); done(r.isActive ? 'Account reinstated.' : 'Account suspended.'); }, onError: failed });
  const [nextRole, setNextRole] = useState('');
  const role = useMutation({ mutationFn: (r: string) => peopleApi.setRole(id, r), onSuccess: (r) => { setNextRole(''); done(`Now ${/^[AEIOU]/.test(r.role) ? 'an' : 'a'} ${words(r.role).toLowerCase()}. We emailed them about the change.`); }, onError: failed });
  const verify = useMutation({ mutationFn: () => peopleApi.verify(id), onSuccess: () => done('Email marked as confirmed.'), onError: failed });
  const remove = useMutation({ mutationFn: () => peopleApi.remove(id), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admin-users'] }); router.push('/admin/users'); } });

  if (isLoading) return <Loading />;
  if (!u) return <div><PageHead title="Not found" back={{ href: '/admin/users', label: 'Users' }} /><Empty>{error instanceof ApiError ? error.message : 'This account could not be loaded.'}</Empty></div>;

  const a = u.activity;
  const name = fullName(u);
  const business = u.developerProfile ?? null;

  return (
    <div>
      <PageHead title={name} back={{ href: '/admin/users', label: 'Users' }}
        sub={<span className="flex flex-wrap items-center gap-2"><span>{words(u.role)}</span>·<span>Joined {day(u.createdAt)}</span>·<span>Seen {ago(u.lastLoginAt)}</span></span>}>
        {!u.emailVerified && <button type="button" className={btnQuiet} disabled={verify.isPending} onClick={() => verify.mutate()}>Mark email confirmed</button>}
        {u.isActive
          ? <button type="button" className={btnQuiet} onClick={() => setSuspending((v) => !v)}>Suspend</button>
          : <button type="button" className={btnRed} disabled={suspend.isPending} onClick={() => suspend.mutate(false)}>Reinstate</button>}
        <button type="button" className={`${btnQuiet} !text-[var(--s-red-text)]`} onClick={() => setDeleting(true)}>Delete</button>
      </PageHead>

      {note && <p role="status" className={`mb-4 rounded-xl px-4 py-3 text-[14px] font-semibold ${note.ok ? 'bg-[#dff5e1] text-[#11632b]' : 'bg-[#ffe1e6] text-[#b3123a]'}`}>{note.text}</p>}
      {suspending && (
        <form onSubmit={(e) => { e.preventDefault(); suspend.mutate(true); }} className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--s-card)] p-4">
          <input value={reason} onChange={(e) => setReason(e.target.value)} autoFocus placeholder="Why? This goes in the audit log." className="h-10 min-w-0 flex-1 rounded-lg border bg-[var(--s-fill)] px-3 text-[15px]" />
          <button type="submit" className={btnRed} disabled={suspend.isPending}>Suspend account</button>
          <button type="button" className={btnInCard} onClick={() => setSuspending(false)}>Cancel</button>
        </form>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <Card>
            <div className="flex items-center gap-4">
              <Avatar name={name} src={u.avatarUrl} size={64} />
              <div className="min-w-0">
                <p className="truncate text-[18px] font-bold text-[var(--s-ink)]">{name}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {!u.isActive ? <Chip tone="bad">Suspended</Chip> : <Chip tone="good">Active</Chip>}
                  {!u.emailVerified && <Chip tone="warn">Email not confirmed</Chip>}
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`mailto:${u.email}`} className={btnInCard}><Mail size={15} /> Email</a>
              {u.phone && <a href={`tel:${u.phone}`} className={btnInCard}><Phone size={15} /> Call</a>}
            </div>
            <div className="mt-3">
              <Facts items={[
                ['Email', u.email],
                ['Phone', u.phone ? `${u.phone}${u.phoneVerified ? ' (confirmed)' : ''}` : '–'],
                ['Signs in with', u.oauthProvider ? words(u.oauthProvider) : 'Email and password'],
                ['Joined', day(u.createdAt)],
                ['Last signed in', u.lastLoginAt ? `${day(u.lastLoginAt)} (${ago(u.lastLoginAt)})` : 'Never'],
                ['Pages visited', a.visits.toLocaleString()],
                ...(u.suspendedAt ? [['Suspended', `${day(u.suspendedAt)}${u.suspendedReason ? `: ${u.suspendedReason}` : ''}`] as [string, string]] : []),
              ]} />
            </div>
            <label className="mt-4 block">
              <span className="mb-1.5 block text-[13.5px] font-semibold text-[var(--s-muted)]">Role</span>
              <select value={nextRole || u.role} disabled={role.isPending} onChange={(e) => setNextRole(e.target.value === u.role ? '' : e.target.value)} className="h-10 w-full cursor-pointer rounded-lg border bg-[var(--s-fill)] px-3 text-[15px]">
                {ROLES.map((r) => <option key={r} value={r}>{words(r)}</option>)}
              </select>
            </label>
            {nextRole && (
              <div className="mt-3 rounded-xl bg-[var(--s-fill)] p-4">
                <p className="text-[14.5px] leading-snug">
                  Change {u.firstName || 'them'} from {words(u.role).toLowerCase()} to {words(nextRole).toLowerCase()}?{' '}
                  {nextRole === 'DEVELOPER' ? 'Their developer dashboard opens with a company profile to complete and verify.'
                    : nextRole === 'AGENT' ? 'Their agent dashboard opens with a profile to complete and verify.'
                    : nextRole === 'ADMIN' ? 'They get full access to this admin console.'
                    : 'They keep their saved homes and messages.'}
                  {nextRole !== 'ADMIN' && ' We email and notify them.'}
                </p>
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={role.isPending} onClick={() => role.mutate(nextRole)} className="h-9 cursor-pointer rounded-full bg-black px-4 text-[14px] font-semibold text-white disabled:opacity-50">{role.isPending ? 'Changing…' : 'Change role'}</button>
                  <button type="button" onClick={() => setNextRole('')} className="h-9 cursor-pointer rounded-full px-4 text-[14px] font-semibold">Cancel</button>
                </div>
              </div>
            )}
          </Card>

          {(business || u.agentProfile || u.staffMembership) && (
            <Card title="Business">
              {business && <Row href={`/admin/developers/${business.id}`} lead={<Avatar name={business.companyName ?? 'D'} src={business.logoUrl} size={40} />} title={business.companyName ?? 'Developer'} sub="Developer company" end={business.kybStatus && <Chip status={business.kybStatus} />} />}
              {u.agentProfile && <Row href={`/admin/agents/${u.agentProfile.id}`} lead={<Avatar name={u.agentProfile.displayName} src={u.agentProfile.logoUrl ?? u.agentProfile.photoUrl} size={40} />} title={u.agentProfile.displayName} sub={u.agentProfile.kind === 'COMPANY' ? 'Agency' : 'Independent agent'} end={<Chip status={u.agentProfile.kybStatus} />} />}
              {u.staffMembership && (
                <Row href={u.staffMembership.developer ? `/admin/developers/${u.staffMembership.developer.id}` : u.staffMembership.agent ? `/admin/agents/${u.staffMembership.agent.id}` : undefined}
                  title={`Team member at ${u.staffMembership.developer?.companyName ?? u.staffMembership.agent?.displayName ?? '–'}`}
                  sub={u.staffMembership.pages.length ? `Can open: ${u.staffMembership.pages.join(', ')}` : 'No pages ticked'} end={<Chip status={u.staffMembership.status} />} />
              )}
            </Card>
          )}

          {(u.role === 'AGENT' || u.role === 'DEVELOPER') && <FreeAccountCard userId={u.id} />}
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Enquiries" value={u._count.inquiries} />
            <Stat label="Viewings" value={u._count.bookings} />
            <Stat label="Reservations" value={u._count.reservations} />
            <Stat label="Saved homes" value={u._count.savedProperties} />
            <Stat label="Invoices" value={u._count.invoices} />
            <Stat label="Payments" value={u._count.payments} />
            <Stat label="Reels" value={u._count.reels} />
            <Stat label="Help chats" value={u._count.supportThreads} href={u._count.supportThreads ? '/admin/support' : undefined} />
          </div>

          {(a.properties.length > 0 || a.rentListings.length > 0) && (
            <Card title="Their listings">
              {a.properties.map((p) => <Row key={p.id} href={`/admin/properties/${p.slug}`} lead={<Avatar name={p.name} src={p.heroImageUrl} square size={44} />} title={p.name} sub={[p.neighborhood, p.city].filter(Boolean).join(', ') || 'For sale'} end={<Chip status={p.status} />} />)}
              {a.rentListings.map((p) => <Row key={p.id} href={`/rent/${p.slug}`} lead={<Avatar name={p.name} src={p.heroImageUrl} square size={44} />} title={p.name} sub={`To rent · ${[p.neighborhood, p.city].filter(Boolean).join(', ')}`} end={<><Chip status={p.status} /><ExternalLink size={14} /></>} />)}
            </Card>
          )}

          <div className="grid gap-4 xl:grid-cols-2">
            <Card title="Enquiries">
              {a.inquiries.length ? a.inquiries.map((i) => <Row key={i.id} href={placeHref(i)} title={placeName(i)} sub={i.message} end={<><Chip status={i.status} /><span>{ago(i.createdAt)}</span></>} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Viewings">
              {a.bookings.length ? a.bookings.map((b) => <Row key={b.id} href={placeHref(b)} title={placeName(b)} sub={`${day(b.date)} at ${b.time} · ${words(b.type)}`} end={<Chip status={b.status} />} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Reservations">
              {a.reservations.length ? a.reservations.map((r) => <Row key={r.id} href={r.unit.property ? `/admin/properties/${r.unit.property.slug}` : undefined} title={`${r.unit.property?.name ?? 'A home'}, ${r.unit.name}`} sub={`Reserved ${day(r.createdAt)}`} end={<Chip status={r.stage} />} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Saved homes">
              {a.saved.length ? a.saved.map((s) => <Row key={s.property.id} href={`/admin/properties/${s.property.slug}`} lead={<Avatar name={s.property.name} src={s.property.heroImageUrl} square size={40} />} title={s.property.name} end={ago(s.createdAt)} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Invoices" href={`/admin/billing/invoices?q=${encodeURIComponent(u.email)}`}>
              {a.invoices.length ? a.invoices.map((i) => <Row key={i.id} href={`/admin/billing/invoices?q=${encodeURIComponent(i.number)}`} title={`${i.number} · ${money(i.total, i.currency)}`} sub={`${words(i.kind)} · ${day(i.createdAt)}`} end={<Chip status={i.status} />} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Payments">
              {a.payments.length ? a.payments.map((p) => <Row key={p.id} title={money(p.amount, p.currency)} sub={`${words(p.method)}${p.reference ? ` · ${p.reference}` : ''} · ${day(p.createdAt)}`} end={<Chip status={p.status} />} />) : <Empty>None yet.</Empty>}
            </Card>
          </div>

          {a.support.length > 0 && (
            <Card title="Help chats">
              {a.support.map((t) => <Row key={t.id} href={`/admin/support?thread=${t.id}`} title={t.subject} sub={words(t.category)} end={<><Chip status={t.status} /><span>{ago(t.lastMessageAt)}</span></>} />)}
            </Card>
          )}
          <div className="grid gap-4 xl:grid-cols-2">
            <Card title="What they did here">
            <History items={a.didActions.map((x) => ({ ...x, who: '' }))} empty="Nothing recorded." />
            </Card>
            <Card title="Changes to this account" href="/admin/audit">
            <History items={a.onActions.map((x) => ({ ...x, who: fullName(x.actor) }))} empty="No changes yet." />
            </Card>
          </div>
        </div>
      </div>

      <ConfirmDelete
        open={deleting}
        name={u.email}
        description="This deletes the account for good. Developers with listings can’t be deleted: move or remove their listings first. Suspending can be undone; this can’t."
        busy={remove.isPending}
        error={remove.isError ? (remove.error as Error).message : undefined}
        onCancel={() => setDeleting(false)}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}

type Placed = { property: { name: string; slug: string } | null; rentListing: { name: string; slug: string } | null };
const placeName = (x: Placed) => x.property?.name ?? x.rentListing?.name ?? 'A home';
const placeHref = (x: Placed) => (x.property ? `/admin/properties/${x.property.slug}` : x.rentListing ? `/rent/${x.rentListing.slug}` : undefined);

function History({ items, empty }: { items: { id: string; action: string; summary?: string | null; createdAt: string; who: string }[]; empty: string }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return (
    <ol className="space-y-3">
      {items.map((x) => (
        <li key={x.id} className="flex gap-3">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--s-ink)]" />
          <span className="min-w-0">
            <span className="block text-[14px] text-[var(--s-ink)] [overflow-wrap:anywhere]">{x.summary || words(x.action.replace(/\./g, '_'))}</span>
            <span className="block text-[12.5px] text-[var(--s-faint)]">{x.who ? `${x.who} · ` : ''}{ago(x.createdAt)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

