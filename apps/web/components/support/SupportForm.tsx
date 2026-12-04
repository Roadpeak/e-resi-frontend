'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  SUPPORT_CATEGORIES, rememberVisitorToken, supportApi,
  type SupportCategory, type SupportThread,
} from '../../lib/api/support';
import { useAuthStore } from '../../lib/stores/auth.store';
import { cn } from '../../lib/utils';
import { tr } from '../../lib/i18n';

const input =
  'w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-[14px] text-[#202124] outline-none placeholder:text-[#80868b] focus:border-[#1a73e8]';

/** The same field in the public pages' look, for the help window. */
const boldInput =
  'h-12 w-full rounded-xl border-2 border-transparent bg-[var(--s-fill)] px-4 text-[16px] font-medium text-black outline-none placeholder:font-normal placeholder:text-[var(--s-faint)] focus:border-black focus:bg-white';

/**
 * Start a conversation with the e-resi team. Signed-in people only write the
 * message; visitors also leave a name and an email or phone number so the
 * team can answer them.
 */
export function SupportForm({
  onCreated,
  initialCategory,
  compact = false,
}: {
  onCreated: (thread: SupportThread) => void;
  initialCategory?: SupportCategory;
  compact?: boolean;
}) {
  const field = compact ? boldInput : input;
  const user = useAuthStore((s) => s.user);
  const signedIn = !!user;
  const [category, setCategory] = useState<SupportCategory>(initialCategory ?? 'ENQUIRY');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!message.trim()) return setError(tr('Write your message first.'));
    if (!signedIn) {
      if (!name.trim()) return setError(tr('Please tell us your name.'));
      if (!email.trim() && !phone.trim()) return setError(tr('Leave an email or phone number so we can reply.'));
    }
    setBusy(true);
    try {
      const thread = await supportApi.create({
        category,
        subject: subject.trim() || undefined,
        message: message.trim(),
        ...(signedIn ? {} : { name: name.trim(), email: email.trim() || undefined, phone: phone.trim() || undefined }),
        pageUrl: typeof window !== 'undefined' ? window.location.href.slice(0, 500) : undefined,
      });
      if (thread.accessToken) rememberVisitorToken(thread.id, thread.accessToken);
      onCreated(thread);
    } catch (err) {
      setError(err instanceof Error ? tr(err.message) : tr('Could not send your message. Try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={cn(compact ? 'space-y-4 px-5 pt-1' : 'space-y-3')}>
      <div>
        <p className={compact ? 'mb-2 text-[15px] font-bold' : 'mb-2 text-[12.5px] font-medium text-[#5f6368]'}>{tr('What is it about?')}</p>
        <div className="flex flex-wrap gap-1.5">
          {SUPPORT_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              onClick={() => setCategory(c.value)}
              aria-pressed={category === c.value}
              className={compact ? cn(
                'h-9 cursor-pointer rounded-full px-3.5 text-[14px] font-bold',
                category === c.value ? 'bg-black text-white' : 'bg-[var(--s-fill)] text-black hover:bg-[var(--s-fill-hover)]',
              ) : cn(
                'cursor-pointer rounded-full border px-3 py-1 text-[12.5px] transition-colors',
                category === c.value
                  ? 'picked border-[#1a73e8] bg-[#e8f0fe] text-[#1967d2]'
                  : 'unpicked border-[#dadce0] text-[#3c4043] hover:bg-[#f8f9fa]',
              )}
            >
              {tr(c.label)}
            </button>
          ))}
        </div>
      </div>

      {!signedIn && (
        <div className="grid gap-2">
          <input className={field} placeholder={tr('Your name')} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          <div className={cn('grid gap-2', compact ? 'grid-cols-2' : 'sm:grid-cols-2')}>
            <input className={field} type="email" placeholder={tr('Email')} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <input className={field} type="tel" placeholder={tr('Phone')} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
          </div>
          <p className={compact ? 'text-[13.5px] text-[var(--s-muted)]' : 'text-[11.5px] text-[#80868b]'}>{tr('Leave at least one so we can get back to you.')}</p>
        </div>
      )}

      {!compact && (
        <input className={field} placeholder={tr('Subject (optional)')} value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={140} />
      )}
      <textarea
        className={cn(field, compact ? 'h-auto min-h-[120px] resize-none py-3' : 'min-h-[110px] resize-y')}
        placeholder={tr('How can we help?')}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        maxLength={5000}
      />

      {/* In the help window, Send stays in view however short the screen. */}
      <div className={compact ? 'sticky bottom-0 -mx-5 space-y-3 bg-white px-5 pb-5 pt-3' : 'space-y-3'}>
        {error && <p role="alert" className={compact ? 'text-[14px] font-bold text-[var(--s-red-text)]' : 'text-[12.5px] text-[#c5221f]'}>{tr(error)}</p>}

        <button
          type="submit"
          disabled={busy}
          className={cn(
            'flex w-full cursor-pointer items-center justify-center gap-2 rounded-full text-white transition-colors disabled:opacity-60',
            compact ? 'h-12 bg-[var(--s-red)] text-[16px] font-bold hover:bg-[var(--s-red-hover)]' : 'bg-[#1a73e8] px-4 py-2.5 text-[14px] font-medium hover:bg-[#1765cc]',
          )}
        >
          {busy && <Loader2 size={15} className="animate-spin" />}
          {tr('Send message')}
        </button>
      </div>
    </form>
  );
}
