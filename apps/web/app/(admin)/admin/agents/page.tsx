'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { agentsApi, type AdminAgent, type AgentKind, type KybStatus } from '../../../../lib/api/agents';
import { StudioPills } from '../../../../components/studio/studio';
import { Avatar, Chip, KybMark, Loading, PageHead, Stat, Table, card, day, useFromUrl } from '../../../../components/admin/ui';

const STATUS = [
  { key: 'PENDING', label: 'To check' }, { key: '', label: 'All' }, { key: 'APPROVED', label: 'Verified' },
  { key: 'REJECTED', label: 'Rejected' }, { key: 'NOT_SUBMITTED', label: 'Not sent' },
];
const KIND = [{ key: '', label: 'Agencies and agents' }, { key: 'COMPANY', label: 'Agencies' }, { key: 'INDIVIDUAL', label: 'Independent agents' }];

export default function AdminAgents() {
  const [kybStatus, setKybStatus] = useState('PENDING');
  useFromUrl('kybStatus', setKybStatus);
  const [kind, setKind] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['admin-agents', kybStatus, kind], queryFn: () => agentsApi.adminQueue({ kybStatus: kybStatus as KybStatus | '', kind: kind as AgentKind | '', limit: 100 }) });
  const { data: all } = useQuery({ queryKey: ['admin-agents', '', ''], queryFn: () => agentsApi.adminQueue({ kybStatus: '', kind: '', limit: 100 }) });
  const everyone = all?.data ?? [];
  const n = (f: (a: AdminAgent) => boolean) => everyone.filter(f).length;
  const list = data?.data ?? [];

  return (
    <div>
      <PageHead title="Agents" sub="Agencies and independent agents. Approving lets them appear on e-resi and take clients." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Agents" value={all?.meta.total ?? '–'} icon="support_agent" note={`${n((a) => a.kind === 'COMPANY')} agencies`} />
        <Stat label="Verified" value={n((a) => a.kybStatus === 'APPROVED')} icon="verified" />
        <Stat label="To check" value={n((a) => a.kybStatus === 'PENDING')} icon="pending_actions" hot={n((a) => a.kybStatus === 'PENDING') > 0} />
        <Stat label="Hidden from search" value={n((a) => a.kybStatus === 'APPROVED' && !a.isListed)} icon="visibility_off" />
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        <StudioPills onGround label="Check" value={kybStatus} onChange={setKybStatus} options={STATUS} />
        <StudioPills onGround label="Kind" value={kind} onChange={setKind} options={KIND} />
      </div>
      <div className={card}>
        {isLoading ? <Loading /> : (
          <Table<AdminAgent>
            rows={list} rowKey={(a) => a.id} href={(a) => `/admin/agents/${a.id}`} empty="No agents here."
            cols={[
              { label: 'Agent', cell: (a) => (
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={a.displayName} src={a.kind === 'COMPANY' ? a.logoUrl ?? a.photoUrl : a.photoUrl ?? a.logoUrl} size={40} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--s-ink)]"><span className="truncate">{a.displayName}</span>{a.kybStatus === 'APPROVED' && <KybMark status="APPROVED" size={16} />}</span>
                    <span className="block truncate text-[13px] text-[var(--s-muted)]">{a.user?.email ?? 'No account'}</span>
                  </span>
                </span>
              ) },
              { label: 'Kind', hideSm: true, cell: (a) => <span className="text-[13.5px] text-[var(--s-text)]">{a.kind === 'COMPANY' ? 'Agency' : 'Independent'}</span> },
              { label: 'Check', cell: (a) => (a.kybStatus === 'APPROVED' ? (a.isListed ? <span className="text-[13.5px] text-[var(--s-muted)]">Verified</span> : <Chip tone="warn">Hidden</Chip>) : <KybMark status={a.kybStatus} />) },
              { label: 'Papers', className: 'text-right tabular-nums', hideSm: true, cell: (a) => a.kybDocuments?.length ?? 0 },
              { label: 'Areas', hideSm: true, cell: (a) => <span className="line-clamp-1 text-[13.5px] text-[var(--s-muted)]">{a.serviceAreas.join(', ') || '–'}</span> },
              { label: 'Joined', hideSm: true, cell: (a) => <span className="text-[13.5px] text-[var(--s-muted)]">{day(a.createdAt)}</span> },
            ]}
          />
        )}
      </div>
    </div>
  );
}
