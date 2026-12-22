'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Box, Check, ChevronDown, Compass, Footprints, Headphones, Loader2, MessageCircleQuestion, MousePointerClick, Pause, Play, Plus, RefreshCw, ScrollText, Trash2 } from 'lucide-react';
import { GuideOrb } from './GuideOrb';
import { audioGuideApi, type GuideOwnerState, type RoomGuide } from '../../lib/api/audio-guide';
import { InvoicePay } from '../exchange/InvoicePay';
import { btn, card, errorOf, ghost, money } from '../exchange/ui';
import { cn } from '../../lib/utils';

const FREE_WHY: Record<string, string> = {
  'pricing-off': 'The smart audio guide is free on every listing right now.',
  'free-account': 'Your account is free, so the smart audio guide costs you nothing.',
  'admin-free': 'e-resi made the smart audio guide free for your account.',
  eresi: 'This listing is run by e-resi, so the smart audio guide is free.',
};

const ACTION_LABEL: Record<string, string> = {
  'tour:3d': 'Opened the 3D walkthrough', 'tour:cinematic': 'Watched the film', 'tour:vr': 'Looked around in 360°',
  book: 'Went to book a viewing', chat: 'Started a chat', advisor: 'Asked the AI Advisor', 'goto:unit-list': 'Looked at the homes',
  'persona:invest': 'Said they are investing', 'persona:home': 'Said they want a home', restart: 'Listened again',
  'in-tour:guided': 'Took the guided tour in 3D or VR', 'in-tour:alone': 'Explored a tour on their own', 'in-tour:finished': 'Finished a guided tour',
  'in-tour:asked': 'Asked the guide a question in a tour', 'in-tour:book': 'Went to book a viewing from a tour', 'in-tour:chat': 'Went to chat from a tour',
  'in-tour:q:size': 'Asked a room’s size', 'in-tour:q:flooring': 'Asked about floors and finishes', 'in-tour:q:light': 'Asked about light and views',
  'in-tour:q:storage': 'Asked about storage', 'in-tour:q:included': 'Asked what’s included', 'in-tour:q:price': 'Asked the price in a tour',
  'in-tour:q:home': 'Asked about the home in a tour', 'in-tour:q:completion': 'Asked when it’s ready', 'in-tour:q:amenities': 'Asked about amenities',
  'in-tour:q:location': 'Asked where it is', 'in-tour:q:pets': 'Asked about pets', 'in-tour:q:available': 'Asked how many are left', 'in-tour:q:viewing': 'Asked about seeing it in person',
};

const SELL = [
  { Icon: Headphones, title: 'A guide that talks', text: 'A natural human voice walks each visitor through your listing: what it is, the price, the homes, the location and what comes with it.' },
  { Icon: Compass, title: 'Guides or follows', text: '“Guide me” scrolls the page as it talks. “I’ll scroll” explains whatever part the visitor scrolls to.' },
  { Icon: MessageCircleQuestion, title: 'Asks and adapts', text: 'It asks whether they are buying to live in or to invest, and tells each what matters to them.' },
  { Icon: Footprints, title: 'Walks them through your tours', text: 'Inside the 3D and VR tours it walks visitors from room to room, tells them about each one and answers their questions: size, finishes, light, price.' },
  { Icon: MousePointerClick, title: 'Ends in a lead', text: 'Visitors tap to open your 3D tour or film, see the homes, book a viewing or chat with you.' },
];

/** The owner's page for one listing's audio guide: unlock, switch, listen, numbers. */
export function AudioGuideManager({ slug }: { slug: string }) {
  const qc = useQueryClient();
  const key = ['audio-guide', slug];
  const { data: g, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: () => audioGuideApi.manage(slug),
    refetchInterval: (q) => (q.state.data?.status === 'BUILDING' ? 4000 : false),
  });
  const set = (d: GuideOwnerState) => qc.setQueryData(key, d);
  const [note, setNote] = useState('');
  const unlock = useMutation({ mutationFn: () => audioGuideApi.unlock(slug), onSuccess: set, onError: (e) => setNote(errorOf(e)) });
  const toggle = useMutation({ mutationFn: (on: boolean) => audioGuideApi.setEnabled(slug, on), onSuccess: set, onError: (e) => setNote(errorOf(e)) });
  const rebuild = useMutation({ mutationFn: () => audioGuideApi.rebuild(slug), onSuccess: set, onError: (e) => setNote(errorOf(e)) });

  if (isLoading) return <div className={card}><Loader2 className="animate-spin" size={18} /></div>;
  if (error || !g) return <div className={card}><p className="text-[14.5px]">{errorOf(error, 'Could not load the smart audio guide.')}</p></div>;

  return (
    <div className="space-y-4">
      {!g.unlocked ? (
        <section className={card}>
          <div className="flex items-start gap-3">
            <GuideOrb size={44} />
            <div className="min-w-0">
              <h2 className="text-[19px] font-extrabold">Smart audio guide</h2>
              <p className="mt-1 text-[14.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">Visitors tap “Smart audio guide” on your listing and a guide talks them through it, like an agent showing them round.</p>
            </div>
          </div>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {SELL.map(({ Icon, title, text }) => (
              <li key={title} className="rounded-xl bg-[var(--s-fill,#f2f2f2)] p-3.5">
                <p className="flex items-center gap-2 text-[14.5px] font-bold"><Icon size={16} /> {title}</p>
                <p className="mt-1 text-[13.5px] leading-snug text-[var(--s-muted,#5c5d63)]">{text}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 border-t border-[var(--s-line,#e5e5e7)] pt-4">
            {g.invoice ? (
              <>
                <p className="mb-3 text-[14.5px]">Invoice {g.invoice.number}: <b>{money(g.invoice.total, g.invoice.currency)}</b>. It switches on as soon as it’s paid.</p>
                <InvoicePay invoiceId={g.invoice.id} onPaid={() => qc.invalidateQueries({ queryKey: key })} />
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" disabled={unlock.isPending} onClick={() => unlock.mutate()} className={btn}>
                  {unlock.isPending ? <Loader2 size={16} className="animate-spin" /> : <Headphones size={16} />}
                  {g.price === 0 ? 'Turn on the smart audio guide' : `Turn on for ${money(g.price, g.currency)}`}
                </button>
                <p className="text-[13.5px] text-[var(--s-muted,#5c5d63)]">{g.free ? FREE_WHY[g.free] : 'One-time, for this listing. It keeps itself up to date when you change the listing.'}</p>
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
          <section className={card}>
            <div className="flex flex-wrap items-center gap-3">
              <GuideOrb size={44} />
              <div className="min-w-0 flex-1">
                <h2 className="text-[19px] font-extrabold">Smart audio guide</h2>
                <p className="text-[14px] text-[var(--s-muted,#5c5d63)]">
                  {g.status === 'BUILDING' ? 'Writing and recording your guide. This takes a minute or two.'
                    : g.status === 'FAILED' ? 'Something went wrong making it. Try again below.'
                      : g.enabled ? 'On your listing now.' : 'Off: visitors don’t see it.'}
                  {g.status === 'READY' && <> · {g.voice === 'natural' ? 'Natural voice' : 'Standard voice (the visitor’s device reads it)'}</>}
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold">
                <input type="checkbox" checked={g.enabled} disabled={toggle.isPending} onChange={(e) => toggle.mutate(e.target.checked)} className="h-4 w-4 accent-black" />
                Show on my listing
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/${slug}`} target="_blank" className={ghost}>Listen on your page <ArrowUpRight size={15} /></Link>
              <button type="button" disabled={rebuild.isPending || g.status === 'BUILDING'} onClick={() => rebuild.mutate()} className={ghost}>
                {rebuild.isPending || g.status === 'BUILDING' ? <Loader2 size={15} className="animate-spin" /> : <RefreshCw size={15} />} Write and record again
              </button>
            </div>
            {g.stale && g.status !== 'BUILDING' && <p className="mt-3 text-[13.5px] text-[var(--s-muted,#5c5d63)]">You changed the listing since this was made. It updates itself within a few hours, or tap “Write and record again”.</p>}
            {g.error && g.status !== 'BUILDING' && <p className="mt-3 text-[13px] text-[var(--s-muted,#5c5d63)]">{g.voice === 'browser' ? 'The natural voice wasn’t available, so visitors hear their device’s voice for now.' : g.error}</p>}
          </section>

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Listened" value={g.stats.plays} />
            <Stat label="Heard it all" value={g.stats.finishes} />
            <Stat label="Opened a tour" value={Object.entries(g.stats.actions).filter(([k]) => k.startsWith('tour:')).reduce((n, [, v]) => n + v, 0)} />
            <Stat label="Booked or chatted" value={(g.stats.actions.book ?? 0) + (g.stats.actions.chat ?? 0)} />
          </section>
          {Object.keys(g.stats.actions).length > 0 && (
            <section className={card}>
              <h3 className="text-[15px] font-bold">What listeners chose</h3>
              <ul className="mt-2 divide-y divide-[var(--s-line,#e5e5e7)]">
                {Object.entries(g.stats.actions).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                  <li key={k} className="flex justify-between py-2 text-[14px]"><span>{ACTION_LABEL[k] ?? k}</span><b className="tabular-nums">{n}</b></li>
                ))}
              </ul>
            </section>
          )}

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Guided tours" value={g.stats.actions['in-tour:guided'] ?? 0} />
            <Stat label="Explored alone" value={g.stats.actions['in-tour:alone'] ?? 0} />
            <Stat label="Finished a tour" value={g.stats.actions['in-tour:finished'] ?? 0} />
            <Stat label="Questions asked" value={g.questions.length} />
          </section>

          {g.rooms.length > 0 && <Rooms slug={slug} rooms={g.rooms} onSaved={set} />}
          {g.questions.length > 0 && <Questions questions={g.questions} />}
          {g.segments.length > 0 && <Script segments={g.segments} />}
        </>
      )}
      {note && <p className="text-[13.5px] text-[#e5484d]">{note}</p>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return <div className={card}><p className="text-[13px] font-semibold text-[var(--s-muted,#5c5d63)]">{label}</p><p className="mt-1 text-[24px] font-extrabold tabular-nums">{value.toLocaleString()}</p></div>;
}

/** What the guide says, part by part, to hear each one. */
function Script({ segments }: { segments: GuideOwnerState['segments'] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stop = () => { audio.current?.pause(); if ('speechSynthesis' in window) window.speechSynthesis.cancel(); setPlaying(null); };
  const play = (s: GuideOwnerState['segments'][number]) => {
    stop();
    setPlaying(s.id);
    if (s.audioUrl) {
      audio.current ??= new Audio();
      audio.current.src = s.audioUrl;
      audio.current.onended = () => setPlaying(null);
      void audio.current.play().catch(() => setPlaying(null));
    } else if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(s.text);
      u.lang = 'en-GB';
      u.onend = () => setPlaying(null);
      window.speechSynthesis.speak(u);
    }
  };
  return (
    <section className={card}>
      <h3 className="flex items-center gap-2 text-[15px] font-bold"><ScrollText size={16} /> What the guide says</h3>
      <p className="mt-1 text-[13.5px] text-[var(--s-muted,#5c5d63)]">Written from your listing. Change the listing and the guide follows.</p>
      <ol className="mt-3 space-y-2">
        {segments.map((s) => (
          <li key={s.id} className="flex gap-3 rounded-xl bg-[var(--s-fill,#f2f2f2)] p-3">
            <button type="button" onClick={() => (playing === s.id ? stop() : play(s))} aria-label={playing === s.id ? 'Stop' : 'Play this part'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-white">
              {playing === s.id ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
            </button>
            <div className="min-w-0">
              {s.for && <span className={cn('mb-1 inline-block rounded-full px-2 py-0.5 text-[11.5px] font-bold', s.for === 'invest' ? 'bg-amber-100 text-amber-900' : 'bg-sky-100 text-sky-900')}>{s.for === 'invest' ? 'Only for investors' : 'Only for home buyers'}</span>}
              <p className="text-[14px] leading-relaxed">{s.text}</p>
              {s.options.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1.5">{s.options.map((o) => <span key={o.label} className="rounded-full bg-white px-2.5 py-1 text-[12.5px] font-semibold">{o.label}</span>)}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const FIELDS: { key: keyof Omit<RoomGuide, 'qa'>; label: string; hint: string }[] = [
  { key: 'size', label: 'Size', hint: 'e.g. about 5.2 by 4 metres (21 m²)' },
  { key: 'flooring', label: 'Floors and finishes', hint: 'e.g. porcelain tiles, gypsum ceiling, LED downlights' },
  { key: 'light', label: 'Light and views', hint: 'e.g. faces east: morning sun; balcony looks over the gardens' },
  { key: 'storage', label: 'Storage', hint: 'e.g. built-in wardrobes on two walls' },
  { key: 'included', label: 'What’s included', hint: 'e.g. fitted kitchen, oven, hob and extractor' },
  { key: 'notes', label: 'Anything else worth saying', hint: 'What you’d point out if you were showing them round' },
];

/** What the guide knows about each room in the tours, written by the owner. */
function Rooms({ slug, rooms, onSaved }: { slug: string; rooms: GuideOwnerState['rooms']; onSaved: (d: GuideOwnerState) => void }) {
  const total = rooms.reduce((n, r) => n + r.stops.length, 0);
  const filled = rooms.reduce((n, r) => n + r.stops.filter((s) => s.guide).length, 0);
  return (
    <section className={card}>
      <h3 className="flex items-center gap-2 text-[15px] font-bold"><Box size={16} /> Rooms in your 3D and VR tours</h3>
      <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--s-muted,#5c5d63)]">
        The guide walks visitors through these rooms and answers their questions from what you write here, and nothing else. A room with details gets its own answers to tap: size, finishes, light, storage. {total > 0 && <b>{filled} of {total} rooms have details.</b>}
      </p>
      <div className="mt-3 space-y-4">
        {rooms.map((r) => (
          <div key={r.id}>
            {rooms.length > 1 && <p className="mb-1.5 text-[13px] font-bold uppercase tracking-wide text-[var(--s-muted,#5c5d63)]">{r.label}</p>}
            {r.stops.length === 0
              ? <p className="text-[13.5px] text-[var(--s-muted,#5c5d63)]">No rooms are marked in this model yet. e-resi marks them when it prepares the tour; the guide still offers what the listing says.</p>
              : <ul className="space-y-2">{r.stops.map((st) => <Room key={st.id} slug={slug} stop={st} onSaved={onSaved} />)}</ul>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Room({ slug, stop, onSaved }: { slug: string; stop: GuideOwnerState['rooms'][number]['stops'][number]; onSaved: (d: GuideOwnerState) => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<RoomGuide>(stop.guide ?? {});
  const [done, setDone] = useState(false);
  const save = useMutation({
    mutationFn: () => audioGuideApi.saveRoom(slug, stop.id, { ...f, qa: (f.qa ?? []).filter((x) => x.q.trim() && x.a.trim()) }),
    onSuccess: (d) => { onSaved(d); setDone(true); setTimeout(() => setDone(false), 2500); },
  });
  const qa = f.qa ?? [];
  const input = 'h-10 w-full rounded-xl border border-[var(--s-line,#e5e5e7)] bg-white px-3 text-[14px] outline-none focus:border-black';
  return (
    <li className="rounded-xl bg-[var(--s-fill,#f2f2f2)]">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 p-3 text-left">
        <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white', stop.guide ? 'bg-[#37B978]' : 'bg-black/25')}>{stop.guide ? <Check size={14} /> : <Plus size={14} />}</span>
        <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] font-bold first-letter:uppercase">{stop.label}</span>
          <span className="block truncate text-[12.5px] text-[var(--s-muted,#5c5d63)]">{stop.guide ? Object.keys(stop.guide).filter((k) => k !== 'qa').length + (stop.guide.qa?.length ?? 0) + ' details' : 'Add what buyers ask about this room'}</span></span>
        <ChevronDown size={17} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <form className="space-y-2.5 px-3 pb-3" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
          {FIELDS.map(({ key, label, hint }) => (
            <label key={key} className="block">
              <span className="mb-1 block text-[13px] font-semibold">{label}</span>
              {key === 'notes'
                ? <textarea value={f[key] ?? ''} onChange={(e) => setF({ ...f, [key]: e.target.value })} maxLength={500} rows={2} placeholder={hint} className={cn(input, 'h-auto py-2')} />
                : <input value={f[key] ?? ''} onChange={(e) => setF({ ...f, [key]: e.target.value })} maxLength={300} placeholder={hint} className={input} />}
            </label>
          ))}
          <div>
            <p className="mb-1 text-[13px] font-semibold">Questions and answers</p>
            <p className="mb-1.5 text-[12.5px] text-[var(--s-muted,#5c5d63)]">Anything buyers ask you in this room. Each one becomes a question visitors can tap.</p>
            {qa.map((x, i) => (
              <div key={i} className="mb-1.5 grid gap-1.5 sm:grid-cols-[1fr_1.4fr_auto]">
                <input value={x.q} onChange={(e) => setF({ ...f, qa: qa.map((y, j) => (j === i ? { ...y, q: e.target.value } : y)) })} maxLength={120} placeholder="Is there a TV point?" className={input} />
                <input value={x.a} onChange={(e) => setF({ ...f, qa: qa.map((y, j) => (j === i ? { ...y, a: e.target.value } : y)) })} maxLength={400} placeholder="Yes, on the wall opposite the sofa." className={input} />
                <button type="button" onClick={() => setF({ ...f, qa: qa.filter((_, j) => j !== i) })} aria-label="Remove this question" className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5"><Trash2 size={16} /></button>
              </div>
            ))}
            {qa.length < 8 && <button type="button" onClick={() => setF({ ...f, qa: [...qa, { q: '', a: '' }] })} className="flex items-center gap-1.5 text-[13.5px] font-semibold"><Plus size={15} /> Add a question</button>}
          </div>
          <div className="flex items-center gap-3 pt-1">
            <button type="submit" disabled={save.isPending} className={btn}>{save.isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Save room</button>
            {done && <span className="text-[13px] text-[var(--s-muted,#5c5d63)]">Saved. The guide is updating.</span>}
            {save.error && <span className="text-[13px] text-[#e5484d]">{errorOf(save.error)}</span>}
          </div>
        </form>
      )}
    </li>
  );
}

/** What visitors asked the guide inside the tours. */
function Questions({ questions }: { questions: GuideOwnerState['questions'] }) {
  const open = questions.filter((q) => !q.answered).length;
  return (
    <section className={card}>
      <h3 className="flex items-center gap-2 text-[15px] font-bold"><MessageCircleQuestion size={16} /> What buyers asked in your tours</h3>
      <p className="mt-1 text-[13.5px] text-[var(--s-muted,#5c5d63)]">{open ? `${open} the guide couldn’t answer. Add the answer to that room above and the next visitor hears it.` : 'The guide answered every one.'}</p>
      <ul className="mt-2 divide-y divide-[var(--s-line,#e5e5e7)]">
        {questions.slice(0, 40).map((q, i) => (
          <li key={i} className="flex items-start gap-3 py-2 text-[14px]">
            <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', q.answered ? 'bg-[#37B978]' : 'bg-[#F6B93B]')} title={q.answered ? 'Answered' : 'Not answered'} />
            <span className="min-w-0 flex-1">“{q.q}”{q.room && <span className="text-[var(--s-muted,#5c5d63)]"> · {q.room}</span>}</span>
            <span className="shrink-0 text-[12.5px] text-[var(--s-muted,#5c5d63)]">{new Date(q.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
