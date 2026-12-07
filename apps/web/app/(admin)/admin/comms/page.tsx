'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { commsApi, type Campaign } from '../../../../lib/api/comms';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { Chip, Empty, Loading, PageHead, Stat, Table, Tabs, ago, btnRed, card, day, useFromUrl } from '../../../../components/admin/ui';
import { TemplatesTab } from '../../../../components/admin/comms/TemplatesTab';
import { ContactsTab, UnsubscribedTab } from '../../../../components/admin/comms/ContactsTab';
import { AutomaticTab } from '../../../../components/admin/comms/AutomaticTab';

type Tab = 'emails' | 'automatic' | 'templates' | 'contacts' | 'unsubscribed';
const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '–');

/** Emails to people on e-resi and anyone else: what went out, how it did, and what to send next. */
export default function AdminComms() {
  const [tab, setTab] = useState<Tab>('emails');
  useFromUrl('tab', (v) => { if (['emails', 'automatic', 'templates', 'contacts', 'unsubscribed'].includes(v)) setTab(v as Tab); });
  const { data, isLoading } = useQuery({ queryKey: ['comms', 'campaigns'], queryFn: commsApi.campaigns, refetchInterval: (q) => ((q.state.data ?? []).some((c) => c.status === 'SENDING') ? 4000 : false) });
  const rows = data ?? [];
  const sent = rows.filter((c) => c.status === 'SENT' || c.status === 'SENDING');
  const delivered = sent.reduce((n, c) => n + c.sent, 0);
  const opened = sent.reduce((n, c) => n + c.opened, 0);
  const clicked = sent.reduce((n, c) => n + c.clicked, 0);

  return (
    <div>
      <PageHead title="Emails" sub="Send to people on e-resi, and to people who aren’t yet. Start from a template, pick who gets it, and watch who opens.">
        <Link href="/admin/comms/new" className={btnRed}><MaterialIcon name="edit" size={18} /> New email</Link>
      </PageHead>
      {tab !== 'automatic' && <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Emails delivered" value={delivered.toLocaleString()} icon="send" note={`${sent.length} sends`} />
        <Stat label="Opened" value={pct(opened, delivered)} icon="drafts" note={`${opened.toLocaleString()} people`} />
        <Stat label="Clicked" value={pct(clicked, delivered)} icon="ads_click" note={`${clicked.toLocaleString()} people`} />
        <Stat label="Waiting to send" value={rows.filter((c) => c.status === 'SCHEDULED').length} icon="schedule_send" note={`${rows.filter((c) => c.status === 'DRAFT').length} drafts`} />
      </div>}
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'emails', label: 'Emails', count: rows.length }, { key: 'automatic', label: 'Automatic' }, { key: 'templates', label: 'Templates' }, { key: 'contacts', label: 'Contacts' }, { key: 'unsubscribed', label: 'Unsubscribed' }]} />
      {tab === 'emails' && (
        <div className={card}>
          {isLoading ? <Loading /> : !rows.length ? <Empty>Nothing sent yet. Press “New email” and start from a template.</Empty> : (
            <Table<Campaign> rows={rows} rowKey={(c) => c.id} href={(c) => `/admin/comms/${c.id}`}
              cols={[
                { label: 'Email', cell: (c) => <span className="min-w-0"><span className="block truncate font-semibold text-[var(--s-ink)]">{c.name}</span><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{c.subject}</span></span> },
                { label: 'Status', cell: (c) => <Status c={c} /> },
                { label: 'Sent to', className: 'text-right tabular-nums', cell: (c) => (c.status === 'DRAFT' || c.status === 'SCHEDULED' ? '–' : c.sent.toLocaleString()) },
                { label: 'Opened', className: 'text-right tabular-nums', hideSm: true, cell: (c) => (c.sent ? pct(c.opened, c.sent) : '–') },
                { label: 'Clicked', className: 'text-right tabular-nums', hideSm: true, cell: (c) => (c.sent ? pct(c.clicked, c.sent) : '–') },
                { label: 'When', hideSm: true, cell: (c) => <span className="whitespace-nowrap text-[var(--s-muted)]">{c.status === 'SCHEDULED' && c.scheduledAt ? `Goes ${day(c.scheduledAt)}` : c.sentAt ? day(c.sentAt) : `Edited ${ago(c.updatedAt)}`}</span> },
              ]} />
          )}
        </div>
      )}
      {tab === 'automatic' && <AutomaticTab />}
      {tab === 'templates' && <TemplatesTab />}
      {tab === 'contacts' && <ContactsTab />}
      {tab === 'unsubscribed' && <UnsubscribedTab />}
    </div>
  );
}

export function Status({ c }: { c: Pick<Campaign, 'status' | 'sent' | 'total' | 'kind'> }) {
  if (c.status === 'SENDING') return <Chip tone="info">Sending {c.sent}/{c.total}</Chip>;
  if (c.status === 'SENT') return <Chip tone="good">Sent</Chip>;
  if (c.status === 'SCHEDULED') return <Chip tone="warn">Scheduled</Chip>;
  if (c.status === 'CANCELLED') return <Chip tone="bad">Stopped</Chip>;
  return <Chip tone="quiet">Draft</Chip>;
}
