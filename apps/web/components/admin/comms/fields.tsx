'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { commsApi, type EmailKind } from '../../../lib/api/comms';
import { MaterialIcon } from '../../dashboard/MaterialIcon';
import { cn } from '../../../lib/utils';

export interface Parts { kind: EmailKind; subject: string; preheader: string; heading: string; body: string; ctaLabel: string; ctaUrl: string; imageUrl: string }

const input = 'h-10 w-full rounded-lg border bg-[var(--s-fill)] px-3 text-[14.5px]';
const label = 'mb-1 block text-[13px] font-semibold text-[var(--s-muted)]';
const VARS: [string, string][] = [['{{firstName}}', 'First name'], ['{{name}}', 'Full name'], ['{{company}}', 'Company']];

/** Everything a reader sees: the words, the button and an optional picture. */
export function ContentFields({ parts, onChange }: { parts: Parts; onChange: (p: Parts) => void }) {
  const area = useRef<HTMLTextAreaElement>(null);
  const set = <K extends keyof Parts>(k: K, v: Parts[K]) => onChange({ ...parts, [k]: v });
  /** Wraps the selected words, or adds the snippet where the cursor is. */
  const wrap = (before: string, after = '', placeholder = '') => {
    const el = area.current;
    if (!el) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const chosen = value.slice(a, b) || placeholder;
    const next = value.slice(0, a) + before + chosen + after + value.slice(b);
    set('body', next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(a + before.length, a + before.length + chosen.length); });
  };
  const tool = 'flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-[13px] font-semibold text-[var(--s-ink)] hover:bg-[var(--s-fill-hover)]';

  return (
    <div className="space-y-3">
      <div>
        <span className={label}>Kind of email</span>
        <div className="grid grid-cols-2 gap-2">
          {([['MARKETING', 'Marketing', 'News, offers, invites. Skips people who unsubscribed.'], ['NOTICE', 'Account notice', 'Service or policy news. Goes to everyone chosen.']] as const).map(([k, t, d]) => (
            <button key={k} type="button" onClick={() => set('kind', k)} aria-pressed={parts.kind === k}
              className={cn('cursor-pointer rounded-xl border-2 p-2.5 text-left', parts.kind === k ? 'border-[var(--s-ink)]' : 'border-transparent bg-[var(--s-fill)]')}>
              <span className="block text-[14px] font-bold text-[var(--s-ink)]">{t}</span><span className="block text-[12px] leading-4 text-[var(--s-muted)]">{d}</span>
            </button>
          ))}
        </div>
      </div>
      <label className="block"><span className={label}>Subject</span><input value={parts.subject} onChange={(e) => set('subject', e.target.value)} maxLength={200} placeholder="What they see in their inbox" className={input} /></label>
      <label className="block"><span className={label}>Preview line <span className="font-normal">(shown after the subject in most inboxes)</span></span><input value={parts.preheader} onChange={(e) => set('preheader', e.target.value)} maxLength={200} className={input} /></label>
      <label className="block"><span className={label}>Heading</span><input value={parts.heading} onChange={(e) => set('heading', e.target.value)} maxLength={200} className={input} /></label>
      <div>
        <span className={label}>Message</span>
        <div className="overflow-hidden rounded-lg border bg-[var(--s-fill)]">
          <div className="flex flex-wrap items-center gap-0.5 border-b border-[var(--s-hair)] px-1.5 py-1">
            <button type="button" className={tool} onClick={() => wrap('**', '**', 'bold words')} title="Bold"><MaterialIcon name="format_bold" size={18} /></button>
            <button type="button" className={tool} onClick={() => wrap('[', '](https://e-resi.com)', 'link text')} title="Link"><MaterialIcon name="link" size={18} /></button>
            <button type="button" className={tool} onClick={() => wrap('\n- ', '', 'list item')} title="List"><MaterialIcon name="format_list_bulleted" size={18} /></button>
            <span className="mx-1 h-5 w-px bg-[var(--s-line)]" />
            {VARS.map(([v, l]) => <button key={v} type="button" className={tool} onClick={() => wrap(v)} title={`Insert ${l.toLowerCase()}`}>+ {l}</button>)}
          </div>
          <textarea ref={area} value={parts.body} onChange={(e) => set('body', e.target.value)} rows={11} className="block w-full resize-y bg-transparent px-3 py-2.5 font-mono text-[13.5px] leading-[21px] outline-none" />
        </div>
        <p className="mt-1 text-[12px] text-[var(--s-faint)]">Leave a blank line between paragraphs. Start a line with “- ” for a list.</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] gap-3">
        <label className="block"><span className={label}>Button</span><input value={parts.ctaLabel} onChange={(e) => set('ctaLabel', e.target.value)} maxLength={60} placeholder="See the homes" className={input} /></label>
        <label className="block"><span className={label}>Button link</span><input value={parts.ctaUrl} onChange={(e) => set('ctaUrl', e.target.value)} placeholder="https://e-resi.com/…" className={input} /></label>
      </div>
      <label className="block"><span className={label}>Picture at the top <span className="font-normal">(optional, an https:// image link)</span></span><input value={parts.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} className={input} /></label>
    </div>
  );
}

/** The email as Amina would get it, redrawn as you type. */
export function Preview({ parts, className }: { parts: Parts; className?: string }) {
  const [phone, setPhone] = useState(false);
  const [debounced, setDebounced] = useState(parts);
  useEffect(() => { const t = setTimeout(() => setDebounced(parts), 400); return () => clearTimeout(t); }, [parts]);
  const { data } = useQuery({ queryKey: ['comms', 'preview', debounced], queryFn: () => commsApi.preview({ ...debounced, preheader: debounced.preheader || null, ctaLabel: debounced.ctaLabel || null, ctaUrl: debounced.ctaUrl || null, imageUrl: debounced.imageUrl || null }), placeholderData: (p) => p });
  return (
    <div className={cn('lg:sticky lg:top-36 lg:self-start', className)}>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[var(--s-muted)]">How it looks</span>
        <div className="flex rounded-lg bg-[var(--s-fill)] p-0.5">
          {([[false, 'computer'], [true, 'smartphone']] as const).map(([v, icon]) => (
            <button key={icon} type="button" onClick={() => setPhone(v)} aria-pressed={phone === v} aria-label={v ? 'Phone size' : 'Computer size'}
              className={cn('flex h-7 w-9 cursor-pointer items-center justify-center rounded-md', phone === v ? 'bg-[var(--s-card)] text-[var(--s-ink)] shadow-sm' : 'text-[var(--s-faint)]')}><MaterialIcon name={icon} size={17} /></button>
          ))}
        </div>
      </div>
      <div className="rounded-xl bg-[var(--s-fill)] p-3">
        <p className="mb-2 truncate rounded-lg bg-[var(--s-card)] px-3 py-2 text-[13px]"><b className="text-[var(--s-ink)]">{data?.subject || 'Subject'}</b> <span className="text-[var(--s-faint)]">– {parts.preheader}</span></p>
        <iframe title="Email preview" sandbox="" srcDoc={data?.html ?? ''} className={cn('mx-auto block h-[560px] rounded-lg bg-white transition-[width]', phone ? 'w-[360px] max-w-full' : 'w-full')} />
      </div>
    </div>
  );
}
