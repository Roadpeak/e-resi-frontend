'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { adminSystemApi } from '../../../../lib/api/admin';
import { ApiError } from '../../../../lib/api/client';
import { Note, PageHead, btnInCard, btnRed, card, words } from '../../../../components/admin/ui';
import { cn } from '../../../../lib/utils';

const inputCls =
  'w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2 text-[15px] text-[#202124] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20';

const SEGMENTS = [
  { value: '', label: 'Everyone' },
  { value: 'DEVELOPER', label: 'Developers' },
  { value: 'INVESTOR', label: 'Investors' },
  { value: 'TENANT', label: 'Tenants' },
  { value: 'BUYER', label: 'Buyers' },
];

export default function AdminSystem() {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const [role, setRole] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const { data: health } = useQuery({
    queryKey: ['admin-health'],
    queryFn: adminSystemApi.health,
    refetchInterval: 60_000,
  });
  const { data: settings } = useQuery({
    queryKey: ['admin-system-settings'],
    queryFn: () => adminSystemApi.settings(),
  });
  const { data: delivered } = useQuery({
    queryKey: ['admin-delivered'],
    queryFn: adminSystemApi.notifications,
  });

  const flash = (m: string) => {
    setToast(m);
    setError('');
    setTimeout(() => setToast(''), 4000);
  };

  const broadcast = useMutation({
    mutationFn: () => adminSystemApi.broadcast({ role: role || undefined, title, body }),
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: ['admin-delivered'] });
      setTitle('');
      setBody('');
      flash(`Sent to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}`);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not send'),
  });

  const saveSetting = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      adminSystemApi.updateSetting(key, value),
    onSuccess: (s) => {
      queryClient.invalidateQueries({ queryKey: ['admin-system-settings'] });
      flash(`${s.label} updated`);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Could not save'),
  });

  const canSend = title.trim().length > 0 && body.trim().length > 0;

  const checks = health?.checks ?? [];
  const bad = checks.filter((c) => !c.ok).length;
  const groups = Object.entries((settings ?? []).reduce<Record<string, typeof settings>>((m, x) => ({ ...m, [x!.group]: [...(m[x!.group] ?? []), x] }), {}));

  return (
    <div>
      <PageHead title="System" sub={health ? `${words(health.environment)} · running for ${health.uptimeSeconds > 86400 ? `${Math.floor(health.uptimeSeconds / 86400)} days` : `${Math.floor(health.uptimeSeconds / 3600)} hours`}` : 'Health, settings and notices.'} />
      <Note note={toast ? { ok: true, text: toast } : error ? { ok: false, text: error } : null} />

      <div className={cn(card, 'mb-4 flex items-center gap-3', bad ? 'ring-2 ring-[#f2a600]' : '')}>
        <span className={cn('flex h-11 w-11 items-center justify-center rounded-full', bad ? 'bg-[#fff1c2] text-[#7a5300]' : 'bg-[#dff5e1] text-[#11632b]')}><MaterialIcon name={bad ? 'warning' : 'check_circle'} size={24} fill /></span>
        <div><p className="text-[16px] font-bold text-[var(--s-ink)]">{!health ? 'Checking…' : bad ? `${bad} thing${bad === 1 ? '' : 's'} need a look` : 'Everything is working'}</p><p className="text-[13px] text-[var(--s-muted)]">Checked every minute</p></div>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {checks.map((c) => (
          <div key={c.name} className={cn(card, 'flex items-start gap-3', !c.ok && 'ring-2 ring-[#f2a600]')}>
            <span className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', c.ok ? 'bg-[#0f7b3a]' : 'bg-[#f2a600]')} />
            <div className="min-w-0"><p className="text-[14.5px] font-semibold text-[var(--s-ink)]">{c.name}</p><p className="text-[13px] text-[var(--s-muted)] [overflow-wrap:anywhere]">{c.detail}</p></div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Broadcast */}
        <section id="broadcast" className={cn(card, 'scroll-mt-40')}>
          <h2 className="text-[17px] font-bold text-[var(--s-ink)]">Send a notice</h2>
          <p className="mb-4 text-[13px] text-[#5f6368]">
            Delivered in-app to every active account in the segment.
          </p>

          <label className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">Audience</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className={cn(inputCls, 'mb-3 cursor-pointer')}
          >
            {SEGMENTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Scheduled maintenance"
            className={cn(inputCls, 'mb-3')}
          />

          <label className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">Message</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="e-resi will be briefly unavailable on Sunday at 02:00 EAT."
            className={cn(inputCls, 'mb-4 resize-y')}
          />

          <button
            onClick={() => {
              const who = SEGMENTS.find((s) => s.value === role)?.label ?? 'Everyone';
              if (window.confirm(`Send "${title}" to ${who}? This cannot be recalled.`)) {
                broadcast.mutate();
              }
            }}
            disabled={!canSend || broadcast.isPending}
            className={btnRed}
          >
            {broadcast.isPending ? 'Sending…' : 'Send announcement'}
          </button>
        </section>

        {/* Settings */}
        <section className={card}>
          <h2 className="mb-4 text-[17px] font-bold text-[var(--s-ink)]">Platform settings</h2>
          {!settings?.length ? (
            <p className="text-[14px] text-[#80868b]">
              No settings yet — seed them from the Pricing page.
            </p>
          ) : (
            <div className="space-y-5">
              {groups.map(([g, list]) => (
                <div key={g}>
                  <p className="mb-1 text-[13px] font-bold text-[var(--s-muted)]">{words(g)}</p>
                  <div className="divide-y divide-[var(--s-hair)]">
                    {list!.map((x) => <SettingRow key={x!.key} setting={x!} onSave={(value) => saveSetting.mutate({ key: x!.key, value })} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Delivery log */}
      <section className={card}>
        <h2 className="mb-3 text-[17px] font-bold text-[var(--s-ink)]">Recently delivered</h2>
        {!delivered?.length ? (
          <p className="py-6 text-center text-[14px] text-[#80868b]">No notifications sent yet.</p>
        ) : (
          <ul className="divide-y divide-[#f1f3f4]">
            {delivered.slice(0, 10).map((n) => (
              <li key={n.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block truncate text-[14px] text-[#202124]">{n.title}</span>
                  <span className="block truncate text-[12px] text-[#80868b]">
                    {n.user?.email} · {n.user?.role?.toLowerCase()}
                  </span>
                </span>
                <span className="shrink-0 text-[12px] text-[#80868b]">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function SettingRow({
  setting,
  onSave,
}: {
  setting: { key: string; value: string; label: string; group: string };
  onSave: (value: string) => void;
}) {
  const [value, setValue] = useState(setting.value);
  const dirty = value !== setting.value;

  const bool = setting.value === 'true' || setting.value === 'false';
  if (bool) {
    const on = setting.value === 'true';
    return (
      <div className="flex items-center gap-3 py-2.5">
        <p className="min-w-0 flex-1 text-[14px] text-[var(--s-ink)]">{setting.label}</p>
        <button type="button" role="switch" aria-checked={on} aria-label={setting.label} onClick={() => onSave(on ? 'false' : 'true')}
          className={cn('relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors', on ? 'bg-[#0f7b3a]' : 'bg-[var(--s-line)]')}>
          <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white transition-all', on ? 'left-6' : 'left-1')} />
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-[14px] text-[var(--s-ink)]">{setting.label}</p>
        <p className="truncate font-mono text-[11.5px] text-[var(--s-faint)]">{setting.key}</p>
      </div>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={cn(inputCls, 'w-28 text-right')}
        aria-label={setting.label}
      />
      <button
        onClick={() => onSave(value)}
        disabled={!dirty}
        className={btnInCard}
      >
        Save
      </button>
    </div>
  );
}
