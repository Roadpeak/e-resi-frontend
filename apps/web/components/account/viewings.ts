import type { Booking } from '../../lib/api/bookings-api';

/** The day was saved as a plain date, so it is read without a time zone. */
const day = (b: Booking) => b.date.slice(0, 10);
const local = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const isComing = (b: Booking) => (b.status === 'PENDING' || b.status === 'CONFIRMED') && day(b) >= local(new Date());

export function whenOf(b: Booking): { day: string; num: string; month: string; full: string } {
  const d = new Date(`${day(b)}T00:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
  const now = new Date();
  const today = day(b) === local(now) ? 'Today' : day(b) === local(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)) ? 'Tomorrow' : null;
  const time = clock(b.time);
  return { day: f({ weekday: 'short' }), num: f({ day: 'numeric' }), month: f({ month: 'short' }), full: `${today ?? f({ weekday: 'long', day: 'numeric', month: 'long' })}, ${time}` };
}

function clock(t: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return t;
  const h = Number(m[1]);
  return `${h % 12 || 12}${m[2] === '00' ? '' : `:${m[2]}`}\u00a0${h < 12 ? 'am' : 'pm'}`;
}

/** Soonest first. */
export const bySoonest = (a: Booking, b: Booking) => (day(a) + a.time).localeCompare(day(b) + b.time);

/** The home being seen: a rental, a development, or one no longer listed. */
export function placeOf(x: Pick<Booking, 'property' | 'rentListing'>) {
  const r = x.rentListing;
  if (r) return { name: r.name, href: `/rent/${r.slug}`, image: r.heroImageUrl, where: r.neighborhood ?? r.city ?? '', chat: { rentListingSlug: r.slug } };
  const p = x.property;
  return p ? { name: p.name, href: `/${p.slug}`, image: p.heroImageUrl, where: p.neighborhood ?? p.city ?? '', chat: { propertySlug: p.slug } }
    : { name: 'A home no longer listed', href: null, image: null, where: '', chat: null };
}
