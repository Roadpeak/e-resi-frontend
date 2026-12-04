'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import type { SupportMessage } from '../../lib/api/support';
import { cn } from '../../lib/utils';
import { dateLocale, tr } from '../../lib/i18n';

export function timeOf(iso: string): string {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today
    ? d.toLocaleTimeString(dateLocale('en-KE'), { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString(dateLocale('en-GB'), { day: 'numeric', month: 'short' }) +
        ' · ' + d.toLocaleTimeString(dateLocale('en-KE'), { hour: '2-digit', minute: '2-digit' });
}

/**
 * Message list + reply box for a support conversation. Used by the floating
 * help widget, the portal support pages and the admin inbox — `side` says
 * whose messages sit on the right.
 */
export function SupportConversation({
  messages,
  side,
  onSend,
  placeholder = tr('Write a message…'),
  disabledNote,
  className,
  bold = false,
}: {
  messages: SupportMessage[];
  side: 'person' | 'admin';
  onSend: (body: string) => Promise<unknown>;
  placeholder?: string;
  disabledNote?: React.ReactNode;
  className?: string;
  /** The public pages' look, for the help window. */
  bold?: boolean;
}) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  async function send() {
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    setError('');
    try {
      await onSend(body);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? tr(err.message) : tr('Could not send. Try again.'));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className={cn('flex min-h-0 flex-1 flex-col', className)}>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" data-lenis-prevent>
        {messages.map((m) => {
          const mine = side === 'admin' ? m.fromAdmin : !m.fromAdmin;
          return (
            <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
              <div
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl',
                  bold ? 'px-4 py-2.5 text-[15.5px] leading-[1.4]' : 'px-3.5 py-2 text-[14px] leading-relaxed',
                  bold ? (mine ? 'rounded-br-md bg-black text-white' : 'rounded-bl-md bg-[var(--s-fill)] text-black')
                    : mine ? 'rounded-br-md bg-[#1a73e8] text-white' : 'rounded-bl-md bg-[#f1f3f4] text-[#202124]',
                )}
              >
                {m.body}
              </div>
              <span className={cn('mt-1 px-1', bold ? 'text-[12.5px] text-[var(--s-faint)]' : 'text-[11px] text-[#80868b]')}>
                {mine ? tr('You') : m.authorName} · {timeOf(m.createdAt)}
              </span>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {tr(disabledNote)}

      <div className="border-t border-[#f1f3f4] p-3">
        {error && <p className="mb-2 text-[12px] text-[#c5221f]">{tr(error)}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            placeholder={tr(placeholder)}
            className={cn('max-h-32 flex-1 resize-none outline-none', bold
              ? 'min-h-[48px] rounded-3xl border-2 border-transparent bg-[var(--s-fill)] px-4 py-2.5 text-[16px] text-black placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white'
              : 'min-h-[40px] rounded-2xl border border-[#dadce0] bg-white px-3.5 py-2 text-[14px] text-[#202124] placeholder:text-[#80868b] focus:border-[#1a73e8]')}
          />
          <button
            type="button"
            onClick={() => void send()}
            disabled={!draft.trim() || sending}
            aria-label={tr('Send')}
            className={cn('flex shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-colors disabled:cursor-default', bold
              ? 'h-12 w-12 bg-[var(--s-red)] hover:bg-[var(--s-red-hover)] disabled:bg-[var(--s-line)]'
              : 'h-10 w-10 bg-[#1a73e8] hover:bg-[#1765cc] disabled:bg-[#dadce0]')}
          >
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
