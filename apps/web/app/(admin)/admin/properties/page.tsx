'use client';

import { useState } from 'react';
import Link from 'next/link';
import { StudioPills } from '../../../../components/studio/studio';
import { Chip, Empty, Loading, MoreMenu, Note, PageHead, SearchBox, Verified, btnInCard, btnRed, card } from '../../../../components/admin/ui';
import { useFromUrl } from '../../../../components/admin/ui';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ConfirmDelete } from '../../../../components/admin/ConfirmDelete';
import { billingApi } from '../../../../lib/api/billing';
import { MaterialIcon } from '../../../../components/dashboard/MaterialIcon';
import { adminPropertiesApi, type AdminProperty } from '../../../../lib/api/admin';
import { propertiesApi } from '../../../../lib/api/properties';
import { cleanDomain, isApexDomain } from '../../../../components/dashboard/CustomDomainCard';
import { ApiError } from '../../../../lib/api/client';
import { cn } from '../../../../lib/utils';


const FILTERS = [
  { key: '', label: 'All' },
  { key: 'DRAFT', label: 'To approve' },
  { key: 'ACTIVE', label: 'Live' },
  { key: 'OFF_PLAN', label: 'Off plan' },
  { key: 'ARCHIVED', label: 'Archived' },
];

export default function AdminProperties() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  useFromUrl('status', setStatus);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  /** The property awaiting delete confirmation, if any. */
  const [deleting, setDeleting] = useState<AdminProperty | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-properties', status, q],
    queryFn: () => adminPropertiesApi.list({ status, q, limit: 50 }),
  });

  const flash = (m: string) => {
    setToast(m);
    setError('');
    setTimeout(() => setToast(''), 3000);
  };
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-properties'] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
  };
  const onError = (e: unknown) => setError(e instanceof ApiError ? e.message : 'Action failed');

  const review = useMutation({
    mutationFn: ({ slug, decision, notes }: { slug: string; decision: 'APPROVE' | 'REJECT'; notes?: string }) =>
      adminPropertiesApi.review(slug, decision, notes),
    onSuccess: (p) => {
      refresh();
      flash(`${p.name} ${p.status === 'ACTIVE' ? 'approved and live' : p.status === 'PENDING_PAYMENT' ? 'approved — invoiced, goes live once paid' : 'returned to draft'}`);
    },
    onError,
  });

  const feature = useMutation({
    mutationFn: ({ slug, on }: { slug: string; on: boolean }) => adminPropertiesApi.feature(slug, on),
    onSuccess: (p) => {
      refresh();
      flash(`${p.name} ${p.isFeatured ? 'featured' : 'unfeatured'}`);
    },
    onError,
  });

  const plan = useMutation({
    mutationFn: ({ slug, override }: { slug: string; override: 'MONTHLY' | 'ONE_TIME' | null }) =>
      billingApi.setListingPlanOverride(slug, override),
    onSuccess: (r) => {
      refresh();
      flash(r.scheduled ? 'Listing plan changed — the owner has been given notice' : 'Listing plan saved');
    },
    onError,
  });

  const remove = useMutation({
    mutationFn: (slug: string) => adminPropertiesApi.remove(slug),
    onSuccess: (r) => {
      refresh();
      setDeleting(null);
      flash(r.message);
    },
    onError,
  });

  const domain = useMutation({
    mutationFn: ({ slug, customDomain, whiteLabel }: { slug: string; customDomain: string; whiteLabel: boolean }) =>
      propertiesApi.updateBranding(slug, { customDomain, whiteLabel }),
    onSuccess: (p, v) => {
      refresh();
      flash(v.customDomain ? `${p.name} will answer on ${v.customDomain}` : `Custom domain removed from ${p.name}`);
    },
    onError,
  });

  const properties = data?.data ?? [];

  return (
    <div>
      <PageHead title="Properties" sub={`${data?.meta.total ?? 0} developments from every developer and agent.`} />
      <Note note={toast ? { ok: true, text: toast } : error ? { ok: false, text: error } : null} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StudioPills onGround label="Show" value={status} onChange={setStatus} options={FILTERS} />
        <SearchBox value={q} onChange={setQ} placeholder="Search by name or place" className="ml-auto max-sm:w-full" />
      </div>

      {isLoading ? (
        <Loading />
      ) : properties.length === 0 ? (
        <div className={card}><Empty>No developments match.</Empty></div>
      ) : (
        <div className="space-y-2.5">
          {properties.map((p) => (
            <PropertyRow
              key={p.id}
              property={p}
              busy={review.isPending || feature.isPending}
              onReview={(decision, notes) => review.mutate({ slug: p.slug, decision, notes })}
              onFeature={(on) => feature.mutate({ slug: p.slug, on })}
              onPlan={(override) => plan.mutate({ slug: p.slug, override })}
              onDelete={() => { setError(''); setDeleting(p); }}
              onDomain={(customDomain, whiteLabel) => domain.mutate({ slug: p.slug, customDomain, whiteLabel })}
              domainBusy={domain.isPending}
            />
          ))}
        </div>
      )}

      <ConfirmDelete
        open={deleting !== null}
        name={deleting?.name ?? ''}
        description={
          deleting?.status === 'DRAFT'
            ? 'This permanently deletes the draft along with its media, units, floor '
              + 'plans and tours. Anything recorded against it — test bookings or '
              + 'enquiries — goes with it, since the listing was never visible to buyers.'
            : 'This permanently deletes the listing along with its media, units, floor '
              + 'plans and tours. Published listings with bookings, rentals or enquiries '
              + 'cannot be deleted — archive those instead.'
        }
        busy={remove.isPending}
        error={remove.isError ? (remove.error as Error).message : undefined}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.slug)}
      />
    </div>
  );
}

function PropertyRow({
  property,
  busy,
  onReview,
  onFeature,
  onPlan,
  onDelete,
  onDomain,
  domainBusy,
}: {
  property: AdminProperty;
  busy: boolean;
  onReview: (decision: 'APPROVE' | 'REJECT', notes?: string) => void;
  onFeature: (on: boolean) => void;
  onPlan: (override: 'MONTHLY' | 'ONE_TIME' | null) => void;
  onDelete: () => void;
  onDomain: (customDomain: string, whiteLabel: boolean) => void;
  domainBusy: boolean;
}) {
  const isDraft = property.status === 'DRAFT';
  const [domainOpen, setDomainOpen] = useState(false);

  const owner = property.listedByAgent?.displayName ?? property.developer?.companyName ?? property.developerName ?? 'No owner';
  const ownerOk = property.listedByAgent ? property.listedByAgent.kybStatus === 'APPROVED' : !!property.developer;
  return (
    <div className={cn(card, '!p-3 sm:!p-3.5', isDraft && 'ring-2 ring-[#f2a600]')}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Link href={`/admin/properties/${property.slug}`} className="flex min-w-0 flex-1 items-center gap-4">
          <span className="relative h-[72px] w-[96px] shrink-0 overflow-hidden rounded-xl bg-[var(--s-fill)]">
            {property.heroImageUrl ? <Image src={property.heroImageUrl} alt="" fill className="object-cover" sizes="96px" /> : <MaterialIcon name="domain" size={22} className="absolute inset-0 m-auto text-[var(--s-faint)]" />}
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-[16px] font-bold text-[var(--s-ink)]"><span className="truncate">{property.name}</span>{property.isFeatured && <MaterialIcon name="star" size={16} fill className="text-[#f2a600]" />}</span>
            <span className="mt-0.5 flex items-center gap-1 truncate text-[13.5px] text-[var(--s-muted)]">
              {property.listedByAgent && <span className="font-semibold">Agent:</span>}<span className="truncate">{owner}</span>{ownerOk && property.listedByAgent && <Verified size={14} />}
              {property.city && <span className="truncate"> · {[property.neighborhood?.replace(/ ward$/i, ''), property.city].filter(Boolean).join(', ')}</span>}
            </span>
            <span className="mt-1 flex flex-wrap gap-x-3 text-[12.5px] text-[var(--s-faint)]">
              <span>{property._count?.units ?? 0} homes</span><span>{property._count?.media ?? 0} photos</span><span>{property._count?.inquiries ?? 0} enquiries</span>
              {property.latitude == null && <span className="font-semibold text-[var(--s-red-text)]">No map pin</span>}
              {property.listedByAgent && !property.marketingAuthorityConfirmed && <span className="font-semibold text-[var(--s-red-text)]">Permission not confirmed</span>}
            </span>
          </span>
        </Link>

        <div className="flex items-center gap-2 max-sm:w-full">
          {isDraft ? <Chip tone="warn">To approve</Chip> : <Chip status={property.status} />}
          <span className="flex-1 sm:hidden" />
          {isDraft && (
            <>
              <button type="button" onClick={() => onReview('APPROVE')} disabled={busy} className={btnRed}>Approve</button>
              <button type="button" disabled={busy} className={btnInCard}
                onClick={() => { const notes = window.prompt('What should they fix? They will see this.'); if (notes !== null) onReview('REJECT', notes || undefined); }}>Send back</button>
            </>
          )}
          <MoreMenu items={[
            { label: 'Open', icon: 'open_in_new', href: `/admin/properties/${property.slug}` },
            { label: 'Photos and tours', icon: 'photo_library', href: `/admin/properties/${property.slug}/media` },
            !isDraft && { label: property.isFeatured ? 'Stop featuring' : 'Feature it', icon: 'star', onClick: () => onFeature(!property.isFeatured) },
            { label: property.customDomain ? 'Web address' : 'Add a web address', icon: 'language', onClick: () => setDomainOpen((o) => !o) },
            { label: 'Fee: follow default', icon: property.listingPlanOverride ? 'radio_button_unchecked' : 'radio_button_checked', onClick: () => onPlan(null) },
            { label: 'Fee: always monthly', icon: property.listingPlanOverride === 'MONTHLY' ? 'radio_button_checked' : 'radio_button_unchecked', onClick: () => onPlan('MONTHLY') },
            { label: 'Fee: always one-time', icon: property.listingPlanOverride === 'ONE_TIME' ? 'radio_button_checked' : 'radio_button_unchecked', onClick: () => onPlan('ONE_TIME') },
            { label: 'Delete', icon: 'delete', danger: true, onClick: onDelete },
          ]} />
        </div>
      </div>
      {property.reviewNotes && <p className="mt-2 rounded-lg bg-[var(--s-fill)] px-3 py-2 text-[13px] text-[var(--s-text)]">Note: {property.reviewNotes}</p>}
      {domainOpen && (
        <DomainPanel
          property={property}
          busy={domainBusy}
          onSave={(d, w) => onDomain(d, w)}
        />
      )}
    </div>
  );
}

function DomainPanel({
  property,
  busy,
  onSave,
}: {
  property: AdminProperty;
  busy: boolean;
  onSave: (customDomain: string, whiteLabel: boolean) => void;
}) {
  const [value, setValue] = useState(property.customDomain ?? '');
  const [whiteLabel, setWhiteLabel] = useState(!!property.whiteLabel);
  const domain = cleanDomain(value);
  // A subdomain (tours.dev.co.ke) can be CNAMEd; a whole domain
  // (herisresidence.co.ke) needs its nameservers moved to Cloudflare.
  const isApex = isApexDomain(domain);
  const status = useQuery({
    queryKey: ['domain-status', property.slug, property.customDomain],
    queryFn: () => propertiesApi.domainStatus(property.slug),
  });
  const auto = status.data?.automated && domain === property.customDomain;
  const live = property.status !== 'DRAFT' && property.status !== 'ARCHIVED';

  return (
    <div className="mt-4 rounded-2xl border border-[#e8eaed] bg-[#f8f9fa] p-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[240px] flex-1">
          <span className="text-[12px] font-medium text-[#5f6368]">Custom domain</span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="herisresidence.co.ke"
            className="mt-1 h-10 w-full rounded-xl border border-[#dadce0] bg-white px-3 text-[14px] outline-none focus:border-[#1a73e8]"
          />
        </label>
        <label className="flex h-10 items-center gap-2 text-[13px] text-[#3c4043]">
          <input type="checkbox" checked={whiteLabel} onChange={(e) => setWhiteLabel(e.target.checked)} />
          Hide e-resi branding
        </label>
        <button
          onClick={() => onSave(domain, whiteLabel)}
          disabled={busy}
          className="h-10 rounded-full bg-[#1a73e8] px-5 text-[13px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
        {property.customDomain && (
          <button
            onClick={() => { setValue(''); onSave('', whiteLabel); }}
            disabled={busy}
            className="h-10 rounded-full border border-[#dadce0] px-4 text-[13px] font-medium text-[#c5221f] hover:bg-[#fce8e6] disabled:opacity-50 cursor-pointer"
          >
            Remove
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-[13px] text-[#5f6368]">
        <span>
          e-resi address:{' '}
          {status.data?.subdomainHost ?? `${property.slug}.e-resi.com`} ·{' '}
          {status.data?.subdomainActive ? 'active' : status.data?.subdomainInvoice ? 'awaiting payment' : 'not active'}
        </span>
        {status.data && !status.data.subdomainActive && (
          <button
            onClick={async () => {
              await propertiesApi.activateSubdomain(property.slug);
              await status.refetch();
            }}
            className="rounded-full border border-[#dadce0] px-3 py-1 text-[12px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] cursor-pointer"
          >
            Activate free
          </button>
        )}
      </div>

      {auto && status.data && (
        <div className="mt-4 space-y-1.5 text-[13px] leading-relaxed text-[#5f6368]">
          <p>
            <span className="font-medium text-[#202124]">Connected automatically</span> ·{' '}
            {status.data.live ? 'live' : (status.data.state ?? 'pending').toLowerCase()}
            {status.data.method === 'nameservers' && ' · nameserver switch'}
            {status.data.method === 'cname' && ' · CNAME'}
          </p>
          {!status.data.live && status.data.nameservers?.length ? (
            <p>Developer must set nameservers: <code>{status.data.nameservers.join(', ')}</code></p>
          ) : null}
          {status.data.method === 'cname' && !status.data.live && (
            <p>Developer must add <code>CNAME {domain} → {status.data.cnameTarget}</code></p>
          )}
          {status.data.error && <p className="text-[#c5221f]">{status.data.error}</p>}
        </div>
      )}

      {domain && !auto && (
        <div className="mt-4 space-y-2 text-[13px] leading-relaxed text-[#5f6368]">
          <p className="font-medium text-[#202124]">To put it live</p>
          {isApex ? (
            <ol className="list-decimal space-y-1 pl-5">
              <li>In Cloudflare, add <b>{domain}</b> as a site in the e-resi account (Free plan).</li>
              <li>Have the domain&apos;s registrar point its nameservers to the two Cloudflare gives you.</li>
              <li>
                In that site&apos;s DNS, add proxied (orange cloud) records: <code>A {domain} → 167.99.81.98</code> and{' '}
                <code>CNAME www → {domain}</code>. Set SSL/TLS to <b>Full</b>.
              </li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-1 pl-5">
              <li>In Cloudflare (e-resi.com → Custom Hostnames), add <b>{domain}</b>.</li>
              <li>The developer adds <code>CNAME {domain} → domains.e-resi.com</code> at their DNS provider.</li>
            </ol>
          )}
          <p>
            Once DNS is active, <b>https://{domain}</b> shows this development, with tours at /tour and units at /units.
            {!live && ' It goes live only once the development is approved.'}
          </p>
        </div>
      )}
    </div>
  );
}
