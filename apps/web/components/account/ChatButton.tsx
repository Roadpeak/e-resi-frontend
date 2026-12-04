'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Loader2, MessageCircle } from 'lucide-react';
import { chatApi } from '../../lib/api/chat';
import { smallPlain } from './pieces';

/** Opens the chat about a home with whoever runs it, starting one if needed. */
export function ChatButton({ about, label = 'Message', className = smallPlain }: { about: { propertySlug?: string; rentListingSlug?: string }; label?: string; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function open() {
    setBusy(true);
    setError('');
    try {
      const c = await chatApi.start(about);
      router.push(`/account/messages?c=${c.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The chat did not open. Try again.');
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" onClick={() => void open()} disabled={busy} className={className}>{busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <MessageCircle size={17} strokeWidth={2.3} aria-hidden />} {label}</button>
      {error && <p role="alert" className="w-full text-[14px] font-semibold text-[var(--s-red-text)]">{error}</p>}
    </>
  );
}
