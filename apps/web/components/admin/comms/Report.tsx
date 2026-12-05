'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { commsApi, SOURCE_LABEL, type Campaign, type Recipient } from '../../../lib/api/comms';
import { StudioPills } from '../../studio/studio';
import { Funnel, SplitBar, TrendChart } from '../charts';
import { Card, Chip, Note, PageHead, Stat, Table, btnQuiet, card, day } from '../ui';
import { Preview } from './fields';

type Full = Campaign & { recipients: Recipient[]; bySource: { label: string; value: number }[]; opens: string[] };
const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '–');

/** How an email did: delivered, opened, clicked, and by whom. */
export function Report({ c }: { c: Full }) {
  const qc = useQueryClient();
  const [show, setShow] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const stop = useMutation({ mutationFn: () => commsApi.cancel(c.id), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['comms'] }); setNote({ ok: true, text: 'Sending stopped. Anyone not reached yet won’t get it.' }); } });

  // Opens hour by hour for the first two days, then by day.
  const series = useMemo(() => {
    const start = new Date(c.startedAt ?? c.createdAt).getTime();
    const hours = Array.from({ length: 48 }, (_, i) => ({ t: new Date(start + i * 3_600_000).toISOString(), n: 0 }));
    for (const o of c.opens) { const i = Math.floor((new Date(o).getTime() - start) / 3_600_000); if (i >= 0 && i < 48) hours[i].n += 1; }
    return hours;
  }, [c]);
  const rows = c.recipients.filter((r) => !show || (show === 'OPENED' ? r.openedAt : show === 'CLICKED' ? r.clickedAt : r.status === show));
  const progress = c.total ? Math.round(((c.sent + c.failed) / c.total) * 100) : 0;

  return (
    <div>
      <PageHead back={{ href: '/admin/comms', label: 'Emails' }} title={c.name}
        sub={<>{c.subject} · {c.kind === 'NOTICE' ? 'Account notice' : 'Marketing'} · {c.sentAt ? `sent ${day(c.sentAt)}` : c.startedAt ? `started ${day(c.startedAt)}` : ''}{c.createdByName ? ` by ${c.createdByName}` : ''}</>}>
        {c.status === 'SENDING' && <button type="button" onClick={() => { if (window.confirm('Stop sending? People not reached yet won’t get it.')) stop.mutate(); }} className={`${btnQuiet} !text-[var(--s-red-text)]`}>Stop sending</button>}
        <Link href={`/admin/comms/new?copy=${c.id}`} className={btnQuiet}>Send again to others</Link>
      </PageHead>
      <Note note={note} />

      {c.status === 'SENDING' && (
        <div className={`${card} mb-4`}>
          <div className="flex justify-between text-[14px]"><b className="text-[var(--s-ink)]">Sending… {c.sent + c.failed} of {c.total}</b><span className="text-[var(--s-muted)]">{progress}%</span></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--s-fill)]"><div className="h-full rounded-full bg-[var(--c1)] transition-[width]" style={{ width: `${progress}%` }} /></div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Delivered" value={c.sent.toLocaleString()} icon="send" note={`of ${c.total.toLocaleString()}`} />
        <Stat label="Opened" value={pct(c.opened, c.sent)} icon="drafts" note={`${c.opened} people`} />
        <Stat label="Clicked" value={pct(c.clicked, c.sent)} icon="ads_click" note={`${c.clicked} people`} />
        <Stat label="Didn’t go" value={c.failed} icon="error" hot={c.failed > 0} />
        <Stat label="Skipped" value={c.skipped} icon="unsubscribe" note="Had unsubscribed" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Opens, first 48 hours"><TrendChart dates={series.map((s) => s.t)} label="Opens by hour" series={[{ key: 'opens', label: 'Opens', values: series.map((s) => s.n) }]} height={200} /></Card>
        <div className="space-y-4">
          <Card title="From sent to clicked"><Funnel steps={[{ label: 'Delivered', value: c.sent }, { label: 'Opened', value: c.opened }, { label: 'Clicked', value: c.clicked }]} /></Card>
          <Card title="Who it went to"><SplitBar rows={c.bySource.map((b) => ({ label: SOURCE_LABEL[b.label] ?? b.label, value: b.value }))} /></Card>
        </div>
      </div>
      <p className="mt-2 text-[12.5px] text-[var(--s-faint)]">Opens are counted when someone’s email app loads pictures, so the real number is usually a little higher.</p>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-[17px] font-bold text-[var(--s-ink)]">People</h2>
            <StudioPills onGround label="Show" value={show} onChange={setShow} options={[{ key: '', label: 'Everyone' }, { key: 'OPENED', label: 'Opened' }, { key: 'CLICKED', label: 'Clicked' }, { key: 'FAILED', label: 'Didn’t go' }, { key: 'SKIPPED', label: 'Skipped' }]} /></div>
          <div className={card}>
            <Table<Recipient> rows={rows} rowKey={(r) => r.id} href={(r) => (r.userId ? `/admin/users/${r.userId}` : undefined)} empty="No one here."
              cols={[
                { label: 'Person', cell: (r) => <span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{r.name || r.email}</span><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{r.name ? r.email : SOURCE_LABEL[r.source]}</span></span> },
                { label: 'Status', cell: (r) => (r.status === 'SENT' ? <span className="text-[13px] text-[var(--s-muted)]">Delivered</span> : <Chip status={r.status} tone={r.status === 'QUEUED' ? 'info' : undefined}>{r.status === 'QUEUED' ? 'Waiting' : r.status === 'SKIPPED' ? 'Skipped' : 'Didn’t go'}</Chip>) },
                { label: 'Opened', className: 'text-center', cell: (r) => (r.openedAt ? <Check size={17} className="mx-auto text-[#0f7b3a]" aria-label="Opened" /> : null) },
                { label: 'Clicked', className: 'text-center', cell: (r) => (r.clickedAt ? <Check size={17} className="mx-auto text-[#0f7b3a]" aria-label="Clicked" /> : null) },
              ]} />
            {c.recipients.length >= 300 && <p className="mt-2 text-[12.5px] text-[var(--s-faint)]">Showing the 300 most engaged.</p>}
          </div>
        </div>
        <Preview parts={{ kind: c.kind, subject: c.subject, preheader: c.preheader ?? '', heading: c.heading, body: c.body, ctaLabel: c.ctaLabel ?? '', ctaUrl: c.ctaUrl ?? '', imageUrl: c.imageUrl ?? '' }} />
      </div>
    </div>
  );
}
