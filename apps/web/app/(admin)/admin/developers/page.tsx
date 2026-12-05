'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { peopleApi, type AdminDeveloper } from '../../../../lib/api/admin';
import { StudioPills } from '../../../../components/studio/studio';
import { Avatar, Chip, KybMark, Loading, PageHead, Stat, Table, card, day, useFromUrl } from '../../../../components/admin/ui';

const FILTERS = [
  { key: '', label: 'All' }, { key: 'PENDING', label: 'To check' }, { key: 'APPROVED', label: 'Verified' },
  { key: 'REJECTED', label: 'Rejected' }, { key: 'NOT_SUBMITTED', label: 'Not sent' },
];

export default function AdminDevelopers() {
  const [kybStatus, setKybStatus] = useState('');
  useFromUrl('kybStatus', setKybStatus);
  const { data, isLoading } = useQuery({ queryKey: ['admin-developers', kybStatus], queryFn: () => peopleApi.developers({ kybStatus, limit: 100 }) });
  const { data: waiting } = useQuery({ queryKey: ['admin-developers', 'PENDING'], queryFn: () => peopleApi.developers({ kybStatus: 'PENDING', limit: 1 }) });
  const { data: all } = useQuery({ queryKey: ['admin-developers', ''], queryFn: () => peopleApi.developers({ limit: 100 }) });
  const list = data?.data ?? [];
  const everyone = all?.data ?? [];
  const verified = everyone.filter((d) => d.kybStatus === 'APPROVED').length;
  const listings = everyone.reduce((n, d) => n + (d._count?.properties ?? 0), 0);

  return (
    <div>
      <PageHead title="Developers" sub="Companies that build and sell. Check their papers before they can publish." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Companies" value={all?.meta.total ?? '–'} icon="apartment" />
        <Stat label="Verified" value={verified} icon="verified" />
        <Stat label="To check" value={waiting?.meta.total ?? '–'} icon="pending_actions" hot={!!waiting?.meta.total} />
        <Stat label="Developments" value={listings} icon="domain" />
      </div>
      <div className="mb-3"><StudioPills onGround label="Show" value={kybStatus} onChange={setKybStatus} options={FILTERS} /></div>
      <div className={card}>
        {isLoading ? <Loading /> : (
          <Table<AdminDeveloper>
            rows={list} rowKey={(d) => d.id} href={(d) => `/admin/developers/${d.id}`} empty="No companies here."
            cols={[
              { label: 'Company', cell: (d) => (
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={d.companyName} src={(d as AdminDeveloper & { logoUrl?: string | null }).logoUrl} size={40} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--s-ink)]"><span className="truncate">{d.companyName}</span>{d.kybStatus === 'APPROVED' && <KybMark status="APPROVED" size={16} />}</span>
                    <span className="block truncate text-[13px] text-[var(--s-muted)]">{d.user?.email ?? 'No account'}</span>
                  </span>
                </span>
              ) },
              { label: 'Check', cell: (d) => (d.kybStatus === 'APPROVED' ? <span className="text-[13.5px] text-[var(--s-muted)]">Verified</span> : <KybMark status={d.kybStatus} />) },
              { label: 'Developments', className: 'text-right tabular-nums', cell: (d) => d._count?.properties ?? 0 },
              { label: 'Rentals', className: 'text-right tabular-nums', hideSm: true, cell: (d) => d._count?.rentListings ?? 0 },
              { label: 'Account', hideSm: true, cell: (d) => (d.user && !d.user.isActive ? <Chip tone="bad">Suspended</Chip> : <span className="text-[13.5px] text-[var(--s-muted)]">Active</span>) },
              { label: 'Joined', hideSm: true, cell: (d) => <span className="text-[13.5px] text-[var(--s-muted)]">{day(d.createdAt)}</span> },
            ]}
          />
        )}
      </div>
    </div>
  );
}
