import { apiClient } from './client';

/** Mirrors the backend AgentKind enum. */
export type AgentKind = 'COMPANY' | 'INDIVIDUAL';

/** Mirrors the backend AgentSpecialty enum. */
export type AgentSpecialty =
  | 'APARTMENT_RENTAL'
  | 'APARTMENT_PURCHASE'
  | 'VILLA_RENTAL'
  | 'VILLA_PURCHASE'
  | 'COMMERCIAL_RENTAL'
  | 'COMMERCIAL_PURCHASE'
  | 'LAND_SALE';

/** Labels for the enum values, used everywhere agents are shown or filtered. */
export const SPECIALTY_LABELS: Record<AgentSpecialty, string> = {
  APARTMENT_RENTAL: 'Apartment rentals',
  APARTMENT_PURCHASE: 'Apartment purchase',
  VILLA_RENTAL: 'Villa rentals',
  VILLA_PURCHASE: 'Villa purchase',
  COMMERCIAL_RENTAL: 'Commercial rentals',
  COMMERCIAL_PURCHASE: 'Commercial purchase',
  LAND_SALE: 'Land sales',
};

export const ALL_SPECIALTIES = Object.keys(SPECIALTY_LABELS) as AgentSpecialty[];

export interface AgentSocials {
  instagram?: string;
  facebook?: string;
  twitter?: string;
  linkedin?: string;
  tiktok?: string;
}

/**
 * The public shape of an agent. The API returns the same fields for the
 * directory and the profile page, so one type covers both — KYC documents are
 * never part of it.
 */
export interface Agent {
  id: string;
  kind: AgentKind;
  displayName: string;
  logoUrl: string | null;
  photoUrl: string | null;
  bio: string | null;
  yearsExperience: number | null;
  website: string | null;
  specialties: AgentSpecialty[];
  serviceAreas: string[];
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  officeAddress: string | null;
  location: string | null;
  socials: AgentSocials | null;
  ratingAverage: number;
  ratingCount: number;
  /** Cached track record — completed deals and their summed sale values. */
  dealsCompleted: number;
  closedVolume: number;
  /** Set when an admin has paused the blue verified badge; the agent stays listed. */
  badgeRemovedAt?: string | null;
  /** Computed by the API from the track record: "Proven closer", "Highly rated"… */
  badges: string[];
  /** Their own website on e-resi or their connected domain, once live. Profile only. */
  siteUrl?: string | null;
  /** What they have up now, with a few pictures. Directory only. */
  showcase?: {
    forSale: number; forRent: number; reels: number; photos: string[];
    clips: { videoUrl: string; thumbnailUrl: string | null; trimStartSec: number | null }[];
  };
  createdAt: string;
}

export type KybStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface AgentDocument {
  type: string;
  url: string;
  label?: string;
}

/**
 * The agent's own record. Carries verification state and submitted documents,
 * which the public projection deliberately omits.
 */
export interface AgentSelf extends Agent {
  userId: string;
  registrationNumber: string | null;
  kybStatus: KybStatus;
  kybDocuments: AgentDocument[] | null;
  kybRejectionReason: string | null;
  isListed: boolean;
  suspendedAt: string | null;
  /** Why the badge is paused and what to send to get it back. */
  badgeRemovedReason?: string | null;
  badgeRequirements?: BadgeRequirement[];
  badgeSubmission?: BadgeSubmission | null;
  badgeSubmittedAt?: string | null;
}

export type BadgeRequirement = 'LICENCE' | 'LINK' | 'DOCUMENT' | 'OTHER';
export const BADGE_REQUIREMENT_LABELS: Record<BadgeRequirement, string> = {
  LICENCE: 'Practising licence',
  LINK: 'Working link (website or social page)',
  DOCUMENT: 'Supporting document',
  OTHER: 'Other (see the note)',
};
export interface BadgeSubmission { note: string; links: string[]; documents: { url: string; label: string }[] }

/**
 * An agent as an admin sees them: the full record plus the owning user, so a
 * reviewer can check who is behind the application without a second lookup.
 */
export interface AdminAgent extends AgentSelf {
  kybReviewedAt: string | null;
  kybReviewedBy: string | null;
  /** When an admin last emailed them to finish verification (detail only). */
  lastInvitedAt?: string | null;
  user: {
    id?: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    phone: string | null;
  } | null;
}

/** Document kinds the review queue understands, split by agent kind. */
export const COMPANY_DOCUMENT_TYPES = [
  { value: 'COMPANY_REGISTRATION', label: 'Certificate of incorporation', required: true },
  { value: 'TAX_CERTIFICATE', label: 'Tax compliance certificate' },
  { value: 'ADDRESS_PROOF', label: 'Proof of physical address' },
  { value: 'AGENT_LICENCE', label: 'Estate agent licence' },
  { value: 'OTHER', label: 'Other supporting document' },
] as const;

export const INDIVIDUAL_DOCUMENT_TYPES = [
  { value: 'NATIONAL_ID', label: 'National ID', required: true },
  { value: 'AGENT_LICENCE', label: 'Estate agent licence' },
  { value: 'ADDRESS_PROOF', label: 'Proof of address' },
  { value: 'OTHER', label: 'Other supporting document' },
] as const;

export interface AgentFeeRun {
  id: string;
  /** YYYY-MM. */
  period: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED' | 'SKIPPED';
  failureText: string | null;
  chargedAt: string | null;
  /** When an unpaid fee stops being tolerated and the profile is hidden. */
  graceEndsAt: string | null;
  /** The invoice this run raised, once invoicing existed. */
  invoice?: { number: string } | null;
}

export interface AgentBilling {
  agent: { kind: AgentKind; isListed: boolean; suspendedAt: string | null } | null;
  runs: AgentFeeRun[];
  /** Set when the team made this account free; there is then no next charge. */
  freeAccount?: { until: string | null } | null;
  nextCharge: {
    amount: number;
    currency: string;
    freeMonths: number;
    inFreeWindow: boolean;
  } | null;
}

export interface AgentReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  /** First name only — a review is public, the reviewer's full identity is not. */
  author: { firstName: string; avatarUrl: string | null };
}

interface Paged<T> {
  data: T[];
  meta: {
    total: number; page: number; limit: number;
    totalPages: number; hasNext: boolean; hasPrev: boolean;
  };
}

/** A property on an agent's public storefront — their assigned inventory. */
export interface AgentProperty {
  id: string;
  slug: string;
  name: string;
  tagline?: string | null;
  heroImageUrl?: string | null;
  city: string;
  neighborhood?: string | null;
  category: string;
  status: string;
  priceFrom?: number | null;
  priceTo?: number | null;
  currency: string;
  has3DTour: boolean;
  hasVRTour: boolean;
  hasCinematicTour: boolean;
  developer: { id: string | null; companyName: string; logoUrl?: string | null };
  _count: { units: number };
  assignedAt: string;
  /** Listed by the agent themselves rather than assigned through a partnership. */
  own?: boolean;
  /** SALE — they sell it; RENT — they find tenants for it. */
  kind: 'SALE' | 'RENT';
}

/** A rent listing this agent manages — their letting inventory. */
export interface AgentRentListing {
  id: string;
  slug: string;
  name: string;
  status: string;
  managerKind: string;
  priceFrom?: number | null;
  priceTo?: number | null;
  currency: string;
  heroImageUrl?: string | null;
  createdAt: string;
  city?: string | null;
  neighborhood?: string | null;
  /** Null for a standalone rental listed without a development. */
  property: { name: string; city: string; neighborhood?: string | null } | null;
  rentUnits: {
    id: string;
    label: string;
    unitType?: string | null;
    bedrooms: number;
    bathrooms: number;
    pricePerMonth: number;
    currency: string;
    available: number;
    total: number;
    furnishing: string;
  }[];
}

export interface RevealedContact { phone: string | null; whatsapp: string | null }

export const agentsApi = {
  /** Leave a name and number to see the agent's; the agent receives it as a lead. */
  /** Any listing's handler (agent, developer or owner), not only an agent. */
  revealListingContact: (body: { name: string; phone: string; email?: string; rentListingId?: string; propertySlug?: string }) =>
    apiClient.post<RevealedContact>('/inquiries/reveal-contact', body),
  revealContact: (agentId: string, body: { name: string; phone: string; email?: string; rentListingId?: string; propertySlug?: string }) =>
    apiClient.post<RevealedContact>(`/agents/${agentId}/reveal-contact`, body),

  /** Properties this agent is actively assigned to (sale and rent). Public. */
  properties: (id: string) => apiClient.get<AgentProperty[]>(`/agents/${id}/properties`),

  /** Rent listings and units this agent manages for letting. Public. */
  rentals: (id: string) => apiClient.get<AgentRentListing[]>(`/agents/${id}/rentals`),

  /**
   * Verified, currently-listed agents, best-rated first. `specialty` is what
   * the "Need agent help?" picker filters on, `kind` splits its two tabs.
   */
  list: (params: {
    page?: number;
    limit?: number;
    kind?: AgentKind;
    specialty?: AgentSpecialty;
    q?: string;
  } = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.kind) qs.set('kind', params.kind);
    if (params.specialty) qs.set('specialty', params.specialty);
    if (params.q) qs.set('q', params.q);
    return apiClient.get<Paged<Agent>>(`/agents${qs.toString() ? `?${qs}` : ''}`);
  },

  /** One agent's public profile. 404s for unverified or delisted agents. */
  get: (id: string) => apiClient.get<Agent>(`/agents/${id}`),

  reviews: (id: string, params: { page?: number; limit?: number } = {}) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiClient.get<Paged<AgentReview>>(
      `/agents/${id}/reviews${qs.toString() ? `?${qs}` : ''}`,
    );
  },

  /**
   * Whether the signed-in user may review, and why not if they may not — the
   * UI explains the requirement rather than silently hiding the form.
   */
  reviewEligibility: (id: string) =>
    apiClient.get<{ allowed: boolean; reason?: string }>(`/agents/${id}/reviews/eligibility`),

  submitReview: (id: string, rating: number, comment?: string) =>
    apiClient.post<{ id: string; ratingAverage: number; ratingCount: number }>(
      `/agents/${id}/reviews`,
      { rating, comment },
    ),

  deleteOwnReview: (id: string) => apiClient.delete<unknown>(`/agents/${id}/reviews/mine`),

  /** Developers actively partnered with this agent — shown on their profile. */
  partners: (id: string) =>
    apiClient.get<{
      id: string;
      developer: { id: string; companyName: string; logoUrl: string | null };
      agent: { id: string; displayName: string };
    }[]>(`/agents/${id}/partners`),

  // ─── Signed-in agent ────────────────────────────────────────────────────

  /** My own profile, including KYC status — not the public projection. */
  me: () => apiClient.get<AgentSelf>('/agents/me'),

  updateMe: (body: Partial<{
    displayName: string;
    bio: string;
    yearsExperience: number;
    website: string;
    logoUrl: string;
    photoUrl: string;
    specialties: AgentSpecialty[];
    serviceAreas: string[];
    phone: string;
    whatsapp: string;
    email: string;
    officeAddress: string;
    location: string;
    socials: AgentSocials;
  }>) => apiClient.patch<AgentSelf>('/agents/me', body),

  /** My listing-fee history and what the next charge will be. */
  billing: () => apiClient.get<AgentBilling>('/billing/agent-fees/mine'),

  /** Retry a failed listing-fee charge on the linked card. */
  retryFee: (period: string) =>
    apiClient.post<{ paid: boolean; period: string; amount: number; currency: string }>(
      `/billing/agent-fees/${period}/retry`,
    ),

  /** Pay one unpaid listing-fee period via M-Pesa STK push. */
  payFeeMpesa: (period: string, phone: string) =>
    apiClient.post<{
      paymentId: string;
      status: 'PENDING' | 'COMPLETED';
      amountKes: number;
      period: string;
      checkoutRequestId: string;
      sandbox?: boolean;
    }>(`/billing/agent-fees/${period}/pay-mpesa`, { phone }),

  submitKyc: (body: {
    documents: { type: string; url: string; label?: string }[];
    registrationNumber?: string;
    officeAddress?: string;
    photoUrl?: string;
  }) => apiClient.post<AgentSelf>('/agents/me/kyc', body),

  // ─── Admin: verification queue ──────────────────────────────────────────
  //
  // These sit behind @Roles(ADMIN). Unlike the public list they return every
  // agent regardless of kybStatus or isListed — the queue exists precisely to
  // see the ones the directory hides.

  adminQueue: (params: {
    kybStatus?: KybStatus | '';
    kind?: AgentKind | '';
    page?: number;
    limit?: number;
  } = {}) => {
    const qs = new URLSearchParams();
    if (params.kybStatus) qs.set('kybStatus', params.kybStatus);
    if (params.kind) qs.set('kind', params.kind);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiClient.get<Paged<AdminAgent>>(`/agents/admin/queue${qs.toString() ? `?${qs}` : ''}`);
  },

  adminGet: (id: string) => apiClient.get<AdminAgent>(`/agents/admin/${id}`),

  /** Email them an invitation to finish verification. */
  adminInvite: (id: string, subject: string, message: string) =>
    apiClient.post<{ sentTo: string; lastInvitedAt: string }>(`/agents/admin/${id}/invite`, { subject, message }),

  /** Approve or reject. The API requires a reason on rejection. */
  adminReview: (id: string, status: 'APPROVED' | 'REJECTED', rejectionReason?: string) =>
    apiClient.patch<AdminAgent>(`/agents/admin/${id}/review`, { status, rejectionReason }),

  /** Show or hide in the public directory, independent of verification. */
  /** Pause the badge (with a reason and what is needed) or give it back. The agent stays listed. */
  adminSetBadge: (id: string, body: { verified: true } | { verified: false; reason: string; requirements: BadgeRequirement[] }) =>
    apiClient.patch<AdminAgent>(`/agents/admin/${id}/badge`, body),

  /** Agent: answer a badge request with links, documents and a note. */
  submitBadgeEvidence: (body: { note?: string; links?: string[]; documents?: { url: string; label?: string }[] }) =>
    apiClient.post<AgentSelf>('/agents/me/badge-evidence', body),

  adminSetListed: (id: string, isListed: boolean) =>
    apiClient.patch<AdminAgent>(`/agents/admin/${id}/listing`, { isListed }),
};
