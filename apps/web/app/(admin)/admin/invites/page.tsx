'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { Pagination } from '../../../../components/ui/Pagination';
import {
  invitesAdminApi, type CreateInviteInput, type InviteKind, type InviteState, type PartnerInvite,
} from '../../../../lib/api/invites';
import { ApiError } from '../../../../lib/api/client';
import { uploadFile } from '../../../../lib/api/media';
import { cn } from '../../../../lib/utils';
import { StudioPills } from '../../../../components/studio/studio';
import { Funnel } from '../../../../components/admin/charts';
import { Avatar, Card, Chip, Empty, Loading, Modal, MoreMenu, PageHead, SearchBox, btnInCard, btnQuiet, btnRed } from '../../../../components/admin/ui';

/**
 * Personal invites for agents and developers.
 *
 * Each invite is one named person or company, a note written to them and
 * the team member who will share the link. Signing up through the link
 * skips verification and activates their free website, so the list shows
 * exactly which invites were opened, which converted and who sent them.
 */

const card = 'min-w-0 rounded-2xl bg-[var(--s-card)]';
const field = 'w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-[14px] text-[#202124] outline-none placeholder:text-[#9aa0a6] focus:border-[#1a73e8]';
const label = 'mb-1.5 block text-[13px] font-medium text-[#3c4043]';
const pill = (on: boolean) => cn(
  'h-8 rounded-full px-3.5 text-[14px] font-semibold transition-colors cursor-pointer',
  on ? 'bg-[#202124] text-white' : 'bg-[#f1f3f4] text-[#3c4043] hover:bg-[#e8eaed]',
);

const STATE_LABEL: Record<InviteState, string> = { pending: 'Not opened', opened: 'Opened', signed_up: 'Signed up', revoked: 'Revoked' };

function suggestMessage(kind: InviteKind, name: string, contact: string, agentKind: 'COMPANY' | 'INDIVIDUAL' = 'COMPANY') {
  const hi = contact.trim() ? `Hi ${contact.trim().split(' ')[0]},` : 'Hello,';
  if (kind === 'DEVELOPER') {
    return `${hi}\n\nAs one of the leading property developers in the market, we would like to invite you to sell your developments faster on e-resi.\n\nEvery development gets its own branded website in seconds, with 3D and VR tours buyers can walk through from anywhere, live guided tours, chat and document sharing, and every interested buyer delivered to you as a lead with full details. Sell off-plan, before a single brick is laid.\n\nNo commissions. 100% free to start. Your account is already approved — just complete the signup below.`;
  }
  const who = agentKind === 'INDIVIDUAL' ? 'property agents' : 'property agencies';
  return `${hi}\n\nAs one of the leading ${who} in the market, we would like to invite you to increase your sales and lettings on e-resi.\n\nThis is not another listing site. You get your own premium website in seconds, every property you sell or let ready to share with one link, and every person who opens it turned into a lead with their full details — plus developer partnerships and discovery across e-resi.\n\nNo commissions. 100% free to start. Your account is already approved — just complete the signup below.`;
}

function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

// ─── Create form ──────────────────────────────────────────────────────────

const EMPTY: CreateInviteInput = { kind: 'AGENT', agentKind: 'COMPANY', name: '', contactName: '', email: '', phone: '', logoUrl: '', message: '', referrer: '', notes: '', autoEmails: true };

function CreateInvite({ onCreated, lastReferrer }: { onCreated: (inv: PartnerInvite) => void; lastReferrer: string }) {
  const [form, setForm] = useState<CreateInviteInput>({ ...EMPTY, referrer: lastReferrer });
  const [touchedMessage, setTouchedMessage] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof CreateInviteInput>(k: K, v: CreateInviteInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  // Keep the suggested note in step with the name until it is edited by hand.
  useEffect(() => {
    if (!touchedMessage) setForm((f) => ({ ...f, message: suggestMessage(f.kind, f.name, f.contactName ?? '', f.agentKind) }));
  }, [form.kind, form.agentKind, form.name, form.contactName, touchedMessage]);

  async function onLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setErr('');
    try {
      const up = await uploadFile(file, 'logos');
      set('logoUrl', up.url);
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  const create = useMutation({
    mutationFn: () => invitesAdminApi.create({
      ...form,
      contactName: form.contactName || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
      logoUrl: form.logoUrl || undefined,
      notes: form.notes || undefined,
      autoEmails: !!form.email && form.autoEmails,
      agentKind: form.kind === 'AGENT' ? form.agentKind : undefined,
    }),
    onSuccess: (inv) => {
      onCreated(inv);
      setForm({ ...EMPTY, referrer: form.referrer });
      setTouchedMessage(false);
      setErr('');
    },
    onError: (e) => setErr(e instanceof ApiError ? e.message : 'Could not create the invite'),
  });

  const ready = form.name.trim().length >= 2 && form.referrer.trim().length >= 2 && form.message.trim().length >= 10;

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ready) create.mutate(); }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[14px] font-semibold text-[var(--s-muted)]">Who is it for?</span>
        <div className="flex gap-2">
          {(['AGENT', 'DEVELOPER'] as const).map((k) => (
            <button key={k} type="button" onClick={() => set('kind', k)} className={pill(form.kind === k)}>
              {k === 'AGENT' ? 'Agent / agency' : 'Property developer'}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4">
          {form.kind === 'AGENT' && (
            <div>
              <span className={label}>They are</span>
              <div className="flex gap-2">
                {([['COMPANY', 'An agency / company'], ['INDIVIDUAL', 'An individual agent']] as const).map(([v, l]) => (
                  <button key={v} type="button" onClick={() => set('agentKind', v)} className={pill(form.agentKind === v)}>{l}</button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className={label} htmlFor="inv-name">{form.kind === 'AGENT' ? (form.agentKind === 'COMPANY' ? 'Agency name' : 'Agent’s trading name') : 'Developer / company name'}</label>
            <input id="inv-name" className={field} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={form.kind === 'AGENT' ? 'Bora Property Agents' : 'Pristine Developments Ltd'} required />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={label} htmlFor="inv-contact">Contact person</label>
              <input id="inv-contact" className={field} value={form.contactName ?? ''} onChange={(e) => set('contactName', e.target.value)} placeholder="Asha Mwangi" />
            </div>
            <div>
              <label className={label} htmlFor="inv-referrer">Shared by (team member)</label>
              <input id="inv-referrer" className={field} value={form.referrer} onChange={(e) => set('referrer', e.target.value)} placeholder="David" required />
            </div>
            <div>
              <label className={label} htmlFor="inv-email">Email <span className="font-normal text-[#80868b]">(prefills signup)</span></label>
              <input id="inv-email" type="email" className={field} value={form.email ?? ''} onChange={(e) => set('email', e.target.value)} placeholder="asha@bora.co.ke" />
            </div>
            <div>
              <label className={label} htmlFor="inv-phone">Phone</label>
              <input id="inv-phone" className={field} value={form.phone ?? ''} onChange={(e) => set('phone', e.target.value)} placeholder="+254712345678" />
            </div>
          </div>

          <div>
            <span className={label}>{form.kind === 'AGENT' && form.agentKind === 'INDIVIDUAL' ? 'Their picture' : 'Their logo'}</span>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#dadce0] bg-[#f8f9fa]">
                {form.logoUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={form.logoUrl} alt="" className="h-full w-full object-cover" />
                  : <MaterialIcon name="image" size={22} className="text-[#9aa0a6]" />}
              </div>
              <div className="flex flex-wrap gap-2">
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onLogo} />
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading}
                  className="rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[13px] font-medium text-[#1a73e8] hover:bg-[#f8f9fa] disabled:opacity-50">
                  {uploading ? 'Uploading…' : form.logoUrl ? 'Replace' : 'Upload image'}
                </button>
                {form.logoUrl && (
                  <button type="button" onClick={() => set('logoUrl', '')} className="rounded-full px-3 py-2 text-[13px] text-[#5f6368] hover:bg-[#f1f3f4]">Remove</button>
                )}
              </div>
            </div>
          </div>

          <div>
            <label className={label} htmlFor="inv-notes">Private notes <span className="font-normal text-[#80868b]">(team only)</span></label>
            <input id="inv-notes" className={field} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Met at the Nairobi expo, follow up Friday" />
          </div>
        </div>

        <div className="flex flex-col">
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-[13px] font-medium text-[#3c4043]" htmlFor="inv-message">Personal message</label>
            <button type="button" onClick={() => { setTouchedMessage(false); set('message', suggestMessage(form.kind, form.name, form.contactName ?? '', form.agentKind)); }}
              className="text-[12.5px] font-medium text-[#1a73e8] hover:underline">Reset to suggested</button>
          </div>
          <textarea id="inv-message" className={cn(field, 'min-h-[260px] flex-1 resize-y leading-relaxed')} value={form.message}
            onChange={(e) => { setTouchedMessage(true); set('message', e.target.value); }} />
          <p className="mt-1.5 text-[12.5px] text-[#80868b]">Shown on their welcome page under their name and logo. Acknowledge their work, then say how e-resi makes selling easier.</p>
        </div>
      </div>

      <label className={cn('mt-5 flex items-start gap-3 rounded-xl bg-[var(--s-fill)] px-4 py-3', form.email ? 'cursor-pointer' : 'opacity-60')}>
        <input type="checkbox" className="mt-1 h-4 w-4" disabled={!form.email} checked={!!form.email && !!form.autoEmails} onChange={(e) => set('autoEmails', e.target.checked)} />
        <span className="text-[14px] text-[var(--s-ink)]">Email the invitation and reminders automatically
          <span className="block text-[12.5px] text-[var(--s-muted)]">{form.email ? 'The invitation, then a short tour of what e-resi does for them and what they’re missing, days apart, until they join or ask us to stop. Sent only while automatic emails are on (Admin → Emails → Automatic).' : 'Needs an email address.'}</span>
        </span>
      </label>

      {err && <p className="mt-4 text-[13px] text-[#c5221f]">{err}</p>}

      <div className="mt-6 flex items-center justify-end gap-3 border-t border-[#f1f3f4] pt-5">
        <button type="submit" disabled={!ready || create.isPending}
          className={btnRed}>
          {create.isPending ? 'Creating…' : 'Create invite link'}
        </button>
      </div>
    </form>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────

function Row({ inv }: { inv: PartnerInvite }) {
  const qc = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [err, setErr] = useState('');
  const refresh = () => { qc.invalidateQueries({ queryKey: ['admin-invites'] }); qc.invalidateQueries({ queryKey: ['admin-invites-stats'] }); };
  const revoke = useMutation({
    mutationFn: () => invitesAdminApi.update(inv.id, { status: inv.status === 'REVOKED' ? 'ACTIVE' : 'REVOKED' }),
    onSuccess: refresh, onError: (e) => setErr(e instanceof ApiError ? e.message : 'Failed'),
  });
  const emails = useMutation({
    mutationFn: () => invitesAdminApi.update(inv.id, { autoEmails: !inv.autoEmails }),
    onSuccess: refresh, onError: (e) => setErr(e instanceof ApiError ? e.message : 'Failed'),
  });
  const remove = useMutation({
    mutationFn: () => invitesAdminApi.remove(inv.id),
    onSuccess: refresh, onError: (e) => setErr(e instanceof ApiError ? e.message : 'Failed'),
  });
  const profileHref = inv.signedUpUser?.agentProfileId
    ? `/admin/agents/${inv.signedUpUser.agentProfileId}`
    : inv.signedUpUser?.developerProfileId ? `/admin/developers/${inv.signedUpUser.developerProfileId}` : null;

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
      <Avatar name={inv.name} src={inv.logoUrl} size={44} square={inv.kind === 'DEVELOPER' || inv.agentKind === 'COMPANY'} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-[var(--s-ink)]">{inv.name}</p>
        <p className="truncate text-[13px] text-[var(--s-muted)]">{inv.kind === 'AGENT' ? (inv.agentKind === 'COMPANY' ? 'Agency' : 'Independent agent') : 'Developer'}{inv.contactName && ` · ${inv.contactName}`}{inv.email && ` · ${inv.email}`} · sent by {inv.referrer}</p>
        {!inv.signedUpAt && (inv.autoEmails || inv.emailsSent > 0 || inv.stoppedAt) && (
          <p className="truncate text-[12.5px] text-[var(--s-faint)]">
            <MaterialIcon name="mail" size={13} className="mr-1 inline align-[-2px]" />
            {inv.stoppedAt ? 'Asked us to stop emailing' : inv.emailsSent ? `${inv.emailsSent} email${inv.emailsSent === 1 ? '' : 's'} sent, last ${fmtDate(inv.lastEmail?.createdAt ?? null)}` : 'Invitation email waiting'}
            {!inv.autoEmails && !inv.stoppedAt ? ' · automatic emails off' : ''}
          </p>
        )}
        {err && <p className="text-[12.5px] text-[var(--s-red-text)]">{err}</p>}
      </div>
      <div className="flex items-center gap-2 text-[12.5px] text-[var(--s-muted)]">
        <Chip tone={inv.state === 'signed_up' ? 'good' : inv.state === 'opened' ? 'info' : inv.state === 'revoked' ? 'bad' : 'quiet'}>{STATE_LABEL[inv.state]}</Chip>
        {inv.signedUpUser && profileHref ? <Link href={profileHref} className="font-semibold text-[var(--s-ink)] underline">{inv.signedUpUser.name}</Link>
          : <span className="max-md:hidden">{inv.openCount > 0 ? `${inv.openCount} opens · ` : ''}sent {fmtDate(inv.createdAt)}</span>}
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" onClick={async () => { if (await copy(inv.url)) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }} className={btnInCard}>
          <MaterialIcon name={copied ? 'check' : 'link'} size={16} /> {copied ? 'Copied' : 'Copy'}
        </button>
        <MoreMenu items={[
          { label: 'Open their page', icon: 'open_in_new', onClick: () => window.open(inv.url, '_blank') },
          !inv.signedUpAt && { label: inv.status === 'REVOKED' ? 'Start again' : 'Stop this link', icon: inv.status === 'REVOKED' ? 'restart_alt' : 'block', onClick: () => revoke.mutate() },
          !inv.signedUpAt && !!inv.email && !inv.stoppedAt && { label: inv.autoEmails ? 'Stop automatic emails' : 'Send emails automatically', icon: inv.autoEmails ? 'unsubscribe' : 'forward_to_inbox', onClick: () => emails.mutate() },
          !inv.signedUpAt && { label: 'Delete', icon: 'delete', danger: true, onClick: () => { if (confirm(`Delete the invite for ${inv.name}?`)) remove.mutate(); } },
        ]} />
      </div>
    </li>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────

export default function AdminInvitesPage() {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [created, setCreated] = useState<PartnerInvite | null>(null);
  const [copiedNew, setCopiedNew] = useState(false);
  const [kind, setKind] = useState<InviteKind | ''>('');
  const [state, setState] = useState<InviteState | 'all'>('all');
  const [referrer, setReferrer] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  // Arriving from an email in Admin → Emails: show that invite.
  useEffect(() => { const v = new URLSearchParams(window.location.search).get('q'); if (v) setQ(v); }, []);

  const { data: stats } = useQuery({ queryKey: ['admin-invites-stats'], queryFn: invitesAdminApi.stats });
  const { data, isLoading } = useQuery({
    queryKey: ['admin-invites', kind, state, referrer, q, page],
    queryFn: () => invitesAdminApi.list({ kind, state, referrer, q, page, limit: 25 }),
  });
  const items = data?.data ?? [];
  const t = stats?.total;
  const conversion = t && t.created ? Math.round((t.signedUp / t.created) * 100) : 0;

  const created_ = t?.created ?? 0;
  return (
    <div>
      <PageHead title="Invites" sub="Personal links for agents and developers. They see a welcome written to them, join without codes or papers, and get their website straight away.">
        <button type="button" onClick={() => { setShowForm(true); setCreated(null); }} className={btnRed}><MaterialIcon name="add" size={18} /> New invite</button>
      </PageHead>

      {created && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#dff5e1] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[14.5px] font-bold text-[#11632b]">{created.name}’s invite is ready. Send them this link.</p>
            <p className="truncate font-mono text-[13px] text-black">{created.url}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={async () => { if (await copy(created.url)) { setCopiedNew(true); setTimeout(() => setCopiedNew(false), 1500); } }} className={btnRed}>
              <MaterialIcon name={copiedNew ? 'check' : 'content_copy'} size={16} /> {copiedNew ? 'Copied' : 'Copy link'}
            </button>
            <a href={created.url} target="_blank" rel="noreferrer" className={`${btnInCard} bg-white text-black`}>Preview</a>
          </div>
        </div>
      )}

      <Modal open={showForm} title="New invite" wide onClose={() => setShowForm(false)}>
        <CreateInvite
          lastReferrer={stats?.referrers[0]?.referrer ?? ''}
          onCreated={(inv) => {
            setCreated(inv);
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ['admin-invites'] });
            qc.invalidateQueries({ queryKey: ['admin-invites-stats'] });
          }}
        />
      </Modal>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card title="How invites do">
          <Funnel steps={[{ label: 'Sent', value: created_ }, { label: 'Opened', value: t?.opened ?? 0 }, { label: 'Joined', value: t?.signedUp ?? 0 }]} />
          {t && <p className="mt-3 text-[13px] text-[var(--s-muted)]">{stats.byKind.AGENT.created} to agents, {stats.byKind.DEVELOPER.created} to developers · {t.opens} opens in all · {conversion}% joined</p>}
        </Card>
        <Card title="By team member" action={<span className="text-[12.5px] text-[var(--s-faint)]">Tap a name to filter</span>}>
          {!stats?.referrers.length ? <Empty>No invites sent yet.</Empty> : (
            <ul className="space-y-1">
              {stats.referrers.map((r) => {
                const on = referrer.toLowerCase() === r.referrer.toLowerCase();
                return (
                  <li key={r.referrer}>
                    <button type="button" onClick={() => { setReferrer(on ? '' : r.referrer); setPage(1); }} className={cn('grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-[var(--s-fill)]', on && 'bg-[var(--s-fill)]')}>
                      <span className="flex min-w-0 items-center gap-2.5"><Avatar name={r.referrer} size={32} /><span className="min-w-0"><span className="block truncate text-[14.5px] font-semibold text-[var(--s-ink)]">{r.referrer}</span>
                        <span className="mt-1 flex h-1.5 w-full max-w-[220px] gap-[2px] overflow-hidden rounded-full bg-[var(--s-fill)]"><span style={{ width: `${(r.signedUp / Math.max(1, r.created)) * 100}%`, background: 'var(--c1)' }} /><span style={{ width: `${((r.opened - r.signedUp) / Math.max(1, r.created)) * 100}%`, background: 'var(--c3)' }} /></span></span></span>
                      <span className="text-right text-[13px] tabular-nums text-[var(--s-muted)]"><b className="text-[var(--s-ink)]">{r.signedUp}</b> of {r.created} joined</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-2">
        <StudioPills onGround label="Who" value={kind} onChange={(v) => { setKind(v as InviteKind | ''); setPage(1); }} options={[{ key: '', label: 'Everyone' }, { key: 'AGENT', label: 'Agents' }, { key: 'DEVELOPER', label: 'Developers' }]} />
        <StudioPills onGround label="State" value={state} onChange={(v) => { setState(v as InviteState | 'all'); setPage(1); }} options={[{ key: 'all', label: 'Any' }, { key: 'pending', label: 'Not opened' }, { key: 'opened', label: 'Opened' }, { key: 'signed_up', label: 'Joined' }, { key: 'revoked', label: 'Stopped' }]} />
        {referrer && <button type="button" onClick={() => setReferrer('')} className={btnQuiet}>{referrer} <MaterialIcon name="close" size={15} /></button>}
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Name, email or code" className="ml-auto max-sm:w-full" />
      </div>

      <section className={cn(card, '!p-0')}>
        {isLoading ? <Loading /> : items.length === 0 ? <Empty>No invites here. Make one and send the link.</Empty> : (
          <ul className="divide-y divide-[var(--s-hair)]">{items.map((inv) => <Row key={inv.id} inv={inv} />)}</ul>
        )}
      </section>
      {data && data.meta.totalPages > 1 && <div className="mt-4"><Pagination page={page} totalPages={data.meta.totalPages} onChange={setPage} /></div>}
    </div>
  );
}
