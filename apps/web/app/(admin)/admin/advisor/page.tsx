'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { advisorAdminApi, type AdvisorConversationRow } from '../../../../lib/api/advisor';
import { ApiError } from '../../../../lib/api/client';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { BarList, TrendChart } from '../../../../components/admin/charts';
import {
  Card, Chip, Empty, Loading, Modal, Note, PageHead, SearchBox, Stat, Table, Tabs, ago, btnInCard, btnRed, card, useFromUrl,
} from '../../../../components/admin/ui';
import { cn } from '../../../../lib/utils';

type Tab = 'overview' | 'conversations' | 'guide';
const usd = (n: number) => `$${n < 10 ? n.toFixed(2) : Math.round(n).toLocaleString()}`;
const TOOL_NAME: Record<string, string> = {
  search_homes_for_sale: 'Homes for sale', search_rentals: 'Rentals', listing_details: 'Listing details',
  search_agents: 'Agents', search_developers: 'Developers', area_snapshot: 'Area prices',
};
const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'That didn’t work. Try again.');

/** The Property Advisor: what people ask, what it costs, and the guide it answers from. */
export default function AdminAdvisor() {
  const [tab, setTab] = useState<Tab>('overview');
  useFromUrl('tab', (v) => { if (['overview', 'conversations', 'guide'].includes(v)) setTab(v as Tab); });
  return (
    <div>
      <PageHead title="Property Advisor" sub="The AI helper on e-resi: answers about property in Kenya and finds homes, agents and developers. See what people ask and keep its guide up to date." />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'overview', label: 'Overview' }, { key: 'conversations', label: 'Conversations' }, { key: 'guide', label: 'Guide' }]} />
      {tab === 'overview' && <Overview />}
      {tab === 'conversations' && <Conversations />}
      {tab === 'guide' && <Guide />}
    </div>
  );
}

function Overview() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['advisor', 'overview'], queryFn: advisorAdminApi.overview, refetchInterval: 60_000 });
  const [budget, setBudget] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const save = useMutation({
    mutationFn: (v: number) => advisorAdminApi.budget(v),
    onSuccess: () => { setBudget(null); setNote({ ok: true, text: 'Monthly limit saved.' }); void qc.invalidateQueries({ queryKey: ['advisor', 'overview'] }); },
    onError: (e) => setNote({ ok: false, text: errText(e) }),
  });
  if (isLoading || !data) return <Loading />;
  const share = Math.min(100, Math.round((data.month.costUsd / data.budgetUsd) * 100));
  const state = data.available ? { tone: 'good' as const, text: 'On' }
    : data.reason === 'not_configured' ? { tone: 'warn' as const, text: 'Waiting for its key' } : { tone: 'bad' as const, text: 'Paused: monthly limit reached' };

  return (
    <div className="space-y-5">
      <Note note={note} />
      {data.reason === 'not_configured' && (
        <p className="rounded-2xl bg-[#fff1c2] px-4 py-3 text-[14px] text-[#7a5300]">
          <b>Not switched on yet.</b> Add the Anthropic API key to the API server as <code className="rounded bg-white/60 px-1">ANTHROPIC_API_KEY</code> and restart it. Until then, visitors don’t see the advisor.
        </p>
      )}
      {data.lastError && (
        <p className="rounded-2xl bg-[#ffe1e6] px-4 py-3 text-[14px] text-[#b3123a]">
          <b>Last failed answer, {ago(data.lastError.createdAt)}:</b> {data.lastError.error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Status" value={<Chip tone={state.tone}>{state.text}</Chip>} icon="auto_awesome" />
        <Stat label="Questions today" value={data.today.questions.toLocaleString()} icon="chat" note={`${usd(data.today.costUsd)} spent`} />
        <Stat label="This month" value={data.month.questions.toLocaleString()} icon="calendar_month" note={`${usd(data.month.costUsd)} of ${usd(data.budgetUsd)} limit`} />
        <Stat label="Conversations" value={data.conversations30.toLocaleString()} icon="forum" note={`last 30 days${data.failed30 ? ` · ${data.failed30} didn’t finish` : ''}`} />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card title="Questions per day">
          <TrendChart label="Questions per day, last 30 days" dates={data.daily.map((d) => d.date)} height={220}
            series={[{ key: 'q', label: 'Questions', values: data.daily.map((d) => d.questions) }]} />
        </Card>
        <div className="space-y-5">
          <section className={card}>
            <h3 className="text-[16px] font-bold text-[var(--s-ink)]">Monthly spend limit</h3>
            <p className="mt-1 text-[13.5px] text-[var(--s-muted)]">When this month’s spend reaches it, the advisor pauses until the 1st. Roughly 5–8 US cents per answer.</p>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--s-fill)]">
              <div className={cn('h-full rounded-full', share >= 90 ? 'bg-[#e0245e]' : 'bg-[var(--c1)]')} style={{ width: `${share}%` }} />
            </div>
            <p className="mt-1.5 text-[13px] text-[var(--s-muted)]">{usd(data.month.costUsd)} used of {usd(data.budgetUsd)} ({share}%)</p>
            {budget === null ? (
              <button type="button" onClick={() => setBudget(String(data.budgetUsd))} className={cn(btnInCard, 'mt-3')}><MaterialIcon name="edit" size={17} /> Change limit</button>
            ) : (
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = Number(budget); if (v >= 1) save.mutate(v); }}>
                <span className="flex h-9 flex-1 items-center rounded-lg border bg-[var(--s-fill)] px-3 text-[14px]">$<input value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" aria-label="Monthly limit in US dollars" className="w-full bg-transparent pl-1 outline-none" /></span>
                <button type="submit" disabled={save.isPending} className={btnRed}>Save</button>
                <button type="button" onClick={() => setBudget(null)} className={btnInCard}>Cancel</button>
              </form>
            )}
          </section>
          <Card title="What it looked up (30 days)">
            <BarList rows={Object.entries(data.tools).map(([k, v]) => ({ label: TOOL_NAME[k] ?? k, value: v })).sort((a, b) => b.value - a.value)} empty="No searches yet." />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Conversations() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => { setQuery(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);
  const { data, isLoading } = useQuery({ queryKey: ['advisor', 'conversations', page, query], queryFn: () => advisorAdminApi.conversations(page, query || undefined) });
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 30));
  return (
    <div className={card}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] text-[var(--s-muted)]">{data ? `${data.total.toLocaleString()} conversations` : ' '}</p>
        <SearchBox value={q} onChange={setQ} placeholder="Search the first question" className="w-full sm:w-72" />
      </div>
      {isLoading ? <Loading /> : !data?.rows.length ? <Empty>No conversations yet.</Empty> : (
        <>
          <Table<AdvisorConversationRow> rows={data.rows} rowKey={(r) => r.id} onRow={(r) => setOpen(r.id)}
            cols={[
              { label: 'First question', cell: (r) => <span className="block min-w-0 truncate font-semibold text-[var(--s-ink)]">{r.title ?? '—'}</span> },
              { label: 'Who', hideSm: true, cell: (r) => <span className="text-[var(--s-muted)]">{r.user ? `${r.user.firstName} ${r.user.lastName} · ${r.user.role.toLowerCase()}` : 'Visitor'}</span> },
              { label: 'Questions', className: 'text-right tabular-nums', cell: (r) => r.turns },
              { label: 'Cost', className: 'text-right tabular-nums', hideSm: true, cell: (r) => usd(r.costMicros / 1e6) },
              { label: 'Last', hideSm: true, cell: (r) => <span className="whitespace-nowrap text-[var(--s-muted)]">{ago(r.updatedAt)}</span> },
            ]} />
          {pages > 1 && (
            <div className="mt-3 flex items-center justify-end gap-2 text-[13px] text-[var(--s-muted)]">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={btnInCard}>Newer</button>
              <span>{page} of {pages}</span>
              <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className={btnInCard}>Older</button>
            </div>
          )}
        </>
      )}
      {open && <ConversationModal id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ConversationModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading } = useQuery({ queryKey: ['advisor', 'conversation', id], queryFn: () => advisorAdminApi.conversation(id) });
  return (
    <Modal open wide title={data?.title ?? 'Conversation'} onClose={onClose}>
      {isLoading || !data ? <Loading /> : (
        <div>
          <p className="-mt-2 mb-4 text-[13px] text-[var(--s-muted)]">
            {data.user ? <a href={`/admin/users/${data.user.id}`} className="font-semibold text-[var(--s-ink)] hover:underline">{data.user.firstName} {data.user.lastName}</a> : 'A visitor'}
            {data.startedOn ? ` · started on ${data.startedOn}` : ''} · {ago(data.createdAt)} · {usd(data.costMicros / 1e6)}
            {data.turns.some((t) => t.outcome !== 'ok') && ` · ${data.turns.filter((t) => t.outcome !== 'ok').length} didn’t finish`}
          </p>
          <div className="space-y-3">
            {data.transcript.map((m, i) => (m.role === 'user' ? (
              <div key={i} className="flex justify-end"><p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-[var(--s-ink)] px-3.5 py-2 text-[14px] text-white">{m.text}</p></div>
            ) : (
              <div key={i} className="rounded-2xl bg-[var(--s-fill)] px-3.5 py-2.5 text-[14px] leading-[21px] text-[var(--s-ink)]">
                <p className="whitespace-pre-wrap">{m.text.replace(/\s?\[\[[^\]]+\]\]/g, '')}</p>
                {!!m.cards?.length && (
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    {m.cards.map((c) => <a key={c.ref} href={c.url} target="_blank" rel="noreferrer" className="rounded-full bg-[var(--s-card)] px-2.5 py-1 text-[12.5px] font-semibold hover:underline">{c.title}</a>)}
                  </p>
                )}
              </div>
            )))}
            {!data.transcript.length && <Empty>No finished answers in this conversation.</Empty>}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Guide() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['advisor', 'guide'], queryFn: advisorAdminApi.guide });
  const [body, setBody] = useState<string | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const done = (text: string) => (g: { body: string }) => { qc.setQueryData(['advisor', 'guide'], g); setBody(null); setNote({ ok: true, text }); };
  const save = useMutation({ mutationFn: (b: string) => advisorAdminApi.saveGuide(b), onSuccess: done('Guide saved. New answers use it straight away.'), onError: (e) => setNote({ ok: false, text: errText(e) }) });
  const reset = useMutation({ mutationFn: advisorAdminApi.resetGuide, onSuccess: done('The original guide is back.'), onError: (e) => setNote({ ok: false, text: errText(e) }) });
  if (isLoading || !data) return <Loading />;
  const text = body ?? data.body;
  const dirty = body !== null && body !== data.body;
  return (
    <div className={card}>
      <Note note={note} />
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[16px] font-bold text-[var(--s-ink)]">What the advisor knows</h3>
          <p className="text-[13.5px] text-[var(--s-muted)]">Laws, taxes, mortgages, areas and how e-resi works. Update a figure here when it changes, and keep the “Last checked” date current. {data.edited && data.updatedAt ? `Edited ${ago(data.updatedAt)}.` : 'This is the original guide.'}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          {data.edited && <button type="button" onClick={() => setConfirmReset(true)} className={btnInCard}><MaterialIcon name="restart_alt" size={17} /> Original</button>}
          <button type="button" onClick={() => save.mutate(text)} disabled={!dirty || save.isPending} className={btnRed}>{save.isPending ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
      <textarea value={text} onChange={(e) => setBody(e.target.value)} spellCheck aria-label="Advisor guide"
        className="block h-[62vh] min-h-[420px] w-full resize-y rounded-xl border bg-[var(--s-fill)] px-4 py-3 font-mono text-[13px] leading-[21px] outline-none" />
      <p className="mt-2 text-[12.5px] text-[var(--s-faint)]">Markdown: “#” for headings, “- ” for lists, **bold**. Listings, agents and developers don’t belong here; the advisor looks those up live.</p>
      <Modal open={confirmReset} title="Put back the original guide?" onClose={() => setConfirmReset(false)}>
        <p className="text-[14.5px] text-[var(--s-ink)]">Your edits to the guide will be replaced by the version e-resi shipped with.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmReset(false)} className={btnInCard}>Cancel</button>
          <button type="button" onClick={() => { setConfirmReset(false); reset.mutate(); }} className={btnRed}>Put it back</button>
        </div>
      </Modal>
    </div>
  );
}
