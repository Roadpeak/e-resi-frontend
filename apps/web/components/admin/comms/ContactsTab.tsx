'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { commsApi, type Contact } from '../../../lib/api/comms';
import { ApiError } from '../../../lib/api/client';
import { StudioPills } from '../../studio/studio';
import { Avatar, Chip, Empty, Loading, Modal, MoreMenu, Note, SearchBox, Table, btnInCard, btnQuiet, btnRed, card, day } from '../ui';
import { MaterialIcon } from '../../dashboard/MaterialIcon';

/**
 * "email, name, company, phone" per line, or just an email. A first line
 * with "email" in it is read as the column names.
 */
export function parseContacts(text: string) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return [];
  const split = (l: string) => l.split(/[,;\t]/).map((x) => x.trim().replace(/^"|"$/g, ''));
  let cols = ['email', 'name', 'company', 'phone'];
  if (/email/i.test(lines[0])) { cols = split(lines.shift()!).map((c) => c.toLowerCase().replace(/\s+/g, '')); }
  return lines.map((l) => {
    const v = split(l);
    const row: Record<string, string> = {};
    cols.forEach((c, i) => { if (v[i]) row[c.includes('mail') ? 'email' : c.includes('name') ? 'name' : c.includes('compan') || c.includes('org') ? 'company' : c.includes('phone') || c.includes('mobile') ? 'phone' : c] = v[i]; });
    if (!row.email) row.email = v.find((x) => x.includes('@')) ?? '';
    return { email: row.email, name: row.name, company: row.company, phone: row.phone };
  });
}

/** People to email who may not have an account: imported lists, expo sign-ups, leads. */
export function ContactsTab() {
  const qc = useQueryClient();
  const [typed, setTyped] = useState('');
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [page, setPage] = useState(1);
  const [importing, setImporting] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { const t = setTimeout(() => { setQ(typed.trim()); setPage(1); }, 250); return () => clearTimeout(t); }, [typed]);
  const { data, isLoading } = useQuery({ queryKey: ['comms', 'contacts', q, tag, page], queryFn: () => commsApi.contacts({ q, tag, page }), placeholderData: (p) => p });
  const remove = useMutation({ mutationFn: commsApi.deleteContact, onSuccess: () => qc.invalidateQueries({ queryKey: ['comms', 'contacts'] }) });

  return (
    <div>
      <Note note={note} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {!!data?.tags.length && <StudioPills onGround label="Tag" value={tag} onChange={(v) => { setTag(v); setPage(1); }} options={[{ key: '', label: 'Everyone' }, ...data.tags.map((t) => ({ key: t.name, label: `${t.name} ${t.count}` }))]} />}
        <SearchBox value={typed} onChange={setTyped} placeholder="Name, email or company" className="ml-auto max-sm:w-full" />
        <button type="button" onClick={() => setImporting(true)} className={btnRed}><MaterialIcon name="upload" size={18} /> Add contacts</button>
      </div>
      <div className={card}>
        {isLoading ? <Loading /> : (
          <Table<Contact> rows={data?.rows ?? []} rowKey={(c) => c.id} empty="No contacts yet. Add a list from an event, a spreadsheet or your phone."
            cols={[
              { label: 'Contact', cell: (c) => <span className="flex min-w-0 items-center gap-3"><Avatar name={c.name || c.email} size={34} /><span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{c.name || c.email}</span><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{[c.name && c.email, c.phone].filter(Boolean).join(' · ')}</span></span></span> },
              { label: 'Company', hideSm: true, cell: (c) => c.company ?? '–' },
              { label: 'Tags', cell: (c) => <span className="flex flex-wrap gap-1">{c.tags.map((t) => <Chip key={t} tone="quiet">{t}</Chip>)}{c.unsubscribed && <Chip tone="bad">Unsubscribed</Chip>}</span> },
              { label: 'Added', hideSm: true, cell: (c) => <span className="text-[var(--s-muted)]">{day(c.createdAt)}</span> },
              { label: '', className: 'text-right', cell: (c) => <MoreMenu items={[{ label: 'Delete', icon: 'delete', danger: true, onClick: () => { if (window.confirm(`Delete ${c.email}?`)) remove.mutate(c.id); } }]} /> },
            ]} />
        )}
      </div>
      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={btnQuiet}>Back</button>
          <span className="text-[14px] text-[var(--s-muted)]">Page {page} of {data.pages} · {data.total} contacts</span>
          <button type="button" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)} className={btnQuiet}>Next</button>
        </div>
      )}
      {importing && <ImportContacts onClose={() => setImporting(false)} onDone={(text) => { setImporting(false); setNote({ ok: true, text }); void qc.invalidateQueries({ queryKey: ['comms', 'contacts'] }); }} />}
    </div>
  );
}

function ImportContacts({ onClose, onDone }: { onClose: () => void; onDone: (text: string) => void }) {
  const [text, setText] = useState('');
  const [tags, setTags] = useState('');
  const [error, setError] = useState('');
  const rows = parseContacts(text);
  const ok = rows.filter((r) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email));
  const save = useMutation({
    mutationFn: () => commsApi.importContacts({ rows: ok, tags: tags.split(',').map((t) => t.trim()).filter(Boolean), source: 'Import' }),
    onSuccess: (r) => onDone(`${r.added} added, ${r.updated} updated${r.invalid ? `, ${r.invalid} skipped (not an email)` : ''}.`),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'That didn’t work.'),
  });
  const readFile = async (f?: File) => { if (f) setText(await f.text()); };
  return (
    <Modal open wide title="Add contacts" onClose={onClose}>
      <p className="mb-3 text-[14px] text-[var(--s-muted)]">Paste from a spreadsheet, or one email per line. Columns: <b className="text-[var(--s-ink)]">email, name, company, phone</b>. Only add people who agreed to hear from e-resi.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} placeholder={'email,name,company,phone\ngrace@akinyihomes.co.ke,Grace Akinyi,Akinyi Homes,+254712000000'} className="w-full resize-y rounded-xl border bg-[var(--s-fill)] px-3 py-2.5 font-mono text-[13px]" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">Tags for everyone in this list</span><input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Expo 2026, Developers" className="h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]" /></label>
        <label className="block"><span className="mb-1 block text-[13px] font-semibold text-[var(--s-muted)]">Or choose a CSV file</span><input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => void readFile(e.target.files?.[0])} className="block w-full text-[13.5px] file:mr-3 file:h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-[var(--s-fill)] file:px-3 file:font-semibold" /></label>
      </div>
      {text && <p className="mt-3 text-[13.5px] text-[var(--s-muted)]"><b className="text-[var(--s-ink)]">{ok.length}</b> contacts ready{rows.length > ok.length && `, ${rows.length - ok.length} lines without an email will be skipped`}.</p>}
      {error && <p className="mt-3 rounded-xl bg-[#ffe1e6] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#b3123a]">{error}</p>}
      <div className="mt-4 flex justify-end gap-2 border-t border-[var(--s-hair)] pt-4">
        <button type="button" onClick={onClose} className={btnInCard}>Cancel</button>
        <button type="button" disabled={!ok.length || save.isPending} onClick={() => save.mutate()} className={btnRed}>{save.isPending ? 'Adding…' : `Add ${ok.length || ''} contacts`}</button>
      </div>
    </Modal>
  );
}

/** Everyone who asked for no more marketing email. */
export function UnsubscribedTab() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['comms', 'unsubscribed'], queryFn: commsApi.unsubscribed });
  const back = useMutation({ mutationFn: commsApi.resubscribe, onSuccess: () => qc.invalidateQueries({ queryKey: ['comms', 'unsubscribed'] }) });
  return (
    <div className={card}>
      <p className="mb-2 text-[13.5px] text-[var(--s-muted)]">Marketing emails skip these addresses. Account notices still reach them. Only remove someone here if they asked to hear from you again.</p>
      {isLoading ? <Loading /> : !data?.length ? <Empty>No one has unsubscribed.</Empty> : (
        <Table rows={data} rowKey={(r) => r.email}
          cols={[
            { label: 'Email', cell: (r) => <span className="font-semibold text-[var(--s-ink)]">{r.email}</span> },
            { label: 'Why', hideSm: true, cell: (r) => <span className="text-[var(--s-muted)]">{r.reason ?? '–'}</span> },
            { label: 'When', cell: (r) => <span className="text-[var(--s-muted)]">{day(r.createdAt)}</span> },
            { label: '', className: 'text-right', cell: (r) => <button type="button" onClick={() => { if (window.confirm(`Did ${r.email} ask to hear from you again?`)) back.mutate(r.email); }} className={btnInCard}>Subscribe again</button> },
          ]} />
      )}
    </div>
  );
}
