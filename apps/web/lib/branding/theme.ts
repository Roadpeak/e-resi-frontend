/**
 * Mini-site branding.
 *
 * The public development page is the developer's own sales site — shared
 * straight to their buyers on WhatsApp — so it wears their brand, not ours.
 *
 * Everything here is deliberately constrained. A developer picks a colour and
 * a curated font pairing; the tints, borders and contrasting foregrounds are
 * derived. That is the whole point: a developer who spent six figures on a
 * tour must not be able to render it unreadable, and whatever they choose has
 * to still look like a site we are willing to be associated with.
 */

import { templateFor } from './templates';

/** Fallback accent when nobody has chosen one — e-resi's own blue. */
export const DEFAULT_BRAND_COLOR = '#1a73e8';

export interface BrandFont {
  key: string;
  label: string;
  /** Display face, used for headings. */
  heading: string;
  /** Text face, used for body copy. */
  body: string;
  /** How it reads, shown in the picker so the choice is not blind. */
  note: string;
}

/**
 * Curated pairings. Free-form font input is intentionally not offered: the
 * downside of one bad choice lands on our platform's perceived quality, not
 * just on that development's page.
 */
export const BRAND_FONTS: BrandFont[] = [
  {
    key: 'MODERN',
    label: 'Modern',
    heading: 'var(--font-jakarta), system-ui, sans-serif',
    body: 'var(--font-jakarta), system-ui, sans-serif',
    note: 'Clean and neutral. Safe for any development.',
  },
  {
    key: 'LUXURY',
    label: 'Luxury',
    heading: 'var(--font-playfair), Georgia, serif',
    body: 'var(--font-inter), system-ui, sans-serif',
    note: 'Serif headings over clean text. Suits villas and premium builds.',
  },
  {
    key: 'MINIMAL',
    label: 'Minimal',
    heading: 'var(--font-inter), system-ui, sans-serif',
    body: 'var(--font-inter), system-ui, sans-serif',
    note: 'Understated and quiet. Lets the photography lead.',
  },
  {
    key: 'BOLD',
    label: 'Bold',
    heading: 'var(--font-archivo), system-ui, sans-serif',
    body: 'var(--font-inter), system-ui, sans-serif',
    note: 'Heavy, confident headings. Good for large mixed-use schemes.',
  },
];

export const DEFAULT_BRAND_FONT = 'MODERN';

export function fontFor(key?: string | null): BrandFont {
  return BRAND_FONTS.find((f) => f.key === key) ?? BRAND_FONTS[0];
}

/** One-click starting points. Most developers pick one of these and stop. */
export const THEME_PRESETS = [
  { key: 'MODERN', label: 'Modern', color: '#1a73e8', font: 'MODERN' },
  { key: 'LUXURY', label: 'Luxury', color: '#8a6d3b', font: 'LUXURY' },
  { key: 'MINIMAL', label: 'Minimal', color: '#202124', font: 'MINIMAL' },
  { key: 'BOLD', label: 'Bold', color: '#c5221f', font: 'BOLD' },
] as const;

export const HERO_STYLES = [
  {
    key: 'PHOTOS',
    label: 'Photos first',
    note: 'The name on white with three photos side by side. Works with any photos.',
  },
  {
    key: 'CINEMATIC',
    label: 'Cinematic',
    note: 'One photo or video across the whole screen, with the name on it. Needs a strong, wide picture.',
  },
  {
    key: 'SPLIT',
    label: 'Split',
    note: 'Image beside location, completion date and your call to action. Suits off-plan, where buyers want the facts first.',
  },
  {
    key: 'MINIMAL',
    label: 'Minimal',
    note: 'A short banner, so the tour and units start higher up the page.',
  },
] as const;

export const DEFAULT_HERO_STYLE = 'PHOTOS';

/**
 * Sections in their default order. `id` matches the anchor already used on the
 * page, so reordering and hiding need no changes to the section components.
 */
export const SECTIONS = [
  { id: 'overview', label: 'Overview', alwaysOn: true },
  { id: 'gallery', label: 'Gallery' },
  // One section for all three tours, and the only one.
  //
  // There used to be a `cinematic` and a `viewer3d` section as well: this
  // gateway announced the tours, and then two further blocks embedded a video
  // player and a 3D canvas inline. That meant a buyer met the same tour twice
  // in one scroll — once as an invitation, once as a widget — and the inline
  // versions were the weaker showing: a muted autoplay clip and a placeholder
  // model with dead zoom buttons, both styled light so they broke on the dark
  // templates. The tours have proper full-screen routes under /[slug]/tour/*,
  // which is where an immersive experience belongs; this section's job is to
  // send people there.
  { id: 'tours', label: 'Immersive tours' },
  { id: 'floorplans', label: 'Floor plans' },
  { id: 'units', label: 'Available units' },
  { id: 'rentals', label: 'Rentals' },
  { id: 'location', label: 'Location' },
  // House rules, what the home and the building have, the neighbourhood and
  // the climate. Sits after location because it is reference material a buyer
  // reads once they are interested, not what draws them in.
  { id: 'insights', label: 'Details & area' },
  { id: 'construction', label: 'Construction updates' },
  { id: 'booking', label: 'Book a viewing', alwaysOn: true },
] as const;

export const DEFAULT_CTA_LABEL = 'Book a viewing';

// ─── Navbar ─────────────────────────────────────────────────────────────────

export const NAVBAR_STYLES = [
  {
    key: 'SOLID',
    label: 'Solid bar',
    note: 'Full-width bar pinned to the top edge.',
  },
  {
    key: 'FLOATING',
    label: 'Floating',
    note: 'Rounded bar that floats clear of the page edges.',
  },
] as const;

export const DEFAULT_NAVBAR_STYLE = 'SOLID';

/**
 * Navbar background. LIGHT and DARK are fixed neutrals; BRAND uses the
 * development's own colour. Foreground text is derived per option rather than
 * chosen, so a dark bar can never end up with dark text on it.
 */
export const NAVBAR_THEMES = [
  { key: 'LIGHT', label: 'Light', note: 'White bar, dark text.' },
  { key: 'DARK', label: 'Dark', note: 'Near-black bar, light text.' },
  { key: 'BRAND', label: 'Brand colour', note: 'Your accent colour as the bar.' },
] as const;

export const DEFAULT_NAVBAR_THEME = 'LIGHT';

/** Resolved navbar surface: background, foreground and a matching border. */
export interface NavbarPalette {
  background: string;
  foreground: string;
  /** Text at reduced emphasis — nav links, secondary labels. */
  muted: string;
  border: string;
  /** True when the bar is dark, so children can flip their own treatments. */
  onDark: boolean;
}

export function navbarPalette(themeKey: string | null | undefined, brand: string): NavbarPalette {
  if (themeKey === 'DARK') {
    return {
      background: 'rgba(24,25,26,0.88)',
      foreground: '#ffffff',
      muted: 'rgba(255,255,255,0.72)',
      border: 'rgba(255,255,255,0.12)',
      onDark: true,
    };
  }
  if (themeKey === 'BRAND') {
    // readableOn decides the text colour, so an accent of any lightness stays
    // legible — a developer picking pale yellow gets dark text automatically.
    const fg = readableOn(brand);
    const dark = fg === '#ffffff';
    return {
      background: brand,
      foreground: fg,
      muted: dark ? 'rgba(255,255,255,0.78)' : 'rgba(32,33,36,0.72)',
      border: dark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.10)',
      onDark: dark,
    };
  }
  return {
    background: 'rgba(255,255,255,0.85)',
    foreground: '#202124',
    muted: 'rgba(32,33,36,0.62)',
    border: 'rgba(0,0,0,0.08)',
    onDark: false,
  };
}

// ─── Colour maths ───────────────────────────────────────────────────────────

function clamp(n: number) {
  return Math.min(255, Math.max(0, Math.round(n)));
}

/** #abc and #aabbcc both parse; anything else returns null rather than throwing. */
export function parseHex(hex?: string | null): { r: number; g: number; b: number } | null {
  if (!hex) return null;
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

const toHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map((v) => clamp(v).toString(16).padStart(2, '0')).join('')}`;

export function mix(hex: string, target: string, amount: number): string {
  const a = parseHex(hex);
  const b = parseHex(target);
  if (!a || !b) return hex;
  return toHex(
    a.r + (b.r - a.r) * amount,
    a.g + (b.g - a.g) * amount,
    a.b + (b.b - a.b) * amount,
  );
}

/**
 * Relative luminance, per WCAG. Used to decide whether text on the brand
 * colour should be white or near-black — the check that makes an arbitrary
 * developer-chosen colour safe to put a label on.
 */
export function luminance(hex: string): number {
  const c = parseHex(hex);
  if (!c) return 0;
  const [r, g, b] = [c.r, c.g, c.b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** White or near-black, whichever is legible on the given background. */
export function readableOn(hex: string): string {
  return contrastRatio(hex, '#ffffff') >= 4.5 ? '#ffffff' : '#202124';
}

export interface BrandTheme {
  color: string;
  /** Text colour that is legible on `color`. */
  onColor: string;
  /** Darkened variant for hover states. */
  hover: string;
  /** Very light wash for section backgrounds. */
  subtle: string;
  /** Light border tint. */
  border: string;
  /** Colour darkened enough to be legible as text on white. */
  text: string;
  font: BrandFont;
}

/**
 * Derive a full theme from a single colour, so one input yields a coherent
 * palette. `text` is darkened until it passes contrast on white — a developer
 * picking a pale yellow still gets readable links rather than invisible ones.
 */
export function buildTheme(color?: string | null, fontKey?: string | null): BrandTheme {
  const base = parseHex(color) ? (color as string) : DEFAULT_BRAND_COLOR;

  let text = base;
  let guard = 0;
  while (contrastRatio(text, '#ffffff') < 4.5 && guard < 20) {
    text = mix(text, '#000000', 0.12);
    guard += 1;
  }

  return {
    color: base,
    onColor: readableOn(base),
    hover: mix(base, '#000000', 0.14),
    subtle: mix(base, '#ffffff', 0.92),
    border: mix(base, '#ffffff', 0.75),
    text,
    font: fontFor(fontKey),
  };
}

/**
 * Theme as CSS custom properties. Applied to a wrapper element so every
 * descendant can use var(--brand) without prop-drilling, and so a server
 * component can set it with no client JS.
 */
export function themeVars(theme: BrandTheme): React.CSSProperties {
  return {
    '--brand': theme.color,
    '--brand-on': theme.onColor,
    '--brand-hover': theme.hover,
    '--brand-subtle': theme.subtle,
    '--brand-border': theme.border,
    '--brand-text': theme.text,
    '--brand-font-heading': theme.font.heading,
    '--brand-font-body': theme.font.body,
    // Only set once the developer has chosen their own colour. Templates with
    // a signature accent read var(--brand-custom, <their accent>), so they
    // keep their own look until a colour is picked, then follow it.
    ...(theme.color.toLowerCase() !== DEFAULT_BRAND_COLOR.toLowerCase()
      ? { '--brand-custom': theme.color, '--brand-custom-on': theme.onColor }
      : {}),
  } as React.CSSProperties;
}

/** Property branding as it arrives from the API, with developer fallbacks. */
/**
 * Developer-supplied wording for one section. Every field optional — blank
 * falls back to the template's own copy, which is what keeps a development
 * that has customised nothing rendering exactly as before.
 */
export interface SectionCopy {
  heading?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
}

export interface BrandingSource {
  brandColor?: string | null;
  brandFont?: string | null;
  /** Mini-site template key — see lib/branding/templates.ts. */
  templateKey?: string | null;
  heroStyle?: string | null;
  sectionOrder?: string[] | null;
  hiddenSections?: string[] | null;
  /** Per-section copy overrides, keyed by section id. */
  sectionCopy?: Record<string, SectionCopy> | null;
  /** How each unit type's price is shown, keyed by unit type key. */
  unitPriceDisplay?: Record<string, string> | null;
  ctaLabel?: string | null;
  whiteLabel?: boolean | null;
  navbarStyle?: string | null;
  navbarTheme?: string | null;
  /**
   * Whether the hero keeps its gradient overlay. Nullable and defaulting to
   * true so existing developments are untouched — a developer opts out.
   */
  heroOverlay?: boolean | null;
  developer?: {
    brandColor?: string | null;
    brandFont?: string | null;
    templateKey?: string | null;
  } | null;
}

/**
 * Resolve the effective branding for a development: its own values first, the
 * developer's defaults next, ours last. This is what lets a developer brand
 * ten projects by setting two fields once.
 */
export function resolveBranding(src: BrandingSource) {
  const color = src.brandColor || src.developer?.brandColor || DEFAULT_BRAND_COLOR;
  const fontKey = src.brandFont || src.developer?.brandFont || DEFAULT_BRAND_FONT;
  const theme = buildTheme(color, fontKey);

  const hidden = new Set(src.hiddenSections ?? []);
  /**
   * A saved order predates any section added since it was saved, so missing
   * ids are merged back in rather than dropped.
   *
   * They are placed where SECTIONS puts them, not appended. Appending was fine
   * while new sections were incidental, but it would file a headline section
   * after the booking form for every development that had ever saved an order
   * — the developments most likely to have one.
   */
  const ordered = src.sectionOrder?.length
    ? (() => {
        const saved = src.sectionOrder!.filter((id) => SECTIONS.some((s) => s.id === id));
        const out = [...saved];
        SECTIONS.forEach((section, i) => {
          if (out.includes(section.id)) return;
          // Anchor to the nearest earlier section the developer did save, so
          // the new section lands in its canonical neighbourhood.
          const prior = SECTIONS.slice(0, i).map((s) => s.id).filter((id) => out.includes(id)).pop();
          const at = prior ? out.indexOf(prior) + 1 : 0;
          out.splice(at, 0, section.id);
        });
        return out;
      })()
    : SECTIONS.map((s) => s.id);

  const template = templateFor(src.templateKey || src.developer?.templateKey);

  return {
    theme,
    template,
    /**
     * A template with a signature opening owns the hero outright; the plainer
     * ones defer to whatever heroStyle the developer picked. Resolved here so
     * neither the page nor the preview has to know the rule.
     */
    heroStyle: src.heroStyle || DEFAULT_HERO_STYLE,
    ctaLabel: src.ctaLabel || DEFAULT_CTA_LABEL,
    whiteLabel: !!src.whiteLabel,
    navbarStyle: src.navbarStyle || DEFAULT_NAVBAR_STYLE,
    navbarTheme: src.navbarTheme || DEFAULT_NAVBAR_THEME,
    navbar: navbarPalette(src.navbarTheme || DEFAULT_NAVBAR_THEME, theme.color),
    // Defaults on: the overlay is what keeps overlaid chips legible, so it
    // stays unless a developer deliberately turns it off for a render that
    // does not need it.
    heroOverlay: src.heroOverlay !== false,
    /**
     * Developer copy keyed by section id.
     *
     * A plain object rather than a lookup function: this crosses into client
     * components, and React cannot serialise a function across that boundary —
     * passing one threw at render and blanked the whole page.
     */
    sectionCopy: (src.sectionCopy ?? {}) as Record<string, SectionCopy>,
    /**
     * Per-unit-type price presentation. Only choices differing from the
     * default are stored, so an absent key is normal rather than missing data.
     */
    unitPriceDisplay: (src.unitPriceDisplay ?? {}) as Record<string, string>,
    /** Section ids to render, in order, with hidden ones removed. */
    sections: ordered.filter((id) => {
      const meta = SECTIONS.find((s) => s.id === id);
      if (!meta) return false;
      return 'alwaysOn' in meta && meta.alwaysOn ? true : !hidden.has(id);
    }),
    isHidden: (id: string) => hidden.has(id),
  };
}
