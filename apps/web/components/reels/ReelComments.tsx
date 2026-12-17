'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Loader2, Send, Trash2, X } from 'lucide-react';
import { reelsApi, type ReelComment } from '../../lib/api/reels';
import { ApiError } from '../../lib/api/client';
import { useAuthStore } from '../../lib/stores/auth.store';
import { AdvisorOrb } from '../advisor/AdvisorOrb';
import { cn } from '../../lib/utils';
import { cdnImage } from '../../lib/media/cdn';
import { tr } from '../../lib/i18n';

function ago(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return d < 7 ? `${d}d` : `${Math.floor(d / 7)}w`;
}

/**
 * Comments on one reel. Anyone signed in can comment; the reel's owner can
 * reply under a comment (one level, like Instagram), and delete any of them.
 * `admin` lists through the admin endpoint and lets admins delete anything.
 */
export function ReelComments({
  reelId, onClose, onCountChange, admin = false, inline = false, side = false,
}: {
  reelId: string;
  onClose?: () => void;
  onCountChange?: (delta: number) => void;
  admin?: boolean;
  /** Render as a panel in a page rather than a bottom sheet. */
  inline?: boolean;
  /** Render as a dark panel beside the desktop reel, which keeps playing. */
  side?: boolean;
}) {
  const t = side
    ? { ink: 'text-white', soft: 'text-white/60', hover: 'hover:text-white', fill: 'bg-white/10', line: 'border-white/10', field: 'border-white/20 bg-white/5 text-white placeholder:text-white/50 focus:border-white/50', link: 'text-[#8ab4f8]', bad: 'text-[#f28b82]', badHover: 'hover:text-[#f28b82]', send: 'bg-[#f9ab00] text-[#18181b]' }
    : { ink: 'text-[#202124]', soft: 'text-[#5f6368]', hover: 'hover:text-[#202124]', fill: 'bg-[#f1f3f4]', line: 'border-[#f1f3f4]', field: 'border-[#dadce0] text-[#202124] focus:border-[#1a73e8]', link: 'text-[#1a73e8]', bad: 'text-[#c5221f]', badHover: 'hover:text-[#c5221f]', send: 'bg-[#1a73e8] text-white' };
  const qc = useQueryClient();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<ReelComment | null>(null);
  const [error, setError] = useState('');
  const key = ['reel-comments', reelId, admin];

  const { data, isLoading } = useQuery({
    queryKey: key,
    queryFn: () => (admin ? reelsApi.adminComments(reelId) : reelsApi.comments(reelId)),
  });

  const post = useMutation({
    mutationFn: () => reelsApi.comment(reelId, body.trim(), replyTo?.id),
    onSuccess: () => { setBody(''); setReplyTo(null); setError(''); onCountChange?.(1); qc.invalidateQueries({ queryKey: key }); },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not post that')),
  });
  const del = useMutation({
    mutationFn: (c: ReelComment) => (admin ? reelsApi.adminDeleteComment(c.id) : reelsApi.deleteComment(c.id)),
    onSuccess: (_r, c) => { onCountChange?.(-(1 + (c.replies?.length ?? 0))); qc.invalidateQueries({ queryKey: key }); },
  });

  const canReply = !!data?.canReply;
  const items = data?.items ?? [];

  const Row = ({ c, reply }: { c: ReelComment; reply?: boolean }) => (
    <li className={cn('flex gap-3', reply && 'ml-11 mt-3')}>
      <span className={cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full text-[12px] font-medium', t.fill, t.soft, reply ? 'h-7 w-7' : 'h-8 w-8')}>
        {c.author.avatarUrl
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={cdnImage(c.author.avatarUrl, 32)} alt="" className="h-full w-full object-cover" />
          : c.author.name.slice(0, 1).toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('text-[13px]', t.soft)}>
          <span className={cn('font-medium', t.ink)}>{c.author.name}</span>
          {c.byOwner && <span className={cn('ml-1 inline-flex items-center gap-0.5', t.link)}><BadgeCheck size={13} /> {tr('Author')}</span>}
          <span className="ml-1.5">{ago(c.createdAt)}</span>
        </p>
        <p className={cn('mt-0.5 whitespace-pre-line break-words text-[14px] leading-snug', t.ink)}>{c.body}</p>
        {c.answer && (
          <div className={cn('mt-2 flex gap-2 rounded-xl px-3 py-2 text-[13px] leading-snug', t.fill, t.ink)}>
            <AdvisorOrb size={18} className="mt-0.5" />
            <p><span className="font-semibold">{tr('Quick answer')}</span> <span className={t.soft}>· e-resi</span><br />{c.answer}</p>
          </div>
        )}
        <div className={cn('mt-1 flex items-center gap-3 text-[12.5px] font-medium', t.soft)}>
          {!reply && canReply && <button type="button" onClick={() => setReplyTo(c)} className={t.hover}>{tr('Reply')}</button>}
          {(c.mine || canReply || admin) && (
            <button type="button" onClick={() => del.mutate(c)} className={cn('inline-flex items-center gap-1', t.badHover)} aria-label={tr('Delete comment')}>
              <Trash2 size={12} /> {tr('Delete')}
            </button>
          )}
        </div>
      </div>
    </li>
  );

  const list = (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" data-lenis-prevent>
      {isLoading ? (
        <div className="flex justify-center py-10"><Loader2 size={20} className="animate-spin text-[#9aa0a6]" /></div>
      ) : items.length === 0 ? (
        <p className={cn('py-10 text-center text-[14px]', t.soft)}>{tr('No comments yet. Start the conversation.')}</p>
      ) : (
        <ul className="space-y-5">
          {items.map((c) => (
            <div key={c.id}>
              <Row c={c} />
              {(c.replies ?? []).length > 0 && <ul>{c.replies!.map((r) => <Row key={r.id} c={r} reply />)}</ul>}
            </div>
          ))}
        </ul>
      )}
    </div>
  );

  const composer = admin ? null : isAuthenticated ? (
    <form onSubmit={(e) => { e.preventDefault(); if (body.trim()) post.mutate(); }} className={cn('border-t px-4 py-3', t.line)}>
      {replyTo && (
        <p className={cn('mb-2 flex items-center justify-between rounded-xl px-3 py-1.5 text-[12.5px]', t.fill, t.soft)}>
          {tr('Replying to {name}', { name: replyTo.author.name })}
          <button type="button" onClick={() => setReplyTo(null)} aria-label={tr('Cancel reply')}><X size={13} /></button>
        </p>
      )}
      {error && <p className={cn('mb-2 text-[12.5px]', t.bad)}>{tr(error)}</p>}
      <div className="flex items-center gap-2">
        <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000}
          placeholder={replyTo ? tr('Write a reply…') : tr('Add a comment…')}
          className={cn('min-w-0 flex-1 rounded-full border px-4 py-2.5 text-[16px] outline-none sm:text-[14px]', t.field)} />
        <button type="submit" disabled={!body.trim() || post.isPending} aria-label={tr('Post')}
          className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40', t.send)}>
          {post.isPending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        </button>
      </div>
    </form>
  ) : (
    <div className={cn('border-t px-5 py-4 text-center text-[14px]', t.line, t.soft)}>
      {tr('{link} to comment.', { link: <Link href={`/login?redirect=${encodeURIComponent(pathname || '/reels')}`} className={cn('font-medium hover:underline', t.link)}>{tr('Sign in')}</Link> })}
    </div>
  );

  if (side) {
    return (
      <aside aria-label={tr('Comments')} className="my-3 mr-3 flex h-[calc(100dvh-24px)] w-[360px] shrink-0 flex-col overflow-hidden rounded-2xl bg-[#161616]">
        <div className="flex items-center justify-between px-5 pb-2 pt-4">
          <h2 className="text-[17px] font-semibold text-white">{tr('Comments')}</h2>
          <button type="button" onClick={onClose} aria-label={tr('Close comments')} className="flex h-9 w-9 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"><X size={19} /></button>
        </div>
        {list}
        {composer}
      </aside>
    );
  }

  if (inline) {
    return <div className="flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-[#e8eaed] bg-white">{list}{composer}</div>;
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={tr('Comments')}>
      <button type="button" aria-label={tr('Close comments')} onClick={onClose} className="absolute inset-0 bg-black/50" />
      <div className="relative flex h-[72dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white sm:h-[78vh] sm:rounded-3xl">
        <div className="flex items-center justify-between border-b border-[#f1f3f4] px-5 py-3.5">
          <p className="text-[15px] font-medium text-[#202124]">{tr('Comments')}</p>
          <button type="button" onClick={onClose} aria-label={tr('Close')} className="rounded-full p-1.5 text-[#5f6368] hover:bg-[#f1f3f4]"><X size={18} /></button>
        </div>
        {list}
        {composer}
      </div>
    </div>
  );
}
