'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Clock, Copy, Globe, Loader2, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { fmtMoney, propertiesApi, type DomainStatus } from '../../lib/api/properties';
import { ApiError } from '../../lib/api/client';
import { useBillingHref } from '../../lib/hooks/useBillingHref';
import { dateLocale, tr } from '../../lib/i18n';

/** Cleans what someone pastes ("https://www.Heris.co.ke/") down to the stored form. */
export function cleanDomain(input: string) {
  return input.trim().toLowerCase()
    .replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '')
    .replace(/\.$/, '').replace(/^www\./, '');
}

/**
 * A whole domain (herisresidence.co.ke) rather than a subdomain of one
 * (tours.dev.co.ke). Kenyan second-level zones (.co.ke, .or.ke…) count as
 * part of the suffix.
 */
export function isApexDomain(domain: string) {
  return domain.split('.').length <= (/\.(co|or|ac|go|ne|sc|me|info|mobi)\.ke$/.test(domain) ? 3 : 2);
}

export function isValidDomain(domain: string) {
  return /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) && !/(^|\.)e-resi\.com$/.test(domain);
}

/**
 * Developer-side custom domain: attach a domain they own, see whether it is
 * connected yet. Connecting happens on e-resi's side (Cloudflare), so the
 * card says what the developer must do and what we do, and checks live.
 */
export function CustomDomainCard({
  slug,
  current,
  published,
  seoPrimary = false,
}: {
  slug: string;
  current?: string | null;
  published: boolean;
  /** Whether this domain is the address search engines treat as the original. */
  seoPrimary?: boolean;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(!current);
  const [value, setValue] = useState(current ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const status = useQuery({
    queryKey: ['domain-status', slug, current],
    queryFn: () => propertiesApi.domainStatus(slug),
    // Always on: before a domain is added it still supplies the price.
    staleTime: 60_000,
    // While waiting on the developer's DNS change, keep the page current.
    refetchInterval: (q) => (q.state.data?.live ? false : 60_000),
  });

  const domain = cleanDomain(value);
  const valid = isValidDomain(domain);
  const [checking, setChecking] = useState(false);

  async function checkNow() {
    setChecking(true);
    setError('');
    try {
      const fresh = await propertiesApi.domainCheck(slug);
      queryClient.setQueryData(['domain-status', slug, current], fresh);
    } catch (e) {
      setError(e instanceof ApiError ? tr(e.message) : tr('Could not check the domain'));
    } finally {
      setChecking(false);
    }
  }

  async function save(next: string) {
    setSaving(true);
    setError('');
    try {
      await propertiesApi.updateBranding(slug, { customDomain: next });
      await queryClient.invalidateQueries({ queryKey: ['domain-status', slug] });
      await queryClient.invalidateQueries({ queryKey: ['dash-property', slug] });
      setEditing(!next);
      if (!next) setValue('');
    } catch (e) {
      setError(e instanceof ApiError ? tr(e.message) : tr('Could not save the domain'));
    } finally {
      setSaving(false);
    }
  }

  const live = status.data?.live;

  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
      <div className="flex items-start gap-3">
        <Globe size={18} className="mt-1 shrink-0 text-[#5f6368]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[18px] font-normal text-[#202124]">{tr('Custom domain')}</h3>
          <p className="text-sm text-[#5f6368]">
            {tr('Show this development on your own web address, e.g. {el}, with its tours, units and booking — no e-resi link needed.', { el: <span className="text-[#202124]">{tr('herisresidence.co.ke')}</span> })}
          </p>
        </div>
      </div>

      {editing ? (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap gap-2">
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={tr('yourdevelopment.co.ke')}
              className="h-11 min-w-[240px] flex-1 rounded-xl border border-[#dadce0] px-4 text-[15px] outline-none focus:border-[#1a73e8]"
            />
            <button
              type="button"
              onClick={() => save(domain)}
              disabled={!valid || saving}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1a73e8] px-6 text-[14px] font-medium text-white hover:bg-[#1765cc] disabled:opacity-50 cursor-pointer"
            >
              {saving && <Loader2 size={14} className="animate-spin" />} {tr('Connect domain')}
            </button>
            {current && (
              <button
                type="button"
                onClick={() => { setEditing(false); setValue(current); setError(''); }}
                className="h-11 rounded-full border border-[#dadce0] px-5 text-[14px] text-[#5f6368] hover:bg-[#f1f3f4] cursor-pointer"
              >
                {tr('Cancel')}
              </button>
            )}
          </div>
          {value && !valid && (
            <p className="text-[13px] text-[#c5221f]">{tr('Enter just the domain, like yourdevelopment.co.ke')}</p>
          )}
          <PriceNote status={status.data} />
          <p className="text-[13px] leading-relaxed text-[#5f6368]">
            {tr('Use a domain you already own. Don\'t have one yet? Buy it from any registrar (for .co.ke, a KENIC-accredited one) first, then add it here.')}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={`https://${current}`}
              target="_blank"
              rel="noreferrer"
              className="text-[16px] font-medium text-[#1a73e8] hover:underline"
            >
              {current}
            </a>
            <StateChip status={status.data} loading={status.isLoading || checking} published={published} />
            <div className="ml-auto flex flex-wrap gap-2">
              {!live && status.data?.state !== 'AWAITING_PAYMENT' && status.data?.state !== 'SUSPENDED' && (
                <button
                  type="button"
                  onClick={checkNow}
                  disabled={checking}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#dadce0] px-4 py-2 text-[13px] text-[#5f6368] hover:bg-[#f1f3f4] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={13} className={checking ? 'animate-spin' : ''} />
                  {status.data?.state === 'ERROR' ? tr('Try again') : tr('Check now')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="rounded-full border border-[#dadce0] px-4 py-2 text-[13px] text-[#5f6368] hover:bg-[#f1f3f4] cursor-pointer"
              >
                {tr('Change')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(tr('Disconnect {current}? It will stop opening this development.', { current }))) save('');
                }}
                disabled={saving}
                className="rounded-full border border-[#dadce0] px-4 py-2 text-[13px] text-[#c5221f] hover:bg-[#fce8e6] disabled:opacity-50 cursor-pointer"
              >
                {tr('Remove')}
              </button>
            </div>
          </div>

          {!live && status.data && <NextSteps domain={current!} status={status.data} published={published} />}
          {status.data?.billing?.mode === 'MONTHLY' && status.data.billing.paidThrough && status.data.state !== 'AWAITING_PAYMENT' && (
            <p className="text-[13px] text-[#5f6368]">
              {tr('{fee}/month · paid until {x}. We invoice the next month a few days before.', { fee: fmtMoney(status.data.billing.fee ?? 0, status.data.prices?.currency ?? 'KES'), x: new Date(status.data.billing.paidThrough).toLocaleDateString(dateLocale('en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }) })}
            </p>
          )}
          {status.data?.checkedAt && !live && (
            <p className="text-[12px] text-[#80868b]">
              {tr('Checked {checkedAt}. We keep checking every 10 minutes and email you once it\'s live.', { checkedAt: timeAgo(status.data.checkedAt) })}
            </p>
          )}
        </div>
      )}

      {error && <p className="mt-3 text-[13px] text-[#c5221f]">{tr(error)}</p>}

      {current && !editing && (
        <SearchAddress slug={slug} domain={current} live={!!status.data?.live} on={seoPrimary} />
      )}
    </div>
  );
}

function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return tr('just now');
  if (mins < 60) return tr('{mins} min ago', { mins });
  const hrs = Math.round(mins / 60);
  return hrs < 24 ? tr('{hrs} h ago', { hrs }) : new Date(iso).toLocaleDateString(dateLocale('en-GB'), { day: 'numeric', month: 'short' });
}

function StateChip({ status, loading, published }: { status?: DomainStatus; loading: boolean; published: boolean }) {
  const base = 'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium';
  if (loading) {
    return <span className={`${base} bg-[#f1f3f4] font-normal text-[#5f6368]`}><Loader2 size={12} className="animate-spin" /> {tr('Checking')}</span>;
  }
  if (status?.live) {
    return <span className={`${base} bg-[#e6f4ea] text-[#188038]`}><CheckCircle2 size={12} /> {tr('Live')}</span>;
  }
  if (status?.state === 'AWAITING_PAYMENT') {
    return <span className={`${base} bg-[#fef7e0] text-[#b06000]`}><Clock size={12} /> {tr('Awaiting payment')}</span>;
  }
  if (status?.state === 'SUSPENDED') {
    return <span className={`${base} bg-[#fce8e6] text-[#c5221f]`}><AlertCircle size={12} /> {tr('Paused — unpaid')}</span>;
  }
  if (status?.state === 'ERROR') {
    return <span className={`${base} bg-[#fce8e6] text-[#c5221f]`}><AlertCircle size={12} /> {tr('Needs attention')}</span>;
  }
  if (status?.state === 'ACTIVE' && !published) {
    return <span className={`${base} bg-[#fef7e0] text-[#b06000]`}><Clock size={12} /> {tr('Connected — opens when approved')}</span>;
  }
  if (status?.state === 'ACTIVE') {
    return <span className={`${base} bg-[#e8f0fe] text-[#1967d2]`}><Clock size={12} /> {tr('Connected — finishing setup')}</span>;
  }
  if (status?.state === 'PENDING') {
    return <span className={`${base} bg-[#fef7e0] text-[#b06000]`}><Clock size={12} /> {tr('Waiting for your DNS change')}</span>;
  }
  return <span className={`${base} bg-[#fef7e0] text-[#b06000]`}><Clock size={12} /> {tr('Being connected')}</span>;
}

function CopyValue({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#dadce0] bg-white px-4 py-2.5">
      <code className="truncate text-[14px] text-[#202124]">{value}</code>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch { /* copy by hand */ }
        }}
        className="inline-flex shrink-0 items-center gap-1 text-[13px] font-medium text-[#1a73e8] cursor-pointer"
      >
        <Copy size={13} /> {copied ? tr('Copied') : tr('Copy')}
      </button>
    </div>
  );
}

/** What the developer has to do now, for whichever way the domain is connected. */
function NextSteps({ domain, status, published }: { domain: string; status: DomainStatus; published: boolean }) {
  const box = 'rounded-2xl bg-[#f8f9fa] p-4 text-[14px] leading-relaxed text-[#3c4043]';
  const billingHref = useBillingHref();

  if (status.state === 'AWAITING_PAYMENT' || status.state === 'SUSPENDED') {
    const inv = status.billing?.invoice;
    const monthly = status.billing?.mode === 'MONTHLY';
    return (
      <div className={box}>
        <p className="font-medium text-[#202124]">
          {status.state === 'SUSPENDED' ? tr('{domain} is paused until the monthly fee is paid', { domain }) : tr('Pay to connect {domain}', { domain })}
        </p>
        <p className="mt-1">
          {inv ? (
            <>{tr('Invoice {number} for {inv} (incl. VAT){x}.', { number: inv.number, inv: <b>{fmtMoney(inv.total, inv.currency)}</b>, x: monthly ? tr(', billed monthly') : tr(', one-time') })} </>
          ) : null}
          {status.state === 'SUSPENDED'
            ? tr('It comes back the moment it is paid.')
            : tr('As soon as it is paid we set the domain up and show you the next step here.')}
        </p>
        <Link
          href={`${billingHref}#invoices`}
          className="mt-3 inline-flex items-center rounded-full bg-[#1a73e8] px-5 py-2 text-[14px] font-medium text-white hover:bg-[#1765cc]"
        >
          {tr('Pay now')}
        </Link>
      </div>
    );
  }

  if (status.state === 'ERROR') {
    return (
      <div className="rounded-2xl border border-[#f5c6c4] bg-[#fef7f6] p-4 text-[14px] leading-relaxed text-[#3c4043]">
        <p className="font-medium text-[#202124]">{tr('We couldn\'t set up {domain}', { domain })}</p>
        {status.error && <p className="mt-1 text-[13px] text-[#5f6368]">{tr(status.error)}</p>}
        <p className="mt-2">{tr('Check the spelling and that you own the domain, then press Try again. Our team has been notified.')}</p>
      </div>
    );
  }

  if (status.state === 'ACTIVE') {
    return (
      <div className={box}>
        {tr('Your DNS change is through and the secure certificate is being issued — usually a few minutes.{x}', { x: !published && ' ' + tr('The address opens once your development is approved.') })}
      </div>
    );
  }

  if (status.method === 'nameservers' && status.nameservers?.length) {
    return (
      <div className={box}>
        <p className="font-medium text-[#202124]">{tr('One step left: switch your nameservers')}</p>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5">
          <li>{tr('Sign in where you bought {domain} (your registrar or hosting provider).', { domain })}</li>
          <li>{tr('Find {el} (sometimes under DNS or Domain settings) and choose custom nameservers.', { el: <b>{tr('Nameservers')}</b> })}</li>
          <li>{tr('Replace the existing ones with these two, exactly:')}</li>
        </ol>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {status.nameservers.map((ns) => <CopyValue key={ns} value={ns} />)}
        </div>
        <p className="mt-3 text-[13px] text-[#5f6368]">
          {tr('We copied the domain\'s existing records, so email on {domain} should keep working. The change usually takes under an hour, occasionally up to 24.', { domain })}
        </p>
      </div>
    );
  }

  if (status.method === 'cname' && status.cnameTarget) {
    return (
      <div className={box}>
        <p className="font-medium text-[#202124]">{tr('One step left: add this DNS record')}</p>
        <p className="mt-1">{tr('Where {x}\'s DNS is managed, add:', { x: domain.split('.').slice(1).join('.') })}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div><p className="mb-1 text-[12px] text-[#80868b]">{tr('Type')}</p><CopyValue value="CNAME" /></div>
          <div><p className="mb-1 text-[12px] text-[#80868b]">{tr('Name')}</p><CopyValue value={domain.split('.')[0]} /></div>
          <div><p className="mb-1 text-[12px] text-[#80868b]">{tr('Target')}</p><CopyValue value={status.cnameTarget} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className={box}>
      <p className="font-medium text-[#202124]">{tr('What happens next')}</p>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>{tr('Our team sets {domain} up on e-resi — usually within one business day.', { domain })}</li>
        {isApexDomain(domain) ? (
          <li>{tr('We\'ll send you two {el} to set at your domain registrar.', { el: <b>{tr('nameservers')}</b> })}</li>
        ) : (
          <li>{tr('We\'ll send you one {el} to add wherever your domain\'s DNS is managed.', { el: <b>{tr('DNS record')}</b> })}</li>
        )}
        <li>{tr('Once the change spreads, this shows {el}.', { el: <b>{tr('Live')}</b> })}</li>
      </ol>
    </div>
  );
}

/** What connecting a domain costs, shown before the developer commits. */
function PriceNote({ status }: { status?: DomainStatus }) {
  const price = status?.prices?.custom;
  if (!price || !status?.prices) return null;
  const b = status.billing;
  const entitled = !!b && !b.invoice && status.state !== 'AWAITING_PAYMENT' && (
    (b.mode === 'ONE_TIME' && b.fee !== null)
    || (b.mode === 'MONTHLY' && !!b.paidThrough && new Date(b.paidThrough) > new Date()));
  if (entitled) return <p className="text-[13px] text-[#188038]">{tr('Already paid for this development — no new charge.')}</p>;
  if (price.amount <= 0) return <p className="text-[13px] text-[#188038]">{tr('Free — no charge.')}</p>;
  return (
    <p className="text-[13px] text-[#3c4043]">
      {tr('{amount}{x} + VAT. We invoice you when you connect, and the domain goes live once it\'s paid.', { amount: <b>{fmtMoney(price.amount, status.prices.currency)}</b>, x: price.mode === 'MONTHLY' ? ' ' + tr('per month') : ' ' + tr('one-time') })}
    </p>
  );
}

/**
 * Which address Google treats as the original. e-resi.com by default
 * (marketplace-first); the owner can make their own domain primary once it
 * is live. Until then the switch is off and explains why.
 */
function SearchAddress({ slug, domain, live, on }: { slug: string; domain: string; live: boolean; on: boolean }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(on);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function toggle() {
    const next = !value;
    setBusy(true);
    setErr('');
    try {
      await propertiesApi.updateBranding(slug, { seoPrimaryDomain: next });
      setValue(next);
      queryClient.invalidateQueries({ queryKey: ['dash-property', slug] });
    } catch (e) {
      setErr(e instanceof ApiError ? tr(e.message) : tr('Could not save'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-5 border-t border-[#f1f3f4] pt-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-[#202124]">{tr('Primary address on Google')}</p>
          <p className="mt-0.5 text-[13px] text-[#5f6368]">
            {value && live
              ? <>{tr('Google treats {domain} as this development\'s main page. The e-resi.com page points to it.', { domain: <b>{domain}</b> })}</>
              : <>{tr('Google treats the e-resi.com page as the main one{x}. Turn this on to make {domain} the main address instead.', { x: live ? '' : tr(', and will until your domain is live'), domain: <b>{domain}</b> })}</>}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-label={tr('Make my domain the primary address on Google')}
          disabled={busy || (!live && !value)}
          onClick={toggle}
          className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${value ? 'bg-[#1a73e8]' : 'bg-[#dadce0]'}`}
        >
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${value ? 'left-[22px]' : 'left-0.5'}`} />
        </button>
      </div>
      {err && <p className="mt-2 text-[13px] text-[#c5221f]">{tr(err)}</p>}
    </div>
  );
}
