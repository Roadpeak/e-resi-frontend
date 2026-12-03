'use client';

import { useState } from 'react';
import { Check, Heart, Send } from 'lucide-react';
import { cn } from '../../lib/utils';

/** The heart under a post. It fills, pops, and stays. */
export function SaveButton({ saved, onToggle, size = 27, className }: { saved: boolean; onToggle: () => void; size?: number; className?: string }) {
  const [popped, setPopped] = useState(false);
  return (
    <button type="button" aria-label="Save" aria-pressed={saved} onClick={() => { setPopped(!saved); onToggle(); }}
      className={cn('flex h-11 w-11 cursor-pointer items-center justify-center rounded-full', className)}>
      <Heart size={size} strokeWidth={2} className={cn(saved && 'fill-[var(--s-red)] text-[var(--s-red)]', popped && saved && 'social-pop')} />
    </button>
  );
}

/** Opens the phone's own share sheet, or copies the link. */
export function ShareButton({ title, path, size = 25, className }: { title: string; path: string; size?: number; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = `${window.location.origin}${path}`;
    try {
      if (navigator.share) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* dismissed */ }
  }
  return (
    <button type="button" onClick={() => void share()} aria-label={copied ? 'Link copied' : 'Share'} className={cn('relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full', className)}>
      {copied ? <Check size={size} strokeWidth={2.4} /> : <Send size={size} strokeWidth={2} />}
      {copied && <span role="status" className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black px-2.5 py-1.5 text-[12.5px] font-semibold text-white">Link copied</span>}
    </button>
  );
}

/** A company logo or face, or its first letter. */
export function PosterAvatar({ name, imageUrl, size = 42 }: { name: string; imageUrl?: string | null; size?: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <span style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }} className="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-white font-bold ring-1 ring-inset ring-[var(--s-line)]">
      {imageUrl && !broken
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={imageUrl} alt="" onError={() => setBroken(true)} className="h-full w-full object-cover" />
        : name.charAt(0).toUpperCase()}
    </span>
  );
}

export function WhatsAppGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.97L2 22l5.2-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.08.9.9-3-.2-.31A8.22 8.22 0 1 1 12.04 20.1Zm4.5-6.13c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.04-.38-1.98-1.22a7.4 7.4 0 0 1-1.37-1.7c-.14-.25-.02-.38.1-.5.12-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.16.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.16 0-.43.06-.66.31-.23.25-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.17 1.73 2.64 4.2 3.7.59.26 1.05.41 1.4.52.59.19 1.13.16 1.56.1.47-.07 1.46-.6 1.66-1.18.2-.57.2-1.07.14-1.17-.06-.1-.22-.16-.47-.28Z" />
    </svg>
  );
}

/** "Today", "3 days ago", "2 weeks ago", then the date. */
export function postedAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (!Number.isFinite(days)) return '';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 35) { const w = Math.floor(days / 7); return `${w} week${w === 1 ? '' : 's'} ago`; }
  return new Date(iso).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' });
}
