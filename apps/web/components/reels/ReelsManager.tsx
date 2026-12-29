'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check, Clapperboard, Eye, EyeOff, Heart, Lightbulb, Link2, Loader2, Lock, MessageCircle, Plus, Trash2, Upload, X,
} from 'lucide-react';
import { compactCount, reelPoster, reelsApi, type LinkableListing, type Reel, type ReelsState } from '../../lib/api/reels';
import { billingApi } from '../../lib/api/billing';
import { uploadFile } from '../../lib/api/media';
import { captureFrame, stillsFor, trimVideo } from '../../lib/media/trimVideo';
import { ApiError } from '../../lib/api/client';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../lib/stores/auth.store';
import { ReelLinkPicker } from './ReelLinkPicker';
import { ReelComments } from './ReelComments';
import { ReelCoach } from './ReelCoach';
import { dateLocale, tr } from '../../lib/i18n';

const card = 'rounded-3xl border border-[#dadce0] bg-white p-5 sm:p-6';
const input = 'w-full rounded-xl border border-[#dadce0] bg-white px-3.5 py-2.5 text-[15px] text-[#202124] outline-none focus:border-[#1a73e8]';
const btn = 'inline-flex items-center justify-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[14px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50';
const ghost = 'inline-flex items-center justify-center gap-1.5 rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#202124] hover:bg-[#f8f9fa] disabled:opacity-50';

/**
 * An agent's or developer's reels: unlock (one-time, priced by e-resi),
 * post a reel linked to one of their listings, see how each performs,
 * hide or delete it, and answer comments.
 */
export function ReelsManager() {
  const base = usePathname().startsWith('/agent') ? '/agent' : '/dashboard';
  const wantsNew = useSearchParams().get('new') === '1';
  const qc = useQueryClient();
  const { data: st, isLoading } = useQuery({ queryKey: ['reels-state'], queryFn: reelsApi.state });
  const { data: reels = [] } = useQuery({ queryKey: ['reels-mine'], queryFn: reelsApi.mine, enabled: !!st?.unlocked });
  const [creating, setCreating] = useState(false);
  const [commentsFor, setCommentsFor] = useState<string | null>(null);
  useEffect(() => { if (wantsNew && st?.unlocked) setCreating(true); }, [wantsNew, st?.unlocked]);

  if (isLoading || !st) return <div className="flex h-64 items-center justify-center"><Loader2 size={24} className="animate-spin text-[#9aa0a6]" /></div>;

  const totals = reels.reduce(
    (a, r) => ({ views: a.views + r.viewCount, likes: a.likes + r.likeCount, comments: a.comments + r.commentCount }),
    { views: 0, likes: 0, comments: 0 },
  );
  const stats = [
    { label: tr('Views'), n: totals.views, Icon: Eye },
    { label: tr('Likes'), n: totals.likes, Icon: Heart },
    { label: tr('Comments'), n: totals.comments, Icon: MessageCircle },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-normal text-[#202124]">{tr('Property reels')}</h1>
          <p className="text-[14px] text-[#5f6368]">{tr('Short vertical videos of your homes, shown to buyers and tenants browsing e-resi.')}</p>
        </div>
        {st.unlocked && !creating && (
          <button type="button" onClick={() => setCreating(true)} className={btn}><Plus size={16} /> {tr('Create reel')}</button>
        )}
      </div>

      {!st.unlocked ? (
        <UnlockCard state={st} base={base} onDone={() => qc.invalidateQueries({ queryKey: ['reels-state'] })} />
      ) : (
        <>
          {creating && (
            <CreateReel
              onClose={() => setCreating(false)}
              onCreated={() => { setCreating(false); qc.invalidateQueries({ queryKey: ['reels-mine'] }); }}
            />
          )}

          <div className="grid grid-cols-3 gap-3">
            {stats.map(({ label, n, Icon }) => (
              <div key={label} className="rounded-2xl border border-[#dadce0] bg-white p-4">
                <p className="flex items-center gap-1.5 text-[13px] text-[#5f6368]"><Icon size={14} /> {tr(label)}</p>
                <p className="mt-1 text-[22px] tabular-nums text-[#202124]">{compactCount(n)}</p>
              </div>
            ))}
          </div>

          {reels.length === 0 && !creating ? (
            <div className="rounded-3xl border border-dashed border-[#dadce0] bg-white p-10 text-center">
              <Clapperboard size={30} className="mx-auto text-[#dadce0]" />
              <p className="mt-3 text-[16px] font-medium text-[#202124]">{tr('No reels yet')}</p>
              <p className="mt-1 text-[14px] text-[#5f6368]">{tr('Film a 15 to 60 second walkthrough on your phone, held upright, and link it to the listing.')}</p>
              <button type="button" onClick={() => setCreating(true)} className={cn(btn, 'mt-5')}><Plus size={16} /> {tr('Create your first reel')}</button>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {reels.map((r) => <ReelRow key={r.id} reel={r} onComments={() => setCommentsFor(r.id)} />)}
            </ul>
          )}
        </>
      )}

      {commentsFor && (
        <ReelComments
          reelId={commentsFor}
          onClose={() => setCommentsFor(null)}
          onCountChange={() => qc.invalidateQueries({ queryKey: ['reels-mine'] })}
        />
      )}
    </div>
  );
}

function UnlockCard({ state, base, onDone }: { state: ReelsState; base: string; onDone: () => void }) {
  const [err, setErr] = useState('');
  const [paying, setPaying] = useState(false);
  const unlock = useMutation({
    mutationFn: reelsApi.unlock,
    onSuccess: onDone,
    onError: (e) => setErr(e instanceof ApiError ? tr(e.message) : tr('Could not start the unlock')),
  });

  async function pay(id: string) {
    setPaying(true);
    setErr('');
    try {
      const r = await billingApi.payInvoice(id);
      if (r.paid) onDone();
      else window.location.href = r.authorizationUrl;
    } catch (e) {
      setErr(e instanceof ApiError ? tr(e.message) : tr('Payment could not be started'));
    } finally {
      setPaying(false);
    }
  }

  return (
    <section className={card}>
      <div className="grid gap-6 md:grid-cols-[1fr_200px] md:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef7e0] px-3 py-1 text-[12.5px] font-medium text-[#b06000]"><Lock size={12} /> {tr('Premium feature')}</span>
          <h2 className="mt-3 text-[22px] font-normal text-[#202124]">{tr('Unlock property reels')}</h2>
          <ul className="mt-3 space-y-2 text-[14.5px] text-[#3c4043]">
            {[
              'Post vertical video walkthroughs of your homes',
              'Each reel links straight to the listing, for sale or to rent',
              'Shown in the reels feed and on the sale and rent pages, to people interested in that area',
              'See views, likes and comments, and reply to buyers and tenants',
            ].map((t) => <li key={t} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[#188038]" /> {tr(t)}</li>)}
          </ul>
          {err && <p className="mt-3 text-[13px] text-[#c5221f]">{tr(err)}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {state.invoice ? (
              <>
                <span className="text-[14px] text-[#b06000]">{tr('Invoice {number} · {currency} {invoice} due', { number: state.invoice.number, currency: state.invoice.currency, invoice: state.invoice.total.toLocaleString() })}</span>
                <button type="button" onClick={() => pay(state.invoice!.id)} disabled={paying} className={btn}>{paying ? tr('Starting…') : tr('Pay by card')}</button>
                <Link href={`${base}/billing`} className={ghost}>{tr('M-Pesa / invoice')}</Link>
              </>
            ) : (
              <button type="button" onClick={() => unlock.mutate()} disabled={unlock.isPending} className={btn}>
                {unlock.isPending ? <Loader2 size={15} className="animate-spin" /> : <Lock size={15} />}
                {state.price > 0 ? tr('Unlock for {currency} {price}', { currency: state.currency, price: state.price.toLocaleString() }) : tr('Unlock free')}
              </button>
            )}
          </div>
          {state.price > 0 && <p className="mt-2 text-[12.5px] text-[#80868b]">{tr('One-time payment. No monthly charge.')}</p>}
        </div>
        <div className="mx-auto hidden aspect-[9/16] w-36 items-center justify-center rounded-2xl bg-[#18181b] md:flex">
          <Clapperboard size={34} className="text-[#f9ab00]" />
        </div>
      </div>
    </section>
  );
}

function CreateReel({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { data: listings = [] } = useQuery({ queryKey: ['reels-linkable'], queryFn: reelsApi.linkable });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [duration, setDuration] = useState<number | undefined>();
  // Where the 45-second reel starts, when the video is longer than that.
  const [trimStart, setTrimStart] = useState(0);
  const previewRef = useRef<HTMLVideoElement>(null);
  const [caption, setCaption] = useState('');
  const [title, setTitle] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [suggesting, setSuggesting] = useState(false);
  const [tips, setTips] = useState<string[]>([]);
  const [link, setLink] = useState('');
  // Landlords post free, but every reel shows one of their live homes.
  const landlord = useAuthStore((st) => st.user?.role) === 'LANDLORD';
  const [area, setArea] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [stage, setStage] = useState('');
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(f?: File | null) {
    if (!f) return;
    if (!f.type.startsWith('video/')) { setErr(tr('Choose a video file.')); return; }
    if (f.size > 1024 * 1024 * 1024) { setErr(tr('That video is over 1 GB. Trim it on your phone first, or export at 1080p.')); return; }
    setErr('');
    setFile(f);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(f));
  }

  /** Fills the title, caption and hashtags from the linked listing and a few stills of the video. */
  async function suggest() {
    setSuggesting(true);
    setErr('');
    try {
      const from = duration !== undefined && duration > 45 ? trimStart : 0;
      const length = Math.min(duration ?? 20, 45);
      const frames = preview ? await stillsFor(preview, [0.15, 0.4, 0.65, 0.9].map((f) => from + length * f)) : [];
      const chosen = listings.find((l) => `${l.deal}:${l.id}` === link);
      const s = await reelsApi.suggest({
        ...(chosen?.deal === 'SALE' && { propertyId: chosen.id }),
        ...(chosen?.deal === 'RENT' && { rentListingId: chosen.id }),
        area: !chosen && area.trim() ? area.trim() : undefined,
        draft: caption.trim() || undefined, title: title.trim() || undefined, frames: frames.slice(0, 4),
      });
      setTitle(s.title);
      setCaption(s.caption);
      setTagsText(s.hashtags.map((h) => `#${h}`).join(' '));
      setTips(s.tips);
    } catch (e) {
      setErr(e instanceof ApiError ? tr(e.message) : tr('Could not write suggestions. Try again.'));
    } finally {
      setSuggesting(false);
    }
  }

  async function publish() {
    if (!file) { setErr(tr('Choose a video first.')); return; }
    setErr('');
    setProgress(0);
    abort.current = new AbortController();
    try {
      const long = duration !== undefined && duration > 45;
      // Cut the chosen 45 seconds out in the browser, so only the reel is uploaded.
      let toSend: File = file;
      let trimmedHere = false;
      if (long) {
        const cut = await trimVideo(file, trimStart, 45, (s) => setStage(s === 'loading' ? tr('Preparing the trimmer…') : tr('Trimming to 45 seconds…')));
        if (cut) { toSend = cut; trimmedHere = true; }
      }
      if (toSend.size > 500 * 1024 * 1024) {
        throw new Error(tr('This video is too large to upload without trimming. Trim it to 45 seconds on your phone, then try again.'));
      }
      // A still for the thumbnail, taken from inside the reel.
      setStage(tr('Making the thumbnail…'));
      let thumbnailUrl: string | undefined;
      const still = await captureFrame(preview, (long ? trimStart : 0) + 1);
      if (still) {
        const img = await uploadFile(new File([still], 'reel-cover.jpg', { type: 'image/jpeg' }), 'tours').catch(() => null);
        thumbnailUrl = img?.url;
      }
      setStage('');
      const up = await uploadFile(toSend, 'reels', { onProgress: (p) => setProgress(p.percent), signal: abort.current.signal });
      const chosen: LinkableListing | undefined = listings.find((l) => `${l.deal}:${l.id}` === link);
      await reelsApi.create({
        videoUrl: up.url,
        thumbnailUrl,
        title: title.trim() || undefined,
        caption: caption.trim() || undefined,
        hashtags: hashtagsFrom(tagsText),
        durationSec: duration !== undefined ? Math.min(duration, 45) : undefined,
        // Only when the browser could not trim: the player then plays this window.
        trimStartSec: long && !trimmedHere ? trimStart : undefined,
        ...(chosen?.deal === 'SALE' && { propertyId: chosen.id }),
        ...(chosen?.deal === 'RENT' && { rentListingId: chosen.id }),
        ...(!chosen && area.trim() && { neighborhood: area.trim() }),
      });
      onCreated();
    } catch (e) {
      setErr(e instanceof ApiError ? tr(e.message) : e instanceof Error ? tr(e.message) : tr('Upload failed'));
      setProgress(null);
      setStage('');
    }
  }

  const sale = listings.filter((l) => l.deal === 'SALE');
  const rent = listings.filter((l) => l.deal === 'RENT');
  const busy = progress !== null;
  const where = (l: LinkableListing) => (l.neighborhood || l.city ? ` · ${l.neighborhood ?? l.city}` : '');

  return (
    <section className={card}>
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-normal text-[#202124]">{tr('New reel')}</h2>
        <button type="button" onClick={() => { abort.current?.abort(); onClose(); }} aria-label={tr('Close')} className="rounded-full p-1.5 text-[#5f6368] hover:bg-[#f1f3f4]"><X size={18} /></button>
      </div>
      <div className="mt-4 grid gap-5 md:grid-cols-[200px_1fr]">
        <div className="mx-auto w-44 md:w-auto">
          <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
          {preview ? (
            <div className="relative aspect-[9/16] w-full overflow-hidden rounded-2xl bg-black">
              <video
                ref={previewRef}
                src={preview}
                className="h-full w-full object-contain"
                muted
                playsInline
                controls
                onLoadedMetadata={(e) => { setDuration(Math.round(e.currentTarget.duration * 10) / 10); setTrimStart(0); }}
                // The preview loops inside the chosen 45 seconds, so they see exactly what will be posted.
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (duration && duration > 45 && (v.currentTime < trimStart - 0.2 || v.currentTime > trimStart + 45)) v.currentTime = trimStart;
                }}
              />
              {!busy && (
                <button type="button" onClick={() => fileRef.current?.click()} className="absolute left-2 top-2 rounded-full bg-white/90 px-3 py-1 text-[12px] font-medium text-[#202124]">{tr('Change')}</button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#dadce0] text-[#5f6368] hover:bg-[#f8f9fa]"
            >
              <Upload size={22} />
              <span className="text-[13.5px] font-medium">{tr('Choose video')}</span>
              <span className="px-4 text-center text-[12px] text-[#80868b]">{tr('Up to 45 seconds. Longer videos are trimmed to the part you choose.')}</span>
            </button>
          )}
        </div>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#f8f9fa] px-4 py-3">
            <p className="min-w-0 flex-1 text-[13px] text-[#3c4043]">{tr('Choose the video and the listing, then let us suggest a title, caption and hashtags from what the video shows.')}</p>
            <button type="button" onClick={() => void suggest()} disabled={suggesting || busy || (!file && !link)} className={ghost}>
              {suggesting ? <Loader2 size={15} className="animate-spin" /> : <Lightbulb size={15} />} {suggesting ? tr('Watching the video…') : tr('Suggest')}
            </button>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">{tr('Title')}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder={tr('3 bed duplex with a rooftop terrace, Kilimani')} className={input} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">{tr('Caption')}</span>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={600}
              rows={3}
              placeholder={tr('3 bed duplex in Kilimani with a rooftop terrace. Viewings this weekend.')}
              className={input}
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">{tr('Hashtags')}</span>
            <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} maxLength={400} placeholder="#kilimani #nairobirealestate #duplex" className={input} />
            <span className="mt-1 block text-[12px] text-[#80868b]">{tr('Up to 10. People find reels by these, and the advisor reads them.')}</span>
          </label>
          {tips.length > 0 && (
            <ul className="space-y-1 text-[12.5px] text-[#3c4043]">
              {tips.map((t) => <li key={t} className="flex gap-1.5"><Lightbulb size={13} className="mt-0.5 shrink-0 text-[#5f6368]" />{t}</li>)}
            </ul>
          )}
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#5f6368]"><Link2 size={13} /> {tr('Link a listing')}</span>
            <select value={link} onChange={(e) => setLink(e.target.value)} className={input}>
              {landlord ? <option value="">{tr('Choose your listing')}</option> : <option value="">{tr('No listing, just the video')}</option>}
              {sale.length > 0 && (
                <optgroup label={tr('For sale')}>{sale.map((l) => <option key={l.id} value={`SALE:${l.id}`}>{tr(l.name)}{where(l)}</option>)}</optgroup>
              )}
              {rent.length > 0 && (
                <optgroup label={tr('For rent')}>{rent.map((l) => <option key={l.id} value={`RENT:${l.id}`}>{tr(l.name)}{where(l)}</option>)}</optgroup>
              )}
            </select>
            <span className="mt-1 block text-[12px] text-[#80868b]">{landlord && !listings.length ? tr('Put a home live first: reels show one of your live listings.') : tr('Viewers get a button that opens the listing straight from the reel.')}</span>
          </label>
          {duration !== undefined && duration > 45 && (
            <div className="rounded-2xl bg-[#fef7e0] px-4 py-3">
              <p className="text-[13px] font-medium text-[#b06000]">
                {tr('This video is {duration}. Reels are up to 45 seconds — choose which part to use.', { duration: clock(duration) })}
              </p>
              <input
                type="range"
                min={0}
                max={Math.max(0, Math.floor((duration - 45) * 2) / 2)}
                step={0.5}
                value={trimStart}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setTrimStart(v);
                  if (previewRef.current) previewRef.current.currentTime = v;
                }}
                aria-label={tr('Start of the 45-second reel')}
                className="mt-2 w-full accent-[#1a73e8]"
              />
              <p className="mt-1 text-[12.5px] tabular-nums text-[#3c4043]">{tr('Using {trimStart} – {trimStart2}', { trimStart: clock(trimStart), trimStart2: clock(trimStart + 45) })}</p>
            </div>
          )}
          {!link && !landlord && (
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-medium text-[#5f6368]">{tr('Area')}</span>
              <input value={area} onChange={(e) => setArea(e.target.value)} placeholder={tr('e.g. Kilimani')} className={input} />
            </label>
          )}
          {err && <p className="text-[13px] text-[#c5221f]">{tr(err)}</p>}
          {busy && (
            <div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[#f1f3f4]">
                <div className="h-full rounded-full bg-[#1a73e8] transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-1 text-[12.5px] text-[#5f6368]">{tr(stage) || ((progress ?? 0) < 100 ? tr('Uploading {progress}%', { progress }) : tr('Publishing…'))}</p>
            </div>
          )}
          <div className="flex gap-2">
            <button type="button" onClick={publish} disabled={busy || !file || (landlord && !link)} className={btn}>
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Clapperboard size={15} />} {tr('Publish reel')}
            </button>
            <button type="button" onClick={() => { abort.current?.abort(); onClose(); }} className={ghost}>{tr('Cancel')}</button>
          </div>
        </div>
      </div>
    </section>
  );
}

function ReelRow({ reel: r, onComments }: { reel: Reel; onComments: () => void }) {
  const qc = useQueryClient();
  const [confirmDel, setConfirmDel] = useState(false);
  const [editing, setEditing] = useState(false);
  const [caption, setCaption] = useState(r.caption ?? '');
  const [title, setTitle] = useState(r.title ?? '');
  const [tagsText, setTagsText] = useState((r.hashtags ?? []).map((h) => `#${h}`).join(' '));
  const [tips, setTips] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ['reels-mine'] }); qc.invalidateQueries({ queryKey: ['reel-coach', r.id] }); };
  const update = useMutation({
    mutationFn: (b: Parameters<typeof reelsApi.update>[1]) => reelsApi.update(r.id, b),
    onSuccess: () => { setEditing(false); refresh(); },
  });
  const remove = useMutation({ mutationFn: () => reelsApi.remove(r.id), onSuccess: refresh });
  const poster = reelPoster(r);
  const pill = r.status === 'PUBLISHED'
    ? 'bg-[#e6f4ea] text-[#188038]'
    : r.status === 'HIDDEN' ? 'bg-[#f1f3f4] text-[#5f6368]' : 'bg-[#fce8e6] text-[#c5221f]';

  return (
    <li className="flex gap-3 rounded-3xl border border-[#dadce0] bg-white p-3">
      <a href={`/reels?start=${r.id}`} target="_blank" rel="noreferrer" className="relative aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-xl bg-black">
        {poster
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={poster} alt="" className="h-full w-full object-cover" />
          : <video src={`${r.videoUrl}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />}
      </a>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <span className={cn('rounded-full px-2.5 py-0.5 text-[11.5px] font-medium', pill)}>
            {r.status === 'PUBLISHED' ? tr('Live') : r.status === 'HIDDEN' ? tr('Hidden') : tr('Removed by e-resi')}
          </span>
          <span className="text-[12px] text-[#80868b]">{new Date(r.createdAt).toLocaleDateString(dateLocale('en-GB'), { day: 'numeric', month: 'short' })}</span>
        </div>
        {editing ? (
          <div className="mt-2 space-y-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder={tr('Title')} aria-label={tr('Title')} className={cn(input, 'text-[14px]')} />
            <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={3} maxLength={600} aria-label={tr('Caption')} className={cn(input, 'text-[14px]')} />
            <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} maxLength={400} placeholder="#kilimani #nairobirealestate" aria-label={tr('Hashtags')} className={cn(input, 'text-[14px]')} />
            <div className="flex gap-2">
              <button type="button" onClick={() => update.mutate({ caption, title, hashtags: hashtagsFrom(tagsText) })} className="rounded-full bg-[#1a73e8] px-3 py-1 text-[12.5px] font-medium text-white">{tr('Save')}</button>
              <button type="button" onClick={() => setEditing(false)} className="rounded-full px-3 py-1 text-[12.5px] font-medium text-[#5f6368] hover:bg-[#f1f3f4]">{tr('Cancel')}</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setEditing(true)} className="mt-2 text-left text-[14px] text-[#202124] hover:text-[#1a73e8]">
            {r.title && <span className="block truncate font-medium">{r.title}</span>}
            <span className="line-clamp-3">{r.caption || <span className="text-[#80868b]">{tr('Add a caption')}</span>}</span>
            {!!r.hashtags?.length && <span className="mt-0.5 block truncate text-[12.5px] text-[#1a73e8]">{r.hashtags.map((h) => `#${h}`).join(' ')}</span>}
          </button>
        )}
        {r.link && <p className="mt-1 truncate text-[12.5px] text-[#5f6368]">{r.link.deal === 'RENT' ? tr('Rent') : tr('Sale')} · {r.link.name}</p>}
        {r.status !== 'REMOVED' && <ReelLinkPicker reel={r} onDone={refresh} />}
        {r.status === 'REMOVED' && r.removedReason && <p className="mt-1 text-[12.5px] text-[#c5221f]">{r.removedReason}</p>}
        <p className="mt-auto flex flex-wrap items-center gap-3 pt-2 text-[12.5px] text-[#5f6368]">
          <span className="inline-flex items-center gap-1"><Eye size={12} /> {compactCount(r.viewCount)}</span>
          <span className="inline-flex items-center gap-1"><Heart size={12} /> {compactCount(r.likeCount)}</span>
          <button type="button" onClick={onComments} className="inline-flex items-center gap-1 font-medium text-[#1a73e8] hover:underline">
            <MessageCircle size={12} /> {tr('{commentCount} · Reply', { commentCount: r.commentCount })}
          </button>
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {r.status !== 'REMOVED' && (
            <button type="button" onClick={() => setTips((t) => !t)} aria-expanded={tips}
              className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[12px] font-medium', tips ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]' : 'border-[#dadce0] text-[#202124] hover:bg-[#f8f9fa]')}>
              <Lightbulb size={12} /> {tr('Tips')}
            </button>
          )}
          {r.status !== 'REMOVED' && (
            <button
              type="button"
              onClick={() => update.mutate({ status: r.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED' })}
              disabled={update.isPending}
              className="inline-flex items-center gap-1 rounded-full border border-[#dadce0] px-2.5 py-1 text-[12px] font-medium text-[#202124] hover:bg-[#f8f9fa]"
            >
              {r.status === 'PUBLISHED' ? <><EyeOff size={12} /> {tr('Hide')}</> : <><Eye size={12} /> {tr('Publish')}</>}
            </button>
          )}
          {confirmDel ? (
            <>
              <button type="button" onClick={() => remove.mutate()} disabled={remove.isPending} className="rounded-full bg-[#c5221f] px-2.5 py-1 text-[12px] font-medium text-white">{tr('Delete for good')}</button>
              <button type="button" onClick={() => setConfirmDel(false)} className="rounded-full px-2.5 py-1 text-[12px] font-medium text-[#5f6368] hover:bg-[#f1f3f4]">{tr('Keep')}</button>
            </>
          ) : (
            <button type="button" onClick={() => setConfirmDel(true)} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-medium text-[#c5221f] hover:bg-[#fce8e6]">
              <Trash2 size={12} /> {tr('Delete')}
            </button>
          )}
        </div>
        {tips && <ReelCoach reelId={r.id} saving={update.isPending} onUseCaption={(c) => { setCaption(c); update.mutate({ caption: c }); }} />}
      </div>
    </li>
  );
}

/** "#Kilimani, nairobi homes" → ['kilimani', 'nairobihomes']-style tags, as the API stores them. */
function hashtagsFrom(text: string) {
  const out = text.split(/[\s,]+/).map((t) => t.replace(/^#+/, '').toLowerCase().replace(/[^a-z0-9]/g, '')).filter((t) => t.length >= 2);
  return [...new Set(out)].slice(0, 10);
}

/** 75 → "1:15" */
function clock(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
