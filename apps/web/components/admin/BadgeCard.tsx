'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { agentsApi, BADGE_REQUIREMENT_LABELS, type AdminAgent, type BadgeRequirement, type BadgeSubmission } from '../../lib/api/agents';
import { peopleApi } from '../../lib/api/admin';
import { ApiError } from '../../lib/api/client';
import { Card, Verified, btnInCard, btnRed } from './ui';

const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/**
 * The blue verified badge, separate from listing. Pausing it keeps the agent
 * in the directory but drops the trust mark until they send what is asked
 * for; the reason and the list go to them by notification and email.
 */
interface BadgeSubject {
  id: string; kybStatus: string; badgeRemovedAt?: string | null; badgeRemovedReason?: string | null;
  badgeRequirements?: BadgeRequirement[]; badgeSubmission?: BadgeSubmission | null; badgeSubmittedAt?: string | null;
}

export function AgentBadgeCard({ agent }: { agent: AdminAgent }) {
  return <BadgeCard subject={agent} keys={[['admin-agent', agent.id], ['admin-agents']]}
    save={(body) => agentsApi.adminSetBadge(agent.id, body)} />;
}

export function DeveloperBadgeCard({ developer }: { developer: BadgeSubject }) {
  return <BadgeCard subject={developer} keys={[['admin-developer', developer.id], ['admin-developers']]}
    save={(body) => peopleApi.setDeveloperBadge(developer.id, body)} />;
}

type SaveBody = { verified: true } | { verified: false; reason: string; requirements: BadgeRequirement[] };

function BadgeCard({ subject: agent, keys, save: send }: { subject: BadgeSubject; keys: string[][]; save: (body: SaveBody) => Promise<unknown> }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [needs, setNeeds] = useState<BadgeRequirement[]>([]);
  const [error, setError] = useState('');

  const save = useMutation({
    mutationFn: (verified: boolean) => send(verified ? { verified: true } : { verified: false, reason: reason.trim(), requirements: needs }),
    onSuccess: () => {
      keys.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      setOpen(false); setReason(''); setNeeds([]); setError('');
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not change the badge'),
  });

  if (agent.kybStatus !== 'APPROVED') return null;
  const paused = !!agent.badgeRemovedAt;
  const sent = agent.badgeSubmission;

  return (
    <Card title="Verified badge">
      {!paused ? (
        <>
          <p className="flex items-center gap-1.5 text-[14px] text-[var(--s-text)]"><Verified size={16} /> Showing on their page, listings, reels and Advisor results.</p>
          {!open ? (
            <button type="button" onClick={() => setOpen(true)} className={`${btnInCard} mt-3 w-full justify-center !text-[var(--s-red-text)]`}>Remove badge</button>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-[13px] text-[var(--s-muted)]">They stay listed. We tell them why and what to send.</p>
              <div className="space-y-1.5">
                {(Object.keys(BADGE_REQUIREMENT_LABELS) as BadgeRequirement[]).map((k) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2 text-[14px] text-[var(--s-ink)]">
                    <input type="checkbox" checked={needs.includes(k)} onChange={(e) => setNeeds((n) => e.target.checked ? [...n, k] : n.filter((x) => x !== k))} />
                    {BADGE_REQUIREMENT_LABELS[k]}
                  </label>
                ))}
              </div>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
                placeholder="Reason, e.g. “Please upload your EARB practising licence; the one on file has expired.”"
                className="w-full resize-none rounded-xl border bg-[var(--s-fill)] px-3 py-2 text-[14px]" />
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className={`${btnInCard} justify-center`} onClick={() => { setOpen(false); setError(''); }}>Cancel</button>
                <button type="button" disabled={save.isPending} className={`${btnRed} justify-center`}
                  onClick={() => { if (!reason.trim()) { setError('Add a reason they will see.'); return; } setError(''); save.mutate(false); }}>
                  {save.isPending ? 'Removing…' : 'Remove and notify'}
                </button>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3 text-[14px]">
          <p className="font-semibold text-[var(--s-red-text)]">Paused since {date(agent.badgeRemovedAt)}. Still listed.</p>
          {agent.badgeRemovedReason && <p className="rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[13.5px] text-[var(--s-text)]">“{agent.badgeRemovedReason}”</p>}
          {!!agent.badgeRequirements?.length && <p className="text-[13px] text-[var(--s-muted)]">Asked for: {agent.badgeRequirements.map((r) => BADGE_REQUIREMENT_LABELS[r] ?? r).join(', ')}</p>}
          {sent ? (
            <div className="rounded-xl border border-[var(--s-hair)] p-3">
              <p className="text-[13px] font-semibold text-[var(--s-ink)]">They replied {date(agent.badgeSubmittedAt)}</p>
              {sent.note && <p className="mt-1 whitespace-pre-line text-[13.5px] text-[var(--s-text)]">{sent.note}</p>}
              {sent.links.map((l) => <a key={l} href={l} target="_blank" rel="noreferrer noopener" className="mt-1 block truncate text-[13.5px] underline">{l}</a>)}
              {sent.documents.map((d) => <a key={d.url} href={d.url} target="_blank" rel="noreferrer noopener" className="mt-1 block truncate text-[13.5px] underline">{d.label}</a>)}
            </div>
          ) : <p className="text-[13px] text-[var(--s-muted)]">Nothing sent back yet.</p>}
          <button type="button" disabled={save.isPending} onClick={() => save.mutate(true)} className={`${btnRed} w-full justify-center`}>{save.isPending ? 'Restoring…' : 'Restore badge'}</button>
        </div>
      )}
      {error && <p className="mt-2 text-[13px] text-[var(--s-red-text)]">{error}</p>}
    </Card>
  );
}
