'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../../components/dashboard/MaterialIcon';
import { ConfirmDelete } from '../../../../../components/admin/ConfirmDelete';
import { peopleApi } from '../../../../../lib/api/admin';
import { ApiError } from '../../../../../lib/api/client';
import { Avatar, Card, Loading, Chip, Empty, Facts, KybMark, Note, PageHead, Row, Verified, btnInCard, btnQuiet, btnRed, card, fullName } from '../../../../../components/admin/ui';
import { DeveloperBadgeCard } from '../../../../../components/admin/BadgeCard';
import { FreeAccountCard } from '../../../../../components/admin/FreeAccountCard';


/** Documents are stored as bare URLs, so the type has to come from the name. */
const isImage = (url: string) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(url);
const isPdf = (url: string) => /\.pdf(\?|$)/i.test(url);

const LINK_LABELS: Record<string, string> = {
  website: 'Website',
  facebook: 'Facebook',
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  x: 'X (Twitter)',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  other: 'Other link',
};

const DOC_LABELS: Record<string, string> = {
  registrationCert: 'Certificate of registration',
  taxCert: 'Tax certificate (KRA PIN)',
  directorId: 'Director ID',
  proofOfAddress: 'Proof of address',
  companyLogo: 'Company logo',
  brandAssets: 'Brand assets',
};

const date = (v?: string | null) =>
  v ? new Date(v).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/** Present a single onboarding answer without assuming its shape. */
function renderValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (Array.isArray(value)) return value.length ? value.map(renderValue).join(', ') : '—';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') {
    // Flatten one level rather than dumping JSON at the reviewer.
    return Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${humanise(k)}: ${renderValue(v)}`)
      .join(' · ') || '—';
  }
  return String(value);
}

/**
 * Onboarding is stored as nested groups (company, preferences, media…). Flatten
 * it into individual labelled answers so a reviewer reads fields, not JSON.
 */
function flattenOnboarding(
  input: Record<string, unknown>,
  prefix = '',
): { label: string; value: string }[] {
  return Object.entries(input).flatMap(([key, value]) => {
    const label = prefix ? `${prefix} · ${humanise(key)}` : humanise(key);
    const isPlainObject = value !== null
      && typeof value === 'object'
      && !Array.isArray(value);

    if (isPlainObject) {
      return flattenOnboarding(value as Record<string, unknown>, label);
    }
    return [{ label, value: renderValue(value) }];
  });
}

/** "companyName" → "Company name" */
const humanise = (k: string) =>
  k.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').replace(/^./, (c) => c.toUpperCase()).trim();

export default function AdminDeveloperDetail() {
  const { profileId } = useParams<{ profileId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [notes, setNotes] = useState('');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);

  const { data: dev, isLoading } = useQuery({
    queryKey: ['admin-developer', profileId],
    queryFn: () => peopleApi.developer(profileId),
  });

  const review = useMutation({
    mutationFn: (status: string) => peopleApi.reviewKyb(profileId, status, notes || undefined),
    onSuccess: (d) => {
      queryClient.invalidateQueries({ queryKey: ['admin-developer', profileId] });
      queryClient.invalidateQueries({ queryKey: ['admin-developers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      setError('');
      setToast(`KYB ${d.kybStatus.toLowerCase()}`);
      setTimeout(() => setToast(''), 4000);
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Review failed'),
  });

  const remove = useMutation({
    mutationFn: () => peopleApi.remove(dev!.user!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-developers'] });
      router.push('/admin/developers');
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Delete failed'),
  });

  if (isLoading) return <Loading />;
  if (!dev) return <Empty>Developer not found.</Empty>;

  const owner = dev.user;
  // Verification has its own section below; listing it here too would show raw storage keys.
  const { verificationDocs: _verification, ...onboarding } = (dev.onboarding ?? {}) as Record<string, unknown>;
  const onboardingFields = flattenOnboarding(onboarding);
  const verification = dev.verification;
  const approved = dev.kybStatus === 'APPROVED';
  const decide = (
    <Card title={approved ? 'Verified' : dev.kybStatus === 'PENDING' ? 'Your decision' : 'Check'} className={dev.kybStatus === 'PENDING' ? 'ring-2 ring-[var(--s-red)]' : ''}>
      {dev.kybReviewedAt && <p className="-mt-1 mb-2 text-[13px] text-[var(--s-muted)]">Last decided {date(dev.kybReviewedAt)}</p>}
      {dev.reviewNotes && <p className="mb-3 rounded-xl bg-[var(--s-fill)] px-3 py-2 text-[13.5px] text-[var(--s-text)]">“{dev.reviewNotes}”</p>}
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="A note for them (needed when you reject)"
        className="w-full resize-none rounded-xl border bg-[var(--s-fill)] px-3 py-2 text-[14px]" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => review.mutate('APPROVED')} disabled={review.isPending || approved} className={`${btnRed} justify-center`}>Approve</button>
        <button type="button" disabled={review.isPending} className={`${btnInCard} justify-center !text-[var(--s-red-text)]`}
          onClick={() => { if (!notes.trim()) { setError('Add a note saying what they need to fix.'); return; } review.mutate('REJECTED'); }}>Reject</button>
      </div>
    </Card>
  );

  return (
    <div>
      <PageHead back={{ href: '/admin/developers', label: 'Developers' }}
        title={dev.companyName}
        sub={<span className="flex flex-wrap items-center gap-2">{approved && !dev.badgeRemovedAt ? <span className="flex items-center gap-1 font-semibold text-[var(--s-ink)]"><Verified size={16} /> Verified</span> : approved ? <span className="font-semibold text-[var(--s-red-text)]">Badge paused</span> : <KybMark status={dev.kybStatus} />}<span>·</span><span>Joined {date(dev.createdAt)}</span></span>}>
        {owner && <Link href={`/admin/users/${owner.id}`} className={btnQuiet}>Open account</Link>}
        {owner && <button type="button" onClick={() => { setError(''); setConfirming(true); }} className={`${btnQuiet} !text-[var(--s-red-text)]`}>Delete</button>}
      </PageHead>

      <Note note={toast ? { ok: true, text: toast } : error ? { ok: false, text: error } : null} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <section className={`${card} flex flex-wrap items-center gap-4`}>
            <Avatar name={dev.companyName} src={dev.logoUrl} size={72} square />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[19px] font-bold text-[var(--s-ink)]">{dev.companyName}{approved && <Verified size={18} />}</p>
              {dev.description && <p className="mt-1 line-clamp-3 text-[14px] leading-[21px] text-[var(--s-text)]">{dev.description}</p>}
            </div>
            <div className="grid w-full grid-cols-3 gap-2 sm:w-auto">
              {([['Developments', dev._count?.properties ?? 0], ['Rentals', dev._count?.rentListings ?? 0], ['Built', dev.completedProjects ?? 0]] as const).map(([l, n]) => (
                <div key={l} className="rounded-xl bg-[var(--s-fill)] px-3 py-2 text-center"><p className="text-[20px] font-bold text-[var(--s-ink)]">{n}</p><p className="text-[12px] text-[var(--s-muted)]">{l}</p></div>
              ))}
            </div>
          </section>

          <div className="lg:hidden">{decide}</div>

          <Card title="Company">
            <Facts items={[
              ['Trading name', dev.companyName],
              ['Website', dev.website ? <a href={dev.website} target="_blank" rel="noreferrer noopener" className="underline">{dev.website.replace(/^https?:\/\//, '')}</a> : '–'],
              ['Started', dev.establishedYear ?? '–'],
              ['Sent for checking', dev.onboardingSubmittedAt ? date(dev.onboardingSubmittedAt) : 'Not yet'],
            ]} />
          </Card>

          <Card title="What they told us">
            {onboardingFields.length === 0 ? <Empty>They haven’t finished setting up.</Empty> : (
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {onboardingFields.map((f) => (
                  <div key={f.label} className="min-w-0"><dt className="text-[12.5px] text-[var(--s-faint)]">{f.label}</dt><dd className="mt-0.5 break-words text-[14px] text-[var(--s-ink)]">{f.value}</dd></div>
                ))}
              </dl>
            )}
          </Card>

          <Card title="Listings">
            {!dev.properties?.length && !dev.rentListings?.length ? <Empty>Nothing listed yet.</Empty> : (
              <>
                {dev.properties?.map((p) => <Row key={p.id} href={`/admin/properties/${p.slug}`} lead={<Avatar name={p.name} square size={40} />} title={p.name} sub={p.city ?? 'For sale'} end={<Chip status={p.status} />} />)}
                {dev.rentListings?.map((r) => <Row key={r.id} href={`/rent/${r.slug}`} lead={<Avatar name={r.name} square size={40} />} title={r.name} sub="To rent" end={<Chip status={r.status} />} />)}
              </>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <div className="max-lg:hidden">{decide}</div>

          <Card title="Proof they are real" action={verification?.method && <Chip tone="info">{verification.method === 'links' ? 'Links' : verification.method === 'documents' ? 'Documents' : 'Older'}</Chip>}>
            {!verification?.method ? <Empty>Nothing sent yet.</Empty> : verification.method === 'links' ? (
              <>
                <p className="mb-3 text-[13.5px] text-[var(--s-muted)]">Open each one and check it is really {dev.companyName}.</p>
                {Object.entries(verification.links).map(([k, url]) => (
                  <Row key={k} lead={<span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--s-fill)]"><MaterialIcon name={k === 'website' ? 'language' : 'link'} size={20} /></span>}
                    title={LINK_LABELS[k] ?? humanise(k)} sub={url} end={<a href={url} target="_blank" rel="noreferrer noopener" className={btnInCard}>Open</a>} />
                ))}
              </>
            ) : (
              <>
                {verification.method === 'documents' && <p className="mb-3 text-[13px] text-[var(--s-muted)]">Kept private. Links last 10 minutes; reload for new ones.</p>}
                <ul className="space-y-3">
                  {verification.documents.map((d) => {
                    const label = DOC_LABELS[d.type] ?? humanise(d.type);
                    return (
                      <li key={d.type} className="rounded-xl bg-[var(--s-fill)] p-3">
                        <div className="flex items-center gap-3">
                          <MaterialIcon name={isImage(d.name) ? 'image' : 'description'} size={20} className="text-[var(--s-muted)]" />
                          <div className="min-w-0 flex-1"><p className="text-[14px] font-semibold text-[var(--s-ink)]">{label}</p><p className="truncate text-[12px] text-[var(--s-muted)]" title={d.name}>{d.name}</p></div>
                          {d.url ? <a href={d.url} target="_blank" rel="noreferrer noopener" className={btnQuiet}>Open</a> : <span className="text-[12px] text-[var(--s-faint)]">{verification.method === 'legacy' ? 'Name only' : 'Not available'}</span>}
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL */}
                        {d.url && isImage(d.name) && <img src={d.url} alt={label} className="mt-3 max-h-72 w-full rounded-lg bg-[var(--s-card)] object-contain" />}
                        {d.url && isPdf(d.name) && <object data={d.url} type="application/pdf" className="mt-3 h-72 w-full rounded-lg bg-[var(--s-card)]" aria-label={label}><p className="p-3 text-[12px]">No preview. Use Open.</p></object>}
                      </li>
                    );
                  })}
                </ul>
                {verification.method === 'legacy' && <p className="mt-3 text-[12.5px] text-[var(--s-muted)]">They sent this before uploads worked, so only file names were kept. Ask them to send it again.</p>}
              </>
            )}
          </Card>

          <DeveloperBadgeCard developer={dev} />
          {owner?.id && <FreeAccountCard userId={owner.id} />}
          <Card title="Account owner">
            {owner ? (
              <>
                <Row href={`/admin/users/${owner.id}`} lead={<Avatar name={fullName(owner)} src={owner.avatarUrl} size={40} />} title={fullName(owner)} sub={owner.email} />
                <Facts items={[
                  ['Email', owner.emailVerified ? 'Confirmed' : 'Not confirmed'],
                  ['Phone', owner.phone || '–'],
                  ['Account', owner.isActive ? 'Active' : `Suspended${owner.suspendedReason ? `: ${owner.suspendedReason}` : ''}`],
                  ['Last signed in', date(owner.lastLoginAt)],
                ]} />
              </>
            ) : <Empty>No account linked.</Empty>}
          </Card>
        </div>
      </div>

      <ConfirmDelete
        open={confirming}
        name={dev.companyName}
        description={
          `This permanently deletes the account for ${owner?.email ?? 'this developer'}. `
          + 'Accounts with listings cannot be deleted — reassign or remove those first, '
          + 'or suspend the account instead.'
        }
        busy={remove.isPending}
        error={remove.isError ? (remove.error as Error).message : undefined}
        onCancel={() => setConfirming(false)}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}
