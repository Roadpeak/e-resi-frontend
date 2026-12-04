import { apiClient } from './client';
import type { Property } from '../types';
import { referralPayload } from '../analytics/referral';

export interface PropertiesQuery {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  status?: string;
  /** One developer, by the id of their page. */
  developer?: string;
  /** Only finished homes. */
  ready?: boolean;
  city?: string;
  neighborhood?: string;
  bedrooms?: number;
  priceMin?: number;
  priceMax?: number;
  has3DTour?: boolean;
  hasVRTour?: boolean;
  sortBy?: string;
  /** Visitor position as "lat,lng": nearest first, in the default order only. */
  near?: string;
  /** The position is only good to a city. */
  nearApprox?: boolean;
}

/** How a list was ordered by position; null when it was not. */
export interface NearMeta { exact: boolean; area: string | null }

export interface PaginatedProperties {
  data: Property[];
  meta: { total: number; page: number; limit: number; totalPages: number; near?: NearMeta | null };
}

function toQueryString(params: Record<string, unknown>): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const propertiesApi = {
  /** Developer: own properties only (any status, incl. drafts). */
  myListings: (query: PropertiesQuery = {}) => {
    const { limit, page, status, category, search } = query;
    return apiClient.get<PaginatedProperties>(
      `/properties/my/listings${toQueryString({ limit, page, status, category, q: search })}`,
    );
  },

  list: (query: PropertiesQuery = {}) => {
    // These were stripped while the API rejected them; it now filters and sorts
    // on all of them, so pass them through.
    const { has3DTour, hasVRTour, ...rest } = query;
    const params: Record<string, unknown> = {
      ...rest,
      ...(has3DTour ? { has3DTour: 'true' } : {}),
      ...(hasVRTour ? { hasVRTour: 'true' } : {}),
    };
    return apiClient.get<PaginatedProperties>(`/properties${toQueryString(params)}`);
  },

  get: (slug: string) => apiClient.get<Property>(`/properties/${slug}`),

  /** Whether an agent listed this property or has been assigned to it. */
  handledBy: (slug: string, agentId: string) =>
    apiClient.get<{ handles: boolean }>(`/properties/${slug}/handled-by/${agentId}`),

  /** Roughly where this visitor is, from their connection. No permission needed. */
  visitorArea: () => apiClient.get<{
    city: string | null; country: string | null; latitude: number | null; longitude: number | null;
  }>('/properties/visitor-area'),

  /** What people call the place at a position, such as Kilimani. */
  placeName: (lat: number, lng: number) => apiClient.get<{ place: { name: string; city: string | null } | null }>(`/properties/place-name?lat=${lat}&lng=${lng}`),

  /**
   * Mini-site branding. Separate from the listing update because these are
   * presentation settings; whiteLabel and customDomain are admin-only and
   * will 403 for a developer.
   */
  updateBranding: (
    slug: string,
    body: Partial<{
      brandColor: string;
      brandFont: string;
      /** Mini-site template key — see lib/branding/templates.ts. */
      templateKey: string;
      heroStyle: string;
      sectionOrder: string[];
      hiddenSections: string[];
      /** Per-section copy overrides, keyed by section id. */
      sectionCopy: Record<string, {
        heading?: string; body?: string; ctaLabel?: string; ctaHref?: string;
      }>;
      /**
       * How each unit type's price is shown, keyed by unit type key.
       * Must be listed here or TypeScript strips it from the body and the
       * setting saves as a no-op.
       */
      unitPriceDisplay: Record<string, string>;
      ctaLabel: string;
      navbarStyle: string;
      navbarTheme: string;
      heroOverlay: boolean;
      customDomain: string;
      /** Make the custom domain the primary search address (marketplace-first when false). */
      seoPrimaryDomain: boolean;
      /** Free address: <subdomain>.e-resi.com */
      subdomain: string;
      whiteLabel: boolean;
    }>,
  ) => apiClient.patch<Property>(`/properties/${slug}/branding`, body),

  /** Custom-domain connection state, plus a live reachability check of both addresses. */
  domainStatus: (slug: string) =>
    apiClient.get<DomainStatus>(`/properties/${slug}/domain-status`),

  /** Activate <subdomain>.e-resi.com: at once when free, otherwise returns the invoice to pay. */
  activateSubdomain: (slug: string) =>
    apiClient.post<{ activated: boolean; invoice?: DomainInvoice }>(`/properties/${slug}/subdomain/activate`, {}),

  /** "Check now": retries a failed connection or re-asks Cloudflare. */
  domainCheck: (slug: string) =>
    apiClient.post<DomainStatus>(`/properties/${slug}/domain-check`, {}),

  // Every lead carries the referring agent when there is one, attached here
  // rather than at each call site so no submission path can forget it.
  submitInquiry: (
    slug: string,
    payload: { name: string; email: string; phone?: string; message: string; interestedInUnit?: string },
  ) => apiClient.post<unknown>(`/properties/${slug}/inquiries`, {
    ...payload,
    ...referralPayload(),
  }),

  submitBooking: (
    slug: string,
    payload: {
      name: string;
      email: string;
      phone: string;
      preferredDate: string;
      preferredTime: string;
      type: 'PHYSICAL' | 'VIRTUAL';
      message?: string;
      unitId?: string;
    },
  ) => apiClient.post<unknown>(`/properties/${slug}/bookings`, {
    ...payload,
    ...referralPayload(),
  }),

  /**
   * Landmarks near a point, from OpenStreetMap. Suggestions only — nothing is
   * saved until the developer confirms which to keep.
   */
  nearbySuggestions: (lat: number, lng: number, radiusMetres?: number) => {
    const qs = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    if (radiusMetres) qs.set('radius', String(radiusMetres));
    return apiClient.get<{
      name: string;
      type: string;
      distance: string;
      distanceMetres: number;
      latitude: number;
      longitude: number;
    }[]>(`/properties/nearby-suggestions?${qs}`);
  },

  /**
   * Replace the "Nearby" landmarks on a development. Developer/admin only.
   * Sent after the property exists, since amenities are rows against a
   * property id rather than fields on the property itself.
   *
   * The bulk endpoint appends, so the existing rows are cleared first —
   * otherwise saving the list twice leaves every entry duplicated. The
   * endpoint takes a bare array, not a wrapper object.
   */
  setAmenities: async (
    slug: string,
    amenities: { name: string; type: string; distance?: string }[],
  ) => {
    await apiClient.delete<unknown>(`/properties/${slug}/amenities/all`).catch(() => undefined);
    if (!amenities.length) return;
    return apiClient.post<unknown>(`/properties/${slug}/amenities/bulk`, amenities);
  },
};

export interface DomainStatus {
  domain: string | null;
  /** The domain opens this development right now. */
  live: boolean;
  /** Cloudflare automation is configured on the server. */
  automated?: boolean;
  method?: 'nameservers' | 'cname' | 'manual';
  state?: 'PENDING' | 'ACTIVE' | 'ERROR' | 'MANUAL' | 'AWAITING_PAYMENT' | 'SUSPENDED' | null;
  nameservers?: string[];
  cnameTarget?: string | null;
  error?: string | null;
  verifiedAt?: string | null;
  checkedAt?: string | null;
  subdomain?: string | null;
  subdomainHost?: string | null;
  subdomainLive?: boolean;
  /** The e-resi address is paid for / granted and routes. */
  subdomainActive?: boolean;
  subdomainInvoice?: DomainInvoice | null;
  billing?: {
    mode: 'ONE_TIME' | 'MONTHLY' | null;
    fee: number | null;
    paidThrough: string | null;
    invoice: DomainInvoice | null;
  };
  /** What anything new costs right now (admin-set). */
  prices?: {
    currency: string;
    custom: { mode: 'ONE_TIME' | 'MONTHLY'; amount: number };
    subdomain: { amount: number };
  };
  published?: boolean;
}

export interface DomainInvoice {
  id: string;
  number: string;
  total: number;
  currency: string;
  dueAt?: string;
}

export function fmtMoney(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString('en-KE', { maximumFractionDigits: 2 })}`;
}
