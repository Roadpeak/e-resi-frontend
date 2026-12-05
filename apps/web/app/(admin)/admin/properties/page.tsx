'use client';

import { useState } from 'react';
import Link from 'next/link';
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

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-[#e6f4ea] text-[#188038]',
  DRAFT: 'bg-[#fef7e0] text-[#b06000]',
  OFF_PLAN: 'bg-[#e8f0fe] text-[#1967d2]',
  SOLD_OUT: 'bg-[#f1f3f4] text-[#5f6368]',
  ARCHIVED: 'bg-[#f1f3f4] text-[#5f6368]',
  PENDING_PAYMENT: 'bg-[#fef7e0] text-[#b06000]',
  PAUSED: 'bg-[#fce8e6] text-[#c5221f]',
};

const FILTERS = [
  { key: '', label: 'All' },
  { key: 'DRAFT', label: 'Awaiting review' },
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
    <div className="space-y-6">
      <div>
        <h1 className="text-[26px] font-normal text-[#202124]">Properties</h1>
        <p className="text-[14px] text-[#5f6368]">
          {data?.meta.total ?? 0} listings across all developers.
        </p>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl bg-[#e6f4ea] px-4 py-3 text-[14px] text-[#188038]">
          <MaterialIcon name="check_circle" size={18} fill /> {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">{error}</div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setStatus(f.key)}
              className={cn(
                'rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
                status === f.key
                  ? 'bg-[#202124] text-white'
                  : 'border border-[#dadce0] bg-white text-[#5f6368] hover:bg-[#f1f3f4]',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative ml-auto min-w-[220px]">
          <MaterialIcon
            name="search"
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#80868b]"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name or city…"
            className="h-10 w-full rounded-full border border-[#dadce0] bg-white pl-10 pr-4 text-[15px] outline-none focus:border-[#1a73e8]"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <MaterialIcon name="progress_activity" size={26} className="animate-spin text-[#80868b]" />
        </div>
      ) : properties.length === 0 ? (
        <div className="rounded-3xl border border-[#dadce0] bg-white px-6 py-16 text-center">
          <MaterialIcon name="domain" size={28} className="text-[#80868b]" />
          <p className="mt-2 text-[15px] text-[#5f6368]">No properties match.</p>
        </div>
      ) : (
        <div className="space-y-3">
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

  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-2xl bg-[#f1f3f4]">
          {property.heroImageUrl ? (
            <Image src={property.heroImageUrl} alt="" fill className="object-cover" sizes="96px" />
          ) : (
            <div className="flex h-full items-center justify-center text-[#80868b]">
              <MaterialIcon name="domain" size={20} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-[16px] font-medium text-[#202124]">
            <Link href={`/admin/properties/${property.slug}`} className="hover:underline">{property.name}</Link>
            {property.isFeatured && (
              <MaterialIcon name="star" size={15} className="text-[#f9ab00]" fill />
            )}
          </p>
          <p className="text-[13px] text-[#5f6368]">
            {property.listedByAgent ? (
              <>
                <span className="mr-1.5 rounded-full bg-[#fef7e0] px-2 py-0.5 text-[11.5px] font-medium text-[#b06000]">Agent listing</span>
                {property.listedByAgent.displayName}
                {property.listedByAgent.kybStatus !== 'APPROVED' && <span className="text-[#c5221f]"> (agent not verified)</span>}
                {' · developer: '}{property.developerName || '—'}
              </>
            ) : (property.developer?.companyName ?? 'Unknown developer')}
            {property.city && ` · ${[property.neighborhood, property.city].filter(Boolean).join(', ')}`}
          </p>
          {property.listedByAgent && (
            <p className="mt-0.5 text-[12px] text-[#5f6368]">
              {property.marketingAuthorityConfirmed ? 'Agent confirmed authority to market' : 'Authority not confirmed'}
              {property.mandateDocUrl && <> · <a href={property.mandateDocUrl} target="_blank" rel="noreferrer" className="font-medium text-[#1a73e8] hover:underline">View mandate letter</a></>}
            </p>
          )}
          <p className="mt-0.5 text-[12px] text-[#80868b]">
            {property._count?.units ?? 0} units · {property._count?.media ?? 0} media ·{' '}
            {property._count?.inquiries ?? 0} inquiries
            {property.latitude == null && ' · no map location'}
          </p>
          {property.reviewNotes && (
            <p className="mt-1 text-[12px] text-[#b06000]">Note: {property.reviewNotes}</p>
          )}
        </div>

        <span
          className={cn(
            'rounded-full px-3 py-1 text-[12px] font-medium',
            STATUS_STYLES[property.status] ?? STATUS_STYLES.DRAFT,
          )}
        >
          {property.status.replace(/_/g, ' ').toLowerCase()}
        </span>

        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/properties/${property.slug}`}
            className="rounded-full bg-[#202124] px-3.5 py-2 text-[13px] font-medium text-white"
          >
            Open
          </Link>
          <Link
            href={`/admin/properties/${property.slug}/media`}
            className="rounded-full border border-[#dadce0] px-3.5 py-2 text-[13px] font-medium text-[#1a73e8] transition-colors hover:bg-[#f8fbff]"
          >
            Media
          </Link>
          <button
            onClick={() => setDomainOpen((o) => !o)}
            className={cn(
              'rounded-full border border-[#dadce0] px-3.5 py-2 text-[13px] font-medium transition-colors hover:bg-[#f1f3f4] cursor-pointer',
              property.customDomain ? 'text-[#188038]' : 'text-[#5f6368]',
            )}
            title={property.customDomain ?? 'Serve this development on its own domain'}
          >
            {property.customDomain ? 'Domain' : 'Add domain'}
          </button>
          {isDraft ? (
            <>
              <button
                onClick={() => onReview('APPROVE')}
                disabled={busy}
                className="rounded-full bg-[#188038] px-4 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#137333] cursor-pointer disabled:opacity-50"
              >
                Approve
              </button>
              {/* A submitted listing sits in DRAFT — there is no separate
                  pending status — so rejecting one leaves the status where it
                  is and only sends the developer the reason. Labelled for what
                  it does, because "Reject" on a draft looked like a dead
                  button: nothing on the row changed after pressing it. */}
              <button
                onClick={() => {
                  const notes = window.prompt('Why is this being sent back? (shown to the developer)');
                  if (notes !== null) onReview('REJECT', notes || undefined);
                }}
                disabled={busy}
                title="Send back to the developer with a reason. The listing stays a draft."
                className="rounded-full border border-[#dadce0] px-3.5 py-2 text-[13px] font-medium text-[#c5221f] transition-colors hover:bg-[#fce8e6] cursor-pointer disabled:opacity-50"
              >
                Send back
              </button>
            </>
          ) : (
            <button
              onClick={() => onFeature(!property.isFeatured)}
              disabled={busy}
              className="rounded-full border border-[#dadce0] px-3.5 py-2 text-[13px] font-medium text-[#5f6368] transition-colors hover:bg-[#f1f3f4] cursor-pointer disabled:opacity-50"
            >
              {property.isFeatured ? 'Unfeature' : 'Feature'}
            </button>
          )}
          <select
            aria-label={`Listing plan for ${property.name}`}
            title={property.listingPendingPlan
              ? `Moving to ${property.listingPendingPlan === 'ONE_TIME' ? 'one-time' : 'monthly'} on ${new Date(property.listingPendingPlanAt ?? '').toLocaleDateString()}`
              : 'Listing plan for this development'}
            value={property.listingPlanOverride ?? ''}
            onChange={(e) => onPlan((e.target.value || null) as 'MONTHLY' | 'ONE_TIME' | null)}
            className="rounded-full border border-[#dadce0] bg-white px-3 py-2 text-[13px] font-medium text-[#5f6368] hover:bg-[#f1f3f4]"
          >
            <option value="">Plan: follow default</option>
            <option value="MONTHLY">Plan: always monthly</option>
            <option value="ONE_TIME">Plan: always one-time</option>
          </select>
          <button
            onClick={onDelete}
            disabled={busy}
            aria-label={`Delete ${property.name}`}
            title="Delete permanently"
            className="rounded-full border border-[#dadce0] p-2 text-[#5f6368] transition-colors hover:border-[#f5c6c4] hover:bg-[#fce8e6] hover:text-[#c5221f] disabled:opacity-50"
          >
            <MaterialIcon name="delete" size={18} />
          </button>
        </div>
      </div>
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
