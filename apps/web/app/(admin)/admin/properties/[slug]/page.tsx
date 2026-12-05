'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ExternalLink, Star, X } from 'lucide-react';
import { adminPropertiesApi } from '../../../../../lib/api/admin';
import { ApiError } from '../../../../../lib/api/client';
import { ConfirmDelete } from '../../../../../components/admin/ConfirmDelete';
import { Avatar, Card, Chip, Empty, Facts, Loading, PageHead, Row, Stat, ago, btnInCard, btnQuiet, btnRed, day, fullName, money, words } from '../../../../../components/admin/ui';
import { cn } from '../../../../../lib/utils';

const STATUSES = ['ACTIVE', 'OFF_PLAN', 'SOLD_OUT', 'ARCHIVED'];

export default function AdminPropertyPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const qc = useQueryClient();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [why, setWhy] = useState('');
  const [deleting, setDeleting] = useState(false);

  const { data: p, isLoading, error } = useQuery({ queryKey: ['admin-property', slug], queryFn: () => adminPropertiesApi.get(slug) });
  const done = (text: string) => { setNote({ ok: true, text }); void qc.invalidateQueries({ queryKey: ['admin-property', slug] }); void qc.invalidateQueries({ queryKey: ['admin-properties'] }); void qc.invalidateQueries({ queryKey: ['admin-overview'] }); };
  const failed = (e: unknown) => setNote({ ok: false, text: e instanceof ApiError ? e.message : 'That didn’t work. Try again.' });

  const review = useMutation({ mutationFn: (d: 'APPROVE' | 'REJECT') => adminPropertiesApi.review(slug, d, d === 'REJECT' ? why.trim() || undefined : undefined), onSuccess: (_, d) => { setRejecting(false); setWhy(''); done(d === 'APPROVE' ? 'Approved.' : 'Sent back to the owner.'); }, onError: failed });
  const feature = useMutation({ mutationFn: (on: boolean) => adminPropertiesApi.feature(slug, on), onSuccess: (_, on) => done(on ? 'Now featured.' : 'No longer featured.'), onError: failed });
  const status = useMutation({ mutationFn: (s: string) => adminPropertiesApi.setStatus(slug, s), onSuccess: (r) => done(`Now ${words(r.status).toLowerCase()}.`), onError: failed });
  const remove = useMutation({ mutationFn: () => adminPropertiesApi.remove(slug), onSuccess: () => { void qc.invalidateQueries({ queryKey: ['admin-properties'] }); router.push('/admin/properties'); } });

  if (isLoading) return <Loading />;
  if (!p) return <div><PageHead title="Not found" back={{ href: '/admin/properties', label: 'Properties' }} /><Empty>{error instanceof ApiError ? error.message : 'This property could not be loaded.'}</Empty></div>;

  const c = p._count;
  const draft = p.status === 'DRAFT';
  const owner = p.listedByAgent
    ? { name: p.listedByAgent.displayName, sub: p.listedByAgent.kind === 'COMPANY' ? 'Agency listing' : 'Agent listing', image: p.listedByAgent.logoUrl ?? p.listedByAgent.photoUrl, href: `/admin/agents/${p.listedByAgent.id}`, kyb: p.listedByAgent.kybStatus, user: `/admin/users/${p.listedByAgent.userId}` }
    : p.developer
      ? { name: p.developer.companyName, sub: 'Developer', image: p.developer.logoUrl, href: `/admin/developers/${p.developer.id}`, kyb: p.developer.kybStatus, user: p.developer.user ? `/admin/users/${p.developer.user.id}` : undefined }
      : null;
  const inUnits = Object.values(p.units).reduce((a, b) => a + b, 0);
  const counted = p.unitTypes.reduce((n, t) => ({ a: n.a + t.availableCount, r: n.r + t.reservedCount, s: n.s + t.soldCount }), { a: 0, r: 0, s: 0 });
  const homes = inUnits ? { a: p.units.AVAILABLE ?? 0, r: p.units.RESERVED ?? 0, s: p.units.SOLD ?? 0 } : counted;
  const has: [string, boolean, string?][] = [
    ['Photos and videos', c.media > 0, `${c.media}`], ['Film tour', p.hasCinematicTour, `${c.cinematicScenes} scenes`], ['3D tour', p.has3DTour, `${c.tourSections3D} parts`],
    ['VR tour', p.hasVRTour, `${c.tourScenesVR} scenes`], ['3D model', c.digitalTwins > 0], ['Floor plans', c.floorPlans > 0, `${c.floorPlans}`],
    ['Building updates', c.constructionUpdates > 0, `${c.constructionUpdates}`], ['Documents', c.documents > 0, `${c.documents}`], ['Map pin', p.latitude != null],
  ];

  return (
    <div>
      <PageHead title={p.name} back={{ href: '/admin/properties', label: 'Properties' }}
        sub={<span className="flex flex-wrap items-center gap-2"><Chip status={p.status} />{p.isFeatured && <Chip tone="warn">Featured</Chip>}<span>{[p.neighborhood, p.city].filter(Boolean).join(', ')}</span>·<span>Added {day(p.createdAt)}</span></span>}>
        <a href={`/${p.slug}`} target="_blank" rel="noreferrer" className={btnQuiet}>See it <ExternalLink size={14} /></a>
        <Link href={`/admin/properties/${p.slug}/media`} className={btnQuiet}>Media and tours</Link>
        {p.managed && <Link href={`/admin/listings/${p.managed.id}`} className={btnQuiet}>Edit listing</Link>}
      </PageHead>

      {note && <p role="status" className={`mb-4 rounded-xl px-4 py-3 text-[14px] font-semibold ${note.ok ? 'bg-[#dff5e1] text-[#11632b]' : 'bg-[#ffe1e6] text-[#b3123a]'}`}>{note.text}</p>}

      {draft && (
        <div className="mb-4 rounded-2xl bg-[#fff1c2] p-4">
          <p className="text-[16px] font-bold text-black">Waiting for approval</p>
          <p className="mt-0.5 text-[14px] text-[#5c4300]">{p.reviewNotes ? `Last note: ${p.reviewNotes}` : 'Check the photos, the details and who is listing it, then decide.'}</p>
          {rejecting ? (
            <form onSubmit={(e) => { e.preventDefault(); review.mutate('REJECT'); }} className="mt-3 flex flex-wrap gap-2">
              <input value={why} onChange={(e) => setWhy(e.target.value)} autoFocus placeholder="What should they fix? They will see this." className="h-10 min-w-0 flex-1 rounded-lg bg-white px-3 text-[15px] text-black outline-none" />
              <button type="submit" className={btnRed} disabled={review.isPending}>Send back</button>
              <button type="button" className={cn(btnInCard, 'bg-white')} onClick={() => setRejecting(false)}>Cancel</button>
            </form>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={btnRed} disabled={review.isPending} onClick={() => review.mutate('APPROVE')}><Check size={16} /> Approve</button>
              <button type="button" className={cn(btnInCard, 'bg-white text-black')} onClick={() => setRejecting(true)}><X size={16} /> Send back</button>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <section className="overflow-hidden rounded-2xl bg-[var(--s-card)]">
            <div className="relative aspect-[4/3] bg-[var(--s-fill)]">
              {p.heroImageUrl && <Image src={p.heroImageUrl} alt="" fill sizes="480px" className="object-cover" />}
            </div>
            <div className="p-4 sm:p-5">
              {p.tagline && <p className="mb-3 text-[14.5px] text-[var(--s-text)]">{p.tagline}</p>}
              <Facts items={[
                ['Type', words(p.category)],
                ['Price', p.priceFrom ? `${money(p.priceFrom, p.currency)}${p.priceTo && p.priceTo !== p.priceFrom ? ` to ${money(p.priceTo, p.currency)}` : ''}` : 'On request'],
                ['Ready', p.completionDate ? day(p.completionDate) : '–'],
                ['Address', p.addressLine || [p.neighborhood, p.city, p.county].filter(Boolean).join(', ')],
                ['Web address', p.customDomain ?? (p.subdomain ? `${p.subdomain}.e-resi.com` : `e-resi.com/${p.slug}`)],
                ['Design', p.templateKey ? words(p.templateKey) : 'Default'],
                ['Listing fee', p.listingPlan ? `${words(p.listingPlan)}${p.listingPaidThrough ? `, paid to ${day(p.listingPaidThrough)}` : ''}` : '–'],
                ['Last changed', ago(p.updatedAt)],
              ]} />
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={btnInCard} disabled={feature.isPending} onClick={() => feature.mutate(!p.isFeatured)}>
                  <Star size={15} className={p.isFeatured ? 'fill-current' : ''} /> {p.isFeatured ? 'Stop featuring' : 'Feature it'}
                </button>
                {!draft && (
                  <select aria-label="Status" value={STATUSES.includes(p.status) ? p.status : ''} disabled={status.isPending} onChange={(e) => e.target.value && status.mutate(e.target.value)} className="h-9 cursor-pointer rounded-lg border bg-[var(--s-fill)] px-3 text-[14px] font-semibold">
                    {!STATUSES.includes(p.status) && <option value="">{words(p.status)}</option>}
                    {STATUSES.map((s) => <option key={s} value={s}>{words(s)}</option>)}
                  </select>
                )}
                <button type="button" className={`${btnInCard} !text-[var(--s-red-text)]`} onClick={() => setDeleting(true)}>Delete</button>
              </div>
            </div>
          </section>

          <Card title="Who’s behind it">
            {owner ? <Row href={owner.href} lead={<Avatar name={owner.name} src={owner.image} size={44} />} title={owner.name} sub={owner.sub} end={<Chip status={owner.kyb} />} /> : <Empty>No owner yet.</Empty>}
            {p.developer?.user && <Row href={`/admin/users/${p.developer.user.id}`} title={fullName(p.developer.user)} sub={p.developer.user.phone ? `${p.developer.user.email} · ${p.developer.user.phone}` : p.developer.user.email} end="Account" />}
            {owner?.user && p.listedByAgent && <Row href={owner.user} title="Their account" sub="Open the person" />}
            {p.listedByAgent && (
              <p className="mt-2 rounded-xl bg-[var(--s-fill)] px-3 py-2.5 text-[13.5px] text-[var(--s-text)]">
                Developer named: <b>{p.developerName || '–'}</b>. {p.marketingAuthorityConfirmed ? 'They confirmed they may sell it.' : 'They have not confirmed they may sell it.'}
                {p.mandateDocUrl && <> <a href={p.mandateDocUrl} target="_blank" rel="noreferrer" className="font-semibold underline">See the letter</a></>}
              </p>
            )}
            {p.managed && (
              <Row href={`/admin/listings/${p.managed.id}`} title={`Run by e-resi for ${p.managed.ownerName}`} sub={[p.managed.email, p.managed.phone].filter(Boolean).join(' · ') || 'No contact saved'} end={<Chip status={p.managed.status} />} />
            )}
          </Card>

          <Card title="What it has">
            <ul className="space-y-2">
              {has.map(([label, yes, n]) => (
                <li key={label} className="flex items-center gap-2.5 text-[14px]">
                  <span className={cn('flex h-5 w-5 items-center justify-center rounded-full', yes ? 'bg-[#11632b] text-white' : 'bg-[var(--s-fill)] text-[var(--s-faint)]')}>{yes ? <Check size={13} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}</span>
                  <span className={yes ? 'text-[var(--s-ink)]' : 'text-[var(--s-faint)]'}>{label}</span>
                  {yes && n && <span className="ml-auto text-[13px] text-[var(--s-faint)]">{n}</span>}
                </li>
              ))}
            </ul>
          </Card>

        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Visits, 30 days" value={p.traffic.visits30.toLocaleString()} note={`${p.traffic.visitors30} people`} />
            <Stat label="Enquiries" value={c.inquiries} />
            <Stat label="Viewings" value={c.bookings} />
            <Stat label="Saved by" value={c.savedBy} />
          </div>

          <Card title="Homes">
            <div className="mb-4 grid grid-cols-3 gap-2 text-center">
              {([['Free', homes.a, '#dff5e1'], ['Reserved', homes.r, '#fff1c2'], ['Sold', homes.s, 'var(--s-fill)']] as const).map(([l, n, bg]) => (
                <div key={l} className="rounded-xl py-3" style={{ background: bg }}><p className="text-[22px] font-bold leading-7 text-black">{n}</p><p className="text-[13px] font-medium text-black/70">{l}</p></div>
              ))}
            </div>
            {p.unitTypes.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-[14px]">
                  <thead className="text-[12.5px] text-[var(--s-faint)]"><tr><th className="py-2 font-semibold">Type</th><th className="font-semibold">Size</th><th className="font-semibold">Price</th><th className="text-right font-semibold">Free / reserved / sold</th></tr></thead>
                  <tbody className="divide-y divide-[var(--s-hair)]">
                    {p.unitTypes.map((t) => (
                      <tr key={t.id}>
                        <td className="py-2.5 font-semibold text-[var(--s-ink)]">{t.name}</td>
                        <td className="text-[var(--s-muted)]">{t.sqm ? `${t.sqm} m²` : '–'}</td>
                        <td className="text-[var(--s-muted)]">{t.priceFrom ? money(t.priceFrom, p.currency) : '–'}</td>
                        <td className="text-right tabular-nums text-[var(--s-text)]">{t.availableCount} / {t.reservedCount} / {t.soldCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <Empty>{c.units ? `${c.units} homes, not grouped into types.` : 'No homes added yet.'}</Empty>}
          </Card>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card title="Enquiries" href="/admin/rentals?tab=inquiries">
              {p.recent.inquiries.length ? p.recent.inquiries.map((i) => <Row key={i.id} href={i.userId ? `/admin/users/${i.userId}` : undefined} lead={<Avatar name={i.name} size={34} />} title={i.name} sub={i.message} end={<><Chip status={i.status} /><span>{ago(i.createdAt)}</span></>} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Viewings" href="/admin/rentals?tab=bookings">
              {p.recent.bookings.length ? p.recent.bookings.map((b) => <Row key={b.id} href={b.userId ? `/admin/users/${b.userId}` : undefined} lead={<Avatar name={b.name} size={34} />} title={b.name} sub={`${day(b.date)} at ${b.time} · ${words(b.type)}`} end={<Chip status={b.status} />} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Reservations">
              {p.recent.reservations.length ? p.recent.reservations.map((r) => <Row key={r.id} href={`/admin/users/${r.user.id}`} lead={<Avatar name={fullName(r.user)} size={34} />} title={fullName(r.user)} sub={`${r.unit.name} · ${day(r.createdAt)}`} end={<Chip status={r.stage} />} />) : <Empty>None yet.</Empty>}
            </Card>
            <Card title="Invoices">
              {p.recent.invoices.length ? p.recent.invoices.map((i) => <Row key={i.id} href={`/admin/billing/invoices?q=${encodeURIComponent(i.number)}`} title={`${i.number} · ${money(i.total, i.currency)}`} sub={`${words(i.kind)} · ${day(i.createdAt)}`} end={<Chip status={i.status} />} />) : <Empty>None yet.</Empty>}
            </Card>
          </div>
          <Card title="History" href="/admin/audit">
            {p.recent.audit.length ? (
              <ol className="space-y-3">
                {p.recent.audit.map((x) => (
                  <li key={x.id} className="flex gap-3"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--s-ink)]" />
                    <span className="min-w-0"><span className="block text-[14px] text-[var(--s-ink)] [overflow-wrap:anywhere]">{x.summary || words(x.action.replace(/\./g, '_'))}</span><span className="block text-[12.5px] text-[var(--s-faint)]">{fullName(x.actor) || 'System'} · {ago(x.createdAt)}</span></span>
                  </li>
                ))}
              </ol>
            ) : <Empty>No changes recorded.</Empty>}
          </Card>
        </div>
      </div>

      <ConfirmDelete
        open={deleting}
        name={p.name}
        description={draft
          ? 'This deletes the draft with its media, homes, floor plans and tours, and anything recorded against it.'
          : 'This deletes the listing with its media, homes, floor plans and tours. Live listings with viewings, rentals or enquiries can’t be deleted: archive them instead.'}
        busy={remove.isPending}
        error={remove.isError ? (remove.error as Error).message : undefined}
        onCancel={() => setDeleting(false)}
        onConfirm={() => remove.mutate()}
      />
    </div>
  );
}
