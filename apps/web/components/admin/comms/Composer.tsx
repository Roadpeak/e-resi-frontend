'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { commsApi, type Audience, type Campaign } from '../../../lib/api/comms';
import { ApiError } from '../../../lib/api/client';
import { useAuthStore } from '../../../lib/stores/auth.store';
import { Card, Modal, Note, PageHead, btnInCard, btnQuiet, btnRed } from '../ui';
import { MaterialIcon } from '../../dashboard/MaterialIcon';
import { AudiencePicker } from './AudiencePicker';
import { ContentFields, Preview, type Parts } from './fields';

const EMPTY: Parts = { kind: 'MARKETING', subject: '', preheader: '', heading: '', body: '', ctaLabel: '', ctaUrl: '', imageUrl: '' };

/** Write an email, choose who gets it, test it, then send now or later. */
export function Composer({ campaign: saved, templateId, seed }: { campaign?: Campaign; templateId?: string | null; /** An earlier email to start from. */ seed?: Campaign }) {
  const campaign = saved ?? seed;
  const router = useRouter();
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.user);
  const [id, setId] = useState(saved?.id ?? null);
  const [name, setName] = useState(campaign?.name ?? '');
  const [parts, setParts] = useState<Parts>(campaign ? {
    kind: campaign.kind, subject: campaign.subject, preheader: campaign.preheader ?? '', heading: campaign.heading, body: campaign.body,
    ctaLabel: campaign.ctaLabel ?? '', ctaUrl: campaign.ctaUrl ?? '', imageUrl: campaign.imageUrl ?? '',
  } : EMPTY);
  const [audience, setAudience] = useState<Audience>(campaign?.audience ?? { users: {} });
  const [tpl, setTpl] = useState<string | null>(campaign?.templateId ?? templateId ?? null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirm, setConfirm] = useState<'now' | 'later' | null>(null);
  const [when, setWhen] = useState('');
  const [testTo, setTestTo] = useState('');
  useEffect(() => { if (me?.email && !testTo) setTestTo(me.email); }, [me, testTo]);

  const { data: templates } = useQuery({ queryKey: ['comms', 'templates'], queryFn: commsApi.templates });
  // Starting from a template fills the email once, before anything is typed.
  useEffect(() => {
    if (saved || seed || !templates || !templateId) return;
    const t = templates.find((x) => x.id === templateId);
    if (t) { applyTemplate(t.id); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templates]);
  const applyTemplate = (tid: string) => {
    const t = templates?.find((x) => x.id === tid);
    if (!t) return;
    setTpl(t.id);
    setParts({ kind: t.kind, subject: t.subject, preheader: t.preheader ?? '', heading: t.heading, body: t.body, ctaLabel: t.ctaLabel ?? '', ctaUrl: t.ctaUrl ?? '', imageUrl: t.imageUrl ?? '' });
    if (!name) setName(t.name);
  };

  const body = () => ({ ...parts, preheader: parts.preheader || undefined, ctaLabel: parts.ctaLabel || undefined, ctaUrl: parts.ctaUrl || undefined, imageUrl: parts.imageUrl || undefined, name: name.trim() || parts.subject, templateId: tpl, audience });
  const fail = (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'That didn’t work.' });
  const save = async () => {
    const c = await commsApi.save(id, body());
    if (!id) { setId(c.id); window.history.replaceState(null, '', `/admin/comms/${c.id}`); }
    void qc.invalidateQueries({ queryKey: ['comms', 'campaigns'] });
    return c;
  };
  const draft = useMutation({ mutationFn: save, onSuccess: () => setNote({ ok: true, text: 'Draft saved.' }), onError: fail });
  const test = useMutation({ mutationFn: () => commsApi.test({ ...body(), to: testTo }), onSuccess: () => setNote({ ok: true, text: `Test sent to ${testTo}.` }), onError: fail });
  const send = useMutation({
    mutationFn: async () => { const c = await save(); return commsApi.send(c.id, confirm === 'later' ? new Date(when).toISOString() : undefined).then((r) => ({ r, id: c.id })); },
    onSuccess: ({ id: cid }) => { void qc.invalidateQueries({ queryKey: ['comms'] }); router.push(`/admin/comms/${cid}`); },
    onError: (e) => { setConfirm(null); fail(e); },
  });
  const { data: count } = useQuery({ queryKey: ['comms', 'count', audience, parts.kind], queryFn: () => commsApi.count(audience, parts.kind), enabled: !!confirm });
  const ready = parts.subject.trim() && parts.heading.trim() && parts.body.trim();

  return (
    <div className="pb-24">
      <PageHead back={{ href: '/admin/comms', label: 'Emails' }} title={saved ? (saved.status === 'SCHEDULED' ? 'Scheduled email' : 'Draft email') : 'New email'}
        sub={saved?.status === 'SCHEDULED' && saved.scheduledAt ? `Goes out ${new Date(saved.scheduledAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}. Change anything until then.` : 'Pick who gets it, write it (or start from a template), send yourself a test, then send.'} />
      <Note note={note} />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card title="1. Who gets it"><AudiencePicker value={audience} onChange={setAudience} kind={parts.kind} /></Card>
          <Card title="2. What it says" action={templates && (
            <select value={tpl ?? ''} onChange={(e) => { if (e.target.value && (!parts.body || window.confirm('Replace what you’ve written with this template?'))) applyTemplate(e.target.value); }} className="h-9 max-w-[220px] cursor-pointer rounded-lg border bg-[var(--s-fill)] px-2.5 text-[13.5px] font-semibold">
              <option value="">Start from a template…</option>
              {templates.map((t) => <option key={t.id} value={t.id}>{t.purpose}: {t.name}</option>)}
            </select>
          )}>
            <label className="mb-3 block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">Name, for you <span className="font-normal">(readers don’t see it)</span></span>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="December buyers update" className="h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]" /></label>
            <ContentFields parts={parts} onChange={setParts} />
          </Card>
        </div>
        <Preview parts={parts} />
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--s-hair)] bg-[var(--s-card)] px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2">
          <label className="flex h-9 min-w-0 items-center gap-1.5 rounded-lg bg-[var(--s-fill)] pl-3 max-sm:flex-1"><MaterialIcon name="science" size={17} className="text-[var(--s-faint)]" />
            <input value={testTo} onChange={(e) => setTestTo(e.target.value)} aria-label="Send a test to" className="w-44 min-w-0 bg-transparent text-[13.5px] outline-none max-sm:flex-1" />
            <button type="button" disabled={!ready || test.isPending} onClick={() => test.mutate()} className={`${btnQuiet} h-9`}>{test.isPending ? 'Sending…' : 'Send test'}</button></label>
          <span className="flex-1" />
          <button type="button" disabled={!ready || draft.isPending} onClick={() => draft.mutate()} className={btnInCard}>Save draft</button>
          <button type="button" disabled={!ready} onClick={() => setConfirm('later')} className={btnInCard}><MaterialIcon name="schedule" size={17} /> Schedule</button>
          <button type="button" disabled={!ready} onClick={() => setConfirm('now')} className={btnRed}><MaterialIcon name="send" size={17} /> Send now</button>
        </div>
      </div>

      <Modal open={!!confirm} title={confirm === 'later' ? 'When should it go?' : 'Send this email now?'} onClose={() => setConfirm(null)}>
        <p className="text-[15px] text-[var(--s-text)]">“{parts.subject}” goes to <b className="text-[var(--s-ink)]">{count ? count.total.toLocaleString() : '…'} {count?.total === 1 ? 'person' : 'people'}</b>.{count?.unsubscribed ? ` ${count.unsubscribed} who unsubscribed will be skipped.` : ''} Once it starts, it can be stopped but not taken back.</p>
        {confirm === 'later' && <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} min={new Date(Date.now() + 5 * 60_000).toISOString().slice(0, 16)} className="mt-4 h-11 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[15px]" />}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirm(null)} className={btnInCard}>Cancel</button>
          <button type="button" disabled={send.isPending || !count?.total || (confirm === 'later' && !when)} onClick={() => send.mutate()} className={btnRed}>{send.isPending ? 'Starting…' : confirm === 'later' ? 'Schedule it' : `Send to ${count?.total ?? ''}`}</button>
        </div>
      </Modal>
    </div>
  );
}
