'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../../../../lib/api/client';
import { Avatar, Chip, Empty, Loading, PageHead, SearchBox, Stat, Tabs, Verified, ago, card } from '../../../../components/admin/ui';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { cn } from '../../../../lib/utils';

interface Member { id: string; name: string | null; email: string; status: 'ACTIVE' | 'INVITED'; pages: number; invitedAt: string; lastActiveAt: string | null }
interface Company {
  kind: 'DEVELOPER' | 'AGENCY'; id: string; name: string; logoUrl: string | null; verified: boolean; userId: string; lastSeenAt: string | null; listings: number;
  members: Member[]; active: number; invited: number; lastTeamActivity: string | null;
}
interface Sum { total: number; withTeam: number; members: number; active: number }

type Show = 'all' | 'with' | 'without';
type Kind = 'all' | 'DEVELOPER' | 'AGENCY';

/** Which developers and agencies work on e-resi as a team, and how many people each has. */
export default function CompanyTeams() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'company-teams'],
    queryFn: () => apiClient.get<{ summary: { developers: Sum; agencies: Sum }; rows: Company[] }>('/admin/company-teams'),
  });
  const [show, setShow] = useState<Show>('all');
  const [kind, setKind] = useState<Kind>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => (data?.rows ?? []).filter((r) =>
    (kind === 'all' || r.kind === kind)
    && (show === 'all' || (show === 'with' ? r.members.length > 0 : r.members.length === 0))
    && (!q || r.name.toLowerCase().includes(q.toLowerCase()))), [data, kind, show, q]);

  if (isLoading || !data) return <Loading />;
  const { developers: d, agencies: a } = data.summary;
  const all = data.rows;
  const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '–');

  return (
    <div>
      <PageHead title="Teams" sub="Developers and agencies that have added people to work with them on e-resi, and how many." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Developers with a team" value={`${d.withTeam} of ${d.total}`} icon="apartment" note={`${pct(d.withTeam, d.total)} of developers`} />
        <Stat label="Agencies with a team" value={`${a.withTeam} of ${a.total}`} icon="support_agent" note={`${pct(a.withTeam, a.total)} of agencies`} />
        <Stat label="Team members" value={(d.members + a.members).toLocaleString()} icon="groups" note={`${(d.active + a.active).toLocaleString()} signed in, ${(d.members + a.members - d.active - a.active).toLocaleString()} invited`} />
        <Stat label="Biggest team" value={all[0]?.members.length ?? 0} icon="trophy" note={all[0]?.members.length ? all[0].name : 'No teams yet'} />
      </div>

      <Tabs value={show} onChange={setShow} tabs={[
        { key: 'all', label: 'All', count: all.filter((r) => kind === 'all' || r.kind === kind).length },
        { key: 'with', label: 'With a team', count: all.filter((r) => r.members.length && (kind === 'all' || r.kind === kind)).length },
        { key: 'without', label: 'No team yet', count: all.filter((r) => !r.members.length && (kind === 'all' || r.kind === kind)).length },
      ]} />

      <div className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {([['all', 'Everyone'], ['DEVELOPER', 'Developers'], ['AGENCY', 'Agencies']] as const).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
                className={cn('h-9 cursor-pointer rounded-full px-3.5 text-[13.5px] font-semibold', kind === k ? 'bg-[var(--s-ink)] text-white' : 'bg-[var(--s-fill)] text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]')}>{l}</button>
            ))}
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Search by name" className="w-full sm:w-64" />
        </div>
        {!rows.length ? <Empty>Nobody here.</Empty> : (
          <ul className="divide-y divide-[var(--s-hair)]">
            {rows.map((r) => {
              const isOpen = open === r.id;
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => setOpen(isOpen ? null : r.id)} aria-expanded={isOpen} disabled={!r.members.length}
                    className={cn('flex w-full items-center gap-3 py-3 text-left', r.members.length && 'cursor-pointer')}>
                    <Avatar name={r.name} src={r.logoUrl} size={40} square />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5"><span className="truncate text-[14.5px] font-semibold text-[var(--s-ink)]">{r.name}</span>{r.verified && <Verified size={15} />}</span>
                      <span className="block truncate text-[12.5px] text-[var(--s-faint)]">{r.kind === 'DEVELOPER' ? 'Developer' : 'Agency'} · {r.listings} live listing{r.listings === 1 ? '' : 's'}{r.lastSeenAt ? ` · owner seen ${ago(r.lastSeenAt)}` : ''}</span>
                    </span>
                    <span className="hidden shrink-0 text-right text-[12.5px] text-[var(--s-faint)] sm:block">{r.lastTeamActivity ? `Team active ${ago(r.lastTeamActivity)}` : r.members.length ? 'No team activity yet' : ''}</span>
                    {r.members.length
                      ? <span className="flex shrink-0 items-center gap-1.5"><Chip tone="good">{r.members.length} {r.members.length === 1 ? 'person' : 'people'}</Chip>{r.invited > 0 && <Chip tone="warn">{r.invited} invited</Chip>}<MaterialIcon name={isOpen ? 'expand_less' : 'expand_more'} size={20} className="text-[var(--s-faint)]" /></span>
                      : <Chip tone="quiet">No team</Chip>}
                  </button>
                  {isOpen && (
                    <ul className="mb-3 ml-[52px] space-y-1.5 rounded-xl bg-[var(--s-fill)] p-3">
                      {r.members.map((m) => (
                        <li key={m.id} className="flex items-center gap-3 text-[13.5px]">
                          <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-[var(--s-ink)]">{m.name ?? m.email}</span><span className="block truncate text-[12px] text-[var(--s-faint)]">{m.name ? `${m.email} · ` : ''}{m.pages} page{m.pages === 1 ? '' : 's'} · invited {ago(m.invitedAt)}</span></span>
                          <span className="shrink-0 text-[12px] text-[var(--s-faint)]">{m.lastActiveAt ? `active ${ago(m.lastActiveAt)}` : 'not active yet'}</span>
                          <Chip tone={m.status === 'ACTIVE' ? 'good' : 'warn'}>{m.status === 'ACTIVE' ? 'Signed in' : 'Invited'}</Chip>
                        </li>
                      ))}
                      <li className="pt-1"><a href={`/admin/users/${r.userId}`} className="text-[12.5px] font-semibold text-[var(--s-ink)] underline">Open the owner’s account</a></li>
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
