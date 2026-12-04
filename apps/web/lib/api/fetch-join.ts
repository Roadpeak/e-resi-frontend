/**
 * Real people and homes for the "join us" pages, fetched on the server. Only
 * what is shown is kept: agents' numbers and emails never reach the page.
 * Every function returns an empty list when the API cannot be reached.
 */
import { salePrice } from '../../components/sale/sale-filter';
import { avatarImage, cdnImage } from '../media/cdn';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export interface JoinPerson { name: string; href: string; image: string }
export interface JoinHome { name: string; href: string; image: string; area: string; price: string | null }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function list(path: string): Promise<any[]> {
  try {
    const res = await fetch(`${API}${path}`, { next: { revalidate: 300 } });
    if (!res.ok) return [];
    return (await res.json()).data?.data ?? [];
  } catch { return []; }
}

export async function fetchAgentFaces(): Promise<JoinPerson[]> {
  return (await list('/agents?limit=24'))
    .filter((a) => a.logoUrl || a.photoUrl)
    .map((a) => ({ name: a.displayName, href: `/agents/${a.id}`, image: avatarImage(a.kind === 'COMPANY' ? a.logoUrl ?? a.photoUrl : a.photoUrl ?? a.logoUrl, 96) }));
}

export async function fetchDeveloperFaces(): Promise<JoinPerson[]> {
  return (await list('/users/developers?limit=24'))
    .filter((d) => d.logoUrl)
    .map((d) => ({ name: d.companyName, href: `/developers/${d.id}`, image: avatarImage(d.logoUrl, 96) }));
}

export async function fetchJoinHomes(limit = 10): Promise<JoinHome[]> {
  return (await list(`/properties?limit=${limit}&sortBy=featured`))
    .filter((p) => p.heroImageUrl)
    .map((p) => ({
      name: p.name, href: `/${p.slug}`, image: cdnImage(p.heroImageUrl, 300, 400),
      area: String(p.neighborhood ?? p.city ?? '').replace(/ ward$/i, ''),
      price: p.priceFrom ? salePrice(p.priceFrom, p.currency) : null,
    }));
}

/** What agents and developers are charged today, as set by the team in admin. */
export interface Fees {
  currency: string;
  developer: { enabled: boolean; plan: 'MONTHLY' | 'ONE_TIME'; monthly: number; oneTime: number };
  agent: { enabled: boolean; plan: 'MONTHLY' | 'ONE_TIME'; monthly: { individual: number; company: number }; oneTime: { individual: number; company: number }; membershipEnabled: boolean };
}
export async function fetchFees(): Promise<Fees | null> {
  try {
    const res = await fetch(`${API}/billing/listing-plans`, { next: { revalidate: 300 } });
    return res.ok ? (await res.json()).data ?? null : null;
  } catch { return null; }
}
