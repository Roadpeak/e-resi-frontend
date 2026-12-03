/**
 * How each template dresses the sections every development has: tours, location,
 * amenities, climate and booking.
 *
 * The templates share what these sections know and do. They must not share how
 * they look, or twenty designs all end the same way. Each entry picks one of
 * several real layouts per section and sets the template's own ground, lettering,
 * corners and words. No two templates have the same set.
 */

export type ToursLayout = 'stage' | 'columns' | 'mosaic' | 'index' | 'cards' | 'split';
export type LocationLayout = 'sheet' | 'split' | 'ruler' | 'headline' | 'ledger' | 'orbit';
export type AmenitiesLayout = 'tiles' | 'prose' | 'groups' | 'cloud' | 'photo' | 'table';
export type ClimateLayout = 'capsules' | 'strip' | 'line' | 'dial';
export type BookingLayout = 'split' | 'sentence' | 'overlay' | 'contact' | 'ledger' | 'card';

export interface Skin {
  dark: boolean;
  ground: string;
  panel: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentOn: string;
  /** The accent where it is used for words, so it must be readable on the ground. */
  link: string;
  /** Corners, in px: of pictures and panels, and of buttons. */
  radius: number;
  button: number;
  width: number;
  heading: { size: string; weight: number; tracking: string; leading: number; upper?: boolean; italicTail?: boolean; center?: boolean };
  /** The small line over a heading. */
  label: 'none' | 'caps' | 'dot' | 'pill' | 'star' | 'number';
  field: 'box' | 'line' | 'soft';
  /** Laid over Google's map so it belongs to the page. */
  map: string;
  layouts: { tours: ToursLayout; location: LocationLayout; amenities: AmenitiesLayout; climate: ClimateLayout; booking: BookingLayout };
  words: { tours: string; location: string; amenities: string; climate: string; booking: string };
}

const ACCENT = 'var(--tpl-accent, var(--brand))';
const ACCENT_ON = 'var(--tpl-accent-on, var(--brand-on))';

const LIGHT = { dark: false, ground: '#ffffff', panel: '#f5f5f4', ink: '#141414', muted: '#63635f', line: '#e4e4e1', accent: ACCENT, accentOn: ACCENT_ON, link: ACCENT, map: 'saturate(0.85)' } as const;
const DARK = { dark: true, ground: '#0b0b0c', panel: '#18181a', ink: '#ffffff', muted: '#a5a5aa', line: '#2c2c30', accent: ACCENT, accentOn: ACCENT_ON, link: '#ffffff', map: 'invert(0.92) hue-rotate(180deg) saturate(0.5) contrast(0.9)' } as const;
const GREY_MAP = 'grayscale(1) contrast(1.05)';

export const SKINS: Record<string, Skin> = {
  CLASSIC: {
    ...LIGHT, radius: 24, button: 999, width: 1280, label: 'none', field: 'box',
    heading: { size: 'text-[32px] sm:text-[44px]', weight: 600, tracking: '-0.025em', leading: 1.08 },
    layouts: { tours: 'mosaic', location: 'split', amenities: 'groups', climate: 'capsules', booking: 'contact' },
    words: { tours: 'Tour it from here', location: 'The neighbourhood', amenities: 'What’s on site', climate: 'The weather through the year', booking: 'Book a viewing' },
  },
  EDITORIAL: {
    ...LIGHT, panel: '#f7f5f0', accent: 'var(--brand-custom, #141414)', accentOn: 'var(--brand-custom-on, #ffffff)', link: 'var(--brand-custom, #141414)', radius: 0, button: 0, width: 1200, label: 'number', field: 'line', map: 'sepia(0.25) saturate(0.6)',
    heading: { size: 'text-[38px] sm:text-[60px]', weight: 400, tracking: '-0.015em', leading: 1.04 },
    layouts: { tours: 'index', location: 'headline', amenities: 'prose', climate: 'line', booking: 'ledger' },
    words: { tours: 'Take the tour', location: 'The address', amenities: 'Life within', climate: 'The seasons here', booking: 'Come and see it' },
  },
  CONFIDENT: {
    ...LIGHT, panel: '#f3f4f6', accent: 'var(--brand-custom, #1746d1)', accentOn: 'var(--brand-custom-on, #ffffff)', link: 'var(--brand-custom, #1746d1)', radius: 14, button: 10, width: 1240, label: 'caps', field: 'box',
    heading: { size: 'text-[34px] sm:text-[52px]', weight: 700, tracking: '-0.035em', leading: 1.02 },
    layouts: { tours: 'cards', location: 'sheet', amenities: 'tiles', climate: 'strip', booking: 'split' },
    words: { tours: 'Walk it today', location: 'Here’s where it is', amenities: 'What you get on site', climate: 'Twelve months of weather', booking: 'See it in person' },
  },
  STATEMENT: {
    ...DARK, accent: 'var(--brand-custom, #ffffff)', accentOn: 'var(--brand-custom-on, #0b0b0c)', link: 'var(--brand-custom, #ffffff)', radius: 0, button: 0, width: 1400, label: 'number', field: 'line',
    heading: { size: 'text-[44px] sm:text-[88px]', weight: 700, tracking: '-0.05em', leading: 0.94, upper: true },
    layouts: { tours: 'columns', location: 'ruler', amenities: 'table', climate: 'dial', booking: 'sentence' },
    words: { tours: 'Step inside', location: 'Within reach', amenities: 'The building', climate: 'The year', booking: 'Let’s meet' },
  },
  LUXE_DARK: {
    ...DARK, ground: '#0b0b0c', panel: '#141416', accent: 'var(--brand-custom, #c9a96e)', accentOn: 'var(--brand-custom-on, #15120c)', link: 'var(--brand-custom, #c9a96e)', radius: 0, button: 0, width: 1200, label: 'caps', field: 'line',
    heading: { size: 'text-[36px] sm:text-[56px]', weight: 300, tracking: '-0.02em', leading: 1.08 },
    layouts: { tours: 'stage', location: 'headline', amenities: 'prose', climate: 'capsules', booking: 'overlay' },
    words: { tours: 'A private preview', location: 'The setting', amenities: 'At your disposal', climate: 'The climate', booking: 'A viewing, by appointment' },
  },
  SHOWCASE: {
    ...LIGHT, ground: '#f4f5f7', panel: '#ffffff', accent: 'var(--brand-custom, #111827)', accentOn: 'var(--brand-custom-on, #ffffff)', link: 'var(--brand-custom, #111827)', radius: 26, button: 999, width: 1280, label: 'pill', field: 'soft',
    heading: { size: 'text-[34px] sm:text-[50px]', weight: 600, tracking: '-0.035em', leading: 1.05, center: true },
    layouts: { tours: 'mosaic', location: 'sheet', amenities: 'cloud', climate: 'line', booking: 'card' },
    words: { tours: 'Try it before you visit', location: 'On the map', amenities: 'All of this, downstairs', climate: 'What the year feels like', booking: 'Pick a day' },
  },
  ARCHITECTURAL: {
    ...LIGHT, accent: 'var(--brand-custom, #141414)', accentOn: 'var(--brand-custom-on, #ffffff)', link: 'var(--brand-custom, #141414)', radius: 0, button: 0, width: 1240, label: 'number', field: 'line', map: GREY_MAP,
    heading: { size: 'text-[28px] sm:text-[40px]', weight: 400, tracking: '-0.025em', leading: 1.1 },
    layouts: { tours: 'index', location: 'ledger', amenities: 'table', climate: 'strip', booking: 'ledger' },
    words: { tours: 'Walkthroughs', location: 'Site', amenities: 'Schedule of amenities', climate: 'Climate', booking: 'Appointments' },
  },
  WARM_LUXE: {
    ...LIGHT, ground: '#f3efe9', panel: '#fbf9f5', ink: '#2c2620', muted: '#75695d', line: '#ddd3c6', accent: 'var(--brand-custom, #9a5a35)', accentOn: 'var(--brand-custom-on, #ffffff)', link: 'var(--brand-custom, #9a5a35)', radius: 22, button: 999, width: 1200, label: 'caps', field: 'soft', map: 'sepia(0.35) saturate(0.7)',
    heading: { size: 'text-[40px] sm:text-[64px]', weight: 400, tracking: '-0.02em', leading: 1 },
    layouts: { tours: 'split', location: 'orbit', amenities: 'photo', climate: 'dial', booking: 'overlay' },
    words: { tours: 'Come on in', location: 'What’s close by', amenities: 'The good life, on site', climate: 'Sun, shade and rain', booking: 'We’d love to show you round' },
  },
  FRAME: {
    ...LIGHT, ground: '#f3f4f1', panel: '#ffffff', ink: '#1d1d1b', muted: '#62625c', line: '#d9dad4', radius: 0, button: 0, width: 1240, label: 'none', field: 'box', map: GREY_MAP,
    heading: { size: 'text-[32px] sm:text-[46px]', weight: 700, tracking: '-0.02em', leading: 1.08, upper: true, center: true },
    layouts: { tours: 'stage', location: 'ruler', amenities: 'tiles', climate: 'strip', booking: 'contact' },
    words: { tours: 'See every room', location: 'How far is it?', amenities: 'Made for living', climate: 'Month by month', booking: 'Arrange your visit' },
  },
  PRESTIGE: {
    ...LIGHT, ground: '#f5f5f5', panel: '#ffffff', ink: '#0f1b2d', muted: '#5c6675', line: '#dde0e5', radius: 12, button: 6, width: 1240, label: 'caps', field: 'box',
    heading: { size: 'text-[34px] sm:text-[48px]', weight: 400, tracking: '-0.01em', leading: 1.12 },
    layouts: { tours: 'cards', location: 'split', amenities: 'photo', climate: 'capsules', booking: 'split' },
    words: { tours: 'Tours of the residence', location: 'The address and its surroundings', amenities: 'Services and amenities', climate: 'The climate, season by season', booking: 'Request a private viewing' },
  },
  GALLERY: {
    ...LIGHT, ground: '#f2f2f2', panel: '#ffffff', link: '#141414', radius: 28, button: 999, width: 1240, label: 'caps', field: 'soft',
    heading: { size: 'text-[46px] sm:text-[84px]', weight: 400, tracking: '-0.035em', leading: 0.98 },
    layouts: { tours: 'mosaic', location: 'headline', amenities: 'groups', climate: 'dial', booking: 'card' },
    words: { tours: 'On show', location: 'Where', amenities: 'Amenities', climate: 'Seasons', booking: 'Visit' },
  },
  ATELIER: {
    ...LIGHT, ground: '#fafafa', panel: '#f1f1ef', ink: '#171717', muted: '#6a6a66', line: '#dcdcd8', link: '#171717', radius: 0, button: 0, width: 1240, label: 'caps', field: 'line', map: GREY_MAP,
    heading: { size: 'text-[38px] sm:text-[62px]', weight: 400, tracking: '-0.02em', leading: 1.04, italicTail: true },
    layouts: { tours: 'split', location: 'ledger', amenities: 'prose', climate: 'line', booking: 'sentence' },
    words: { tours: 'Studies in motion', location: 'Around the building', amenities: 'Considered, down to the garden', climate: 'Light and weather', booking: 'A private appointment' },
  },
  HORIZON: {
    ...LIGHT, panel: '#f2f5f7', ink: '#111111', link: '#111111', radius: 24, button: 999, width: 1240, label: 'pill', field: 'soft',
    heading: { size: 'text-[36px] sm:text-[58px]', weight: 500, tracking: '-0.035em', leading: 1.02 },
    layouts: { tours: 'columns', location: 'sheet', amenities: 'cloud', climate: 'line', booking: 'overlay' },
    words: { tours: 'Open the door', location: 'What’s around the corner', amenities: 'More than four walls', climate: 'The sky, month by month', booking: 'Come for a look' },
  },
  SKYLINE: {
    ...LIGHT, panel: '#f4f3f1', radius: 6, button: 3, width: 1240, label: 'star', field: 'box',
    heading: { size: 'text-[30px] sm:text-[42px]', weight: 600, tracking: '-0.02em', leading: 1.14 },
    layouts: { tours: 'stage', location: 'split', amenities: 'photo', climate: 'strip', booking: 'contact' },
    words: { tours: 'Inside, without the trip', location: 'Connected to the city', amenities: 'Built in from the start', climate: 'A year of weather', booking: 'Talk to the team' },
  },
  NOIR: {
    ...LIGHT, panel: '#f2f2f4', ink: '#0a0a0a', link: '#0a0a0a', radius: 0, button: 0, width: 1400, label: 'none', field: 'line', map: 'grayscale(1) contrast(1.2)',
    heading: { size: 'text-[42px] sm:text-[76px]', weight: 700, tracking: '-0.05em', leading: 0.96 },
    layouts: { tours: 'index', location: 'headline', amenities: 'table', climate: 'dial', booking: 'ledger' },
    words: { tours: 'Go in', location: 'Here', amenities: 'It has', climate: 'Weather', booking: 'See it' },
  },
  RIVOS: {
    ...LIGHT, ground: '#f6f6f8', panel: '#ffffff', ink: '#16181d', muted: '#666a73', line: '#e2e3e8', link: '#16181d', radius: 24, button: 999, width: 1320, label: 'dot', field: 'soft',
    heading: { size: 'text-[34px] sm:text-[48px]', weight: 500, tracking: '-0.035em', leading: 1.08 },
    layouts: { tours: 'cards', location: 'orbit', amenities: 'tiles', climate: 'capsules', booking: 'card' },
    words: { tours: 'Find your way in', location: 'What’s in orbit', amenities: 'Ready when you are', climate: 'Weather at a glance', booking: 'Choose a time' },
  },
  HOMEVIA: {
    ...LIGHT, panel: '#f4f3f1', radius: 18, button: 10, width: 1240, label: 'dot', field: 'box', link: '#141414', map: 'sepia(0.2) saturate(0.75)',
    heading: { size: 'text-[34px] sm:text-[50px]', weight: 500, tracking: '-0.028em', leading: 1.06 },
    layouts: { tours: 'split', location: 'sheet', amenities: 'photo', climate: 'line', booking: 'split' },
    words: { tours: 'Make yourself at home', location: 'Your new neighbourhood', amenities: 'Comforts of home', climate: 'Days to spend outside', booking: 'Come round' },
  },
  AUREVANT: {
    ...DARK, ground: '#0b0b0b', panel: '#171717', link: ACCENT, radius: 20, button: 999, width: 1400, label: 'dot', field: 'soft',
    heading: { size: 'text-[38px] sm:text-[60px]', weight: 500, tracking: '-0.04em', leading: 1.02 },
    layouts: { tours: 'columns', location: 'orbit', amenities: 'groups', climate: 'strip', booking: 'sentence' },
    words: { tours: 'enter the residence', location: 'the city, close by', amenities: 'amenities, after hours', climate: 'twelve months of it', booking: 'your private viewing' },
  },
  REAL: {
    ...LIGHT, panel: '#f3f4f4', link: '#141414', radius: 10, button: 999, width: 1440, label: 'none', field: 'line', map: GREY_MAP,
    heading: { size: 'text-[30px] sm:text-[42px]', weight: 500, tracking: '-0.032em', leading: 1.08 },
    layouts: { tours: 'split', location: 'ledger', amenities: 'groups', climate: 'capsules', booking: 'ledger' },
    words: { tours: 'Look around the homes', location: 'The area, in numbers', amenities: 'Shared by residents', climate: 'What to expect outside', booking: 'Arrange a visit' },
  },
  LUXIQ: {
    ...LIGHT, panel: '#f5f5f5', ink: '#000000', link: '#000000', radius: 14, button: 999, width: 1440, label: 'caps', field: 'box', map: GREY_MAP,
    heading: { size: 'text-[30px] sm:text-[46px]', weight: 500, tracking: '-0.028em', leading: 1.08 },
    layouts: { tours: 'stage', location: 'orbit', amenities: 'table', climate: 'line', booking: 'contact' },
    words: { tours: 'The live demonstration', location: 'Range', amenities: 'Full specification', climate: 'Operating conditions', booking: 'Try it in person' },
  },
  RENOVATE: {
    ...LIGHT, ground: '#f2f2f2', panel: '#ffffff', ink: '#111111', link: '#111111', line: '#cfcfcc', radius: 0, button: 999, width: 1240, label: 'none', field: 'box', map: 'grayscale(1) contrast(1.1)',
    heading: { size: 'text-[34px] sm:text-[52px]', weight: 500, tracking: '-0.03em', leading: 1.05 },
    layouts: { tours: 'cards', location: 'ruler', amenities: 'cloud', climate: 'strip', booking: 'card' },
    words: { tours: 'Walk right through it', location: 'Distance from the door', amenities: 'The full list', climate: 'Sun and rain', booking: 'Book a slot' },
  },
  ACSAPTI: {
    ...LIGHT, panel: '#f6f5f4', radius: 20, button: 999, width: 1200, label: 'caps', field: 'box',
    heading: { size: 'text-[34px] sm:text-[48px]', weight: 600, tracking: '-0.025em', leading: 1.08 },
    layouts: { tours: 'mosaic', location: 'split', amenities: 'tiles', climate: 'dial', booking: 'split' },
    words: { tours: 'Be there in a minute', location: 'Find your way around', amenities: 'All yours to use', climate: 'The weather here', booking: 'Plan your visit' },
  },
};

export const skinFor = (template?: string | null): Skin => SKINS[template ?? 'CLASSIC'] ?? SKINS.CLASSIC!;

/** The skin as CSS variables, for a section's outer element. */
export function skinVars(s: Skin): React.CSSProperties {
  return {
    '--g': s.ground, '--p': s.panel, '--i': s.ink, '--m': s.muted, '--l': s.line, '--a': s.accent, '--ao': s.accentOn, '--k': s.link,
    '--r': `${s.radius}px`, '--b': `${s.button}px`, background: s.ground, color: s.ink,
    ...(s.dark && { colorScheme: 'dark' }),
  } as React.CSSProperties;
}

/**
 * The same accent for everything else in a template that is coloured by the
 * development's brand: homes, floor plans, buttons. Without it they are our blue
 * until the developer picks a colour, whatever the design around them.
 */
export function brandVars(s: Skin): React.CSSProperties {
  const own = s.link === s.accent;
  return {
    '--brand': s.link, '--brand-on': own ? s.accentOn : s.ground, '--brand-text': s.link,
    '--brand-subtle': `color-mix(in srgb, ${s.link} 12%, ${s.ground})`, '--brand-border': `color-mix(in srgb, ${s.link} 30%, ${s.ground})`,
  } as React.CSSProperties;
}
