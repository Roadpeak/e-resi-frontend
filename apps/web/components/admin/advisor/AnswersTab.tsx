'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { advisorAdminApi, type AdvisorAnswer, type Unanswered } from '../../../lib/api/advisor';
import { ApiError } from '../../../lib/api/client';
import { MaterialIcon } from '../../dashboard/MaterialIcon';
import { Chip, Empty, Loading, Modal, MoreMenu, Note, SearchBox, ago, btnInCard, btnRed, card } from '../ui';
import { cn } from '../../../lib/utils';

const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'That didn’t work. Try again.');
const input = 'h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]';
const label = 'mb-1 block text-[13px] font-semibold text-[var(--s-muted)]';

type Draft = { id: string | null; question: string; keywords: string; answer: string; key?: string | null; fromUnanswered?: string[] };

/**
 * The data room: written answers the advisor gives without AI, the questions
 * it couldn't answer, and a box to try a question.
 */
export function AnswersTab() {
  const qc = useQueryClient();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [q, setQ] = useState('');
  const [editing, setEditing] = useState<Draft | null>(null);
  const { data: answers, isLoading } = useQuery({ queryKey: ['advisor', 'answers'], queryFn: advisorAdminApi.answers });
  const { data: unanswered } = useQuery({ queryKey: ['advisor', 'unanswered'], queryFn: advisorAdminApi.unanswered });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['advisor', 'answers'] }); void qc.invalidateQueries({ queryKey: ['advisor', 'unanswered'] }); };
  const act = useMutation({
    mutationFn: async ({ a, what }: { a: AdvisorAnswer; what: 'on' | 'off' | 'delete' | 'reset' }): Promise<unknown> => {
      if (what === 'delete') return advisorAdminApi.deleteAnswer(a.id);
      if (what === 'reset') return advisorAdminApi.resetAnswer(a.id);
      return advisorAdminApi.saveAnswer(a.id, { question: a.question, keywords: a.keywords, answer: a.answer, enabled: what === 'on' });
    },
    onSuccess: (_, v) => { refresh(); setNote({ ok: true, text: v.what === 'delete' ? (v.a.key ? 'Switched off. Ready-made answers can be switched back on.' : 'Answer deleted.') : v.what === 'reset' ? 'Original words put back.' : v.what === 'on' ? 'Answer switched on.' : 'Answer switched off.' }); },
    onError: (e) => setNote({ ok: false, text: errText(e) }),
  });
  const dismiss = useMutation({ mutationFn: (u: Unanswered) => advisorAdminApi.dismiss(u.ids), onSuccess: refresh });

  if (isLoading) return <Loading />;
  const list = (answers ?? []).filter((a) => !q || `${a.question} ${a.keywords.join(' ')} ${a.answer}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <Note note={note} />
      <TryBox />
      {!!unanswered?.length && (
        <section className={card}>
          <h3 className="text-[16px] font-bold text-[var(--s-ink)]">Questions it couldn’t answer</h3>
          <p className="mb-2 text-[13.5px] text-[var(--s-muted)]">Write an answer and the advisor uses it next time someone asks something similar.</p>
          <ul className="divide-y divide-[var(--s-hair)]">
            {unanswered.map((u) => (
              <li key={u.ids[0]} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold text-[var(--s-ink)]">{u.question}</p>
                  <p className="text-[12.5px] text-[var(--s-faint)]">{u.count > 1 ? `Asked ${u.count} times · ` : ''}last {ago(u.last)}</p>
                </div>
                <button type="button" onClick={() => setEditing({ id: null, question: u.question, keywords: '', answer: '', fromUnanswered: u.ids })} className={btnInCard}><MaterialIcon name="edit_note" size={17} /> Answer</button>
                <button type="button" onClick={() => dismiss.mutate(u)} aria-label="Dismiss" title="Not worth answering" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--s-muted)] hover:bg-[var(--s-fill)]"><MaterialIcon name="close" size={18} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-[16px] font-bold text-[var(--s-ink)]">Written answers</h3>
            <p className="text-[13.5px] text-[var(--s-muted)]">Used when the advisor answers without AI. Searches for homes, agents, developers and area prices happen on their own.</p>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <SearchBox value={q} onChange={setQ} placeholder="Search answers" className="flex-1 sm:w-60" />
            <button type="button" onClick={() => setEditing({ id: null, question: '', keywords: '', answer: '' })} className={btnRed}><MaterialIcon name="add" size={18} /> New answer</button>
          </div>
        </div>
        {!list.length ? <Empty>No answers match.</Empty> : (
          <ul className="divide-y divide-[var(--s-hair)]">
            {list.map((a) => (
              <li key={a.id} className="flex items-start gap-3 py-3">
                <button type="button" onClick={() => setEditing({ id: a.id, question: a.question, keywords: a.keywords.join(', '), answer: a.answer, key: a.key })} className="min-w-0 flex-1 cursor-pointer text-left">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn('text-[14.5px] font-semibold', a.enabled ? 'text-[var(--s-ink)]' : 'text-[var(--s-faint)] line-through')}>{a.question}</span>
                    {!a.enabled && <Chip tone="quiet">Off</Chip>}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[13px] text-[var(--s-muted)]">{a.answer.replace(/[*#]/g, '')}</span>
                  <span className="mt-0.5 block text-[12px] text-[var(--s-faint)]">{a.hits ? `Used ${a.hits} time${a.hits === 1 ? '' : 's'}` : 'Not used yet'}{a.key ? ' · ready-made' : ''}</span>
                </button>
                <MoreMenu items={[
                  { label: 'Edit', icon: 'edit', onClick: () => setEditing({ id: a.id, question: a.question, keywords: a.keywords.join(', '), answer: a.answer, key: a.key }) },
                  a.enabled ? { label: 'Switch off', icon: 'toggle_off', onClick: () => act.mutate({ a, what: 'off' }) } : { label: 'Switch on', icon: 'toggle_on', onClick: () => act.mutate({ a, what: 'on' }) },
                  !!a.key && { label: 'Put back original words', icon: 'restart_alt', onClick: () => act.mutate({ a, what: 'reset' }) },
                  !a.key && { label: 'Delete', icon: 'delete', danger: true, onClick: () => act.mutate({ a, what: 'delete' }) },
                ]} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {editing && <Editor draft={editing} onClose={() => setEditing(null)} onSaved={(t) => { setEditing(null); refresh(); setNote({ ok: true, text: t }); }} />}
    </div>
  );
}

function TryBox() {
  const [q, setQ] = useState('');
  const t = useMutation({ mutationFn: (question: string) => advisorAdminApi.tryIt(question) });
  return (
    <section className={card}>
      <h3 className="text-[16px] font-bold text-[var(--s-ink)]">Try a question</h3>
      <p className="mb-2 text-[13.5px] text-[var(--s-muted)]">See how the advisor answers without AI. Nothing is saved.</p>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (q.trim()) t.mutate(q.trim()); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. 2 bedroom in Kilimani under 15m" className={input} />
        <button type="submit" disabled={t.isPending || !q.trim()} className={btnRed}>{t.isPending ? 'Asking…' : 'Ask'}</button>
      </form>
      {t.data && (
        <div className="mt-3 rounded-xl bg-[var(--s-fill)] px-4 py-3 text-[14px] leading-[21px] text-[var(--s-ink)]">
          <p className="mb-1.5 text-[12px] font-semibold text-[var(--s-faint)]">{t.data.answered ? `Answered by: ${t.data.matched?.startsWith('answer:') ? 'a written answer' : t.data.matched?.startsWith('guide:') ? `the guide (${t.data.matched.slice(6)})` : t.data.matched?.startsWith('search') ? 'a listings search' : t.data.matched}` : 'Not answered: add a written answer for this'}</p>
          <p className="whitespace-pre-wrap">{t.data.text.replace(/\s?\[\[[^\]]+\]\]/g, '')}</p>
        </div>
      )}
    </section>
  );
}

function Editor({ draft, onClose, onSaved }: { draft: Draft; onClose: () => void; onSaved: (t: string) => void }) {
  const [d, setD] = useState(draft);
  const [err, setErr] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async () => {
      const saved = await advisorAdminApi.saveAnswer(d.id, { question: d.question, keywords: d.keywords.split(/[,\n]/).map((k) => k.trim()).filter(Boolean), answer: d.answer });
      if (d.fromUnanswered?.length) await advisorAdminApi.dismiss(d.fromUnanswered);
      return saved;
    },
    onSuccess: () => onSaved(d.id ? 'Answer saved.' : 'Answer added. The advisor uses it straight away.'),
    onError: (e) => setErr(errText(e)),
  });
  return (
    <Modal open wide title={d.id ? 'Edit answer' : 'New answer'} onClose={onClose}>
      {err && <p className="mb-3 rounded-xl bg-[#ffe1e6] px-3 py-2 text-[13.5px] font-semibold text-[#b3123a]">{err}</p>}
      <div className="space-y-3">
        <label className="block"><span className={label}>Question</span><input value={d.question} onChange={(e) => setD({ ...d, question: e.target.value })} maxLength={300} placeholder="How much is stamp duty?" className={input} /></label>
        <label className="block">
          <span className={label}>Other ways people ask it <span className="font-normal">(words or phrases, separated by commas)</span></span>
          <input value={d.keywords} onChange={(e) => setD({ ...d, keywords: e.target.value })} placeholder="stamp duty, transfer tax, tax when buying" className={input} />
        </label>
        <label className="block">
          <span className={label}>Answer</span>
          <textarea value={d.answer} onChange={(e) => setD({ ...d, answer: e.target.value })} rows={10} maxLength={8000} className="block w-full resize-y rounded-lg border bg-[var(--s-fill)] px-3 py-2.5 text-[14px] leading-[21px] outline-none" />
          <span className="mt-1 block text-[12px] text-[var(--s-faint)]">Plain words. Blank line between paragraphs, “- ” for a list, **bold**. Date any figure that can change.</span>
        </label>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btnInCard}>Cancel</button>
        <button type="button" onClick={() => save.mutate()} disabled={save.isPending || d.question.trim().length < 3 || d.answer.trim().length < 3} className={btnRed}>{save.isPending ? 'Saving…' : 'Save'}</button>
      </div>
    </Modal>
  );
}
