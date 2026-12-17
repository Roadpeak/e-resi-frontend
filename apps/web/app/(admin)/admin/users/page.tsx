'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { peopleApi } from '../../../../lib/api/admin';
import { StudioPills } from '../../../../components/studio/studio';
import { Avatar, Chip, Empty, Loading, PageHead, ago, btnQuiet, card, fullName, useFromUrl, words } from '../../../../components/admin/ui';
import Link from 'next/link';

const ROLES = [
  { key: '', label: 'Everyone' }, { key: 'BUYER', label: 'Buyers' }, { key: 'INVESTOR', label: 'Investors' }, { key: 'TENANT', label: 'Tenants' }, { key: 'LANDLORD', label: 'Landlords' },
  { key: 'AGENT', label: 'Agents' }, { key: 'DEVELOPER', label: 'Developers' }, { key: 'ADMIN', label: 'Admins' },
];
const STATUS = [{ key: '', label: 'Any status' }, { key: 'active', label: 'Active' }, { key: 'suspended', label: 'Suspended' }];

export default function AdminUsers() {
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  useFromUrl('q', setTyped);
  useFromUrl('role', setRole);
  useEffect(() => { const t = setTimeout(() => { setQ(typed.trim()); setPage(1); }, 250); return () => clearTimeout(t); }, [typed]);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin-users', q, role, status, page],
    queryFn: () => peopleApi.users({ q, role, status, page, limit: 30 }),
    placeholderData: (prev) => prev,
  });
  const users = data?.data ?? [];
  const pages = data?.meta.totalPages ?? 1;

  return (
    <div>
      <PageHead title="Users" sub={data ? `${data.meta.total.toLocaleString()} ${data.meta.total === 1 ? 'person' : 'people'}` : ' '} />

      <div className="mb-4 space-y-3">
        <label className="dash-search flex h-11 max-w-xl items-center gap-2.5 rounded-full bg-[var(--s-card)] px-4">
          <Search size={17} className="text-[var(--s-faint)]" />
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search by name, email or phone" className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-[var(--s-faint)]" />
        </label>
        <div className="flex flex-wrap gap-2">
          <StudioPills onGround label="Role" value={role} onChange={(v) => { setRole(v); setPage(1); }} options={ROLES} />
          <StudioPills onGround label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS} />
        </div>
      </div>

      <div className={`${card} !p-0 transition-opacity ${isFetching ? 'opacity-70' : ''}`}>
        {isLoading ? <Loading /> : users.length === 0 ? <Empty>No one matches.</Empty> : (
          <>
            <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-[var(--s-hair)] px-5 py-3 text-[13px] font-semibold text-[var(--s-faint)] md:grid">
              <span>Person</span><span>Role</span><span>Status</span><span>Last seen</span>
            </div>
            <ul className="divide-y divide-[var(--s-hair)]">
              {users.map((u) => (
                <li key={u.id}>
                  <Link href={`/admin/users/${u.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 transition-colors hover:bg-[var(--s-tile)] md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <span className="flex min-w-0 items-center gap-3">
                      <Avatar name={fullName(u)} src={u.avatarUrl} size={40} />
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold text-[var(--s-ink)]">{fullName(u) || '–'}</span>
                        <span className="block truncate text-[13.5px] text-[var(--s-muted)]">{(u.developerProfile?.companyName ?? u.agentProfile?.displayName) ? `${u.developerProfile?.companyName ?? u.agentProfile?.displayName} · ` : ''}{u.email}</span>
                      </span>
                    </span>
                    <span className="text-[14px] font-medium text-[var(--s-text)] max-md:hidden">{words(u.role)}</span>
                    <span>{!u.isActive ? <Chip tone="bad">Suspended</Chip> : u.emailVerified ? <Chip tone="good">Active</Chip> : <Chip tone="warn">Email not confirmed</Chip>}</span>
                    <span className="text-[13.5px] text-[var(--s-muted)] max-md:col-span-2 max-md:pl-[52px]"><span className="md:hidden">{words(u.role)} · </span>{u.lastLoginAt ? ago(u.lastLoginAt) : `Joined ${ago(u.createdAt)}`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={btnQuiet}>Back</button>
          <span className="text-[14px] text-[var(--s-muted)]">Page {page} of {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={btnQuiet}>Next</button>
        </div>
      )}
    </div>
  );
}
