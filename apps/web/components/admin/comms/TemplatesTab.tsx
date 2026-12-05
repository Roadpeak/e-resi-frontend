'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { commsApi, type EmailTemplate } from '../../../lib/api/comms';
import { ApiError } from '../../../lib/api/client';
import { Chip, Empty, Loading, Modal, MoreMenu, Note, btnInCard, btnRed, card } from '../ui';
import { MaterialIcon } from '../../dashboard/MaterialIcon';
import { ContentFields, Preview, type Parts } from './fields';

const PURPOSE_ICON: Record<string, string> = { Welcome: 'waving_hand', Verification: 'verified_user', Announcement: 'campaign', Listings: 'domain', Invitation: 'forward_to_inbox', 'Re-engagement': 'replay', Offer: 'sell', Event: 'event', 'Service notice': 'info', Other: 'mail' };
export const PURPOSES = Object.keys(PURPOSE_ICON);

/** Ready-made emails, grouped by what they are for. */
export function TemplatesTab() {
  const router = useRouter();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<EmailTemplate | 'new' | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['comms', 'templates'], queryFn: commsApi.templates });
  const act = useMutation({
    mutationFn: async ({ id, what }: { id: string; what: 'reset' | 'delete' }): Promise<unknown> => (what === 'reset' ? commsApi.resetTemplate(id) : commsApi.deleteTemplate(id)),
    onSuccess: (_, v) => { void qc.invalidateQueries({ queryKey: ['comms', 'templates'] }); setNote({ ok: true, text: v.what === 'reset' ? 'Template put back as it was.' : 'Template deleted.' }); },
    onError: (e) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'That didn’t work.' }),
  });
  if (isLoading) return <Loading />;
  const list = data ?? [];
  const groups = PURPOSES.map((p) => ({ p, items: list.filter((t) => (PURPOSES.includes(t.purpose) ? t.purpose : 'Other') === p) })).filter((g) => g.items.length);

  return (
    <div>
      <Note note={note} />
      <div className="mb-3 flex justify-end"><button type="button" onClick={() => setEditing('new')} className={btnRed}><MaterialIcon name="add" size={18} /> New template</button></div>
      {!list.length ? <div className={card}><Empty>No templates yet.</Empty></div> : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.p}>
              <h3 className="mb-2 flex items-center gap-2 text-[14px] font-bold text-[var(--s-muted)]"><MaterialIcon name={PURPOSE_ICON[g.p]} size={18} />{g.p}</h3>
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {g.items.map((t) => (
                  <li key={t.id} className={`${card} flex flex-col`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[15.5px] font-bold text-[var(--s-ink)]">{t.name}</p>
                      <Chip tone={t.kind === 'NOTICE' ? 'info' : 'quiet'}>{t.kind === 'NOTICE' ? 'Account notice' : 'Marketing'}</Chip>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[13.5px] font-semibold text-[var(--s-text)]">{t.subject}</p>
                    <p className="mt-0.5 line-clamp-2 text-[13px] text-[var(--s-muted)]">{t.body.replace(/\*\*|\[|\]\([^)]*\)/g, '').replace(/\n+/g, ' ')}</p>
                    <div className="mt-auto flex items-center gap-1.5 pt-3">
                      <button type="button" onClick={() => router.push(`/admin/comms/new?template=${t.id}`)} className={btnRed}>Use</button>
                      <button type="button" onClick={() => setEditing(t)} className={btnInCard}>Edit</button>
                      <span className="flex-1" />
                      <MoreMenu items={[
                        !!t.key && { label: 'Put back as it was', icon: 'restart_alt', onClick: () => act.mutate({ id: t.id, what: 'reset' }) },
                        { label: 'Delete', icon: 'delete', danger: true, onClick: () => { if (window.confirm(`Delete “${t.name}”?`)) act.mutate({ id: t.id, what: 'delete' }); } },
                      ]} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {editing && <TemplateEditor template={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void qc.invalidateQueries({ queryKey: ['comms', 'templates'] }); setNote({ ok: true, text: 'Template saved.' }); }} />}
    </div>
  );
}

function TemplateEditor({ template, onClose, onSaved }: { template: EmailTemplate | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(template?.name ?? '');
  const [purpose, setPurpose] = useState(template?.purpose ?? 'Announcement');
  const [parts, setParts] = useState<Parts>({
    kind: template?.kind ?? 'MARKETING', subject: template?.subject ?? '', preheader: template?.preheader ?? '', heading: template?.heading ?? '',
    body: template?.body ?? '', ctaLabel: template?.ctaLabel ?? '', ctaUrl: template?.ctaUrl ?? '', imageUrl: template?.imageUrl ?? '',
  });
  const [error, setError] = useState('');
  const save = useMutation({
    mutationFn: () => commsApi.saveTemplate(template?.id ?? null, { ...parts, name: name.trim(), purpose }),
    onSuccess: onSaved, onError: (e) => setError(e instanceof ApiError ? e.message : 'That didn’t work.'),
  });
  return (
    <Modal open wide title={template ? `Edit “${template.name}”` : 'New template'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); setError(''); save.mutate(); }}>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">Template name</span><input required value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]" /></label>
              <label className="block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">What it’s for</span>
                <select value={purpose} onChange={(e) => setPurpose(e.target.value)} className="h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]">{PURPOSES.map((p) => <option key={p}>{p}</option>)}</select></label>
            </div>
            <ContentFields parts={parts} onChange={setParts} />
          </div>
          <Preview parts={parts} />
        </div>
        {error && <p className="mt-3 rounded-xl bg-[#ffe1e6] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#b3123a]">{error}</p>}
        <div className="mt-4 flex justify-end gap-2 border-t border-[var(--s-hair)] pt-4">
          <button type="button" onClick={onClose} className={btnInCard}>Cancel</button>
          <button type="submit" disabled={save.isPending || !name.trim() || !parts.subject.trim()} className={btnRed}>{save.isPending ? 'Saving…' : 'Save template'}</button>
        </div>
      </form>
    </Modal>
  );
}
