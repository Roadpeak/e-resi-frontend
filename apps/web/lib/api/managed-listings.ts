import { apiClient } from './client';
import type { User } from '../types';

/** Listings the e-resi team runs for a developer or landlord until they take them over. */

export interface OwnerContact {
  /** Agencies and agents take the listing into an agent account. */
  ownerKind?: 'DEVELOPER' | 'AGENCY' | 'AGENT' | 'LANDLORD';
  ownerName: string;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  website?: string | null;
  logoUrl?: string | null;
  about?: string | null;
  notes?: string | null;
  showContact?: boolean;
  emailsEnabled?: boolean;
}

export interface ListingNumbers { views: number; visitors: number; enquiries: number; viewings: number; contactTaps: number }

export interface ManagedListing extends OwnerContact {
  id: string;
  status: 'MANAGED' | 'TRANSFERRED';
  type: 'SALE' | 'RENT';
  slug: string | null;
  name: string | null;
  heroImageUrl: string | null;
  listingStatus: string | null;
  live: boolean;
  publicUrl: string;
  claimUrl: string | null;
  movesWithDevelopment: boolean;
  unsubscribedAt: string | null;
  listedEmailAt: string | null;
  openedAt: string | null;
  openCount: number;
  transferredAt: string | null;
  transferredTo: { id: string; companyName: string } | null;
  stats: { total: ListingNumbers; week: ListingNumbers };
  createdAt: string;
}

export interface ManagedListingDetail extends ManagedListing {
  leads: { id: string; kind: 'ENQUIRY' | 'VIEWING'; name: string; email: string | null; phone: string | null; note: string; createdAt: string }[];
  emails: { id: string; kind: string; subject: string; sentTo: string; ok: boolean; createdAt: string }[];
}

export interface TransferTarget {
  id: string; companyName: string; logoUrl: string | null; kybStatus: string;
  user: { email: string }; _count: { properties: number };
}

export interface ClaimView {
  type: 'SALE' | 'RENT';
  ownerKind?: 'DEVELOPER' | 'AGENCY' | 'AGENT' | 'LANDLORD';
  /** The account type that takes it over. */
  account?: 'DEVELOPER' | 'AGENT';
  claimed: boolean;
  name: string;
  heroImageUrl: string | null;
  publicUrl: string;
  live: boolean;
  owner: { ownerName: string; contactName: string | null; email: string | null; phone: string | null; logoUrl: string | null } | null;
  stats: ListingNumbers | null;
  showcase?: ClaimShowcase | null;
  fee: { amount: number; plan: 'MONTHLY' | 'ONE_TIME'; currency: string; graceDays: number } | null;
  unsubscribed: boolean;
}

/** What the claim page shows beyond the name: the listing's facts and what is waiting for the owner. */
export interface ClaimShowcase {
  place: string | null;
  priceFrom: number | null; priceTo: number | null; currency: string;
  homeTypes: number; unitsAvailable: number; photos: number; floorPlans: number; reels: number;
  tours: { film: boolean; model: boolean; vr: boolean };
  lastEnquiryAt: string | null;
  areaViews: number;
  verifiedAgents: number;
  partnerSites: number;
}

interface ManagedPage {
  data: ManagedListing[];
  counts: { managed: number; transferred: number; opened: number };
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export const managedListingsApi = {
  list: (params: { type?: string; status?: string; q?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v) qs.set(k, String(v)); });
    return apiClient.get<ManagedPage>(`/admin/listings?${qs}`);
  },
  get: (id: string) => apiClient.get<ManagedListingDetail>(`/admin/listings/${id}`),
  findFor: (kind: 'property' | 'rental', slug: string) =>
    apiClient.get<{ id: string }>(`/admin/listings/for?${kind}=${encodeURIComponent(slug)}`),
  update: (id: string, body: Partial<OwnerContact>) => apiClient.patch<ManagedListingDetail>(`/admin/listings/${id}`, body),
  publish: (id: string) => apiClient.post<ManagedListing>(`/admin/listings/${id}/publish`, {}),
  sendEmail: (id: string, kind: 'LISTED' | 'WEEKLY') => apiClient.post<ManagedListingDetail>(`/admin/listings/${id}/email`, { kind }),
  transfer: (id: string, developerId: string) =>
    apiClient.post<ManagedListingDetail>(`/admin/listings/${id}/transfer`, { developerId }),
  developers: (q: string) => apiClient.get<TransferTarget[]>(`/admin/listings/developers?q=${encodeURIComponent(q)}`),
};

const claim = (code: string) => `/claims/${encodeURIComponent(code)}`;

export const claimsApi = {
  open: (code: string) => apiClient.get<ClaimView>(claim(code), { skipAuth: true }),
  signup: (code: string, body: { firstName: string; lastName: string; email: string; password: string; phone?: string; name?: string }) =>
    apiClient.post<{ accessToken: string; user: User; next: string }>(`${claim(code)}/signup`, body, { skipAuth: true }),
  accept: (code: string) => apiClient.post<{ next: string; name: string }>(`${claim(code)}/accept`, {}),
  unsubscribe: (code: string) => apiClient.post<{ message: string }>(`${claim(code)}/unsubscribe`, {}, { skipAuth: true }),
  /** The guide's answer; null means answer from the page's own list. */
  ask: (code: string, body: { question: string; lang: string; history: { q: string; a: string }[] }) =>
    apiClient.post<{ answer: string | null }>(`${claim(code)}/ask`, body, { skipAuth: true }),
};
