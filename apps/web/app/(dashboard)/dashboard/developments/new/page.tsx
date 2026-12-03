'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Bell, Check, CheckCircle2, Clock, Globe, Loader2, Pencil } from 'lucide-react';
import { cn } from '../../../../../lib/utils';
import { apiClient, ApiError } from '../../../../../lib/api/client';
import { useDevelopmentStore } from '../../../../../lib/stores/development.store';
import { StepDevelopment, StepServices } from '../../../../../components/development/steps';
import { computeBilling, fmtUsd } from '../../../../../lib/onboarding/catalog';
import { useListingQuote } from '../../../../../components/billing/useListingQuote';
import { useCatalog } from '../../../../../lib/onboarding/useCatalog';
import { toCategory } from '../../../../../lib/onboarding/development-types';
import { propertiesApi } from '../../../../../lib/api/properties';
import { uploadFile } from '../../../../../lib/api/media';
import { usePropertyPaths } from '../../../../../components/dashboard/PropertyBase';
import { EMPTY_OWNER, OwnerContactFields, ownerPayload, ownerProblem } from '../../../../../components/admin/OwnerContactFields';
import { managedListingsApi } from '../../../../../lib/api/managed-listings';
import { unitTypesApi } from '../../../../../lib/api/unit-types';
import type { UnitLayoutDraft } from '../../../../../lib/stores/development.store';
import { tr, trList } from '../../../../../lib/i18n';

/** The entry price across the layouts, when no starting price was typed. */
function layoutPriceFrom(layouts?: UnitLayoutDraft[]): number | undefined {
  const prices = (layouts ?? []).map((l) => Number(l.priceFrom.replace(/[^\d.]/g, ''))).filter((p) => p > 0);
  return prices.length ? Math.min(...prices) : undefined;
}

const ADMIN_STEPS = ['Development details', 'Media', 'Review'];
const STEPS = ['Development details', 'Media & services', 'Review & costs'];

function parsePrice(v: string): number | undefined {
  const digits = v.replace(/[^0-9.]/g, '');
  const n = Number.parseFloat(digits);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Accepts "-1.2673, 36.8065"; ignores anything that isn't a valid pair. */
function parseCoordinates(raw?: string): { latitude?: number; longitude?: number } {
  if (!raw) return {};
  const [lat, lng] = raw.split(',').map((v) => Number.parseFloat(v.trim()));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return {};
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return {};
  return { latitude: lat, longitude: lng };
}

export default function NewDevelopmentPage() {
  const { step, setStep, next, back, development, media, reset } = useDevelopmentStore();
  // Hydrates the catalogue with admin-managed pricing for this development's
  // type — production is priced per type, so quoting the default prices here
  // would not match what the order is actually billed.
  useCatalog(development.type ? toCategory(development.type) : undefined);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const queryClient = useQueryClient();
  // The same wizard serves agents listing a development themselves; they add
  // who the developer is and confirm they may market it.
  const { base, agent, admin } = usePropertyPaths();
  const quote = useListingQuote(agent);
  const [agentInfo, setAgentInfo] = useState({ developerName: '', authority: false, mandateUrl: '', mandateName: '' });

  // The team lists for a developer: whose it is, kept apart from the saved draft.
  const [owner, setOwner] = useState(EMPTY_OWNER);
  const [ownerTold, setOwnerTold] = useState('');
  const [live, setLive] = useState(false);

  const billing = computeBilling(Object.keys(media.services));
  const isReview = step === 2;

  async function handleContinue() {
    setError('');
    if (step === 0 && !development.name.trim()) {
      setError(tr('Give the development a name before continuing.'));
      return;
    }
    // Type drives production pricing and which marketplace pages the
    // development appears on, so it cannot be left to the default.
    if (step === 0 && !development.type) {
      setError(tr('Choose a development type before continuing.'));
      return;
    }
    if (step === 0 && agent && !agentInfo.developerName.trim()) {
      setError(tr('Enter the developer\'s name before continuing.'));
      return;
    }
    if (step === 0 && agent && !agentInfo.authority) {
      setError(tr('Confirm you are authorised to market this development.'));
      return;
    }
    if (admin) {
      const problem = ownerProblem(owner, false);
      if (problem) {
        setError(step === 0 ? tr(problem) : tr('{problem} Go back to Development details to add it.', { problem: tr(problem) }));
        return;
      }
    }
    if (!isReview) {
      next();
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ slug: string; managed?: { id: string } }>('/properties', {
        name: development.name.trim(),
        heroImageUrl: development.heroImageUrl || undefined,
        tagline: development.shortDescription || undefined,
        description: development.fullDescription || undefined,
        category: toCategory(development.type),
        neighborhood: development.area || undefined,
        city: development.city || undefined,
        county: development.county || undefined,
        // Parsed from the "lat, lng" field — without these the property can't
        // be plotted on the marketplace map.
        ...parseCoordinates(development.gpsCoordinates),
        priceFrom: parsePrice(development.startingPrice) ?? layoutPriceFrom(development.unitLayouts),
        currency: development.currency || 'KES',
        tags: development.unitTypes ?? [],
        // What the development itself has. These were collected by the wizard
        // but never sent, so they only ever survived inside submissionData and
        // never reached the property page. Nearby landmarks are separate —
        // they go to the amenities endpoint below, with their distances.
        features: [
          ...(development.amenities ?? []),
          ...(development.securityFeatures ?? []),
          ...(development.utilities ?? []),
        ],
        completionDate: development.expectedCompletion
          ? `${development.expectedCompletion}-01T00:00:00.000Z`
          : undefined,
        ...(agent && {
          developerName: agentInfo.developerName.trim(),
          marketingAuthorityConfirmed: agentInfo.authority,
          mandateDocUrl: agentInfo.mandateUrl || undefined,
        }),
        ...(admin && { managedContact: ownerPayload(owner) }),
        // full wizard payload for the review & production teams
        submissionData: admin ? { development, media: { ...media, services: {} } } : {
          development,
          media,
          listingFee: { amount: quote.amount, oneTime: quote.oneTime, free: quote.free },
          servicesOneTimeTotal: billing.oneTimeTotal,
        },
      });
      // apiClient already unwraps the { success, data } envelope, so the slug
      // is on the result itself. Reading res.data.slug was always undefined,
      // which silently skipped everything below that needs the slug — the
      // nearby amenities and the uploaded media were never attached.
      const slug = res?.slug ?? '';

      // Amenities are rows against the property, so they can only be written
      // once it exists. A failure here must not lose the development the
      // developer just submitted — the listing is saved either way, and the
      // nearby list can be added later from the property's own page.
      const nearby = (development.nearbyPlaces ?? [])
        .filter((p) => p.name.trim())
        .map((p) => ({
          name: p.name.trim(),
          type: p.type,
          distance: p.distance.trim() || undefined,
        }));
      if (slug && nearby.length) {
        try {
          await propertiesApi.setAmenities(slug, nearby);
        } catch {
          // Non-fatal: reported below the success message rather than thrown.
          setError(tr('The development was saved, but the nearby places could not be added. You can add them from the development page.'));
        }
      }

      // Unit types entered in the wizard become real unit types with their
      // counts and photos. Non-fatal per layout: the development is saved.
      const layouts = (development.unitLayouts ?? []).filter((l) => l.name.trim());
      if (slug && layouts.length) {
        let failedTypes = 0;
        for (const l of layouts) {
          try {
            const n = (v: string) => (v.trim() ? Number(v.replace(/[^\d.]/g, '')) : undefined);
            const created = await unitTypesApi.create(slug, {
              name: l.name.trim(),
              bedrooms: n(l.bedrooms), bathrooms: n(l.bathrooms), sqm: n(l.sqm), sqft: n(l.sqft),
              priceFrom: n(l.priceFrom), priceTo: n(l.priceTo),
              availableCount: n(l.available) ?? 0, reservedCount: n(l.reserved) ?? 0, soldCount: n(l.sold) ?? 0,
              coverImageUrl: l.photos[0]?.url,
            });
            for (const ph of l.photos) {
              await unitTypesApi.addMedia(slug, created.id, { type: 'PHOTO', url: ph.url, title: ph.name });
            }
          } catch {
            failedTypes += 1;
          }
        }
        if (failedTypes) {
          setError(tr('The development was saved, but {failedTypes} unit type{s} couldn\'t be added. Add them under Units & floor plans.', { failedTypes, s: failedTypes === 1 ? '' : 's' }));
        }
      }

      // Attach the media uploaded during the wizard, the same way the Media
      // page does: gallery photos and videos as media rows, the first logo
      // tagged as the logo. Floor plans, brochures and PDFs stay in
      // submissionData for the production team. Non-fatal, like amenities.
      if (slug && media.hasOwnMedia) {
        const up = media.uploads ?? {};
        const jobs: Array<{ type: 'PHOTO' | 'VIDEO'; url: string; title: string }> = [
          ...(up.images ?? []).map((f) => ({ type: 'PHOTO' as const, url: f.url, title: f.name })),
          ...(up.videos ?? []).map((f) => ({ type: 'VIDEO' as const, url: f.url, title: f.name })),
          ...(up.logos ?? []).slice(0, 1).map((f) => ({ type: 'PHOTO' as const, url: f.url, title: '__logo__' })),
        ];
        let failed = 0;
        for (const job of jobs) {
          try {
            await apiClient.post(`/media/properties/${slug}`, job);
          } catch {
            failed += 1;
          }
        }
        if (failed) {
          setError(tr('The development was saved, but {failed} of your uploaded files couldn\'t be attached. Add them from the development\'s Media page.', { failed }));
        }
      }

      // Last, so the email the developer gets opens a finished page.
      if (res.managed) {
        setOwnerTold(owner.emailsEnabled ? owner.email.trim() : '');
        try {
          await managedListingsApi.publish(res.managed.id);
          setLive(true);
        } catch {
          setLive(false);
          setError(tr('The development was saved as a draft, but it could not be published. Open it and press Publish.'));
        }
        setOwner(EMPTY_OWNER);
      }

      setCreatedSlug(slug);
      reset();
      // The properties list and dashboard counters are cached for a minute, so
      // without this the developer could land on "Your properties" and not see
      // what they just submitted — and assume it was never created.
      void queryClient.invalidateQueries();
    } catch (err) {
      setError(err instanceof ApiError ? tr(err.message) : tr('Submission failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  // ── Success state ──
  if (createdSlug !== null && admin) {
    return (
      <div className="mx-auto max-w-2xl py-10 text-center">
        <h1 className="text-[26px] font-normal text-[#202124] sm:text-[28px]">{live ? tr('The development is live') : tr('Saved as a draft')}</h1>
        {live && (
          <p className="mx-auto mt-3 max-w-md text-base text-[#5f6368]">
            {ownerTold
              ? tr('We are emailing {ownerTold} to say it is listed, with a link to sign up and take it over.', { ownerTold: tr(ownerTold) })
              : tr('No email goes out for this one. Open Contact and transfer on the listing to share their link yourself.')}
          </p>
        )}
        {error && <p className="mx-auto mt-4 max-w-md rounded-2xl bg-[#fef7e0] px-4 py-3 text-[14px] leading-relaxed text-[#b06000]">{tr(error)}</p>}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href={`${base}/${createdSlug}`} className="rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc]">{tr('Open the listing')}</Link>
          <Link href="/admin/listings" className="rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff]">{tr('All listings')}</Link>
          <button type="button" onClick={() => { setError(''); setCreatedSlug(null); }} className="rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff]">{tr('List another')}</button>
        </div>
      </div>
    );
  }
  if (createdSlug !== null) {
    const nextSteps = [
      {
        icon: Clock,
        title: tr('Our team reviews it'),
        body: tr('We check the details{x} before anything goes public.', { x: billing.oneTimeTotal > 0 ? ' ' + tr('and schedule your production services') : '' }),
      },
      {
        icon: Bell,
        title: tr('You\'ll hear from us'),
        body: tr('We\'ll email you and post a notification as soon as it\'s approved, or if anything needs changing.'),
      },
      {
        icon: Globe,
        title: tr('It goes live'),
        body: quote.free
          ? tr('Buyers can find it on e-resi as soon as it is approved — listing is free.')
          : tr('Once approved, pay the {short} listing fee and it goes live straight away.', { short: tr(quote.short) }),
      },
    ];
    return (
      <div className="mx-auto max-w-2xl py-10 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#e6f4ea]">
          <CheckCircle2 size={32} className="text-[#188038]" />
        </div>
        <h1 className="text-[26px] sm:text-[28px] font-normal text-[#202124]">{tr('Development submitted')}</h1>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#fef7e0] px-3 py-1 text-[13px] font-medium text-[#b06000]">
          <Clock size={13} /> {tr('Pending review')}
        </span>
        <p className="mx-auto mt-3 max-w-md text-base text-[#5f6368]">
          {tr('It\'s saved to your account but not public yet. You\'ll find it under Your properties, marked Pending review.')}
        </p>
        {/* Set when the development saved but a follow-up write (the nearby
            list) did not — the submission succeeded, so this is a warning
            rather than the error state. */}
        {error && (
          <p className="mx-auto mt-4 max-w-md rounded-2xl bg-[#fef7e0] px-4 py-3 text-[14px] leading-relaxed text-[#b06000]">
            {tr(error)}
          </p>
        )}
        <ol className="mx-auto mt-8 max-w-md space-y-4 rounded-3xl border border-[#dadce0] bg-white p-6 text-left">
          {nextSteps.map((step) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1967d2]">
                <step.icon size={15} />
              </span>
              <div>
                <p className="text-[15px] font-medium text-[#202124]">{tr(step.title)}</p>
                <p className="text-[14px] text-[#5f6368]">{tr(step.body)}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={base}
            className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] transition-colors"
          >
            {tr('View my developments')} <ArrowRight size={15} />
          </Link>
          {createdSlug && (
            <Link
              href={`${base}/${createdSlug}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] transition-colors"
            >
              {tr('Add photos, tours & units')}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCreatedSlug(null)}
            className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] transition-colors cursor-pointer"
          >
            {tr('Add another')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Heading + stepper */}
      <div className="mb-8">
        <h1 className="text-[26px] sm:text-[28px] font-normal text-[#202124]">{admin ? tr('List a development') : tr('Add a development')}</h1>
        <p className="mt-1 text-base text-[#5f6368]">
          {admin
            ? tr('For a developer who is not managing it yet. It is free while we run it.')
            : <>{tr('Each development gets its own branded page —')} {quote.free ? tr('listing is free') : <>{tr('listing costs {short}, paid after approval', { short: tr(quote.short) })}</>}.</>}
        </p>
        <ol className="mt-6 flex items-center gap-1 sm:gap-2">
          {STEPS.map((label, i) => {
            const done = i < step;
            const current = i === step;
            return (
              <li key={label} className="flex items-center gap-1 sm:gap-2">
                {i > 0 && <span className={cn('h-px w-4 sm:w-6', i <= step ? 'bg-[#1a73e8]' : 'bg-[#dadce0]')} />}
                <button
                  type="button"
                  onClick={() => i < step && setStep(i)}
                  disabled={i > step}
                  className={cn(
                    'flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors',
                    current && 'picked bg-[#e8f0fe] text-[#1967d2]',
                    done && 'text-[#5f6368] hover:bg-[#f1f3f4] cursor-pointer',
                    !done && !current && 'text-[#80868b]',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                      current && 'bg-[#1a73e8] text-white',
                      done && 'bg-[#e6f4ea] text-[#188038]',
                      !done && !current && 'bg-[#f1f3f4] text-[#80868b]',
                    )}
                  >
                    {done ? <Check size={11} strokeWidth={3} /> : i + 1}
                  </span>
                  {/* Phones name only the step they are on. */}
                  <span className={cn(!current && 'sr-only sm:not-sr-only')}>{admin ? tr(ADMIN_STEPS[i]) : tr(label)}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Step body */}
      <AnimatePresence initial={false}>
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {step === 0 && agent && <AgentListingFields value={agentInfo} onChange={setAgentInfo} />}
          {step === 0 && admin && (
            <div className="mb-6 rounded-3xl border border-[#dadce0] bg-white p-6">
              <h2 className="text-[17px] font-medium text-[#202124]">{tr('Developer')}</h2>
              <p className="mb-5 mt-1 text-[13.5px] text-[#5f6368]">{tr('Shown on the listing as its developer. They can take it over from the link we email them.')}</p>
              <OwnerContactFields value={owner} onChange={setOwner} rental={false} />
            </div>
          )}
          {step === 0 && <StepDevelopment />}
          {step === 1 && <StepServices mediaOnly={admin} />}
          {step === 2 && <ReviewAndCosts />}
        </motion.div>
      </AnimatePresence>

      {/* Footer */}
      <div className="mt-10 border-t border-[#dadce0] pt-6">
        {error && (
          <p className="mb-4 rounded-2xl border border-transparent bg-[#fce8e6] px-4 py-3 text-[15px] text-[#c5221f]">
            {tr(error)}
          </p>
        )}
        <div className="flex items-center justify-between">
          <Link href={admin ? '/admin/listings' : '/dashboard'} className="text-[15px] font-medium text-[#1a73e8] hover:text-[#1765cc] transition-colors">
            {tr('Cancel')}
          </Link>
          <div className="flex items-center gap-3">
            {step > 0 && (
              <button
                type="button"
                onClick={back}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full border border-[#dadce0] bg-white px-5 py-2.5 text-[15px] font-medium text-[#1a73e8] hover:bg-[#f8fbff] transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft size={15} /> {tr('Back')}
              </button>
            )}
            <button
              type="button"
              onClick={handleContinue}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc] active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              {submitting ? (
                <>{tr('Submitting')} <Loader2 size={15} className="animate-spin" /></>
              ) : (
                <>{isReview ? (admin ? tr('Publish development') : tr('Submit development')) : tr('Continue')} <ArrowRight size={15} /></>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Step 3: Review & costs ────────────────────────────────────────────────────

function ReviewAndCosts() {
  const { development: dev, media, setStep, toggleService } = useDevelopmentStore();
  const { agent, admin } = usePropertyPaths();
  const quote = useListingQuote(agent);
  const billing = computeBilling(Object.keys(media.services));
  const uploadCount = Object.values(media.uploads).reduce((n, files) => n + files.length, 0);

  const Block = ({ title, step, items }: { title: string; step: number; items: [string, string][] }) => {
    const filled = items.filter(([, v]) => v);
    return (
      <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[18px] font-normal text-[#202124]">{tr(title)}</h3>
          <button
            type="button"
            onClick={() => setStep(step)}
            className="inline-flex items-center gap-1 text-[15px] font-medium text-[#1a73e8] hover:text-[#1765cc]"
          >
            <Pencil size={12} /> {tr('Edit')}
          </button>
        </div>
        {filled.length === 0 ? (
          <p className="text-[15px] text-[#80868b]">{tr('Nothing provided yet.')}</p>
        ) : (
          <dl className="grid gap-2 sm:grid-cols-2">
            {filled.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] text-[#80868b]">{tr(k)}</dt>
                <dd className="text-[15px] text-[#202124] break-words">{tr(v)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-4">
      <Block
        title={tr('Development')}
        step={0}
        items={[
          ['Name', dev.name],
          ['Type', [dev.type, dev.category].filter(Boolean).map((x) => tr(x)).join(' · ')],
          ['Status', dev.status],
          ['Location', [dev.area, dev.city, dev.county].filter(Boolean).join(', ')],
          [
            'Nearby (not part of the property)',
            (dev.nearbyPlaces ?? [])
              .filter((p) => p.name.trim())
              .map((p) => [p.name, p.distance].filter(Boolean).join(' · '))
              .join(', '),
          ],
          [
            'On-site amenities',
            trList([
              ...(dev.amenities ?? []),
              ...(dev.securityFeatures ?? []),
              ...(dev.utilities ?? []),
            ]),
          ],
          ['Units', dev.numberOfUnits],
          [
            'Unit types',
            (dev.unitLayouts ?? []).length
              ? (dev.unitLayouts ?? [])
                .filter((l) => l.name.trim())
                .map((l) => {
                  const total = [l.available, l.reserved, l.sold].reduce((n, v) => n + (Number(v) || 0), 0);
                  return tr('{l} ({available} of {total} available)', { l: l.name.trim(), available: Number(l.available) || 0, total });
                })
                .join(', ')
              : trList(dev.unitTypes ?? []),
          ],
          ['Currency', dev.currency],
          ['Starting price', dev.startingPrice],
          ['Payment plans', trList(dev.paymentPlans ?? [])],
        ]}
      />
      <Block
        title={tr('Media')}
        step={1}
        items={[['Own media', media.hasOwnMedia ? tr('Yes — {uploadCount} file{s}', { uploadCount, s: uploadCount === 1 ? '' : 's' }) : tr('No')]]}
      />

      {/* Costs */}
      {!admin && <div className="rounded-3xl border border-[#dadce0] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-[18px] font-normal text-[#202124]">{tr('Costs for this development')}</h3>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="inline-flex items-center gap-1 text-[15px] font-medium text-[#1a73e8] hover:text-[#1765cc]"
          >
            <Pencil size={12} /> {tr('Change services')}
          </button>
        </div>
        <div className="divide-y divide-[#f1f3f4]">
          <div className="flex items-center justify-between py-2.5">
            <span className="text-[15px] text-[#5f6368]">{tr('Listing fee')}</span>
            <span className="text-[15px] font-medium text-[#202124] tabular-nums">
              {quote.price}
            </span>
          </div>
          {[...billing.production, ...billing.marketing].map((s) => (
            <div key={s.id} className="flex items-center justify-between py-2.5">
              <span className="flex items-center gap-2 text-[15px] text-[#5f6368]">
                <button
                  type="button"
                  onClick={() => toggleService(s.id)}
                  className="text-[#bdc1c6] hover:text-[#c5221f] transition-colors"
                  aria-label={tr('Remove {label}', { label: tr(s.label) })}
                >
                  ×
                </button>
                {tr(s.label)}
              </span>
              <span className="text-[15px] font-medium text-[#202124] tabular-nums">{fmtUsd(s.price)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between pt-4">
            <span className="text-base font-medium text-[#202124]">{tr('Total')}</span>
            <span className="text-right">
              <span className="block text-[22px] font-normal text-[#202124] tabular-nums">
                {fmtUsd(billing.oneTimeTotal)} <span className="text-[15px] text-[#5f6368]">{tr('one-time')}</span>
              </span>
              {!quote.free && (
                <span className="block text-[15px] text-[#5f6368] tabular-nums">
                  + {quote.oneTime ? tr('{amount} listing fee, once', { amount: fmtUsd(quote.amount) }) : tr('{amount} / month listing fee', { amount: fmtUsd(quote.amount) })}
                </span>
              )}
            </span>
          </div>
        </div>
        <p className="mt-4 rounded-2xl bg-[#f8f9fa] border border-transparent p-4 text-sm leading-relaxed text-[#5f6368]">
          {tr('Production fees are one-time and payable 50% before the shoot, 50% on delivery.{x} All prices exclude VAT.', { x: quote.free
            ? tr('Listing is free: it goes live as soon as our team approves it.')
            : quote.oneTime
              ? tr('The one-time listing fee is invoiced once our team approves it; pay it and the development goes live and stays up.')
              : tr('The first month is invoiced once our team approves it; pay it and the development goes live. It then renews monthly.') })}
        </p>
      </div>}
    </div>
  );
}

/**
 * Agent listings only: who the developer is (they need not be on e-resi),
 * the agent's confirmation that they may market it, and an optional mandate
 * letter. Reviewed by our team before the listing goes live.
 */
function AgentListingFields({
  value, onChange,
}: {
  value: { developerName: string; authority: boolean; mandateUrl: string; mandateName: string };
  onChange: (v: { developerName: string; authority: boolean; mandateUrl: string; mandateName: string }) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  async function onFile(file?: File) {
    if (!file) return;
    setErr('');
    setUploading(true);
    try {
      const up = await uploadFile(file, 'documents');
      onChange({ ...value, mandateUrl: up.url, mandateName: file.name });
    } catch (e) {
      setErr(e instanceof Error ? tr(e.message) : tr('Upload failed'));
    } finally {
      setUploading(false);
    }
  }
  return (
    <div className="mb-6 rounded-3xl border border-[#dadce0] bg-white p-6">
      <h2 className="text-[17px] font-medium text-[#202124]">{tr('Developer & authority')}</h2>
      <p className="mt-1 text-[13.5px] text-[#5f6368]">
        {tr('You\'re listing this development as an agent. Buyers see it as marketed by you; the developer doesn\'t need to be on e-resi.')}
      </p>
      <label htmlFor="agent-dev-name" className="mt-4 block text-[13px] font-medium text-[#5f6368]">{tr('Developer\'s name *')}</label>
      <input id="agent-dev-name" value={value.developerName} maxLength={120}
        onChange={(e) => onChange({ ...value, developerName: e.target.value })}
        placeholder={tr('e.g. Acme Developers Ltd')}
        className="mt-1.5 w-full rounded-xl border border-[#dadce0] px-3.5 py-2.5 text-[15px] text-[#202124] outline-none focus:border-[#1a73e8]" />
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#dadce0] p-3.5">
        <input type="checkbox" checked={value.authority} onChange={(e) => onChange({ ...value, authority: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-[#1a73e8]" />
        <span className="text-[14px] leading-relaxed text-[#3c4043]">
          {tr('I confirm I\'m authorised by the developer (or owner) to market and sell this development. *')}
        </span>
      </label>
      <div className="mt-4">
        <p className="text-[13px] font-medium text-[#5f6368]">{tr('Mandate or authority letter')} <span className="font-normal text-[#80868b]">{tr('(optional — speeds up review)')}</span></p>
        {value.mandateUrl ? (
          <div className="mt-1.5 flex items-center justify-between rounded-xl border border-[#4A80F5]/40 bg-[#EAF1FE] px-3.5 py-2.5">
            <span className="truncate text-[14px] text-[#2E5BD7]">{value.mandateName || tr('Uploaded')}</span>
            <button type="button" onClick={() => onChange({ ...value, mandateUrl: '', mandateName: '' })} className="ml-2 text-[13px] font-medium text-[#2E5BD7]">{tr('Remove')}</button>
          </div>
        ) : (
          <label className="mt-1.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50 px-3.5 py-3 text-[14px] text-gray-500 hover:border-[#4A80F5] hover:text-[#4A80F5]">
            {uploading ? tr('Uploading…') : tr('Upload PDF or image')}
            <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        )}
        {err && <p className="mt-1.5 text-[13px] text-[#c5221f]">{tr(err)}</p>}
      </div>
    </div>
  );
}
