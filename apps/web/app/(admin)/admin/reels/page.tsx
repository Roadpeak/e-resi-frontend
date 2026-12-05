'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Heart, MessageCircle, Play, X } from 'lucide-react';
import { StudioPills } from '../../../../components/studio/studio';
import { Chip, Empty, Loading, Note, PageHead, SearchBox, Stat, btnInCard, btnQuiet, btnRed, card } from '../../../../components/admin/ui';
import { compactCount, reelPoster, reelsApi, type Reel } from '../../../../lib/api/reels';
import { pricingApi } from '../../../../lib/api/admin';
import { ApiError } from '../../../../lib/api/client';
import { cn } from '../../../../lib/utils';
import { ReelLinkPicker } from '../../../../components/reels/ReelLinkPicker';
import { ReelComments } from '../../../../components/reels/ReelComments';

const TABS = [
  { key: '', label: 'All' },
  { key: 'PUBLISHED', label: 'Live' },
  { key: 'HIDDEN', label: 'Hidden by owner' },
  { key: 'REMOVED', label: 'Removed' },
] as const;

/** Moderate property reels and set the unlock price. */
export default function AdminReelsPage() {
  const qc = useQueryClient();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [playing, setPlaying] = useState<Reel | null>(null);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(''), 4000); };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-reels', status, query, page],
    queryFn: () => reelsApi.adminList({ status, q: query, page }),
  });

  const [price, setPrice] = useState('');
  useEffect(() => { if (data && price === '') setPrice(String(data.price)); }, [data, price]);
  const savePrice = useMutation({
    mutationFn: () => pricingApi.updateSetting('reels_unlock_fee', String(Math.max(0, Number(price) || 0))),
    onSuccess: () => { flash('Unlock price saved'); qc.invalidateQueries({ queryKey: ['admin-reels'] }); },
    onError: (e) => flash(e instanceof ApiError ? e.message : 'Could not save'),
  });

  const counts = data?.counts ?? {};
  const total = Object.values(counts).reduce((a, n) => a + n, 0);

  return (
    <div>
      <PageHead title="Reels" sub="Every short video agents and developers posted. Remove anything that breaks the rules; the owner is told why." />
      <Note note={toast ? { ok: true, text: toast } : null} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="All reels" value={total} icon="smart_display" />
        <Stat label="Live" value={counts.PUBLISHED ?? 0} icon="play_circle" />
        <Stat label="Hidden by owner" value={counts.HIDDEN ?? 0} icon="visibility_off" />
        <div className={`${card} max-lg:col-span-2`}>
          <p className="text-[13.5px] font-medium text-[var(--s-muted)]">Price to unlock reels</p>
          <form onSubmit={(e) => { e.preventDefault(); savePrice.mutate(); }} className="mt-1.5 flex items-center gap-2">
            <span className="flex h-9 min-w-0 flex-1 items-center rounded-lg bg-[var(--s-fill)] px-3"><span className="text-[13px] text-[var(--s-muted)]">{data?.currency ?? ''}</span>
              <input type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Unlock price" className="w-full min-w-0 bg-transparent px-2 text-[15px] font-semibold tabular-nums outline-none" /></span>
            <button type="submit" disabled={savePrice.isPending || Number(price) === data?.price} className={btnRed}>Save</button>
          </form>
          <p className="mt-1 text-[12px] text-[var(--s-faint)]">0 makes reels free for everyone.</p>
        </div>
      </div>

      <div className="mb-3 mt-6 flex flex-wrap items-center gap-2">
        <StudioPills onGround label="Show" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={TABS.map((t) => ({ key: t.key, label: `${t.label} ${t.key ? counts[t.key] ?? 0 : total}` }))} />
        <form onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); setPage(1); }} className="ml-auto max-sm:w-full"><SearchBox value={q} onChange={setQ} placeholder="Caption, owner or area" /></form>
      </div>

      {isLoading ? <Loading /> : !data?.items.length ? <div className={card}><Empty>No reels here.</Empty></div> : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {data.items.map((r) => (
            <AdminReelCard key={r.id} reel={r} onPlay={() => setPlaying(r)} onComments={() => setCommentsFor(r.id)}
              onDone={(m) => { flash(m); qc.invalidateQueries({ queryKey: ['admin-reels'] }); }} />
          ))}
        </ul>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2">
          <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={btnQuiet}>Previous</button>
          <span className="text-[13.5px] text-[#5f6368]">Page {page} of {data.totalPages}</span>
          <button type="button" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)} className={btnQuiet}>Next</button>
        </div>
      )}

      {playing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={() => setPlaying(null)}>
          <div className="relative h-[85vh] aspect-[9/16] overflow-hidden rounded-2xl bg-black" onClick={(e) => e.stopPropagation()}>
            <video src={playing.videoUrl} className="h-full w-full object-contain" controls autoPlay playsInline />
            <button type="button" onClick={() => setPlaying(null)} aria-label="Close" className="absolute right-2 top-2 rounded-full bg-black/50 p-1.5 text-white"><X size={18} /></button>
          </div>
        </div>
      )}

      {commentsFor && <ReelComments reelId={commentsFor} admin onClose={() => setCommentsFor(null)} onCountChange={() => qc.invalidateQueries({ queryKey: ['admin-reels'] })} />}
    </div>
  );
}

function AdminReelCard({ reel: r, onPlay, onComments, onDone }: { reel: Reel; onPlay: () => void; onComments: () => void; onDone: (m: string) => void }) {
  const [removing, setRemoving] = useState(false);
  const [reason, setReason] = useState('');
  const set = useMutation({
    mutationFn: (s: 'PUBLISHED' | 'REMOVED') => reelsApi.adminSetStatus(r.id, s, s === 'REMOVED' ? reason.trim() || undefined : undefined),
    onSuccess: (_x, s) => { setRemoving(false); setReason(''); onDone(s === 'REMOVED' ? 'Reel removed and owner notified' : 'Reel restored'); },
  });
  const poster = reelPoster(r);

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl bg-[var(--s-card)]">
      <button type="button" onClick={onPlay} className="group relative aspect-[9/14] w-full overflow-hidden bg-black" aria-label="Play reel">
        {poster
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={poster} alt="" className={cn('h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]', r.status !== 'PUBLISHED' && 'opacity-50 grayscale')} />
          : <video src={`${r.videoUrl}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/30" />
        <span className="absolute left-2 top-2"><Chip status={r.status === 'PUBLISHED' ? 'LIVE' : r.status}>{r.status === 'PUBLISHED' ? 'Live' : r.status === 'HIDDEN' ? 'Hidden' : 'Removed'}</Chip></span>
        <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white opacity-0 transition-opacity group-hover:opacity-100"><Play size={22} className="ml-0.5 fill-white" /></span>
        <span className="absolute inset-x-2.5 bottom-2 flex items-center gap-3 text-[12.5px] font-semibold text-white">
          <span className="inline-flex items-center gap-1"><Eye size={13} /> {compactCount(r.viewCount)}</span>
          <span className="inline-flex items-center gap-1"><Heart size={13} /> {compactCount(r.likeCount)}</span>
          <span className="ml-auto">{new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
        </span>
      </button>
      <div className="flex flex-1 flex-col p-3">
        {r.owner && <a href={r.owner.href} target="_blank" rel="noreferrer" className="truncate text-[14px] font-bold text-[var(--s-ink)] hover:underline">{r.owner.name}</a>}
        <p className="mt-0.5 line-clamp-2 text-[13px] text-[var(--s-text)]">{r.caption || <span className="text-[var(--s-faint)]">No caption</span>}</p>
        {r.link && <p className="mt-1 truncate text-[12.5px] text-[var(--s-muted)]">{r.link.deal === 'RENT' ? 'To rent' : 'For sale'} · {r.link.name}</p>}
        <ReelLinkPicker reel={r} admin onDone={onDone} />
        {r.status === 'REMOVED' && r.removedReason && <p className="mt-1 text-[12.5px] text-[var(--s-red-text)]">{r.removedReason}</p>}
        {removing ? (
          <div className="mt-2 space-y-1.5">
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why? The owner sees this." autoFocus className="h-9 w-full rounded-lg bg-[var(--s-fill)] px-2.5 text-[13px] outline-none" />
            <div className="flex gap-1.5"><button type="button" onClick={() => set.mutate('REMOVED')} disabled={set.isPending} className={btnRed}>Remove</button><button type="button" onClick={() => setRemoving(false)} className={btnInCard}>Cancel</button></div>
          </div>
        ) : (
          <div className="mt-auto flex items-center gap-1.5 pt-2.5">
            <button type="button" onClick={onComments} className={btnInCard}><MessageCircle size={14} /> {r.commentCount}</button>
            {r.status === 'REMOVED'
              ? <button type="button" onClick={() => set.mutate('PUBLISHED')} disabled={set.isPending} className={`${btnInCard} ml-auto`}>Restore</button>
              : <button type="button" onClick={() => setRemoving(true)} className={`${btnInCard} ml-auto !text-[var(--s-red-text)]`}>Remove</button>}
          </div>
        )}
      </div>
    </li>
  );
}
