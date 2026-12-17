'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { commsApi, SOURCE_LABEL, type Audience, type EmailKind } from '../../../lib/api/comms';
import { cn } from '../../../lib/utils';

const ROLES: [string, string][] = [['BUYER', 'Buyers'], ['INVESTOR', 'Investors'], ['TENANT', 'Tenants'], ['LANDLORD', 'Landlords'], ['AGENT', 'Agents'], ['DEVELOPER', 'Developers']];
const KYB: [string, string][] = [['APPROVED', 'Verified'], ['PENDING', 'Being checked'], ['NOT_SUBMITTED', 'Not sent papers'], ['REJECTED', 'Rejected']];
const pill = (on: boolean) => cn('h-8 cursor-pointer rounded-full px-3 text-[13.5px] font-semibold transition-colors', on ? 'bg-[var(--s-ink)] text-[var(--s-card)]' : 'bg-[var(--s-fill)] text-[var(--s-muted)] hover:bg-[var(--s-fill-hover)]');

function Section({ on, onToggle, title, sub, children }: { on: boolean; onToggle: () => void; title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className={cn('rounded-xl border-2 transition-colors', on ? 'border-[var(--s-ink)]' : 'border-transparent bg-[var(--s-fill)]')}>
      <button type="button" onClick={onToggle} aria-pressed={on} className="flex w-full cursor-pointer items-center gap-3 p-3 text-left">
        <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2', on ? 'border-[var(--s-ink)] bg-[var(--s-ink)] text-[var(--s-card)]' : 'border-[var(--s-line)] bg-[var(--s-card)]')}>{on && <Check size={13} strokeWidth={3.2} />}</span>
        <span className="min-w-0"><span className="block text-[14.5px] font-bold text-[var(--s-ink)]">{title}</span><span className="block text-[12.5px] text-[var(--s-muted)]">{sub}</span></span>
      </button>
      {on && children && <div className="space-y-3 px-3 pb-3 pl-11">{children}</div>}
    </div>
  );
}

/** Who gets the email, with a live count of how many people that is. */
export function AudiencePicker({ value, onChange, kind }: { value: Audience; onChange: (a: Audience) => void; kind: EmailKind }) {
  const u = value.users;
  const setU = (patch: Partial<NonNullable<Audience['users']>>) => onChange({ ...value, users: { ...(u ?? {}), ...patch } });
  const toggle = <T,>(list: T[] | undefined, x: T) => (list?.includes(x) ? list.filter((y) => y !== x) : [...(list ?? []), x]);
  const { data: tags } = useQuery({ queryKey: ['comms', 'contacts', '', '', 1], queryFn: () => commsApi.contacts({}) });
  const [pasted, setPasted] = useState((value.emails ?? []).join('\n'));
  useEffect(() => { const t = setTimeout(() => onChange({ ...value, emails: pasted.split(/[\s,;]+/).map((e) => e.trim()).filter((e) => e.includes('@')) }), 400); return () => clearTimeout(t); }, [pasted]); // eslint-disable-line react-hooks/exhaustive-deps

  const [debounced, setDebounced] = useState(value);
  useEffect(() => { const t = setTimeout(() => setDebounced(value), 400); return () => clearTimeout(t); }, [value]);
  const { data: count, isFetching } = useQuery({ queryKey: ['comms', 'count', debounced, kind], queryFn: () => commsApi.count(debounced, kind), placeholderData: (p) => p });
  const activity = u?.activeWithinDays ? `a${u.activeWithinDays}` : u?.inactiveForDays ? `i${u.inactiveForDays}` : '';
  const agentsOrDevs = !u?.roles?.length || u.roles.some((r) => r === 'AGENT' || r === 'DEVELOPER');

  return (
    <div className="space-y-2.5">
      <Section on={!!u} onToggle={() => onChange({ ...value, users: u ? null : {} })} title="People on e-resi" sub="Everyone with an account, or just some of them">
        <div><p className="mb-1.5 text-[12.5px] font-semibold text-[var(--s-faint)]">Who</p>
          <div className="flex flex-wrap gap-1.5"><button type="button" className={pill(!u?.roles?.length)} onClick={() => setU({ roles: [] })}>Everyone</button>
            {ROLES.map(([k, l]) => <button key={k} type="button" className={pill(!!u?.roles?.includes(k))} onClick={() => setU({ roles: toggle(u?.roles, k) })}>{l}</button>)}</div></div>
        <div><p className="mb-1.5 text-[12.5px] font-semibold text-[var(--s-faint)]">Last seen</p>
          <div className="flex flex-wrap gap-1.5">
            {([['', 'Any time'], ['a30', 'In the last 30 days'], ['i30', 'Not for 30 days'], ['i90', 'Not for 90 days']] as const).map(([k, l]) => (
              <button key={k} type="button" className={pill(activity === k)} onClick={() => setU({ activeWithinDays: k.startsWith('a') ? Number(k.slice(1)) : undefined, inactiveForDays: k.startsWith('i') ? Number(k.slice(1)) : undefined })}>{l}</button>
            ))}</div></div>
        <div><p className="mb-1.5 text-[12.5px] font-semibold text-[var(--s-faint)]">Joined</p>
          <div className="flex flex-wrap gap-1.5">
            {([[0, 'Any time'], [7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 90 days']] as const).map(([d, l]) => <button key={d} type="button" className={pill((u?.joinedWithinDays ?? 0) === d)} onClick={() => setU({ joinedWithinDays: d || undefined })}>{l}</button>)}</div></div>
        {agentsOrDevs && <div><p className="mb-1.5 text-[12.5px] font-semibold text-[var(--s-faint)]">Agents and developers whose checks are</p>
          <div className="flex flex-wrap gap-1.5"><button type="button" className={pill(!u?.kyb?.length)} onClick={() => setU({ kyb: [] })}>Any</button>
            {KYB.map(([k, l]) => <button key={k} type="button" className={pill(!!u?.kyb?.includes(k))} onClick={() => setU({ kyb: toggle(u?.kyb, k) })}>{l}</button>)}</div></div>}
        <label className="flex cursor-pointer items-center gap-2 text-[13.5px] text-[var(--s-ink)]"><input type="checkbox" checked={!!u?.verifiedOnly} onChange={(e) => setU({ verifiedOnly: e.target.checked })} className="h-4 w-4 accent-[var(--s-red)]" /> Only people who confirmed their email</label>
      </Section>

      <Section on={!!value.contacts} onToggle={() => onChange({ ...value, contacts: value.contacts ? null : {} })} title="Your contacts" sub={`People you added who may not have an account${tags?.total ? ` · ${tags.total}` : ''}`}>
        {tags?.tags.length ? (
          <div className="flex flex-wrap gap-1.5"><button type="button" className={pill(!value.contacts?.tags?.length)} onClick={() => onChange({ ...value, contacts: { tags: [] } })}>All contacts</button>
            {tags.tags.map((t) => <button key={t.name} type="button" className={pill(!!value.contacts?.tags?.includes(t.name))} onClick={() => onChange({ ...value, contacts: { tags: toggle(value.contacts?.tags, t.name) } })}>{t.name} <span className="opacity-60">{t.count}</span></button>)}</div>
        ) : <p className="text-[13px] text-[var(--s-muted)]">No tags yet. Add contacts on the Contacts tab.</p>}
      </Section>

      <Section on={!!value.owners} onToggle={() => onChange({ ...value, owners: !value.owners })} title="Owners of listings we run" sub="Developers and landlords whose homes e-resi lists for them" />
      <Section on={!!value.invited} onToggle={() => onChange({ ...value, invited: !value.invited })} title="Invited, not joined yet" sub="Agents and developers who got a personal invite" />
      <Section on={value.emails !== undefined && (value.emails.length > 0 || pasted.length > 0)} onToggle={() => { if (pasted) { setPasted(''); onChange({ ...value, emails: [] }); } else setPasted(' '); }} title="Specific addresses" sub="Type or paste emails, one per line">
        <textarea value={pasted.trimStart()} onChange={(e) => setPasted(e.target.value)} rows={4} placeholder="grace@example.com" className="w-full resize-y rounded-lg border bg-[var(--s-card)] px-3 py-2 font-mono text-[13px]" />
      </Section>

      <div className={cn('rounded-xl bg-[var(--s-ink)] p-3.5 text-[var(--s-card)] transition-opacity', isFetching && 'opacity-80')}>
        <p className="text-[24px] font-bold leading-8">{count ? count.total.toLocaleString() : '–'} <span className="text-[15px] font-semibold opacity-80">{count?.total === 1 ? 'person' : 'people'}</span></p>
        {count && <p className="text-[12.5px] opacity-80">{Object.entries(count.bySource).map(([k, n]) => `${n} ${SOURCE_LABEL[k]?.toLowerCase() ?? k}`).join(' · ') || 'Pick who gets it'}{count.unsubscribed ? ` · ${count.unsubscribed} unsubscribed, skipped` : ''}</p>}
      </div>
    </div>
  );
}
