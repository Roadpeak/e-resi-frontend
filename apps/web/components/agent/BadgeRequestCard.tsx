'use client';

import { useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { agentsApi, BADGE_REQUIREMENT_LABELS, type AgentSelf, type BadgeRequirement } from '../../lib/api/agents';
import { apiClient } from '../../lib/api/client';
import { uploadFile } from '../../lib/api/media';
import { ApiError } from '../../lib/api/client';

const card = 'rounded-3xl border border-[#f5c6c4] bg-white p-6';

/**
 * Shown while an admin has paused the agent's verified badge: why, what to
 * send, and a form to send it. Sending changes nothing on its own; the team
 * reviews it and gives the badge back.
 */
export function BadgeRequestCard({ me }: { me: AgentSelf }) {
  return <BadgePausedCard me={me} queryKey={['agent', 'me']} stays="You are still listed and can keep working."
    submit={(body) => agentsApi.submitBadgeEvidence(body)} />;
}

interface Paused { badgeRemovedAt?: string | null; badgeRemovedReason?: string | null; badgeRequirements?: BadgeRequirement[]; badgeSubmittedAt?: string | null }
type Evidence = { note?: string; links?: string[]; documents?: { url: string; label?: string }[] };

/** The developer's version: same request, their own endpoint. */
export function DeveloperBadgeRequestCard({ me }: { me: Paused }) {
  return <BadgePausedCard me={me} queryKey={['developer-profile']} stays="Your developments stay live."
    submit={(body) => apiClient.post('/users/developers/me/badge-evidence', body)} />;
}

function BadgePausedCard({ me, queryKey, stays, submit }: { me: Paused; queryKey: string[]; stays: string; submit: (body: Evidence) => Promise<unknown> }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const [links, setLinks] = useState('');
  const [docs, setDocs] = useState<{ url: string; label: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const send = useMutation({
    mutationFn: () => submit({
      note: note.trim() || undefined,
      links: links.split(/\s+/).map((l) => l.trim()).filter(Boolean),
      documents: docs,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      setNote(''); setLinks(''); setDocs([]); setError('');
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not send that'),
  });

  if (!me.badgeRemovedAt) return null;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true); setError('');
    try {
      const up = await uploadFile(file, 'documents');
      setDocs((d) => [...d, { url: up.url, label: file.name }]);
    } catch {
      setError('Upload failed. Try again.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  const input = 'w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-[15px] text-[#202124] focus:border-[#1a73e8] focus:outline-none';

  return (
    <div id="badge" className={card}>
      <h2 className="text-[18px] font-normal text-[#202124]">Your verified badge is paused</h2>
      <p className="mt-1 text-[14px] text-[#5f6368]">{stays} The blue badge comes back once we have what we asked for.</p>
      {me.badgeRemovedReason && <p className="mt-3 rounded-2xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">{me.badgeRemovedReason}</p>}
      {!!me.badgeRequirements?.length && (
        <ul className="mt-3 list-disc pl-5 text-[14px] text-[#202124]">
          {me.badgeRequirements.map((r) => <li key={r}>{BADGE_REQUIREMENT_LABELS[r] ?? r}</li>)}
        </ul>
      )}

      {me.badgeSubmittedAt ? (
        <p className="mt-4 rounded-2xl bg-[#e8f0fe] px-4 py-3 text-[14px] text-[#1967d2]">
          Sent on {new Date(me.badgeSubmittedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}. We will review it and let you know. You can send more below.
        </p>
      ) : null}

      <div className="mt-4 space-y-3">
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="A note for the team (licence number, anything they should know)" className={`${input} resize-none`} />
        <input value={links} onChange={(e) => setLinks(e.target.value)} placeholder="Links, separated by spaces (website, licence register page, social page)" className={input} />
        <div className="flex flex-wrap items-center gap-2">
          <input ref={inputRef} type="file" accept="image/*,application/pdf" onChange={onFile} className="hidden" />
          <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading} className="rounded-full border border-[#dadce0] px-4 py-2 text-[14px] font-medium text-[#1a73e8] disabled:opacity-50">
            {uploading ? 'Uploading…' : 'Upload document'}
          </button>
          {docs.map((d) => <span key={d.url} className="rounded-full bg-[#f1f3f4] px-3 py-1 text-[13px] text-[#202124]">{d.label}</span>)}
        </div>
        {error && <p className="text-[13px] text-[#c5221f]">{error}</p>}
        <button type="button" onClick={() => send.mutate()} disabled={send.isPending || uploading || (!note.trim() && !links.trim() && !docs.length)}
          className="w-full rounded-full bg-[#1a73e8] py-2.5 text-[15px] font-medium text-white disabled:opacity-40">
          {send.isPending ? 'Sending…' : 'Send for review'}
        </button>
      </div>
    </div>
  );
}
