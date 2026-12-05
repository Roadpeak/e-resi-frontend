'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi, type AuditRow } from '../../../../lib/api/admin';
import { StudioPills } from '../../../../components/studio/studio';
import { Avatar, Empty, Loading, PageHead, SearchBox, card, fullName, words } from '../../../../components/admin/ui';

/** Where a change points, when there is a page for it. */
function linkOf(r: AuditRow) {
  if (!r.targetId) return null;
  if (r.targetType === 'User') return `/admin/users/${r.targetId}`;
  if (r.targetType === 'DeveloperProfile') return `/admin/developers/${r.targetId}`;
  if (r.targetType === 'AgentProfile') return `/admin/agents/${r.targetId}`;
  return null;
}
const AREA: Record<string, string> = { user: 'People', developer: 'People', agent: 'People', property: 'Listings', listing: 'Listings', reel: 'Listings', invoice: 'Money', pricing: 'Money', payment: 'Money', setting: 'Settings', system: 'Settings' };
const areaOf = (action: string) => AREA[action.split('.')[0].toLowerCase()] ?? 'Other';

export default function AdminAuditLog() {
  const [q, setQ] = useState('');
  const [area, setArea] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['admin-audit', 100], queryFn: () => adminApi.audit(100) });
  const rows = useMemo(() => (data?.data ?? []).filter((r) => (!area || areaOf(r.action) === area)
    && (!q || `${r.summary} ${r.action} ${fullName(r.actor)}`.toLowerCase().includes(q.toLowerCase()))), [data, q, area]);
  const days = useMemo(() => {
    const m = new Map<string, AuditRow[]>();
    for (const r of rows) { const k = new Date(r.createdAt).toDateString(); m.set(k, [...(m.get(k) ?? []), r]); }
    return [...m];
  }, [rows]);
  const label = (k: string) => {
    const d = new Date(k); const t = new Date(); const y = new Date(Date.now() - 86_400_000);
    return d.toDateString() === t.toDateString() ? 'Today' : d.toDateString() === y.toDateString() ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <div>
      <PageHead title="Audit log" sub="Every change an admin made, and who made it." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StudioPills onGround label="Area" value={area} onChange={setArea} options={['', 'People', 'Listings', 'Money', 'Settings', 'Other'].map((k) => ({ key: k, label: k || 'Everything' }))} />
        <SearchBox value={q} onChange={setQ} placeholder="Search changes" className="ml-auto max-sm:w-full" />
      </div>
      {isLoading ? <Loading /> : !days.length ? <div className={card}><Empty>No changes recorded here.</Empty></div> : (
        <div className="space-y-5">
          {days.map(([k, list]) => (
            <section key={k}>
              <h2 className="mb-2 text-[14px] font-bold text-[var(--s-muted)]">{label(k)}</h2>
              <ol className={`${card} !py-2`}>
                {list.map((r, i) => {
                  const href = linkOf(r);
                  return (
                    <li key={r.id} className="relative flex gap-3 py-3 pl-1">
                      {i < list.length - 1 && <span aria-hidden className="absolute bottom-0 left-[22px] top-[50px] w-px bg-[var(--s-hair)]" />}
                      <Avatar name={fullName(r.actor) || 'S'} size={36} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14.5px] text-[var(--s-ink)] [overflow-wrap:anywhere]">{r.summary || words(r.action.replace(/\./g, ' '))}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-[var(--s-faint)]">
                          <span className="font-semibold text-[var(--s-muted)]">{fullName(r.actor) || 'System'}</span>
                          <span>{new Date(r.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
                          <span className="rounded bg-[var(--s-fill)] px-1.5 font-mono text-[11.5px]">{r.action}</span>
                          {href && <a href={href} className="font-semibold text-[var(--s-ink)] underline">Open</a>}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
