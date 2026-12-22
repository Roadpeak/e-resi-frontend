import { apiClient } from './client';

/** One part of a listing's audio guide (see api audio-guides/guide-script.ts). */
export interface GuideOption { label: string; action: string }
export interface GuideSegment {
  id: string;
  section: string | null;
  text: string;
  for?: 'home' | 'invest' | null;
  options?: GuideOption[];
  audioUrl?: string | null;
}

export type PublicGuide = { available: false } | { available: true; voice: 'natural' | 'browser'; segments: GuideSegment[] };

/** Inside the 3D and VR tours (see api audio-guides/tour-script.ts). */
export interface TourLine { text: string; audioUrl?: string | null }
export interface TourAnswer { id: string; label: string; keys: string[]; line: TourLine }
export interface TourStopScript { id: string; label: string; intro: TourLine; ask: TourLine; answers: TourAnswer[]; walk: TourLine; follow: TourLine; offer: TourLine }
export interface TourTwinScript { twinId: string; label: string; welcome: TourLine; start: TourLine; answers: TourAnswer[]; stops: TourStopScript[]; outro: TourLine }
export interface TourScript { twins: TourTwinScript[]; general: TourAnswer[]; alone: TourLine; resume: TourLine }
export type PublicTourGuide = { available: false } | { available: true; voice: 'natural' | 'browser'; tour: TourScript | null };

/** What the owner wrote about one room, for the guide to tell visitors. */
export interface RoomGuide { size?: string; flooring?: string; light?: string; storage?: string; included?: string; notes?: string; qa?: { q: string; a: string }[] }
export interface GuideRooms { id: string; label: string; scaleVerified: boolean; stops: { id: string; label: string; caption: string | null; guide: RoomGuide | null }[] }

export interface GuideOwnerState {
  unlocked: boolean;
  unlockedBy: 'PAID' | 'FREE' | 'ADMIN' | null;
  price: number;
  currency: string;
  free: 'pricing-off' | 'free-account' | 'admin-free' | 'eresi' | null;
  invoice: { id: string; number: string; total: number; currency: string; status: string } | null;
  enabled: boolean;
  status: 'NONE' | 'BUILDING' | 'READY' | 'FAILED';
  error: string | null;
  builtAt: string | null;
  voice: 'natural' | 'browser';
  stale: boolean;
  segments: (GuideSegment & { options: GuideOption[] })[];
  stats: { plays: number; finishes: number; actions: Record<string, number> };
  rooms: GuideRooms[];
  questions: { q: string; room: string | null; answered: boolean; at: string }[];
  tour: TourScript | null;
}

export interface GuideAdminOverview {
  fee: number; charging: boolean; currency: string;
  naturalVoice: boolean; voicePaused: string | null; voiceId: string; defaultVoiceId: string; polish: boolean;
  guides: { slug: string; name: string; image: string | null; owner: string; unlocked: boolean; unlockedBy: string | null; awaitingPayment: boolean; enabled: boolean; status: string; voice: string | null; error: string | null; plays: number; finishes: number }[];
  freeOwners: { id: string; email: string; role: string; name: string }[];
}

const s = encodeURIComponent;

export const audioGuideApi = {
  get: (slug: string) => apiClient.get<PublicGuide>(`/audio-guides/${s(slug)}`),
  event: (slug: string, type: 'play' | 'finish' | 'action', action?: string) =>
    apiClient.post<{ ok: true }>(`/audio-guides/${s(slug)}/event`, { type, action }).catch(() => undefined),
  tour: (slug: string) => apiClient.get<PublicTourGuide>(`/audio-guides/${s(slug)}/tour`),
  ask: (slug: string, body: { question: string; twinId?: string; stopId?: string; visitor?: string; history?: { q: string; a: string }[] }) =>
    apiClient.post<{ answer: string; source: 'written' | 'ai' | 'none'; answerId: string | null }>(`/audio-guides/${s(slug)}/ask`, body),
  saveRoom: (slug: string, waypointId: string, guide: RoomGuide) => apiClient.patch<GuideOwnerState>(`/audio-guides/${s(slug)}/rooms/${s(waypointId)}`, { guide }),
  manage: (slug: string) => apiClient.get<GuideOwnerState>(`/audio-guides/${s(slug)}/manage`),
  unlock: (slug: string) => apiClient.post<GuideOwnerState>(`/audio-guides/${s(slug)}/unlock`, {}),
  setEnabled: (slug: string, enabled: boolean) => apiClient.patch<GuideOwnerState>(`/audio-guides/${s(slug)}`, { enabled }),
  rebuild: (slug: string) => apiClient.post<GuideOwnerState>(`/audio-guides/${s(slug)}/rebuild`, {}),
  admin: {
    overview: () => apiClient.get<GuideAdminOverview>('/admin/audio-guides'),
    owners: (q: string) => apiClient.get<{ id: string; email: string; role: string; free: boolean; name: string }[]>(`/admin/audio-guides/owners?q=${s(q)}`),
    setFree: (userId: string, free: boolean) => apiClient.patch<{ ok: true }>(`/admin/audio-guides/owners/${s(userId)}`, { free }),
    grant: (slug: string, on: boolean) => apiClient.patch<{ ok: true }>(`/admin/audio-guides/listings/${s(slug)}`, { on }),
    rebuild: (slug: string) => apiClient.post<{ ok: true }>(`/admin/audio-guides/listings/${s(slug)}/rebuild`, {}),
  },
};
