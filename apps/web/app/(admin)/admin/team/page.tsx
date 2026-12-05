'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { adminTeamApi, type AdminMember, type AdminRoleKey } from '../../../../lib/api/admin-team';
import { ApiError } from '../../../../lib/api/client';
import { ADMIN_NAV, useAdminAccess } from '../../../../components/admin/AdminNav';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { Avatar, Chip, Empty, Loading, Modal, MoreMenu, Note, PageHead, Stat, ago, btnInCard, btnRed, card, fullName } from '../../../../components/admin/ui';
import { useAuthStore } from '../../../../lib/stores/auth.store';
import { cn } from '../../../../lib/utils';

const ROLE_NOTE: Record<AdminRoleKey, string> = {
  OWNER: 'Every page, including this team.',
  OPERATIONS: 'People, listings, filming and help.',
  SUPPORT: 'People, leads and help chats.',
  FINANCE: 'Money, fees, prices and analytics.',
  CONTENT: 'Listings, reels, guides and designs.',
  GROWTH: 'Invites, developers, agents and numbers.',
  CUSTOM: 'Pick exactly which pages.',
};
const ROLE_ORDER: AdminRoleKey[] = ['OWNER', 'OPERATIONS', 'SUPPORT', 'FINANCE', 'CONTENT', 'GROWTH', 'CUSTOM'];

/** Every page that can be given, in the menu's groups. */
const GROUPS = ADMIN_NAV.filter((i) => i.page).reduce<{ group: string; pages: { key: string; label: string; icon: string }[] }[]>((out, i) => {
  const g = out.find((x) => x.group === i.group) ?? (out.push({ group: i.group, pages: [] }), out[out.length - 1]);
  g.pages.push({ key: i.page, label: i.label, icon: i.icon });
  return out;
}, []);
const labelOf = (key: string) => ADMIN_NAV.find((i) => i.page === key)?.label ?? key;

export default function AdminTeamPage() {
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const { full, can } = useAdminAccess();
  const [editing, setEditing] = useState<AdminMember | 'new' | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['admin-team'], queryFn: adminTeamApi.list });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-team'] });
  const fail = (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'That didn’t work.' });
  const act = useMutation({
    mutationFn: ({ id, what }: { id: string; what: 'resend' | 'revoke' | 'restore' }) => adminTeamApi[what](id),
    onSuccess: (_, v) => { refresh(); setNote({ ok: true, text: v.what === 'resend' ? 'Invite sent again.' : v.what === 'revoke' ? 'Their access is stopped.' : 'Their access is back.' }); },
    onError: fail,
  });

  const members = data?.members ?? [];
  const active = members.filter((m) => m.status === 'ACTIVE');
  const waiting = members.filter((m) => m.status === 'INVITED');
  const stopped = members.filter((m) => m.status === 'REVOKED');

  return (
    <div>
      <PageHead title="Team" sub="The people who run e-resi with you, what they do, and which pages they can open.">
        {can('team') && <button type="button" onClick={() => setEditing('new')} className={btnRed}><MaterialIcon name="person_add" size={18} /> Invite someone</button>}
      </PageHead>
      <Note note={note} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Full access" value={(data?.founders.length ?? 0) + active.filter((m) => m.role === 'OWNER').length} icon="shield_person" />
        <Stat label="Team members" value={active.length} icon="group" />
        <Stat label="Invites waiting" value={waiting.length} icon="schedule_send" />
        <Stat label="Access stopped" value={stopped.length} icon="block" />
      </div>

      {isLoading ? <Loading /> : (
        <div className="space-y-4">
          <section className={card}>
            <h2 className="mb-2 text-[17px] font-bold text-[var(--s-ink)]">Founders</h2>
            <p className="mb-3 text-[13.5px] text-[var(--s-muted)]">Every page, always. This can’t be changed here.</p>
            <ul className="divide-y divide-[var(--s-hair)]">
              {(data?.founders ?? []).map((f) => (
                <li key={f.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={fullName(f)} src={f.avatarUrl} size={40} />
                  <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-semibold text-[var(--s-ink)]">{fullName(f)}{f.id === me?.id && <span className="ml-1.5 text-[13px] font-normal text-[var(--s-faint)]">(you)</span>}</p><p className="truncate text-[13px] text-[var(--s-muted)]">{f.email}</p></div>
                  <span className="text-[13px] text-[var(--s-faint)] max-sm:hidden">Seen {ago(f.lastLoginAt)}</span>
                  <Chip tone="info">Owner</Chip>
                </li>
              ))}
            </ul>
          </section>

          <section className={card}>
            <h2 className="mb-3 text-[17px] font-bold text-[var(--s-ink)]">Team members</h2>
            {!members.length ? <Empty>No one invited yet. Invite your first team member and choose what they can do.</Empty> : (
              <ul className="divide-y divide-[var(--s-hair)]">
                {[...active, ...waiting, ...stopped].map((m) => {
                  const name = m.user ? fullName(m.user) : m.name ?? m.email;
                  const you = m.userId === me?.id;
                  const locked = you || (!full && m.role === 'OWNER') || !can('team');
                  return (
                    <li key={m.id} className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 py-3', m.status === 'REVOKED' && 'opacity-60')}>
                      <Avatar name={name} src={m.user?.avatarUrl} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-[var(--s-ink)]">{name}{you && <span className="ml-1.5 text-[13px] font-normal text-[var(--s-faint)]">(you)</span>}</p>
                        <p className="truncate text-[13px] text-[var(--s-muted)]">{m.email}</p>
                        <p className="mt-1 line-clamp-1 text-[12.5px] text-[var(--s-faint)]">{m.role === 'OWNER' ? 'Every page' : m.pages.map(labelOf).join(' · ')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Chip tone={m.role === 'OWNER' ? 'info' : 'quiet'}>{data?.roles?.[m.role]?.label ?? m.role}</Chip>
                        {m.status === 'INVITED' ? <Chip tone={m.inviteExpired ? 'bad' : 'warn'}>{m.inviteExpired ? 'Invite ran out' : 'Invited'}</Chip>
                          : m.status === 'REVOKED' ? <Chip tone="bad">Stopped</Chip>
                            : <span className="text-[12.5px] text-[var(--s-faint)] max-sm:hidden">Seen {ago(m.user?.lastLoginAt)}</span>}
                        {!locked && (
                          <>
                            {m.status !== 'REVOKED' && <button type="button" onClick={() => setEditing(m)} className={btnInCard}>Edit access</button>}
                            <MoreMenu items={[
                              m.status === 'INVITED' && { label: 'Send the invite again', icon: 'forward_to_inbox', onClick: () => act.mutate({ id: m.id, what: 'resend' }) },
                              m.status !== 'REVOKED' && { label: 'Stop their access', icon: 'block', danger: true, onClick: () => { if (window.confirm(`Stop ${name}’s admin access? They’ll be signed out.`)) act.mutate({ id: m.id, what: 'revoke' }); } },
                              m.status === 'REVOKED' && { label: 'Give access back', icon: 'restart_alt', onClick: () => act.mutate({ id: m.id, what: 'restore' }) },
                            ]} />
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {editing && data && (
        <AccessForm member={editing === 'new' ? null : editing} roles={data.roles} myPages={full ? null : me?.adminPages ?? []}
          onClose={() => setEditing(null)}
          onDone={(text) => { setEditing(null); refresh(); setNote({ ok: true, text }); }} />
      )}
    </div>
  );
}

function AccessForm({ member, roles, myPages, onClose, onDone }: {
  member: AdminMember | null; roles: Record<AdminRoleKey, { label: string; pages: string[] | 'ALL' }>; myPages: string[] | null;
  onClose: () => void; onDone: (text: string) => void;
}) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState(member?.name ?? '');
  const [role, setRole] = useState<AdminRoleKey>(member?.role ?? 'SUPPORT');
  const [pages, setPages] = useState<string[]>(member?.pages.length ? member.pages : (roles.SUPPORT.pages as string[]));
  const [error, setError] = useState('');
  const grantable = (p: string) => !myPages || myPages.includes(p);
  const pick = (r: AdminRoleKey) => { setRole(r); const preset = roles[r].pages; if (preset !== 'ALL' && r !== 'CUSTOM') setPages(preset.filter(grantable)); };
  const toggle = (p: string) => { setRole('CUSTOM'); setPages((x) => (x.includes(p) ? x.filter((y) => y !== p) : [...x, p])); };
  const owner = role === 'OWNER';
  const changed = useMemo(() => !member || member.role !== role || [...member.pages].sort().join() !== [...pages].sort().join() || (member.name ?? '') !== name, [member, role, pages, name]);

  const save = useMutation({
    mutationFn: () => (member
      ? adminTeamApi.update(member.id, { role, pages: owner ? [] : pages, name })
      : adminTeamApi.invite({ email: email.trim(), name: name.trim() || undefined, role, pages: owner ? [] : pages })),
    onSuccess: () => onDone(member ? 'Access saved. It applies the next time they open a page.' : `Invite sent to ${email.trim()}.`),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'That didn’t work.'),
  });

  return (
    <Modal open title={member ? `Access for ${member.user ? fullName(member.user) : member.name ?? member.email}` : 'Invite someone to the team'} wide onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate(); }} className="space-y-5">
        {!member && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className="mb-1.5 block text-[13.5px] font-semibold text-[var(--s-muted)]">Work email</span>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@e-resi.com" className="h-11 w-full rounded-xl border bg-[var(--s-fill)] px-3.5 text-[15px]" /></label>
            <label><span className="mb-1.5 block text-[13.5px] font-semibold text-[var(--s-muted)]">Name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Wanjiru Kamau" className="h-11 w-full rounded-xl border bg-[var(--s-fill)] px-3.5 text-[15px]" /></label>
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-[13.5px] font-semibold text-[var(--s-muted)]">Role</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ROLE_ORDER.filter((r) => r !== 'OWNER' || !myPages).map((r) => (
              <button key={r} type="button" onClick={() => pick(r)} aria-pressed={role === r}
                className={cn('cursor-pointer rounded-xl border-2 p-3 text-left transition-colors', role === r ? 'border-[var(--s-ink)] bg-[var(--s-card)]' : 'border-transparent bg-[var(--s-fill)] hover:border-[var(--s-line)]')}>
                <span className="block text-[14.5px] font-bold text-[var(--s-ink)]">{roles[r].label}</span>
                <span className="mt-0.5 block text-[12.5px] leading-4 text-[var(--s-muted)]">{ROLE_NOTE[r]}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {!owner && (
          <fieldset>
            <legend className="mb-2 flex w-full items-center justify-between text-[13.5px] font-semibold text-[var(--s-muted)]">Pages they can open <span className="font-normal">{pages.length} chosen · the overview is always open</span></legend>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {GROUPS.map((g) => (
                <div key={g.group}>
                  <p className="mb-1 text-[12.5px] font-bold text-[var(--s-faint)]">{g.group}</p>
                  <ul>
                    {g.pages.map((p) => {
                      const on = pages.includes(p.key);
                      const ok = grantable(p.key);
                      return (
                        <li key={p.key}>
                          <button type="button" disabled={!ok} onClick={() => toggle(p.key)} aria-pressed={on} title={ok ? undefined : 'You can only give pages you have'}
                            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-[14px] hover:bg-[var(--s-fill)] disabled:cursor-not-allowed disabled:opacity-40">
                            <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2', on ? 'border-[var(--s-ink)] bg-[var(--s-ink)] text-[var(--s-card)]' : 'border-[var(--s-line)]')}>{on && <Check size={13} strokeWidth={3.2} />}</span>
                            <MaterialIcon name={p.icon} size={17} className="text-[var(--s-muted)]" />
                            <span className="text-[var(--s-ink)]">{p.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </fieldset>
        )}
        {owner && <p className="rounded-xl bg-[#dcefff] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#0b4f8a]">Owners can open every page and manage this team.</p>}

        {error && <p className="rounded-xl bg-[#ffe1e6] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#b3123a]">{error}</p>}
        <div className="flex justify-end gap-2 border-t border-[var(--s-hair)] pt-4">
          <button type="button" onClick={onClose} className={btnInCard}>Cancel</button>
          <button type="submit" disabled={save.isPending || (!owner && !pages.length) || (!!member && !changed)} className={btnRed}>{save.isPending ? 'Saving…' : member ? 'Save access' : 'Send invite'}</button>
        </div>
      </form>
    </Modal>
  );
}
