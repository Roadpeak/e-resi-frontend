'use client';

import { usePropertyPaths } from '../../../../../../../components/dashboard/PropertyBase';
import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MaterialIcon } from '../../../../../../../components/dashboard/MaterialIcon';
import { propertiesApi } from '../../../../../../../lib/api/properties';
import { ApiError } from '../../../../../../../lib/api/client';
import {
  BRAND_FONTS,
  DEFAULT_BRAND_COLOR,
  DEFAULT_CTA_LABEL,
  HERO_STYLES,
  NAVBAR_STYLES,
  NAVBAR_THEMES,
  SECTIONS,
  THEME_PRESETS,
  buildTheme,
  navbarPalette,
  contrastRatio,
  parseHex,
  type SectionCopy,
} from '../../../../../../../lib/branding/theme';
import { MINI_SITE_TEMPLATES } from '../../../../../../../lib/branding/templates';
import {
  draftFromProperty,
  previewSrcFor,
  type MiniSiteDraft,
} from '../../../../../../../lib/branding/mini-site-draft';
import { revalidateMiniSite } from '../../../../../../../lib/actions/revalidate-mini-site';
import { cn } from '../../../../../../../lib/utils';
import {
  groupUnitsByType,
  priceDisplayFor,
  typePriceLabel,
  typeSizeLabel,
  type PriceDisplay,
} from '../../../../../../../lib/units/unit-types';
import type { Unit } from '../../../../../../../lib/types';
import { tr } from '../../../../../../../lib/i18n';

/**
 * The four ways a price can be published, worded for the developer rather
 * than named after the stored value.
 */
const PRICE_DISPLAY_OPTIONS: Array<{ key: PriceDisplay; label: string }> = [
  { key: 'from', label: 'Starting price' },
  { key: 'range', label: 'Price range' },
  { key: 'exact', label: 'Exact per unit' },
  { key: 'hidden', label: 'On request' },
];

const cardCls = 'rounded-3xl border border-[#dadce0] bg-white p-5';
const copyFieldCls =
  'w-full rounded-lg border border-[#dadce0] bg-white px-3 py-2 text-[13px] text-[#202124] outline-none transition-colors placeholder:text-[#9aa0a6] focus:border-[#1a73e8]';

type Draft = MiniSiteDraft;

export default function CustomiseMiniSite() {
  const { base } = usePropertyPaths();
  const { slug, template: templateParam } = useParams<{ slug: string; template: string }>();
  const queryClient = useQueryClient();
  // The template being customised comes from the URL: each template has its
  // own customise page, reached from the gallery's Customise button.
  const template = MINI_SITE_TEMPLATES.find((t) => t.key === templateParam?.toUpperCase()) ?? null;

  const { data: property, isLoading } = useQuery({
    queryKey: ['property', slug],
    queryFn: () => propertiesApi.get(slug),
  });

  const [draft, setDraft] = useState<Draft | null>(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  /** Bumped to remount the preview iframe — see the save handler. */
  const [previewNonce, setPreviewNonce] = useState(0);
  /**
   * Set when the browser refuses to frame the preview. A blocked frame just
   * renders blank, which reads as a broken editor — so say what happened and
   * offer the same preview in a new tab instead.
   */
  const [previewBlocked, setPreviewBlocked] = useState(false);
  /** Section id whose wording is being edited, or null. */
  const [editingCopy, setEditingCopy] = useState<string | null>(null);

  // Seed the draft once the development loads. Falling back to the developer's
  // own defaults means an unbranded development still opens on their colours
  // rather than on ours.
  useEffect(() => {
    if (!property || draft || !template) return;
    // Start from what is saved, with this page's template swapped in.
    setDraft({ ...draftFromProperty(property), templateKey: template.key });
  }, [property, draft, template]);

  const theme = useMemo(
    () => buildTheme(draft?.brandColor, draft?.brandFont),
    [draft?.brandColor, draft?.brandFont],
  );

  // Derived from the development's own inventory, so the list here is exactly
  // the list a buyer sees — no separate typology for a developer to maintain
  // or to let drift.
  const unitTypes = useMemo(
    () => groupUnitsByType(((property as { units?: Unit[] } | undefined)?.units) ?? []),
    [property],
  );

  const save = useMutation({
    mutationFn: async () => {
      const result = await propertiesApi.updateBranding(slug, draft!);
      // Flush the public page's cache immediately. Without this the mini-site
      // keeps serving its previous version for up to a minute, so a developer
      // who saves and opens their live page sees the old design and reasonably
      // concludes the save failed.
      //
      // Deliberately not fatal: the branding is already saved by this point,
      // and the page would refresh itself within the revalidation window
      // anyway. Failing the save over a cache flush would be worse than
      // serving one stale minute.
      try {
        await revalidateMiniSite(slug);
      } catch {
        // Ignored — see above.
      }
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['property', slug] });
      setError('');
      setToast(tr('Saved — {label} is now live on your mini-site', { label: tr(template?.label) ?? tr('this template') }));
      setTimeout(() => setToast(''), 4000);
      // Remount the iframe rather than calling contentWindow.location
      // .reload(): touching the frame's location throws SecurityError the
      // moment the browser treats it as cross-origin, which is what happens
      // whenever framing is blocked. Changing the key reloads it without ever
      // reaching inside.
      setPreviewNonce((n) => n + 1);
    },
    onError: (e) => setError(e instanceof ApiError ? tr(e.message) : tr('Could not save')),
  });

  if (!template) {
    return (
      <div className="py-16 text-center">
        <p className="text-[14px] text-[#5f6368]">{tr('That template doesn\'t exist.')}</p>
        <Link href={`${base}/${slug}/customise`} className="mt-3 inline-block text-[14px] font-medium text-[#1a73e8] hover:underline">
          {tr('Browse templates')}
        </Link>
      </div>
    );
  }
  if (isLoading || !draft) {
    return <p className="py-16 text-center text-[14px] text-[#5f6368]">{tr('Loading…')}</p>;
  }
  if (!property) {
    return <p className="py-16 text-center text-[14px] text-[#5f6368]">{tr('Development not found.')}</p>;
  }

  // Templates other than Classic that don't opt in keep their designed type.
  const fontsLocked = template.key !== 'CLASSIC' && !template.fontsFollowBrand && !!template.ownsNav;
  const isLive = ((property as { templateKey?: string }).templateKey || 'CLASSIC') === template.key;
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });

  /**
   * Patch one field of one section's copy. Blank values are kept in the draft
   * so the input stays controlled; the API prunes them on save, since a blank
   * and an absent field mean the same thing to the renderer.
   */
  const setCopy = (id: string, field: keyof SectionCopy, value: string) => {
    setDraft({
      ...draft!,
      sectionCopy: {
        ...draft!.sectionCopy,
        [id]: { ...(draft!.sectionCopy[id] ?? {}), [field]: value },
      },
    });
  };

  const toggleSection = (id: string) => {
    const hidden = draft.hiddenSections.includes(id)
      ? draft.hiddenSections.filter((x) => x !== id)
      : [...draft.hiddenSections, id];
    set({ hiddenSections: hidden });
  };

  const move = (id: string, dir: -1 | 1) => {
    const order = [...draft.sectionOrder];
    const i = order.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    set({ sectionOrder: order });
  };

  // One definition shared by the iframe and the blocked-frame fallback, so a
  // developer who has to open the preview in a tab sees the same unsaved edits.
  const previewSrc = previewSrcFor(slug, draft, previewNonce);

  // A developer can still type a pale colour; we warn rather than block, and
  // the rendered theme darkens link text automatically so it stays readable.
  const colourValid = !!parseHex(draft.brandColor);
  const lowContrast = colourValid && contrastRatio(draft.brandColor, '#ffffff') < 2;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href={`${base}/${slug}/customise`}
            className="inline-flex items-center gap-1 text-[13px] text-[#5f6368] transition-colors hover:text-[#202124]"
          >
            <MaterialIcon name="arrow_back" className="text-[16px]" />
            {tr('All templates')}
          </Link>
          <h1 className="mt-2 flex flex-wrap items-center gap-2 text-[26px] font-normal text-[#202124]">
            {tr('Customise {label}', { label: tr(template.label) })}
            {isLive ? (
              <span className="rounded-full bg-[#e6f4ea] px-2.5 py-0.5 text-[12px] font-medium text-[#188038]">{tr('Live on your page')}</span>
            ) : (
              <span className="rounded-full bg-[#f1f3f4] px-2.5 py-0.5 text-[12px] font-medium text-[#5f6368]">{tr('Not applied yet')}</span>
            )}
          </h1>
          <p className="max-w-[70ch] text-[14px] text-[#5f6368]">
            {tr('{note} The preview is the real page with your content.{x}', { note: tr(template.note), x: !isLive && ' ' + tr('Saving applies this template to your live page.') })}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`/${slug}`}
            target="_blank"
            rel="noreferrer noopener"
            className="rounded-full border border-[#dadce0] px-4 py-2 text-[14px] font-medium text-[#202124] transition-colors hover:bg-[#f1f3f4]"
          >
            {tr('Open live page')}
          </a>
          <button
            type="button"
            onClick={() => { setError(''); save.mutate(); }}
            disabled={save.isPending || !colourValid}
            className="rounded-full bg-[#1a73e8] px-5 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc] disabled:opacity-40"
          >
            {save.isPending ? tr('Saving…') : isLive ? tr('Save changes') : tr('Save & apply')}
          </button>
        </div>
      </div>

      {toast && <p className="rounded-2xl bg-[#e6f4ea] px-4 py-3 text-[14px] text-[#188038]">{tr(toast)}</p>}
      {error && <p className="rounded-2xl bg-[#fce8e6] px-4 py-3 text-[14px] text-[#c5221f]">{tr(error)}</p>}

      <div className="grid gap-5 lg:grid-cols-5">
        {/* ── Controls ── */}
        <div className="space-y-5 lg:col-span-2">

          {/* Presets first: most developers click one and stop, which is the
              point — the default must never be embarrassing. */}
          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Start from a look')}</h2>
            <p className="mb-4 text-[13px] text-[#5f6368]">
              {tr('Pick one, then fine-tune below if you want to.')}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {THEME_PRESETS.map((p) => {
                const active = draft.brandColor.toLowerCase() === p.color && draft.brandFont === p.font;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => set({ brandColor: p.color, brandFont: p.font })}
                    className={cn(
                      'flex items-center gap-2.5 rounded-2xl border p-3 text-left transition-colors cursor-pointer',
                      active ? 'border-[#1a73e8] bg-[#e8f0fe]' : 'border-[#dadce0] hover:bg-[#f8f9fa]',
                    )}
                  >
                    <span
                      className="h-8 w-8 shrink-0 rounded-lg"
                      style={{ backgroundColor: p.color }}
                    />
                    <span className="text-[14px] font-medium text-[#202124]">{tr(p.label)}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Colour */}
          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Brand colour')}</h2>
            {template.fontsFollowBrand ? (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] text-[#5f6368]">
                  {draft.brandColor.toLowerCase() === DEFAULT_BRAND_COLOR
                    ? tr('Using {label}\'s own colours. Pick a colour to make it yours.', { label: tr(template.label) })
                    : tr('{label}\'s accents follow this colour.', { label: tr(template.label) })}
                </p>
                {draft.brandColor.toLowerCase() !== DEFAULT_BRAND_COLOR && (
                  <button
                    type="button"
                    onClick={() => set({ brandColor: DEFAULT_BRAND_COLOR })}
                    className="cursor-pointer text-[13px] font-medium text-[#1a73e8] hover:underline"
                  >
                    {tr('Use {label}\'s own colours', { label: tr(template.label) })}
                  </button>
                )}
              </div>
            ) : (
              <div className="mb-4" />
            )}
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={colourValid ? draft.brandColor : DEFAULT_BRAND_COLOR}
                onChange={(e) => set({ brandColor: e.target.value })}
                aria-label={tr('Brand colour')}
                className="h-11 w-14 cursor-pointer rounded-xl border border-[#dadce0] bg-white p-1"
              />
              <input
                value={draft.brandColor}
                onChange={(e) => set({ brandColor: e.target.value })}
                spellCheck={false}
                className={cn(
                  'h-11 flex-1 rounded-xl border px-3 font-mono text-[14px] outline-none',
                  colourValid ? 'border-[#dadce0] focus:border-[#1a73e8]' : 'border-[#c5221f]',
                )}
              />
            </div>
            {!colourValid && (
              <p className="mt-2 text-[12px] text-[#c5221f]">{tr('Enter a hex colour like #1a73e8.')}</p>
            )}
            {lowContrast && (
              <p className="mt-2 text-[12px] text-[#b06000]">
                {tr('This colour is very light. Buttons will still be readable — we darken text automatically — but a deeper shade usually looks better.')}
              </p>
            )}

            {/* Derived palette, so the single input visibly produces a set. */}
            <div className="mt-4 flex gap-2">
              {[
                { label: tr('Buttons'), c: theme.color },
                { label: tr('Hover'), c: theme.hover },
                { label: tr('Text'), c: theme.text },
                { label: tr('Tint'), c: theme.subtle },
              ].map((s) => (
                <div key={s.label} className="flex-1">
                  <div
                    className="h-9 rounded-lg border border-black/5"
                    style={{ backgroundColor: s.c }}
                  />
                  <p className="mt-1 text-center text-[11px] text-[#5f6368]">{tr(s.label)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Typeface */}
          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Typeface')}</h2>
            <p className="mb-4 text-[13px] text-[#5f6368]">
              {fontsLocked
                ? tr('{label} is designed around its own typefaces, so this setting doesn\'t change it.', { label: tr(template.label) })
                : template.fontsFollowBrand
                  ? tr('{label} uses its own type until you choose another.', { label: tr(template.label) })
                  : tr('A short curated set — each pairing is tested against real tours.')}
            </p>
            {!fontsLocked && (
            <div className="space-y-2">
              {BRAND_FONTS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => set({ brandFont: f.key })}
                  className={cn(
                    'w-full rounded-2xl border p-3 text-left transition-colors cursor-pointer',
                    draft.brandFont === f.key
                      ? 'border-[#1a73e8] bg-[#e8f0fe]'
                      : 'border-[#dadce0] hover:bg-[#f8f9fa]',
                  )}
                >
                  {template.fontsFollowBrand && f.key === 'MODERN' ? (
                    <>
                      <p className="text-[15px] text-[#202124]" style={{ fontFamily: template.fonts.display ?? template.fonts.heading }}>
                        {tr('{label}\'s own type', { label: tr(template.label) })}
                      </p>
                      <p className="text-[12px] text-[#5f6368]">{tr('The typefaces this template was designed with.')}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[15px] text-[#202124]" style={{ fontFamily: f.heading }}>
                        {tr(f.label)}
                      </p>
                      <p className="text-[12px] text-[#5f6368]">{tr(f.note)}</p>
                    </>
                  )}
                </button>
              ))}
            </div>
            )}
          </section>

          {/* Navbar */}
          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Navigation bar')}</h2>
            {template.ownsNav ? (
              <p className="text-[13px] leading-relaxed text-[#5f6368]">
                {tr('{label} has its own navigation, designed with the rest of the page. It follows your brand colour where the design uses an accent, and lists only the sections you show.', { label: tr(template.label) })}
              </p>
            ) : (
            <>
            <p className="mb-4 text-[13px] text-[#5f6368]">
              {tr('How the bar at the top of your page looks.')}
            </p>

            <div className="space-y-2">
              {NAVBAR_STYLES.map((n) => (
                <button
                  key={n.key}
                  type="button"
                  onClick={() => set({ navbarStyle: n.key })}
                  className={cn(
                    'w-full rounded-2xl border p-3 text-left transition-colors cursor-pointer',
                    draft.navbarStyle === n.key
                      ? 'border-[#1a73e8] bg-[#e8f0fe]'
                      : 'border-[#dadce0] hover:bg-[#f8f9fa]',
                  )}
                >
                  <p className="text-[14px] font-medium text-[#202124]">{tr(n.label)}</p>
                  <p className="text-[12px] text-[#5f6368]">{tr(n.note)}</p>
                </button>
              ))}
            </div>

            <p className="mt-4 mb-2 text-[12px] uppercase tracking-wide text-[#5f6368]">
              {tr('Bar colour')}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {NAVBAR_THEMES.map((t) => {
                // Show the actual resulting bar, not a label — a swatch is a
                // faster read than the word "Dark".
                const pal = navbarPalette(t.key, draft.brandColor);
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => set({ navbarTheme: t.key })}
                    title={tr(t.note)}
                    className={cn(
                      'rounded-2xl border p-2 text-left transition-colors cursor-pointer',
                      draft.navbarTheme === t.key
                        ? 'border-[#1a73e8] bg-[#e8f0fe]'
                        : 'border-[#dadce0] hover:bg-[#f8f9fa]',
                    )}
                  >
                    <span
                      className="mb-1.5 flex h-7 items-center justify-center rounded-lg text-[10px] font-semibold"
                      style={{
                        backgroundColor: pal.background,
                        color: pal.foreground,
                        border: `1px solid ${pal.border}`,
                      }}
                    >
                      {tr('Aa')}
                    </span>
                    <span className="block text-[12px] font-medium text-[#202124]">{tr(t.label)}</span>
                  </button>
                );
              })}
            </div>
            </>
            )}
          </section>

          {/* Hero + CTA */}
          <section className={cardCls}>
            <h2 className="mb-4 text-[16px] font-medium text-[#202124]">{tr('Opening & call to action')}</h2>
            {/*
              Templates with a signature opening render their own hero, so
              these three would do nothing. Saying so beats leaving a developer
              clicking a control that silently has no effect.
            */}
            {template.ownsHero && (
              <p className="mb-3 rounded-xl bg-[#f1f3f4] px-3 py-2.5 text-[12px] leading-relaxed text-[#5f6368]">
                {tr('The {label} template brings its own opening — {heroNote} The fade and button wording below still apply.', { label: <span className="font-medium">{tr(template.label)}</span>, heroNote: tr(template.heroNote.toLowerCase()) })}
              </p>
            )}
            {!template.ownsHero && (
            <div className="space-y-2">
              {HERO_STYLES.map((h) => (
                <button
                  key={h.key}
                  type="button"
                  onClick={() => set({ heroStyle: h.key })}
                  className={cn(
                    'w-full rounded-2xl border p-3 text-left transition-colors cursor-pointer',
                    draft.heroStyle === h.key
                      ? 'border-[#1a73e8] bg-[#e8f0fe]'
                      : 'border-[#dadce0] hover:bg-[#f8f9fa]',
                  )}
                >
                  <p className="text-[14px] font-medium text-[#202124]">{tr(h.label)}</p>
                  <p className="text-[12px] text-[#5f6368]">{tr(h.note)}</p>
                </button>
              ))}
            </div>
            )}

            {/* The overlay is what keeps the status chips legible over a
                photograph, so turning it off is offered next to the hero
                choice rather than buried — a developer should see the two
                decisions together. */}
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#dadce0] p-3">
              <input
                type="checkbox"
                checked={draft.heroOverlay}
                onChange={(e) => set({ heroOverlay: e.target.checked })}
                className="mt-0.5 h-4 w-4 cursor-pointer accent-[#1a73e8]"
              />
              <span>
                <span className="block text-[14px] font-medium text-[#202124]">
                  {tr('Fade the hero image into the page')}
                </span>
                <span className="block text-[12px] text-[#5f6368]">
                  {tr('Softens the top and bottom of the image. Turn it off to show the render exactly as shot — the status chips then sit directly on the photograph.')}
                </span>
              </span>
            </label>

            <label className="mt-4 block text-[12px] uppercase tracking-wide text-[#5f6368]">
              {tr('Button wording')}
            </label>
            <input
              value={draft.ctaLabel}
              onChange={(e) => set({ ctaLabel: e.target.value })}
              maxLength={40}
              placeholder={tr(DEFAULT_CTA_LABEL)}
              className="mt-1 h-11 w-full rounded-xl border border-[#dadce0] px-3 text-[14px] outline-none focus:border-[#1a73e8]"
            />
            <p className="mt-1 text-[12px] text-[#5f6368]">
              {tr('e.g. “Request price list”, “Join the pre-launch”.')}
            </p>
          </section>

          {/* Sections */}
          <section className={cardCls}>
            <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Sections')}</h2>
            <p className="mb-4 text-[13px] text-[#5f6368]">
              {tr('Reorder or hide. Some developments lead with units, others with location.')}
            </p>
            <ul className="space-y-1.5">
              {draft.sectionOrder.map((id, i) => {
                const meta = SECTIONS.find((s) => s.id === id);
                if (!meta) return null;
                const locked = 'alwaysOn' in meta && meta.alwaysOn;
                const hidden = draft.hiddenSections.includes(id);
                const copy = draft.sectionCopy[id] ?? {};
                const customised = Object.values(copy).some((v) => (v ?? '').trim());
                return (
                  <Fragment key={id}>
                  <li className="flex items-center gap-2 rounded-xl border border-[#dadce0] px-3 py-2">
                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => move(id, -1)}
                        disabled={i === 0}
                        aria-label={tr('Move {label} up', { label: tr(meta.label) })}
                        className="text-[#5f6368] disabled:opacity-25 cursor-pointer"
                      >
                        <MaterialIcon name="keyboard_arrow_up" className="text-[16px]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(id, 1)}
                        disabled={i === draft.sectionOrder.length - 1}
                        aria-label={tr('Move {label} down', { label: tr(meta.label) })}
                        className="text-[#5f6368] disabled:opacity-25 cursor-pointer"
                      >
                        <MaterialIcon name="keyboard_arrow_down" className="text-[16px]" />
                      </button>
                    </div>
                    <span
                      className={cn(
                        'flex-1 text-[14px]',
                        hidden ? 'text-[#80868b] line-through' : 'text-[#202124]',
                      )}
                    >
                      {tr(meta.label)}
                    </span>
                    {/* Only offered on visible sections: editing wording for
                        something nobody will see is a trap, not a feature. */}
                    {!hidden && (
                      <button
                        type="button"
                        onClick={() => setEditingCopy(editingCopy === id ? null : id)}
                        className={cn(
                          'cursor-pointer',
                          customised ? 'text-[#1a73e8]' : 'text-[#5f6368] hover:text-[#202124]',
                        )}
                        aria-label={tr('Edit wording for {label}', { label: tr(meta.label) })}
                        aria-expanded={editingCopy === id}
                        title={customised ? tr('Custom wording set') : tr('Edit wording')}
                      >
                        <MaterialIcon name="edit_note" className="text-[19px]" />
                      </button>
                    )}
                    {locked ? (
                      <span className="text-[11px] text-[#5f6368]">{tr('always shown')}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleSection(id)}
                        className="text-[#5f6368] hover:text-[#202124] cursor-pointer"
                        aria-label={hidden ? tr('Show {label}', { label: tr(meta.label) }) : tr('Hide {label}', { label: tr(meta.label) })}
                      >
                        <MaterialIcon
                          name={hidden ? 'visibility_off' : 'visibility'}
                          className="text-[18px]"
                        />
                      </button>
                    )}
                  </li>

                  {editingCopy === id && (
                    <li className="rounded-xl border border-[#dadce0] bg-[#f8f9fa] p-3">
                      <p className="mb-3 text-[12px] leading-relaxed text-[#5f6368]">
                        {tr('Leave a field blank to keep the wording your template already uses.')}
                      </p>
                      <div className="space-y-2.5">
                        <input
                          value={copy.heading ?? ''}
                          onChange={(e) => setCopy(id, 'heading', e.target.value)}
                          maxLength={80}
                          placeholder={tr('Heading')}
                          className={copyFieldCls}
                        />
                        <textarea
                          value={copy.body ?? ''}
                          onChange={(e) => setCopy(id, 'body', e.target.value)}
                          maxLength={300}
                          rows={2}
                          placeholder={tr('Short intro (optional)')}
                          className={cn(copyFieldCls, 'resize-none')}
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            value={copy.ctaLabel ?? ''}
                            onChange={(e) => setCopy(id, 'ctaLabel', e.target.value)}
                            maxLength={40}
                            placeholder={tr('Button label')}
                            className={copyFieldCls}
                          />
                          <input
                            value={copy.ctaHref ?? ''}
                            onChange={(e) => setCopy(id, 'ctaHref', e.target.value)}
                            maxLength={500}
                            placeholder="https://… or #booking"
                            className={copyFieldCls}
                          />
                        </div>
                        {/* A label without a destination renders nothing, so
                            say why rather than letting it silently vanish. */}
                        {!!copy.ctaLabel?.trim() !== !!copy.ctaHref?.trim() && (
                          <p className="text-[12px] text-[#b06000]">
                            {tr('A button needs both a label and a link to appear.')}
                          </p>
                        )}
                      </div>
                    </li>
                  )}
                  </Fragment>
                );
              })}
            </ul>
          </section>

          {/* Unit type pricing */}
          {unitTypes.length > 0 && (
            <section className={cardCls}>
              <h2 className="mb-1 text-[16px] font-medium text-[#202124]">{tr('Unit pricing')}</h2>
              <p className="mb-4 text-[13px] text-[#5f6368]">
                {tr('How each layout’s price appears to buyers. This changes what is shown, never what a unit costs.')}
              </p>

              <ul className="space-y-3">
                {unitTypes.map((type) => {
                  const mode = priceDisplayFor(type.key, draft.unitPriceDisplay);
                  return (
                    <li key={type.key} className="rounded-xl border border-[#dadce0] p-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-[14px] font-medium text-[#202124]">
                          {tr(type.label)}
                        </span>
                        <span className="text-[12px] text-[#5f6368]">
                          {type.units.length} {type.units.length === 1 ? tr('unit') : tr('units')}
                          {typeSizeLabel(type) ? ` · ${typeSizeLabel(type)}` : ''}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {PRICE_DISPLAY_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            onClick={() =>
                              set({
                                unitPriceDisplay: {
                                  ...draft.unitPriceDisplay,
                                  [type.key]: opt.key,
                                },
                              })
                            }
                            className={cn(
                              'cursor-pointer rounded-lg border px-2.5 py-1 text-[12px] transition-colors',
                              mode === opt.key
                                ? 'border-[#1a73e8] bg-[#e8f0fe] text-[#1a73e8]'
                                : 'border-[#dadce0] text-[#5f6368] hover:border-[#9aa0a6]',
                            )}
                          >
                            {tr(opt.label)}
                          </button>
                        ))}
                      </div>

                      {/* The actual string a buyer will read, so the choice is
                          judged on its result rather than on its name. */}
                      <p className="mt-2 text-[12px] text-[#5f6368]">
                        {tr('Buyers see:')}{' '}
                        <span className="font-medium text-[#202124]">
                          {typePriceLabel(type, mode) ?? tr('Price on request')}
                        </span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* ── Live preview ──
            The real page in an iframe, not a mock: what they approve here is
            exactly what their buyers will open. */}
        <div className="lg:col-span-3">
          <div className="sticky top-6">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[13px] font-medium text-[#5f6368]">{tr('Live preview')}</p>
              <button
                type="button"
                onClick={() => setPreviewNonce((n) => n + 1)}
                className="flex items-center gap-1 text-[13px] text-[#1a73e8] hover:underline cursor-pointer"
              >
                <MaterialIcon name="refresh" className="text-[15px]" />
                {tr('Refresh')}
              </button>
            </div>

            {/* A dedicated /preview route, not the public page with a query
                param: reading searchParams on /[slug] opted it out of static
                generation, making every buyer's page slower to serve this
                editor. The preview renders the same components. */}
            {previewBlocked ? (
              <div className="rounded-3xl border border-[#dadce0] bg-white px-6 py-16 text-center">
                <MaterialIcon name="visibility_off" size={26} className="text-[#80868b]" />
                <p className="mt-2 text-[15px] text-[#5f6368]">
                  {tr('The preview can\'t be shown inline here.')}
                </p>
                <a
                  href={previewSrc}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-4 inline-block rounded-full bg-[#1a73e8] px-5 py-2 text-[14px] font-medium text-white transition-colors hover:bg-[#1765cc]"
                >
                  {tr('Open preview in a new tab')}
                </a>
              </div>
            ) : (
            <div className="overflow-hidden rounded-3xl border border-[#dadce0] bg-white">
              <iframe
                key={previewNonce}
                title={tr('Mini-site preview')}
                src={previewSrc}
                className="h-[76vh] w-full"
                onError={() => setPreviewBlocked(true)}
              />
            </div>
            )}
            <p className="mt-2 text-[12px] text-[#5f6368]">
              {tr('Unsaved changes appear here immediately. Buyers see them once you save.')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
