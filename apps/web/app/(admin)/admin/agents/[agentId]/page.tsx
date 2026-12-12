'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../../components/dashboard/MaterialIcon';
import {
  agentsApi,
  COMPANY_DOCUMENT_TYPES,
  INDIVIDUAL_DOCUMENT_TYPES,
  SPECIALTY_LABELS,
  type AgentSpecialty,
} from '../../../../../lib/api/agents';
import { ApiError } from '../../../../../lib/api/client';
import { InviteAgentCard } from '../../../../../components/admin/InviteAgentCard';
import { Avatar, Card, Empty, Facts, KybMark, Loading, Note, PageHead, Row, Verified, btnInCard, btnQuiet, btnRed, card, fullName } from '../../../../../components/admin/ui';
import { FreeAccountCard } from '../../../../../components/admin/FreeAccountCard';
import { AgentBadgeCard } from '../../../../../components/admin/AgentBadgeCard';

const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/** "COMPANY_REGISTRATION" → "Company registration", when we have no label. */
const humanise = (k: string) =>
  k.replace(/[_-]/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase()).trim();

/** Images preview inline; PDFs and everything else open in a new tab. */
const isImage = (url: string) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(url);

export default function AdminAgentDetail() {
  const { agentId } = useParams<{ agentId: string }>();
  const queryClient = useQueryClient();

  const [reason, setReason] = useState('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const { data: agent, isLoading } = useQuery({
    queryKey: ['admin-agent', agentId],
    queryFn: () => agentsApi.adminGet(agentId),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['admin-agent', agentId] });
    queryClient.invalidateQueries({ queryKey: ['admin-agents'] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  }

  const review = useMutation({
    mutationFn: (status: 'APPROVED' | 'REJECTED') =>
      agentsApi.adminReview(agentId, status, reason.trim() || undefined),
    onSuccess: (a) => {
      invalidate();
      setError('');
      setReason('');
      setToast(`Verification ${a.kybStatus.toLowerCase()}`);
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Review failed'),
  });

  const setListed = useMutation({
    mutationFn: (isListed: boolean) => agentsApi.adminSetListed(agentId, isListed),
    onSuccess: (a) => {
      invalidate();
      setError('');
      setToast(a.isListed ? 'Agent is now listed publicly' : 'Agent hidden from the directory');
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not change listing'),
  });

  if (isLoading) return <Loading />;
  if (!agent) return <Empty>Agent not found.</Empty>;

  const owner = agent.user;
  const isCompany = agent.kind === 'COMPANY';
  const avatar = isCompany ? agent.logoUrl : agent.photoUrl;
  const documents = agent.kybDocuments ?? [];

  // Required documents differ by kind, so "missing" is only meaningful against
  // the right list — an individual is not missing a certificate of incorporation.
  const expected = isCompany ? COMPANY_DOCUMENT_TYPES : INDIVIDUAL_DOCUMENT_TYPES;
  const supplied = new Set(documents.map((d) => d.type));
  const missingRequired = expected.filter(
    (t) => 'required' in t && t.required && !supplied.has(t.value),
  );

  const approved = agent.kybStatus === 'APPROVED';
  const decide = (
    <Card title={approved ? 'Verified' : 'Your decision'} className={agent.kybStatus === 'PENDING' ? 'ring-2 ring-[var(--s-red)]' : ''}>
      {agent.kybReviewedAt && <p className="-mt-1 mb-2 text-[13px] text-[var(--s-muted)]">Last decided {date(agent.kybReviewedAt)}</p>}
      {agent.kybRejectionReason && <p className="mb-3 rounded-xl bg-[#ffe1e6] px-3 py-2 text-[13.5px] text-[#b3123a]">“{agent.kybRejectionReason}”</p>}
      <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="A note for them (needed when you reject)" className="w-full resize-none rounded-xl border bg-[var(--s-fill)] px-3 py-2 text-[14px]" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => { setError(''); review.mutate('APPROVED'); }} disabled={review.isPending || approved} className={`${btnRed} justify-center`}>Approve</button>
        <button type="button" disabled={review.isPending} className={`${btnInCard} justify-center !text-[var(--s-red-text)]`}
          onClick={() => { if (!reason.trim()) { setError('Add a note saying what they need to fix.'); return; } setError(''); review.mutate('REJECTED'); }}>Reject</button>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--s-hair)] pt-4">
        <span className="min-w-0">
          <span className="block text-[14.5px] font-semibold text-[var(--s-ink)]">Shown in search</span>
          <span className="block text-[13px] text-[var(--s-muted)]">{agent.isListed ? 'People can find them.' : agent.suspendedAt ? `Hidden since ${date(agent.suspendedAt)}, fee not paid.` : approved ? 'Hidden.' : 'Approve them first.'}</span>
        </span>
        <button type="button" role="switch" aria-checked={agent.isListed} aria-label="Shown in search" disabled={setListed.isPending || !approved} onClick={() => { setError(''); setListed.mutate(!agent.isListed); }}
          className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-40 ${agent.isListed ? 'bg-[#0f7b3a]' : 'bg-[var(--s-line)]'}`}>
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${agent.isListed ? 'left-6' : 'left-1'}`} />
        </button>
      </div>
    </Card>
  );

  return (
    <div>
      <PageHead back={{ href: '/admin/agents', label: 'Agents' }} title={agent.displayName}
        sub={<span className="flex flex-wrap items-center gap-2">{approved && !agent.badgeRemovedAt ? <span className="flex items-center gap-1 font-semibold text-[var(--s-ink)]"><Verified size={16} /> Verified</span> : approved ? <span className="font-semibold text-[var(--s-red-text)]">Badge paused</span> : <KybMark status={agent.kybStatus} />}<span>·</span><span>{isCompany ? 'Agency' : 'Independent agent'}</span><span>·</span><span>Joined {date(agent.createdAt)}</span></span>}>
        <a href={`/agents/${agent.id}`} target="_blank" rel="noreferrer" className={btnQuiet}>Public page</a>
        {owner?.id && <Link href={`/admin/users/${owner.id}`} className={btnQuiet}>Open account</Link>}
      </PageHead>
      <Note note={toast ? { ok: true, text: toast } : error ? { ok: false, text: error } : null} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className={`${card} flex flex-wrap items-center gap-4`}>
            <Avatar name={agent.displayName} src={avatar} size={72} square={isCompany} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[19px] font-bold text-[var(--s-ink)]">{agent.displayName}{approved && !agent.badgeRemovedAt && <Verified size={18} />}</p>
              {agent.bio && <p className="mt-1 line-clamp-3 text-[14px] leading-[21px] text-[var(--s-text)]">{agent.bio}</p>}
              {agent.specialties.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{agent.specialties.map((sp: AgentSpecialty) => <span key={sp} className="rounded-full bg-[var(--s-fill)] px-2.5 py-0.5 text-[12.5px] font-medium text-[var(--s-text)]">{SPECIALTY_LABELS[sp] ?? humanise(sp)}</span>)}</div>}
            </div>
          </section>
          {agent.specialties.length === 0 && <Note note={{ ok: false, text: 'No specialties picked, so they won’t show up when people look for help, even once approved.' }} />}

          <div className="lg:hidden">{decide}</div>

          <Card title="Papers" action={<span className="text-[13px] text-[var(--s-muted)]">{documents.length} sent</span>}>
            {documents.length === 0 ? <Empty>Nothing sent yet. There’s nothing to approve until they upload their papers.</Empty> : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {documents.map((doc, i) => {
                  const label = doc.label || expected.find((t) => t.value === doc.type)?.label || humanise(doc.type);
                  return (
                    <li key={`${doc.type}-${i}`} className="overflow-hidden rounded-xl bg-[var(--s-fill)]">
                      {isImage(doc.url) ? (
                        // eslint-disable-next-line @next/next/no-img-element -- arbitrary uploaded host
                        <a href={doc.url} target="_blank" rel="noreferrer noopener" className="block bg-[var(--s-card)]"><img src={doc.url} alt={label} className="h-44 w-full object-contain" /></a>
                      ) : <a href={doc.url} target="_blank" rel="noreferrer noopener" className="flex h-44 items-center justify-center bg-[var(--s-tile)]"><MaterialIcon name="description" size={42} className="text-[var(--s-faint)]" /></a>}
                      <div className="flex items-center gap-2 p-3"><span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-[var(--s-ink)]">{label}</span><a href={doc.url} target="_blank" rel="noreferrer noopener" className={btnQuiet}>Open</a></div>
                    </li>
                  );
                })}
              </ul>
            )}
            {missingRequired.length > 0 && <p className="mt-3 text-[13px] font-semibold text-[var(--s-red-text)]">Still missing: {missingRequired.map((t) => t.label.toLowerCase()).join(', ')}</p>}
          </Card>

          <Card title="Profile">
            <Facts items={[
              ['Trading name', agent.displayName],
              ['Kind', isCompany ? 'Agency' : 'Independent agent'],
              ...(isCompany ? [['Registration number', agent.registrationNumber || '–'] as [string, string]] : []),
              ['Experience', agent.yearsExperience != null ? `${agent.yearsExperience} years` : '–'],
              ['Website', agent.website ? <a href={agent.website} target="_blank" rel="noreferrer noopener" className="underline">{agent.website.replace(/^https?:\/\//, '')}</a> : '–'],
              ['Office', agent.officeAddress || '–'],
              ['Based in', agent.location || '–'],
              ['Areas', agent.serviceAreas.length ? agent.serviceAreas.join(', ') : '–'],
            ]} />
          </Card>
        </div>

        <div className="space-y-4">
          <div className="max-lg:hidden">{decide}</div>
          <AgentBadgeCard agent={agent} />
          {agent.kybStatus === 'NOT_SUBMITTED' && <InviteAgentCard key={agent.id} agent={agent} />}
          <Card title="Account owner">
            {owner ? <Row href={owner.id ? `/admin/users/${owner.id}` : `/admin/users?q=${encodeURIComponent(owner.email)}`} lead={<Avatar name={fullName(owner)} size={40} />} title={fullName(owner)} sub={[owner.email, owner.phone].filter(Boolean).join(' · ')} /> : <Empty>No account linked.</Empty>}
          </Card>
          {owner?.id && <FreeAccountCard userId={owner.id} />}
          <Card title="How people reach them">
            <Facts items={[['Phone', agent.phone || '–'], ['WhatsApp', agent.whatsapp || '–'], ['Email', agent.email || '–']]} />
          </Card>
        </div>
      </div>
    </div>
  );
}
