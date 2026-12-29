'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { autoApi, type SentEmail, type AutoCopy, type AutoRule, type AutoSettings } from '../../../lib/api/comms';
import { ApiError } from '../../../lib/api/client';
import { useAuthStore } from '../../../lib/stores/auth.store';
import { Chip, Empty, Loading, Modal, Note, ago, btnInCard, btnRed, card } from '../ui';
import { MaterialIcon } from '../../dashboard/MaterialIcon';
import { cn } from '../../../lib/utils';

const ICON: Record<string, string> = {
  'pro-waiting-enquiries': 'mark_chat_unread', 'pro-finish-verification': 'verified', 'pro-first-listing': 'add_home', 'pro-away': 'waving_hand',
  'pro-weekly-wins': 'trending_up', 'pro-post-more': 'add_business', 'pro-reels': 'movie', 'pro-refresh-listing': 'auto_awesome',
  'pro-feature-team': 'groups', 'pro-feature-website': 'language', 'pro-feature-open-to-agents': 'handshake', 'pro-feature-own-address': 'public', 'pro-feature-developments': 'apartment',
  'owner-claim-reminder': 'key', 'owner-claim-unfinished': 'how_to_reg',
  'invite-intro-agent': 'forward_to_inbox', 'invite-intro-developer': 'forward_to_inbox', 'invite-unfinished-agent': 'how_to_reg', 'invite-unfinished-developer': 'how_to_reg',
  'invite-reminder-agent': 'notifications_active', 'invite-reminder-developer': 'notifications_active', 'invite-tour-agent-site': 'language', 'invite-tour-website': 'language',
  'invite-tour-earn': 'payments', 'invite-tour-agents': 'handshake', 'invite-tour-leads': 'mark_chat_unread', 'invite-tour-partners': 'share', 'invite-tour-results': 'ads_click',
  'invite-tour-team': 'groups', 'invite-tour-reels': 'movie',
  'seeker-saved-news': 'construction', 'seeker-new-homes': 'new_releases', 'seeker-reel-asked': 'smart_display', 'seeker-saved-follow-up': 'favorite', 'seeker-come-back': 'replay', 'seeker-getting-started': 'explore',
};
const ROLE: Record<string, string> = { AGENT: 'Agents', DEVELOPER: 'Developers', BUYER: 'Buyers', INVESTOR: 'Investors', TENANT: 'Tenants' };
const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '–');
const hour = (h: number) => `${String(h % 24).padStart(2, '0')}:00`;
const errText = (e: unknown) => (e instanceof ApiError ? e.message : 'That didn’t work. Try again.');

function Switch({ on, label, onChange, busy }: { on: boolean; label: string; onChange: (v: boolean) => void; busy?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={() => onChange(!on)}
      className={cn('relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:opacity-50', on ? 'bg-[#0f7b3a]' : 'bg-[var(--s-line)]')}>
      <span className={cn('absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all', on ? 'left-6' : 'left-1')} />
    </button>
  );
}

/**
 * Emails e-resi writes on its own: to each person, about their own listings,
 * saves and visits, one at a time with rests in between.
 */
export function AutomaticTab() {
  const qc = useQueryClient();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmOn, setConfirmOn] = useState(false);
  const [pace, setPace] = useState(false);
  const [editing, setEditing] = useState<AutoRule | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ['comms', 'auto'], queryFn: autoApi.overview, refetchInterval: 20_000 });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ['comms', 'auto'] }); void qc.invalidateQueries({ queryKey: ['comms', 'auto-sends'] }); };
  const settings = useMutation({
    mutationFn: (s: Partial<AutoSettings>) => autoApi.settings(s),
    onSuccess: (s, v) => { refresh(); setNote({ ok: true, text: v.enabled === undefined ? 'Saved.' : s.enabled ? 'Automatic emails are on. The first goes out within a few minutes, during sending hours.' : 'Automatic emails are off. Nothing more will be sent.' }); },
    onError: (e) => setNote({ ok: false, text: errText(e) }),
  });
  const toggle = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) => autoApi.save(key, { enabled }),
    onSuccess: refresh, onError: (e) => setNote({ ok: false, text: errText(e) }),
  });

  if (isLoading || !data) return <Loading />;
  const s = data.settings;
  const sentAll = data.rules.reduce((n, r) => n + r.sent, 0);
  const openedAll = data.rules.reduce((n, r) => n + r.opened, 0);
  const week = [...data.rules, ...(data.owners ?? []), ...(data.invites ?? [])].reduce((n, r) => n + r.week, 0);
  const groups = [
    { title: 'Agents and developers', sub: 'Keeps them listing, replying and posting.', rules: data.rules.filter((r) => r.group === 'PRO') },
    { title: 'Buyers, investors and tenants', sub: 'Brings them back to homes worth seeing.', rules: data.rules.filter((r) => r.group === 'SEEKER') },
    { title: 'Owners we list for', sub: `Gets them to claim the listing e-resi runs for them.${data.ownersClaimed ? ` ${data.ownersClaimed} claimed after a reminder.` : ''}`, rules: data.owners ?? [] },
    { title: 'Agents, agencies and developers we invited', sub: `Only invites with automatic emails on. ${(data.invitesToday ?? 0).toLocaleString()} of ${s.invitesPerDay.toLocaleString()} sent today.${data.invitesJoined ? ` ${data.invitesJoined} joined after an email.` : ''}`, rules: data.invites ?? [] },
  ];

  return (
    <div className="space-y-5">
      <Note note={note} />
      <section className={cn(card, 'flex flex-col gap-4 lg:flex-row lg:items-center')}>
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', s.enabled ? 'bg-[#dff5e1] text-[#11632b]' : 'bg-[var(--s-fill)] text-[var(--s-muted)]')}>
            <MaterialIcon name={s.enabled ? 'autorenew' : 'pause_circle'} size={26} />
          </span>
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-[var(--s-ink)]">Automatic emails are {s.enabled ? 'on' : 'off'}</h2>
            <p className="text-[14px] text-[var(--s-muted)]">{data.state}</p>
            <p className="mt-1 text-[13px] text-[var(--s-faint)]">
              One person at a time, about 1 every {s.gapSeconds < 120 ? `${s.gapSeconds} seconds` : `${Math.round(s.gapSeconds / 60)} minutes`}, {hour(s.startHour)}–{hour(s.endHour)} Nairobi time, at most {s.dailyLimit.toLocaleString()} a day. Nobody gets more than one every {s.restDays} days.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setPace(true)} className={btnInCard}><MaterialIcon name="tune" size={18} /> Pace and limits</button>
          {s.enabled
            ? <button type="button" onClick={() => settings.mutate({ enabled: false })} disabled={settings.isPending} className={btnInCard}><MaterialIcon name="pause" size={18} /> Turn off</button>
            : <button type="button" onClick={() => setConfirmOn(true)} className={btnRed}><MaterialIcon name="play_arrow" size={18} /> Turn on</button>}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Sent today', `${data.sentToday.toLocaleString()}`, `of ${s.dailyLimit.toLocaleString()} a day`, 'today'],
          ['Waiting in line', data.waiting.toLocaleString(), 'people who fit an email now', 'groups'],
          ['Last 7 days', week.toLocaleString(), 'automatic emails', 'date_range'],
          ['Opened', pct(openedAll, sentAll), `${sentAll.toLocaleString()} sent so far`, 'drafts'],
        ].map(([l, v, n, i]) => (
          <div key={l} className={cn(card, 'flex items-start gap-3')}>
            <MaterialIcon name={i} size={22} className="mt-0.5 text-[var(--s-faint)]" />
            <div className="min-w-0"><p className="text-[13px] font-semibold text-[var(--s-muted)]">{l}</p><p className="text-[24px] font-bold leading-8 tabular-nums text-[var(--s-ink)]">{v}</p><p className="truncate text-[12.5px] text-[var(--s-faint)]">{n}</p></div>
          </div>
        ))}
      </div>

      {groups.map((g) => (
        <section key={g.title}>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h3 className="text-[16px] font-bold text-[var(--s-ink)]">{g.title}</h3>
            <span className="text-[13px] text-[var(--s-faint)]">{g.sub}</span>
          </div>
          <ul className="divide-y divide-[var(--s-hair)] overflow-hidden rounded-2xl bg-[var(--s-card)]">
            {g.rules.map((r) => (
              <li key={r.key} className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
                <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', r.enabled ? 'bg-[var(--s-fill)] text-[var(--s-ink)]' : 'bg-[var(--s-fill)] text-[var(--s-faint)]')}><MaterialIcon name={ICON[r.key] ?? 'mail'} size={21} /></span>
                <button type="button" onClick={() => setEditing(r)} className="min-w-0 flex-1 cursor-pointer text-left">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn('text-[15px] font-semibold', r.enabled ? 'text-[var(--s-ink)]' : 'text-[var(--s-muted)]')}>{r.name}</span>
                    {r.urgent && <Chip tone="info">Can skip the rest</Chip>}
                    {r.edited && <Chip tone="quiet">Edited</Chip>}
                    {s.enabled && r.enabled && r.waiting > 0 && <Chip tone="warn">{r.waiting} waiting</Chip>}
                  </span>
                  <span className="block text-[13.5px] leading-5 text-[var(--s-muted)]">{r.when}</span>
                  <span className="mt-0.5 block text-[12.5px] text-[var(--s-faint)]">
                    {r.group === 'OWNER' ? 'Owners not on e-resi yet' : r.group === 'INVITE' ? 'Invited, not on e-resi yet' : r.roles.map((x) => ROLE[x] ?? x).join(', ')} · {r.sent ? (r.group === 'OWNER' || r.group === 'INVITE' ? `${r.sent.toLocaleString()} sent` : `${r.sent.toLocaleString()} sent, ${pct(r.opened, r.sent)} opened, ${pct(r.clicked, r.sent)} clicked`) : 'Not sent yet'}{r.lastSentAt ? ` · last ${ago(r.lastSentAt)}` : ''}
                  </span>
                </button>
                <button type="button" onClick={() => setEditing(r)} aria-label={`Edit ${r.name}`} className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--s-muted)] hover:bg-[var(--s-fill)] sm:flex"><MaterialIcon name="edit" size={19} /></button>
                <Switch on={r.enabled} label={`${r.name} on`} busy={toggle.isPending} onChange={(v) => toggle.mutate({ key: r.key, enabled: v })} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Recent rules={[...data.rules, ...(data.owners ?? []), ...(data.invites ?? [])]} />

      <Modal open={confirmOn} title="Turn on automatic emails?" onClose={() => setConfirmOn(false)}>
        <p className="text-[14.5px] leading-6 text-[var(--s-ink)]">e-resi will start writing to people who fit one of the {data.rules.filter((r) => r.enabled).length} emails that are on, using their own numbers.</p>
        <ul className="mt-3 space-y-1.5 text-[14px] text-[var(--s-muted)]">
          <li className="flex gap-2"><MaterialIcon name="schedule" size={18} /> One person at a time, about 1 every {s.gapSeconds} seconds, {hour(s.startHour)}–{hour(s.endHour)} Nairobi time.</li>
          <li className="flex gap-2"><MaterialIcon name="person" size={18} /> Each person gets at most one every {s.restDays} days, and only the most useful one.</li>
          <li className="flex gap-2"><MaterialIcon name="unsubscribe" size={18} /> People who unsubscribed{s.verifiedOnly ? ' or never confirmed their email' : ''} are skipped.</li>
        </ul>
        <p className="mt-3 text-[13.5px] text-[var(--s-faint)]">Tip: open a few emails first and send yourself a test. You can turn it off at any time.</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setConfirmOn(false)} className={btnInCard}>Not yet</button>
          <button type="button" onClick={() => { setConfirmOn(false); settings.mutate({ enabled: true }); }} className={btnRed}>Turn on</button>
        </div>
      </Modal>
      {pace && <PaceModal settings={s} onClose={() => setPace(false)} onSave={(v) => { settings.mutate(v); setPace(false); }} />}
      {editing && <Editor rule={editing} onClose={() => setEditing(null)} onSaved={(t) => { refresh(); setNote({ ok: true, text: t }); setEditing(null); }} />}
    </div>
  );
}

const input = 'h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]';
const label = 'mb-1 block text-[13px] font-semibold text-[var(--s-muted)]';

function PaceModal({ settings, onClose, onSave }: { settings: AutoSettings; onClose: () => void; onSave: (s: Partial<AutoSettings>) => void }) {
  const [v, setV] = useState(settings);
  const num = (k: keyof AutoSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV({ ...v, [k]: Number(e.target.value) });
  const hours = Array.from({ length: 25 }, (_, h) => h);
  return (
    <Modal open title="Pace and limits" onClose={onClose}>
      <div className="space-y-3">
        <label className="block"><span className={label}>Wait between emails (seconds, varies a little each time)</span><input type="number" min={30} max={3600} value={v.gapSeconds} onChange={num('gapSeconds')} className={input} /></label>
        <label className="block"><span className={label}>Most emails in one day</span><input type="number" min={1} max={5000} value={v.dailyLimit} onChange={num('dailyLimit')} className={input} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className={label}>Start sending at</span><select value={v.startHour} onChange={num('startHour')} className={input}>{hours.slice(0, 24).map((h) => <option key={h} value={h}>{hour(h)}</option>)}</select></label>
          <label className="block"><span className={label}>Stop at</span><select value={v.endHour} onChange={num('endHour')} className={input}>{hours.slice(1).map((h) => <option key={h} value={h}>{h === 24 ? 'Midnight' : hour(h)}</option>)}</select></label>
        </div>
        <label className="block"><span className={label}>Days between two automatic emails to the same person</span><input type="number" min={1} max={60} value={v.restDays} onChange={num('restDays')} className={input} /></label>
        <label className="block"><span className={label}>Most emails a day to people we invited</span><input type="number" min={0} max={1000} value={v.invitesPerDay} onChange={num('invitesPerDay')} className={input} /><span className="mt-1 block text-[12px] text-[var(--s-faint)]">They don’t know e-resi yet. Starting low (about 40) and raising it slowly keeps e-resi out of spam folders. 0 stops them.</span></label>
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[var(--s-fill)] px-3 py-2.5">
          <span className="text-[14px] text-[var(--s-ink)]">Only people who confirmed their email<span className="block text-[12.5px] text-[var(--s-faint)]">Keeps bounces low, which keeps e-resi out of spam folders.</span></span>
          <Switch on={v.verifiedOnly} label="Only confirmed emails" onChange={(x) => setV({ ...v, verifiedOnly: x })} />
        </label>
        <p className="text-[12.5px] text-[var(--s-faint)]">At this pace, up to about {Math.min(v.dailyLimit, Math.floor(((Math.max(v.endHour, v.startHour + 1) - v.startHour) * 3600) / Math.max(30, v.gapSeconds))).toLocaleString()} emails a day.</p>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btnInCard}>Cancel</button>
        <button type="button" onClick={() => onSave({ gapSeconds: v.gapSeconds, dailyLimit: v.dailyLimit, startHour: v.startHour, endHour: v.endHour, restDays: v.restDays, verifiedOnly: v.verifiedOnly, invitesPerDay: v.invitesPerDay })} disabled={v.endHour <= v.startHour} className={btnRed}>Save</button>
      </div>
    </Modal>
  );
}

/** Edit the words, see it as a real person would get it, and send yourself a test. */
function Editor({ rule, onClose, onSaved }: { rule: AutoRule; onClose: () => void; onSaved: (t: string) => void }) {
  const me = useAuthStore((s) => s.user);
  const pick = (r: AutoCopy): AutoCopy => ({ subject: r.subject, preheader: r.preheader, heading: r.heading, body: r.body, ctaLabel: r.ctaLabel, cooldownDays: r.cooldownDays, maxPerPerson: r.maxPerPerson });
  const [copy, setCopy] = useState<AutoCopy>(pick(rule));
  const [debounced, setDebounced] = useState(copy);
  const [who, setWho] = useState('');
  const [whoUsed, setWhoUsed] = useState('');
  const [phone, setPhone] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = setTimeout(() => setDebounced(copy), 400); return () => clearTimeout(t); }, [copy]);
  const preview = useQuery({
    queryKey: ['comms', 'auto-preview', rule.key, debounced, whoUsed],
    queryFn: () => autoApi.preview(rule.key, { ...debounced, ...(whoUsed && { email: whoUsed }) }),
    placeholderData: (p) => p, retry: false,
  });
  const save = useMutation({ mutationFn: () => autoApi.save(rule.key, copy), onSuccess: () => onSaved(`“${rule.name}” saved.`), onError: (e) => setNote({ ok: false, text: errText(e) }) });
  const reset = useMutation({ mutationFn: () => autoApi.reset(rule.key), onSuccess: () => onSaved(`“${rule.name}” is back to the original words.`), onError: (e) => setNote({ ok: false, text: errText(e) }) });
  const test = useMutation({
    mutationFn: () => autoApi.test(rule.key, { ...copy, to: me?.email ?? '' }),
    onSuccess: (r) => setNote({ ok: true, text: `Test sent to ${me?.email}, written as it would be for ${r.name}.` }),
    onError: (e) => setNote({ ok: false, text: errText(e) }),
  });
  const set = <K extends keyof AutoCopy>(k: K, v: AutoCopy[K]) => setCopy({ ...copy, [k]: v });
  const insert = (text: string) => {
    const el = area.current; if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    set('body', value.slice(0, a) + text + value.slice(b));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + text.length, a + text.length); });
  };
  const p = preview.data;
  const vars = [{ name: 'firstName', about: 'their first name' }, ...rule.variables].filter((v, i, all) => all.findIndex((x) => x.name === v.name) === i);
  const owner = rule.group === 'OWNER' || rule.group === 'INVITE';
  const invite = rule.group === 'INVITE';

  return (
    <Modal open wide title={rule.name} onClose={onClose}>
      <p className="-mt-2 mb-4 text-[14px] text-[var(--s-muted)]">{rule.when}</p>
      <Note note={note} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <label className="block"><span className={label}>Subject</span><input value={copy.subject} onChange={(e) => set('subject', e.target.value)} maxLength={200} className={input} /></label>
          {!owner && <label className="block"><span className={label}>Preview line</span><input value={copy.preheader} onChange={(e) => set('preheader', e.target.value)} maxLength={200} className={input} /></label>}
          <label className="block"><span className={label}>Heading</span><input value={copy.heading} onChange={(e) => set('heading', e.target.value)} maxLength={200} className={input} /></label>
          <div>
            <span className={label}>Message</span>
            <textarea ref={area} value={copy.body} onChange={(e) => set('body', e.target.value)} rows={10} className="block w-full resize-y rounded-lg border bg-[var(--s-fill)] px-3 py-2.5 font-mono text-[13px] leading-[20px] outline-none" />
            <p className="mt-1.5 text-[12px] font-semibold text-[var(--s-muted)]">Their details, filled in for each person. Tap to add:</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {vars.map((v) => (
                <button key={v.name} type="button" onClick={() => insert(`{{${v.name}}}`)} title={v.about}
                  className="cursor-pointer rounded-full bg-[var(--s-fill)] px-2.5 py-1 text-[12.5px] font-semibold text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]">{v.name} <span className="font-normal text-[var(--s-faint)]">· {v.about}</span></button>
              ))}
            </div>
          </div>
          {invite ? (
            <label className="block"><span className={label}>Button</span><input value={copy.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} maxLength={60} className={input} /><span className="mt-1 block text-[12px] text-[var(--s-faint)]">It opens their personal invitation, where they sign up already verified. Each email also has a link to stop these emails. Paragraphs are plain text.</span></label>
          ) : owner ? (
            <p className="rounded-xl bg-[var(--s-fill)] px-3 py-2.5 text-[12.5px] text-[var(--s-muted)]">Each email shows the listing’s photo and numbers, a <b>Sign up and manage it</b> button with the owner’s claim link, and a link to stop these emails. Paragraphs are plain text.</p>
          ) : (
            <label className="block"><span className={label}>Button</span><input value={copy.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} maxLength={60} className={input} /><span className="mt-1 block text-[12px] text-[var(--s-faint)]">It links to the right page for each person: their enquiries, their listing, the homes listed.</span></label>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="block"><span className={label}>{invite ? 'Days before it can go again' : owner ? 'Days between reminders' : 'Send again after (days)'}</span><input type="number" min={1} max={365} value={copy.cooldownDays} onChange={(e) => set('cooldownDays', Number(e.target.value))} className={input} /></label>
            <label className="block"><span className={label}>{invite ? 'Most times per invite' : owner ? 'Most reminders per listing' : 'Most times per person'}</span><input type="number" min={1} max={50} placeholder="No limit" value={copy.maxPerPerson ?? ''} onChange={(e) => set('maxPerPerson', e.target.value ? Number(e.target.value) : null)} className={input} /></label>
          </div>
        </div>
        <div className="lg:sticky lg:top-0 lg:self-start">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="min-w-0 text-[13px] text-[var(--s-muted)]">
              {p ? (p.real ? <>As <b className="text-[var(--s-ink)]">{p.name}</b> would get it{p.summary ? `: ${p.summary}` : ''}</> : p.fits === false && whoUsed ? <>{p.name} doesn’t fit this email right now. This uses an example.</> : <>Nobody fits right now, so this uses an example.</>) : 'Loading…'}
            </span>
            <div className="flex shrink-0 rounded-lg bg-[var(--s-fill)] p-0.5">
              {([[false, 'computer'], [true, 'smartphone']] as const).map(([v, icon]) => (
                <button key={icon} type="button" onClick={() => setPhone(v)} aria-pressed={phone === v} aria-label={v ? 'Phone size' : 'Computer size'}
                  className={cn('flex h-7 w-9 cursor-pointer items-center justify-center rounded-md', phone === v ? 'bg-[var(--s-card)] text-[var(--s-ink)] shadow-sm' : 'text-[var(--s-faint)]')}><MaterialIcon name={icon} size={17} /></button>
              ))}
            </div>
          </div>
          <div className="rounded-xl bg-[var(--s-fill)] p-3">
            <p className="mb-2 truncate rounded-lg bg-[var(--s-card)] px-3 py-2 text-[13px]"><b className="text-[var(--s-ink)]">{p?.subject ?? copy.subject}</b></p>
            <iframe title="Email preview" sandbox="" srcDoc={p?.html ?? ''} className={cn('mx-auto block h-[470px] rounded-lg bg-white', phone ? 'w-[360px] max-w-full' : 'w-full')} />
          </div>
          {!owner && <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); setWhoUsed(who.trim()); }}>
            <input value={who} onChange={(e) => setWho(e.target.value)} type="email" placeholder="See it for someone: their email" className={cn(input, 'h-9 text-[13.5px]')} />
            <button type="submit" className={btnInCard}>Show</button>
          </form>}
          {preview.error && <p className="mt-1 text-[12.5px] text-[var(--s-red-text)]">{errText(preview.error)}</p>}
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--s-hair)] pt-4">
        <div className="flex gap-2">
          <button type="button" onClick={() => test.mutate()} disabled={test.isPending || !me?.email} className={btnInCard}><MaterialIcon name="send" size={17} /> {test.isPending ? 'Sending…' : 'Send me a test'}</button>
          {rule.edited && <button type="button" onClick={() => reset.mutate()} disabled={reset.isPending} className={btnInCard}><MaterialIcon name="restart_alt" size={17} /> Original words</button>}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className={btnInCard}>Cancel</button>
          <button type="button" onClick={() => save.mutate()} disabled={save.isPending || !copy.subject.trim() || !copy.heading.trim() || !copy.body.trim()} className={btnRed}>{save.isPending ? 'Saving…' : 'Save'}</button>
        </div>
      </div>
    </Modal>
  );
}

/** The email exactly as it went out (or rebuilt, for ones sent before copies were kept). */
function SentEmailModal({ sent, onClose }: { sent: { id: string; owner: boolean | 'invite' } | null; onClose: () => void }) {
  const { data, isLoading, error } = useQuery<SentEmail>({ queryKey: ['comms', 'sent-email', sent?.id], queryFn: () => autoApi.view(sent!.id, sent!.owner), enabled: !!sent });
  return (
    <Modal open={!!sent} title={data?.subject ?? 'Email'} onClose={onClose} wide>
      {isLoading ? <Loading /> : error || !data ? <Empty>Couldn’t load this email.</Empty> : (
        <>
          <p className="mb-2 text-[13px] text-[var(--s-muted)]">To {data.to} · {new Date(data.at).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })}</p>
          {data.rebuilt && <p className="mb-2 rounded-xl bg-[#fff4d6] px-4 py-3 text-[13.5px] font-semibold text-[#7a5200]">This one went out before e-resi kept copies, so it’s rebuilt with today’s wording{sent?.owner ? ' and numbers' : ''}. Emails from now on show exactly as sent.</p>}
          {data.html
            ? <iframe title="Sent email" srcDoc={data.html} sandbox="allow-popups allow-popups-to-escape-sandbox" className="mt-2 h-[70vh] w-full rounded-lg border bg-white" />
            : <Empty>This email can’t be shown any more.</Empty>}
        </>
      )}
    </Modal>
  );
}

/** Who got what, most recent first, and who is next in line. */
function Recent({ rules }: { rules: AutoRule[] }) {
  const [key, setKey] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['comms', 'auto-sends', key, page], queryFn: () => autoApi.sends(key || undefined, page), refetchInterval: 20_000 });
  const name = (k: string) => rules.find((r) => r.key === k)?.name ?? k;
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 50));
  // Owner reminders live in their own log; they belong in this list too, or
  // "Sent today" counts emails the list doesn't show.
  const ownerKey = (k: string) => (k === 'UNFINISHED' ? 'owner-claim-unfinished' : 'owner-claim-reminder');
  const [open, setOpen] = useState<{ id: string; owner: boolean | 'invite' } | null>(null);
  type Row = { id: string; owner?: boolean | 'invite'; at: string; key: string; who: string; href: string; line: string; error: string | null; chip: ReactNode };
  const list: Row[] = [
    ...(data?.rows ?? []).map((r) => ({
      id: r.id, at: r.sentAt, key: r.key, who: r.name || r.email, href: `/admin/users/${r.userId}`, line: r.summary ?? r.subject, error: r.error,
      chip: r.status === 'FAILED' ? <Chip tone="bad">Failed</Chip> : r.clickedAt ? <Chip tone="good">Clicked</Chip> : r.openedAt ? <Chip tone="info">Opened</Chip> : <Chip tone="quiet">Delivered</Chip>,
    })),
    ...(page === 1 ? (data?.owners ?? []) : [])
      .filter((o) => !key || ownerKey(o.kind) === key)
      .map((o) => ({
        id: o.id, owner: true, at: o.at, key: ownerKey(o.kind), who: o.owner || o.name, href: `/admin/listings/${o.listingId}`, line: `${o.name} · ${o.subject}`, error: null,
        chip: o.claimed ? <Chip tone="good">Claimed</Chip> : !o.ok ? <Chip tone="bad">Failed</Chip> : <Chip tone="quiet">Delivered</Chip>,
      })),
    ...(page === 1 ? (data?.invites ?? []) : [])
      .filter((o) => !key || o.key === key)
      .map((o) => ({
        id: o.id, owner: 'invite' as const, at: o.createdAt, key: o.key ?? '', who: o.name, href: `/admin/invites?q=${encodeURIComponent(o.sentTo)}`, line: `${o.sentTo} · ${o.subject}`, error: null,
        chip: !o.ok ? <Chip tone="bad">Failed</Chip> : <Chip tone="quiet">Delivered</Chip>,
      })),
  ].sort((a, b) => +new Date(b.at) - +new Date(a.at));
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[16px] font-bold text-[var(--s-ink)]">Sent</h3>
          <select value={key} onChange={(e) => { setKey(e.target.value); setPage(1); }} className="h-9 rounded-lg border bg-[var(--s-fill)] px-2 text-[13.5px]">
            <option value="">All emails</option>
            {rules.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}
          </select>
        </div>
        {isLoading ? <Loading /> : !list.length ? <Empty>Nothing sent yet. Once it’s on, every email shows here with what it told the person.</Empty> : (
          <>
            <ul className="divide-y divide-[var(--s-hair)]">
              {list.map((r) => (
                <li key={r.id} onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) setOpen({ id: r.id, owner: r.owner ?? false }); }}
                  title="See the email" className="-mx-2 flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-[var(--s-fill)]">
                  <MaterialIcon name={ICON[r.key] ?? 'mail'} size={19} className="mt-0.5 shrink-0 text-[var(--s-faint)]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px]"><a href={r.href} className="font-semibold text-[var(--s-ink)] hover:underline">{r.who}</a> <span className="text-[var(--s-faint)]">· {name(r.key)}</span></p>
                    <p className="truncate text-[13px] text-[var(--s-muted)]">{r.line}</p>
                    {r.error && <p className="truncate text-[12.5px] text-[var(--s-red-text)]">{r.error}</p>}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-[12.5px] text-[var(--s-faint)]">{ago(r.at)}</span>
                    {r.chip}
                  </div>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="mt-3 flex items-center justify-end gap-2 text-[13px] text-[var(--s-muted)]">
                <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className={btnInCard}>Newer</button>
                <span>{page} of {pages}</span>
                <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className={btnInCard}>Older</button>
              </div>
            )}
          </>
        )}
      </section>
      <SentEmailModal sent={open} onClose={() => setOpen(null)} />
      <div className="space-y-5 xl:self-start">
      <section className={card}>
        <h3 className="mb-1 text-[16px] font-bold text-[var(--s-ink)]">Up next</h3>
        <p className="mb-2 text-[12.5px] text-[var(--s-faint)]">Checked again just before sending. If an email no longer fits, it’s skipped.</p>
        {!data?.next.length ? <p className="py-4 text-[13.5px] text-[var(--s-muted)]">Nobody in line.</p> : (
          <ol className="space-y-2">
            {data.next.map((n, i) => (
              <li key={n.userId} className="flex items-center gap-2.5 text-[13.5px]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--s-fill)] text-[12px] font-bold text-[var(--s-muted)]">{i + 1}</span>
                <span className="min-w-0 flex-1"><a href={`/admin/users/${n.userId}`} className="block truncate font-semibold text-[var(--s-ink)] hover:underline">{n.name}</a><span className="block truncate text-[12.5px] text-[var(--s-faint)]">{name(n.key)}</span></span>
              </li>
            ))}
          </ol>
        )}
        {!!data?.ownersNext?.length && (
          <ul className="mt-3 space-y-1.5 border-t border-[var(--s-hair)] pt-3">
            {data.ownersNext.map((o) => (
              <li key={o.listingId} className="text-[13px]"><a href={`/admin/listings/${o.listingId}`} className="font-semibold text-[var(--s-ink)] hover:underline">{o.name}</a> <span className="text-[var(--s-faint)]">· {o.owner} · {o.kind === 'UNFINISHED' ? 'Nearly there' : 'Claim your listing'}</span></li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </div>
  );
}
