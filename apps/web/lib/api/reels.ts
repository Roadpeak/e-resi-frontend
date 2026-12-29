import { apiClient } from './client';

export interface ReelLink {
  deal: 'SALE' | 'RENT';
  slug: string;
  name: string;
  priceFrom: number | null;
  currency: string;
  href: string;
}

export interface Reel {
  id: string;
  videoUrl: string;
  /** Adaptive HLS stream (several qualities) when the reel is on Cloudinary. */
  hlsUrl?: string | null;
  thumbnailUrl: string | null;
  title?: string | null;
  caption: string | null;
  hashtags?: string[];
  durationSec: number | null;
  /** Set when the upload could not be trimmed: play from here for 45 seconds. */
  trimStartSec?: number | null;
  city: string | null;
  neighborhood: string | null;
  status: 'PUBLISHED' | 'HIDDEN' | 'REMOVED';
  removedReason: string | null;
  likeCount: number;
  commentCount: number;
  viewCount: number;
  createdAt: string;
  likedByMe: boolean;
  link: ReelLink | null;
  owner: { kind: 'AGENT' | 'DEVELOPER' | 'LANDLORD'; id: string; name: string; imageUrl: string | null; href: string; verified?: boolean } | null;
  /** What it shows (pool, gym, view…) and when, for filters and jumping to a moment. */
  tags?: string[];
  moments?: { tag: string; sec: number }[];
  /** One line on why it's in this feed. */
  reason?: string | null;
}

export const REEL_TAGS: Record<string, string> = {
  pool: 'Pool', gym: 'Gym', view: 'City view', sea: 'Sea view', balcony: 'Balcony', garden: 'Garden', rooftop: 'Rooftop',
  kitchen: 'Open kitchen', furnished: 'Furnished', parking: 'Parking', security: 'Gated and secure', playground: 'Kids’ play area',
  lift: 'Lift', backup: 'Backup power', solar: 'Solar', ensuite: 'En-suite', study: 'Study', dsq: 'DSQ', fireplace: 'Fireplace',
};
export interface ReelSuggestion { title: string; caption: string; hashtags: string[]; tags: string[]; summary: string | null; tips: string[]; ai: boolean }

export interface ReelCoach { score: number; tips: { level: 'fix' | 'improve' | 'good'; text: string }[]; caption: string | null }

export interface ReelComment {
  id: string;
  body: string;
  createdAt: string;
  author: { name: string; avatarUrl: string | null };
  byOwner: boolean;
  mine: boolean;
  replies?: ReelComment[];
  /** A quick answer from the listing, until the owner replies. */
  answer?: string | null;
}

export interface ReelsState {
  unlocked: boolean;
  price: number;
  currency: string;
  invoice: { id: string; number: string; total: number; currency: string; status: string } | null;
}

export interface LinkableListing {
  deal: 'SALE' | 'RENT';
  id: string;
  slug: string;
  name: string;
  city: string | null;
  neighborhood: string | null;
  heroImageUrl: string | null;
}

/** Anonymous id kept in this browser so signed-out feeds still learn what someone likes. */
export function reelVisitorId(): string {
  try {
    let v = localStorage.getItem('eresi-reel-vid');
    if (!v) {
      v = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('eresi-reel-vid', v);
    }
    return v;
  } catch {
    return '';
  }
}

export interface ReelFilterSummary { count: number; areas: { name: string; count: number }[]; minPrice: number | null; maxPrice: number | null }
/** What the live reels cover, for every reel and for each kind. Prices in shillings. */
export interface ReelFilterOptions { all: ReelFilterSummary; SALE: ReelFilterSummary; RENT: ReelFilterSummary }

/** `deal` prefers a kind of listing; `only` shows nothing else. `areas` are separated by |, prices are in shillings. */
export type FeedParams = { deal?: 'SALE' | 'RENT'; only?: 'SALE' | 'RENT'; agentId?: string; developerId?: string; areas?: string; minPrice?: number; maxPrice?: number; features?: string; preferAreas?: string; preferMax?: number; start?: string; offset?: number; limit?: number };

export const reelsApi = {
  feed: (p: FeedParams = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) if (v !== undefined && v !== '') qs.set(k, String(v));
    const vid = typeof window !== 'undefined' ? reelVisitorId() : '';
    if (vid) qs.set('visitorId', vid);
    return apiClient.get<{ items: Reel[]; nextOffset: number | null; total: number }>(`/reels?${qs.toString()}`);
  },
  filters: (agentId?: string) => apiClient.get<ReelFilterOptions>(`/reels/filters${agentId ? `?agentId=${encodeURIComponent(agentId)}` : ''}`),
  one: (id: string) => apiClient.get<Reel>(`/reels/${id}`),
  view: (id: string, watchedMs: number) =>
    apiClient.post<{ ok: true }>(`/reels/${id}/view`, { visitorId: reelVisitorId() || undefined, watchedMs: Math.round(watchedMs) }),
  like: (id: string, on: boolean) =>
    on ? apiClient.post<{ liked: boolean; likeCount: number }>(`/reels/${id}/like`) : apiClient.delete<{ liked: boolean; likeCount: number }>(`/reels/${id}/like`),
  comments: (id: string) => apiClient.get<{ canReply: boolean; items: ReelComment[] }>(`/reels/${id}/comments`),
  comment: (id: string, body: string, parentId?: string) => apiClient.post<{ id: string }>(`/reels/${id}/comments`, { body, parentId }),
  deleteComment: (commentId: string) => apiClient.delete<{ ok: true }>(`/reels/comments/${commentId}`),

  // Owner
  state: () => apiClient.get<ReelsState>('/reels/me/state'),
  coach: (id: string) => apiClient.get<ReelCoach>(`/reels/me/${id}/coach`),
  unlock: () => apiClient.post<ReelsState>('/reels/me/unlock'),
  linkable: () => apiClient.get<LinkableListing[]>('/reels/me/linkable'),
  mine: () => apiClient.get<Reel[]>('/reels/me'),
  /** A title, caption and hashtags for a reel about to be posted, from its listing and stills of the video. */
  suggest: (body: { propertyId?: string; rentListingId?: string; area?: string; draft?: string; title?: string; frames?: string[] }) =>
    apiClient.post<ReelSuggestion>('/reels/me/suggest', body),
  create: (body: { videoUrl: string; thumbnailUrl?: string; title?: string; hashtags?: string[]; caption?: string; durationSec?: number; trimStartSec?: number; propertyId?: string; rentListingId?: string; city?: string; neighborhood?: string }) =>
    apiClient.post<{ id: string }>('/reels', body),
  update: (id: string, body: { title?: string; hashtags?: string[]; caption?: string; propertyId?: string; rentListingId?: string; status?: 'PUBLISHED' | 'HIDDEN' }) =>
    apiClient.patch<unknown>(`/reels/${id}`, body),
  remove: (id: string) => apiClient.delete<{ ok: true }>(`/reels/${id}`),

  // Admin
  adminList: (p: { status?: string; q?: string; page?: number } = {}) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(p)) if (v) qs.set(k, String(v));
    return apiClient.get<{ items: Reel[]; total: number; page: number; totalPages: number; counts: Record<string, number>; price: number; currency: string }>(`/admin/reels?${qs.toString()}`);
  },
  adminComments: (id: string) => apiClient.get<{ canReply: boolean; items: ReelComment[] }>(`/admin/reels/${id}/comments`),
  adminSetStatus: (id: string, status: 'PUBLISHED' | 'REMOVED', reason?: string) => apiClient.patch<unknown>(`/admin/reels/${id}`, { status, reason }),
  adminListings: (q: string) => apiClient.get<LinkableListing[]>(`/admin/reels/listings?q=${encodeURIComponent(q)}`),
  adminLink: (id: string, body: { propertyId?: string; rentListingId?: string }) => apiClient.patch<Reel>(`/admin/reels/${id}/link`, body),
  adminDeleteComment: (commentId: string) => apiClient.delete<{ ok: true }>(`/admin/reels/comments/${commentId}`),
};

export function compactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return String(n);
}

/** A poster frame for a Cloudinary video when the reel has no thumbnail. */
/**
 * A few pixels of the reel, blurred by the image service, to stretch behind
 * it. Blurring in the browser costs a computer without a good GPU dearly.
 */
export function reelBackdrop(r: Parameters<typeof reelPoster>[0]): string | null {
  const poster = reelPoster(r);
  return poster?.includes('/video/upload/') ? poster.replace('c_limit,w_720,h_1280,q_auto', 'c_fill,w_32,h_56/e_blur:800,q_80') : null;
}

/**
 * A still from the reel. Reels on Cloudinary get one made from the video
 * itself: stills captured in the uploader's browser can come out black.
 */
export function reelPoster(r: Pick<Reel, 'thumbnailUrl' | 'videoUrl'> & { trimStartSec?: number | null }): string | null {
  const m = r.videoUrl.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/video\/upload\/)(?:.*\/)?(v\d+\/.+)\.[a-z0-9]+(?:\?.*)?$/i);
  if (m) return `${m[1]}so_${Math.round((r.trimStartSec ?? 0) + 1)},c_limit,w_720,h_1280,q_auto/${m[2]}.jpg`;
  return r.thumbnailUrl;
}
