'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { House, ImagePlus, KeyRound, Loader2, UserPlus } from 'lucide-react';
import { card, input as field, Nothing, PageTitle, Photo, primary, Problem, smallPlain, smallPrimary, Tag, Waiting } from '../../../../components/account/pieces';
import { avatarImage } from '../../../../lib/media/cdn';
import { PosterAvatar } from '../../../../components/social/actions';
import { formatRent } from '../../../../components/rent/rent-filter';
import { cn } from '../../../../lib/utils';
import { ownershipsApi, type OwnedUnit } from '../../../../lib/api/ownerships';
import { agentsApi } from '../../../../lib/api/agents';
import { parseHumanNumber } from '../../../../lib/parse-number';

/**
 * The investor's units — ownership turned into rent.
 *
 * A unit appears here once its purchase completes (or the developer records
 * the sale). From here the owner lists it: set the rent, choose who manages
 * it — themselves, the building's developer, or a letting agent they invite
 * from the directory — and photograph the inside. The building's hero photo
 * carries over automatically; the interior shots are the owner's job,
 * because a tenant rents the inside of a unit, not the outside of a tower.
 */

/** A form inside a home's card. */
const panel = 'mt-4 space-y-4 rounded-2xl border border-[var(--s-hair)] p-4 sm:p-5';
const label = 'mb-1.5 block text-[14.5px] font-bold';

/** List the unit for rent. */
function ListForm({ ownership, onDone }: { ownership: OwnedUnit; onDone: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    rent: '',
    furnishing: 'UNFURNISHED' as 'FURNISHED' | 'SEMI_FURNISHED' | 'UNFURNISHED',
    manage: 'OWNER' as 'OWNER' | 'DEVELOPER',
    description: '',
  });
  const rent = parseHumanNumber(form.rent);

  const create = useMutation({
    mutationFn: () =>
      ownershipsApi.createListing(ownership.id, {
        pricePerMonth: rent as number,
        furnishing: form.furnishing,
        manage: form.manage,
        description: form.description.trim() || undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-ownerships'] });
      onDone();
    },
  });

  return (
    <form className={panel} onSubmit={(e) => { e.preventDefault(); create.mutate(); }}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`rent-${ownership.id}`} className={label}>Rent a month ({ownership.unit.currency})</label>
          <input id={`rent-${ownership.id}`} value={form.rent} onChange={(e) => setForm({ ...form, rent: e.target.value })} placeholder="85,000" inputMode="numeric" className={field} />
        </div>
        <div>
          <label htmlFor={`furnish-${ownership.id}`} className={label}>Furniture</label>
          <select id={`furnish-${ownership.id}`} value={form.furnishing} onChange={(e) => setForm({ ...form, furnishing: e.target.value as typeof form.furnishing })} className={field}>
            <option value="UNFURNISHED">Unfurnished</option>
            <option value="SEMI_FURNISHED">Partly furnished</option>
            <option value="FURNISHED">Furnished</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor={`about-${ownership.id}`} className={label}>About the home <span className="font-normal text-[var(--s-muted)]">(optional)</span></label>
        <textarea id={`about-${ownership.id}`} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What a tenant should know" maxLength={4000} rows={3} className={cn(field, '!h-auto resize-none py-3')} />
      </div>

      {/* Who runs it. Agents come after, by invitation from the listing. */}
      <div role="group" aria-label="Who looks after it">
        <p className={label}>Who looks after it?</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ['OWNER', 'Me', 'Questions and chats come to you'],
            ['DEVELOPER', 'The developer', 'The building’s developer runs it for you'],
          ] as const).map(([value, title, sub]) => (
            <button key={value} type="button" aria-pressed={form.manage === value} onClick={() => setForm({ ...form, manage: value })}
              className={cn('cursor-pointer rounded-2xl border-2 px-4 py-3 text-left transition-colors', form.manage === value ? 'border-black' : 'border-[var(--s-hair)] hover:border-[var(--s-line)]')}>
              <span className="block text-[15.5px] font-bold">{title}</span>
              <span className="block text-[14px] text-[var(--s-muted)]">{sub}</span>
            </button>
          ))}
        </div>
      </div>

      {create.isError && <p role="alert" className="text-[14.5px] font-semibold text-[var(--s-red-text)]">{(create.error as Error).message}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={create.isPending || !rent || rent <= 0} className={smallPrimary}>{create.isPending && <Loader2 size={16} className="animate-spin" aria-hidden />} Put it up for rent</button>
        <button type="button" onClick={onDone} className={smallPlain}>Cancel</button>
      </div>
      <p className="text-[14px] text-[var(--s-muted)]">It starts with the building&rsquo;s photo. Add photos of the inside next: that is what tenants decide on.</p>
    </form>
  );
}

/** Find and invite a letting agent. */
function InviteAgent({ listingId, onDone }: { listingId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [message, setMessage] = useState('');
  const { data } = useQuery({
    queryKey: ['agent-pick', q],
    queryFn: () => agentsApi.list({ limit: 6, q: q || undefined }),
  });

  const invite = useMutation({
    mutationFn: (agentId: string) => ownershipsApi.inviteAgent(listingId, agentId, message.trim() || undefined),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-ownerships'] });
      onDone();
    },
  });

  return (
    <div className={panel}>
      <div>
        <p className="text-[17px] font-bold">Ask an agent to find your tenant</p>
        <p className="mt-0.5 text-[14.5px] text-[var(--s-muted)]">Once they accept, they run the listing and answer questions about it.</p>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search agents" aria-label="Search agents" className={field} />
      <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="A note to the agent (optional)" aria-label="A note to the agent" maxLength={1000} className={field} />
      <ul className="max-h-72 divide-y divide-[var(--s-hair)] overflow-y-auto" data-lenis-prevent>
        {(data?.data ?? []).map((a) => (
          <li key={a.id} className="flex items-center gap-3 py-2.5">
            <PosterAvatar name={a.displayName} imageUrl={avatarImage(a.logoUrl ?? a.photoUrl, 42)} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15.5px] font-bold">{a.displayName}</span>
              <span className="block truncate text-[14px] text-[var(--s-muted)]">{[a.dealsCompleted > 0 && `${a.dealsCompleted} homes closed`, a.ratingCount > 0 && `★ ${a.ratingAverage.toFixed(1)}`].filter(Boolean).join(' · ') || 'Checked by e-resi'}</span>
            </span>
            <button type="button" onClick={() => invite.mutate(a.id)} disabled={invite.isPending} className={smallPrimary}>Ask</button>
          </li>
        ))}
        {data && !data.data.length && <li className="py-4 text-[15px] text-[var(--s-muted)]">No agent by that name.</li>}
      </ul>
      {invite.isError && <p role="alert" className="text-[14.5px] font-semibold text-[var(--s-red-text)]">{(invite.error as Error).message}</p>}
      <button type="button" onClick={onDone} className={smallPlain}>Not now</button>
    </div>
  );
}

function PhotoUpload({ listingId, hasOwnHero }: { listingId: string; hasOwnHero: boolean }) {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [error, setError] = useState('');

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError('');
    try {
      for (let i = 0; i < files.length; i++) {
        // The first photo the owner ever uploads becomes the hero — their
        // unit's own face replacing the borrowed building shot.
        await ownershipsApi.addPhoto(listingId, files[i], !hasOwnHero && i === 0 && done === 0);
        setDone((d) => d + 1);
      }
      qc.invalidateQueries({ queryKey: ['my-ownerships'] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { void onPick(e.target.files).finally(() => { if (inputRef.current) inputRef.current.value = ''; }); }} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={smallPlain}>
        {busy ? <Loader2 size={17} className="animate-spin" aria-hidden /> : <ImagePlus size={17} aria-hidden />} {busy ? 'Adding photos' : done > 0 ? `Add more (${done} added)` : 'Add photos'}
      </button>
      {error && <p role="alert" className="w-full text-[14px] font-semibold text-[var(--s-red-text)]">{error}</p>}
    </>
  );
}

function OwnedUnitCard({ o }: { o: OwnedUnit }) {
  const [listing, setListing] = useState(false);
  const [inviting, setInviting] = useState(false);
  const l = o.rentListing;
  const pendingInvite = l?.lettingEngagements.find((e) => e.status === 'PENDING');

  const u = o.unit;
  return (
    <li className={cn(card, 'p-4 sm:p-5')}>
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
        <Photo src={l?.heroImageUrl ?? u.property.heroImageUrl} sizes="(max-width: 640px) 100vw, 220px" className="aspect-[16/9] w-full shrink-0 rounded-2xl sm:aspect-[4/3] sm:w-[220px]" />
        <div className="min-w-0 flex-1">
          <div className="mb-2">{l ? <Tag tone={l.status === 'FULLY_LET' ? 'off' : 'good'}>{l.status === 'FULLY_LET' ? 'Let' : 'Up for rent'}</Tag> : <Tag tone="off">Not listed</Tag>}</div>
          <h2 className="text-[21px] leading-7">{u.name}</h2>
          <p className="text-[15.5px] font-semibold">{u.property.name}</p>
          <p className="mt-0.5 text-[15px] text-[var(--s-muted)]">{[u.bedrooms === 0 ? 'Studio' : `${u.bedrooms} bed`, `${u.bathrooms} bath`, u.sqm && `${Math.round(u.sqm)} m²`, u.property.city].filter(Boolean).join(' · ')}</p>
          {l && (
            <p className="mt-2 text-[15px]">
              {l.priceFrom != null && <b>{formatRent(l.priceFrom, l.currency)} a month</b>}
              <span className="text-[var(--s-muted)]">{l.priceFrom != null && ' · '}{l.managerKind === 'AGENT' && l.managingAgent ? `${l.managingAgent.displayName} looks after it` : l.managerKind === 'DEVELOPER' ? 'The developer looks after it' : 'You look after it'}</span>
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {!l ? !listing && <button type="button" onClick={() => setListing(true)} className={smallPrimary}><KeyRound size={17} aria-hidden /> Rent it out</button> : (
              <>
                <Link href={`/rent/${l.slug}`} className={smallPlain}>See the listing</Link>
                <PhotoUpload listingId={l.id} hasOwnHero={l.heroImageUrl !== u.property.heroImageUrl} />
                {l.managerKind === 'OWNER' && !pendingInvite && !inviting && <button type="button" onClick={() => setInviting(true)} className={smallPlain}><UserPlus size={17} aria-hidden /> Ask an agent</button>}
                {pendingInvite && <Tag tone="wait">Waiting for {pendingInvite.agent.displayName}</Tag>}
              </>
            )}
          </div>
        </div>
      </div>
      {!l && listing && <ListForm ownership={o} onDone={() => setListing(false)} />}
      {l && inviting && <InviteAgent listingId={l.id} onDone={() => setInviting(false)} />}
    </li>
  );
}

export default function MyHomes() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['my-ownerships'], queryFn: ownershipsApi.mine });
  return (
    <>
      <PageTitle title="Homes I own" note="Rent one out, add photos of the inside, and choose who looks after it." />
      {isLoading ? <Waiting /> : isError ? <Problem onRetry={() => void refetch()} /> : !data?.length ? (
        <Nothing icon={House} title="No homes yet" body="When you finish buying a home on e-resi, or its developer records you as the owner, it shows up here.">
          <Link href="/properties" className={primary}>Homes for sale</Link>
        </Nothing>
      ) : <ul className="space-y-5">{data.map((o) => <OwnedUnitCard key={o.id} o={o} />)}</ul>}
    </>
  );
}
