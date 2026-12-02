'use client';

import { verificationStatus } from './steps-intro';
import Link from 'next/link';
import {
  BadgeCheck, Building2, CheckCircle2, ChevronRight, FileCheck2, Pencil, PlusCircle,
} from 'lucide-react';
import { useCatalog } from '../../lib/onboarding/useCatalog';
import { useOnboardingStore } from '../../lib/stores/onboarding.store';
import { PrimaryButton, SectionCard } from './ui';
import { tr, trList } from '../../lib/i18n';

// ── Billing: fixed listing fee per development ────────────────────────────────
//
// Production/marketing services (photography, video, VR…) are priced per
// development inside the development-creation flow — the only recurring
// platform cost is the flat listing fee for each development you list.

/** Live listing-fee terms. Never the built-in fallback: it showed 49 while admin charged 1,500. */
function useListingFee() {
  const { listingFeeMonthly, fmt, freeMonths, taxRatePercent, isLoading } = useCatalog();
  return {
    loading: isLoading,
    fee: isLoading ? '…' : fmt(listingFeeMonthly),
    double: isLoading ? '…' : fmt(listingFeeMonthly * 2),
    freeMonths,
    taxRatePercent,
  };
}

export function StepBilling() {
  const { fee, double, freeMonths, taxRatePercent } = useListingFee();
  const freeLine = freeMonths > 0
    ? tr('Your first {x} after joining {s} free', { x: freeMonths === 1 ? tr('month') : tr('{freeMonths} months', { freeMonths }), s: freeMonths === 1 ? 'is' : 'are' })
    : null;
  return (
    <div className="grid gap-6">
      <SectionCard
        title={tr('Simple, per-development pricing')}
        subtitle={tr('No subscription for your account — you only pay for what you list.')}
      >
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-900">{tr('Listing fee')}</p>
              <p className="mt-1 text-xs text-gray-500">{tr('per development, per month — starts when it goes live')}</p>
            </div>
            <p className="text-3xl font-semibold text-gray-900 tabular-nums">
              {fee}
              <span className="text-sm font-normal text-gray-500"> {tr('/mo')}</span>
            </p>
          </div>
          <div className="mt-5 border-t border-gray-200 pt-4 grid gap-2.5">
            {[
              ...(freeLine ? [freeLine] : []),
              'Dedicated branded page for each development',
              'Hosting, analytics, inquiry & booking management',
              'Unlimited units and floor plans per development',
              'Cancel a listing any time — billing stops immediately',
            ].map((line) => (
              <div key={line} className="flex items-start gap-2.5">
                <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-500" />
                <span className="text-[13px] leading-relaxed text-gray-600">{tr(line)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl bg-brand-50 border border-brand-100 p-4">
          <Building2 size={16} className="mt-0.5 shrink-0 text-brand-600" />
          <p className="text-[13px] leading-relaxed text-gray-600">
            {tr('You\'ll add developments from your dashboard after verification. Each development you list adds one {fee}/month listing fee — list two developments, pay {double}/month. Media production services (photography, cinematic video, 3D & VR tours) are optional one-time costs chosen per development when you create it.', { fee, double })}
          </p>
        </div>

        <p className="text-[13px] leading-relaxed text-gray-500">
          {tr('Nothing is charged today. The listing fee for a development starts only when it is approved and published. All prices exclude VAT{x}.', { x: taxRatePercent ? ` (${taxRatePercent}%)` : '' })}
        </p>
      </SectionCard>
    </div>
  );
}

// ── Review ────────────────────────────────────────────────────────────────────

function ReviewBlock({
  title, step, items,
}: {
  title: string;
  step: number;
  items: [string, string][];
}) {
  const setStep = useOnboardingStore((s) => s.setStep);
  const filled = items.filter(([, v]) => v);
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900">{tr(title)}</h3>
        <button
          type="button"
          onClick={() => setStep(step)}
          className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700"
        >
          <Pencil size={12} /> {tr('Edit')}
        </button>
      </div>
      {filled.length === 0 ? (
        <p className="text-sm text-gray-400">{tr('Nothing provided yet.')}</p>
      ) : (
        <dl className="grid gap-2 sm:grid-cols-2">
          {filled.map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-gray-400">{tr(k)}</dt>
              <dd className="text-sm text-gray-800 break-words">{tr(v)}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function StepReview() {
  const { fee, freeMonths } = useListingFee();
  const state = useOnboardingStore();
  const { company, verificationMethod, preferences: prefs } = state;
  const verification = verificationStatus(state);

  return (
    <div className="grid gap-4">
      <ReviewBlock
        title={tr('Company information')}
        step={2}
        items={[
          ['Company', company.companyName],
          ['Registration no.', company.registrationNumber],
          ['Tax PIN', company.taxPin],
          ['Type', company.companyType],
          ['Logo', company.logoUrl ? tr('Uploaded') : ''],
          ['Contact', [company.contactName, company.contactTitle].filter(Boolean).join(' — ')],
          ['Email', company.contactEmail],
          ['Phone', company.contactPhone],
          ['Office', [company.address, company.city, company.country].filter(Boolean).join(', ')],
        ]}
      />
      <ReviewBlock
        title={tr('Verification')}
        step={3}
        items={[
          ['Method', verificationMethod === 'links' ? 'Website & social links' : 'Legal documents'],
          ['Status', verification.message],
        ]}
      />
      <ReviewBlock
        title={tr('Listing preferences')}
        step={4}
        items={[
          ['Visibility', prefs.visibility.replace('_', ' ')],
          ['Leads via', trList(prefs.leadChannels)],
          ['Appointments', prefs.appointments.replace('_', ' ')],
          ['Viewing days', trList(prefs.workingDays)],
          ['Hours', `${prefs.workingHoursStart} – ${prefs.workingHoursEnd}`],
        ]}
      />
      <ReviewBlock
        title={tr('Billing')}
        step={5}
        items={[
          ['Listing fee', tr('{fee} / month per development', { fee })],
          ...(freeMonths > 0 ? [['Free period', freeMonths === 1 ? tr('First month after joining') : tr('First {freeMonths} months after joining', { freeMonths })] as [string, string]] : []),
          ['Charged today', 'Nothing'],
        ]}
      />
    </div>
  );
}

// ── Submitted ─────────────────────────────────────────────────────────────────

export function StepSubmitted() {
  return (
    <div className="text-center">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8F7EF]">
        <CheckCircle2 size={32} className="text-[#37B978]" />
      </div>
      <h2 className="text-2xl font-semibold text-gray-900">{tr('Your developer account is under review')}</h2>
      <p className="mx-auto mt-3 max-w-md text-gray-500">
        {tr('Thank you — we\'ve received everything. Here\'s what happens next.')}
      </p>

      <div className="mt-10 grid gap-4 text-left">
        {[
          {
            icon: FileCheck2,
            title: tr('Verification — 1 to 2 business days'),
            body: tr('Our compliance team reviews your business documents. You\'ll get an email once your company is verified.'),
          },
          {
            icon: PlusCircle,
            title: tr('Add your developments'),
            body: tr('Create your first development from the dashboard — details, media, and any production services you need, priced per development.'),
          },
          {
            icon: BadgeCheck,
            title: tr('Listings go live'),
            body: tr('Each approved development gets its own branded page and starts its monthly listing fee only when published.'),
          },
        ].map(({ icon: Icon, title, body }) => (
          <div key={title} className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-5">
            <Icon size={20} className="mt-0.5 shrink-0 text-brand-600" />
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{tr(title)}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-gray-500">{tr(body)}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/dashboard/developments/new">
          <PrimaryButton type="button">
            {tr('Add your first development')} <ChevronRight size={15} />
          </PrimaryButton>
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          {tr('Go to Dashboard')}
        </Link>
      </div>
    </div>
  );
}
