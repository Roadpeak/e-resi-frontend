'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Chip, Empty, Loading, Note, PageHead, SearchBox, Stat, btnInCard, btnQuiet, btnRed, card } from '../../../../components/admin/ui';
import { audioGuideApi } from '../../../../lib/api/audio-guide';
import { pricingApi } from '../../../../lib/api/admin';
import { ApiError } from '../../../../lib/api/client';

/** Price of the smart audio guide, who gets it free, and every listing that has one. */
export default function AdminAudioGuidesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['admin-audio-guides'], queryFn: audioGuideApi.admin.overview });
  const refresh = () => qc.invalidateQueries({ queryKey: ['admin-audio-guides'] });
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const flash = (text: string, ok = true) => { setToast({ ok, text }); setTimeout(() => setToast(null), 4000); };
  const fail = (e: unknown) => flash(e instanceof ApiError ? e.message : 'Could not save', false);

  const [fee, setFee] = useState('');
  const [voiceId, setVoiceId] = useState('');
  useEffect(() => { if (data && fee === '') setFee(String(data.fee)); if (data && voiceId === '') setVoiceId(data.voiceId); }, [data, fee, voiceId]);

  const save = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) => pricingApi.updateSetting(key, value),
    onSuccess: () => { flash('Saved'); refresh(); }, onError: fail,
  });
  const grant = useMutation({ mutationFn: ({ slug, on }: { slug: string; on: boolean }) => audioGuideApi.admin.grant(slug, on), onSuccess: (_x, v) => { flash(v.on ? 'Smart audio guide turned on, recording now' : 'Smart audio guide turned off'); refresh(); }, onError: fail });
  const rebuild = useMutation({ mutationFn: (slug: string) => audioGuideApi.admin.rebuild(slug), onSuccess: () => { flash('Written and recorded again'); refresh(); }, onError: fail });
  const setFree = useMutation({ mutationFn: ({ id, free }: { id: string; free: boolean }) => audioGuideApi.admin.setFree(id, free), onSuccess: (_x, v) => { flash(v.free ? 'Free for that account; they were told' : 'They pay again from now on'); refresh(); qc.invalidateQueries({ queryKey: ['audio-guide-owners'] }); }, onError: fail });

  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const owners = useQuery({ queryKey: ['audio-guide-owners', query], queryFn: () => audioGuideApi.admin.owners(query), enabled: query.length >= 2 });
  const [slug, setSlug] = useState('');

  if (isLoading || !data) return <Loading />;
  const live = data.guides.filter((g) => g.unlocked);

  return (
    <div>
      <PageHead title="Smart audio guide" sub="A spoken guide visitors turn on from a listing. Owners unlock it per listing. Set the price, switch charging off, or make it free for one account." />
      <Note note={toast} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Listings with a guide" value={live.length} icon="headphones" />
        <Stat label="Waiting for payment" value={data.guides.filter((g) => g.awaitingPayment).length} icon="hourglass_top" />
        <Stat label="Times listened" value={live.reduce((n, g) => n + g.plays, 0)} icon="play_circle" />
        <Stat label="Heard to the end" value={live.reduce((n, g) => n + g.finishes, 0)} icon="task_alt" />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className={card}>
          <p className="text-[14px] font-semibold">Charge for it</p>
          <label className="mt-2 flex cursor-pointer items-center gap-2.5 text-[14px]">
            <input type="checkbox" checked={data.charging} disabled={save.isPending} onChange={(e) => save.mutate({ key: 'audio_guide_charging', value: e.target.checked ? 'true' : 'false' })} className="h-4 w-4 accent-[var(--s-red,#fe2c55)]" />
            {data.charging ? 'On: owners pay to unlock each listing' : 'Off: free on every listing'}
          </label>
          <p className="mt-2 text-[12.5px] text-[var(--s-faint)]">Turning it off also switches on any guide waiting for payment, the next time its owner opens it.</p>
        </div>
        <div className={card}>
          <p className="text-[14px] font-semibold">Price per listing</p>
          <form onSubmit={(e) => { e.preventDefault(); save.mutate({ key: 'audio_guide_fee', value: String(Math.max(0, Number(fee) || 0)) }); }} className="mt-1.5 flex items-center gap-2">
            <span className="flex h-9 min-w-0 flex-1 items-center rounded-lg bg-[var(--s-fill)] px-3"><span className="text-[13px] text-[var(--s-muted)]">{data.currency}</span>
              <input type="number" min={0} value={fee} onChange={(e) => setFee(e.target.value)} aria-label="Price per listing" className="w-full min-w-0 bg-transparent px-2 text-[15px] font-semibold tabular-nums outline-none" /></span>
            <button type="submit" disabled={save.isPending || Number(fee) === data.fee} className={btnRed}>Save</button>
          </form>
          <p className="mt-1 text-[12px] text-[var(--s-faint)]">One-time, per listing. 0 makes it free.</p>
        </div>
        <div className={card}>
          <p className="text-[14px] font-semibold">Voice</p>
          <p className="mt-1 text-[13px]">
            {data.voicePaused ? <Chip tone="warn">Natural voice paused</Chip> : data.naturalVoice ? <Chip tone="good">Natural voice on</Chip> : <Chip tone="warn">Natural voice not set up</Chip>}{' '}
            {data.polish ? <Chip tone="good">AI wording on</Chip> : <Chip>Plain wording</Chip>}
          </p>
          {data.voicePaused && <p className="mt-1.5 text-[12.5px] text-[var(--s-faint)]">ElevenLabs refused ({data.voicePaused}), so visitors hear their device’s voice. It tries again within 6 hours; top up the ElevenLabs account to get the natural voice back.</p>}
          {!data.naturalVoice && <p className="mt-1.5 text-[12.5px] text-[var(--s-faint)]">Add the ElevenLabs key as ELEVENLABS_API_KEY in the API repo secrets and deploy. Until then visitors hear their device’s voice.</p>}
          <form onSubmit={(e) => { e.preventDefault(); save.mutate({ key: 'audio_guide_voice_id', value: voiceId.trim() || data.defaultVoiceId }); }} className="mt-2 flex items-center gap-2">
            <input value={voiceId} onChange={(e) => setVoiceId(e.target.value)} aria-label="ElevenLabs voice id" className="h-9 min-w-0 flex-1 rounded-lg bg-[var(--s-fill)] px-3 font-mono text-[12.5px] outline-none" />
            <button type="submit" disabled={save.isPending || voiceId === data.voiceId} className={btnQuiet}>Save</button>
          </form>
          <p className="mt-1 text-[12px] text-[var(--s-faint)]">ElevenLabs voice id. New recordings use it; tap “Record again” on a listing to change an old one.</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className={card}>
          <p className="text-[15px] font-bold">Free for one account</p>
          <p className="mt-0.5 text-[13px] text-[var(--s-muted)]">They turn the guide on for any of their listings at no cost, and are told so.</p>
          <form onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }} className="mt-3"><SearchBox value={q} onChange={setQ} placeholder="Developer or agent name, or email" /></form>
          {owners.data && (
            <ul className="mt-2 divide-y divide-[var(--s-line)]">
              {owners.data.length === 0 && <li className="py-2 text-[13.5px] text-[var(--s-muted)]">Nobody found.</li>}
              {owners.data.map((o) => (
                <li key={o.id} className="flex items-center gap-2 py-2 text-[14px]">
                  <span className="min-w-0 flex-1 truncate"><b>{o.name}</b> <span className="text-[var(--s-muted)]">· {o.role === 'AGENT' ? 'Agent' : 'Developer'} · {o.email}</span></span>
                  <button type="button" disabled={setFree.isPending} onClick={() => setFree.mutate({ id: o.id, free: !o.free })} className={o.free ? btnQuiet : btnInCard}>{o.free ? 'Charge again' : 'Make free'}</button>
                </li>
              ))}
            </ul>
          )}
          {data.freeOwners.length > 0 && (
            <>
              <p className="mt-4 text-[13px] font-semibold text-[var(--s-muted)]">Free now</p>
              <ul className="mt-1 divide-y divide-[var(--s-line)]">
                {data.freeOwners.map((o) => (
                  <li key={o.id} className="flex items-center gap-2 py-2 text-[14px]">
                    <span className="min-w-0 flex-1 truncate"><b>{o.name}</b> <span className="text-[var(--s-muted)]">· {o.email}</span></span>
                    <button type="button" disabled={setFree.isPending} onClick={() => setFree.mutate({ id: o.id, free: false })} className={btnQuiet}>Charge again</button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className={card}>
          <p className="text-[15px] font-bold">Turn it on for a listing, free</p>
          <p className="mt-0.5 text-[13px] text-[var(--s-muted)]">For a listing you run, or a gift to an owner. Use the address after e-resi.com/.</p>
          <form onSubmit={(e) => { e.preventDefault(); const s = slug.trim().replace(/^https?:\/\/[^/]+\//, '').replace(/\/.*$/, ''); if (s) grant.mutate({ slug: s, on: true }); }} className="mt-3 flex gap-2">
            <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="listing-address" aria-label="Listing address" className="h-10 min-w-0 flex-1 rounded-lg bg-[var(--s-fill)] px-3 text-[14px] outline-none" />
            <button type="submit" disabled={grant.isPending || !slug.trim()} className={btnRed}>Turn on</button>
          </form>
        </div>
      </div>

      <div className={`${card} mt-4`}>
        <p className="text-[15px] font-bold">Listings</p>
        {data.guides.length === 0 ? <Empty>No listing has a smart audio guide yet.</Empty> : (
          <ul className="mt-2 divide-y divide-[var(--s-line)]">
            {data.guides.map((g) => (
              <li key={g.slug} className="flex flex-wrap items-center gap-3 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {g.image ? <img src={g.image} alt="" className="h-11 w-16 rounded-lg object-cover" /> : <span className="h-11 w-16 rounded-lg bg-[var(--s-fill)]" />}
                <div className="min-w-0 flex-1">
                  <Link href={`/${g.slug}`} target="_blank" className="block truncate text-[14.5px] font-bold hover:underline">{g.name}</Link>
                  <p className="truncate text-[12.5px] text-[var(--s-muted)]">{g.owner} · {g.plays} listens · {g.finishes} to the end</p>
                </div>
                <span className="flex flex-wrap gap-1.5">
                  {g.awaitingPayment ? <Chip tone="warn">Waiting for payment</Chip> : !g.unlocked ? <Chip>Off</Chip>
                    : g.status === 'BUILDING' ? <Chip tone="info">Recording</Chip> : g.status === 'FAILED' ? <Chip tone="bad">Failed</Chip>
                      : g.enabled ? <Chip tone="good">Live</Chip> : <Chip>Hidden by owner</Chip>}
                  {g.unlocked && <Chip>{g.unlockedBy === 'PAID' ? 'Paid' : g.unlockedBy === 'ADMIN' ? 'Given by admin' : 'Free'}</Chip>}
                  {g.unlocked && g.status === 'READY' && <Chip>{g.voice === 'natural' ? 'Natural voice' : 'Device voice'}</Chip>}
                </span>
                <span className="flex gap-1.5">
                  {g.unlocked && <button type="button" disabled={rebuild.isPending} onClick={() => rebuild.mutate(g.slug)} className={btnQuiet}>Record again</button>}
                  <button type="button" disabled={grant.isPending} onClick={() => grant.mutate({ slug: g.slug, on: !g.unlocked })} className={g.unlocked ? btnQuiet : btnInCard}>{g.unlocked ? 'Turn off' : 'Turn on free'}</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
