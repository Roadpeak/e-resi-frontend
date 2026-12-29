import { BASE_URL, apiClient } from './client';
import { useAuthStore } from '../stores/auth.store';

export interface AdvisorCard {
  ref: string;
  kind: 'home' | 'rental' | 'agent' | 'developer';
  title: string;
  subtitle: string | null;
  price: string | null;
  image: string | null;
  url: string;
  verified?: boolean;
}
export type AdvisorLinks = Record<string, { title: string; url: string }>;
export type AdvisorFactor = 'commute' | 'budget' | 'security' | 'roads' | 'amenities' | 'schools' | 'community' | 'environment' | 'lifestyle' | 'quality';
export type AdvisorStage = 'journey' | 'area' | 'partner' | 'listing';
/** A picture the advisor sends with an answer. */
export type AdvisorView =
  | {
    kind: 'journey';
    brief: { work: string | null; deal: 'buy' | 'rent' | null; budget: string | null; bedrooms: number | null; household: string | null; priorities: string[] };
    factors: { key: AdvisorFactor; label: string }[];
    areas: { name: string; fit: number; commute: string | null; scores: Partial<Record<AdvisorFactor, number>>; why: string[]; homes: number; from: string | null; summary: string; refs: string[] }[];
    partner: { ref: string; kind: 'agent' | 'developer'; title: string; verified: boolean; reasons: string[]; area?: string | null } | null;
  }
  | {
    kind: 'compare';
    items: {
      ref: string; url: string; name: string; image: string | null; area: string | null; price: string | null; rent: boolean;
      bedrooms: string | null; stage: string | null; tours: string[]; features: number; verified: boolean | null;
      scores: Partial<Record<AdvisorFactor, number>>;
    }[];
    factors: { key: AdvisorFactor; label: string }[];
  }
  | {
    kind: 'listing';
    ref: string; url: string; name: string; area: string | null; price: string | null; rent: boolean;
    stage: string | null; completion: string | null; tours: string[]; by: string | null;
    units: { name: string; price: string | null }[]; features: string[];
    images: { url: string; thumb: string | null }[];
    reels: { id: string; video: string; poster: string | null; caption: string | null; start: number | null }[];
  }
  | {
    kind: 'area';
    name: string; summary: string; climate: string; bestFor: string; watch: string;
    factors: { key: AdvisorFactor; label: string }[]; scores: Partial<Record<AdvisorFactor, number>>;
    live: { sale: number; rent: number; saleFrom: string | null; rentFrom: string | null };
  };
export interface AdvisorEntry { role: 'user' | 'assistant'; text: string; cards?: AdvisorCard[]; links?: AdvisorLinks; at: string; mode?: 'ai' | 'basic'; view?: AdvisorView }

export type AdvisorEvent =
  | { type: 'meta'; conversationId: string; secret: string }
  | { type: 'status'; text: string; stage?: AdvisorStage }
  | { type: 'text'; text: string }
  | { type: 'reset' }
  | { type: 'done'; text: string; cards: AdvisorCard[]; links: AdvisorLinks; mode?: 'ai' | 'basic'; view?: AdvisorView }
  | { type: 'error'; code?: string; message: string };

const STORE = 'eresi-advisor';
export function savedConversation(): { id: string; secret: string } | null {
  try { const v = JSON.parse(localStorage.getItem(STORE) ?? 'null'); return v?.id && v?.secret ? v : null; } catch { return null; }
}
export function rememberConversation(v: { id: string; secret: string } | null) {
  try { if (v) localStorage.setItem(STORE, JSON.stringify(v)); else localStorage.removeItem(STORE); } catch { /* private mode */ }
}

/** What a smart journey found (best-fit areas, budget, buy or rent), so the reels feed can lean towards it. */
export interface AdvisorBrief { areas: string[]; max: number | null; deal: 'buy' | 'rent' | null; at: string }
const BRIEF = 'eresi-advisor-brief';
export function readBrief(): AdvisorBrief | null {
  try { const b = JSON.parse(localStorage.getItem(BRIEF) ?? 'null'); return b?.areas?.length && Date.now() - new Date(b.at).getTime() < 60 * 86_400_000 ? b : null; } catch { return null; }
}
export function saveBrief(v: Extract<AdvisorView, { kind: 'journey' }>) {
  const money = v.brief.budget?.match(/([\d.]+)\s*([MK])?/);
  const max = money ? Number(money[1]) * (money[2] === 'M' ? 1e6 : money[2] === 'K' ? 1e3 : 1) : null;
  try { localStorage.setItem(BRIEF, JSON.stringify({ areas: v.areas.map((a) => a.name), max, deal: v.brief.deal, at: new Date().toISOString() })); } catch { /* private mode */ }
}

/** Chats started in this browser, newest first, so visitors keep a history too. */
export interface AdvisorChatRef { id: string; secret?: string; title: string; at: string }
const HISTORY = 'eresi-advisor-history';
export function chatHistory(): AdvisorChatRef[] {
  try { const v = JSON.parse(localStorage.getItem(HISTORY) ?? '[]'); return Array.isArray(v) ? v.filter((x) => x?.id) : []; } catch { return []; }
}
export function saveChat(c: AdvisorChatRef) {
  try { localStorage.setItem(HISTORY, JSON.stringify([c, ...chatHistory().filter((x) => x.id !== c.id)].slice(0, 60))); } catch { /* private mode */ }
}
export function dropChat(id: string) {
  try { localStorage.setItem(HISTORY, JSON.stringify(chatHistory().filter((x) => x.id !== id))); } catch { /* private mode */ }
}

/** Sends one question and calls `on` for each streamed event. */
export async function askAdvisor(
  body: { message: string; conversationId?: string; secret?: string; page?: string; about?: string; visitorId?: string; compare?: string[] },
  on: (e: AdvisorEvent) => void,
  signal?: AbortSignal,
) {
  const token = useAuthStore.getState().accessToken;
  const res = await fetch(`${BASE_URL}/advisor/chat`, {
    method: 'POST', credentials: 'include', signal,
    headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    on({ type: 'error', code: String(res.status), message: res.status === 429 ? 'You’re asking quickly. Wait a moment and try again.' : 'The advisor couldn’t be reached. Try again.' });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let cut: number;
    while ((cut = buffer.indexOf('\n\n')) >= 0) {
      const chunk = buffer.slice(0, cut); buffer = buffer.slice(cut + 2);
      const line = chunk.split('\n').find((l) => l.startsWith('data: '));
      if (!line) continue;
      try { on(JSON.parse(line.slice(6)) as AdvisorEvent); } catch { /* a broken line is skipped */ }
    }
  }
}

export const advisorApi = {
  status: () => apiClient.get<{ available: boolean; answering?: 'ai' | 'basic'; reason?: string }>('/advisor/status', { skipAuth: true }),
  conversation: (id: string, secret?: string) =>
    apiClient.get<{ id: string; title: string | null; transcript: AdvisorEntry[] }>(`/advisor/conversations/${id}${secret ? `?secret=${encodeURIComponent(secret)}` : ''}`),
  parse: (q: string) => apiClient.get<{ deal: 'buy' | 'rent' | null; areas: string[]; min: number | null; max: number | null; bedrooms: number | null; kind: string | null; features: string[] }>(`/advisor/parse?q=${encodeURIComponent(q)}`, { skipAuth: true }),
  mine: () => apiClient.get<{ id: string; title: string | null; updatedAt: string; turns: number }[]>('/advisor/mine'),
  rename: (id: string, title: string, secret?: string) => apiClient.patch<{ id: string; title: string }>(`/advisor/conversations/${id}`, { title, ...(secret && { secret }) }),
  forget: (id: string, secret?: string) => apiClient.post<{ ok: true }>(`/advisor/conversations/${id}/forget`, secret ? { secret } : {}),
};

// ─── Admin ───────────────────────────────────────────────────────────────────

export interface AdvisorOverview {
  available: boolean; answering: 'ai' | 'basic'; reason?: string; mode: AdvisorMode; unanswered30: number; basic30: number;
  lastError: { error: string; createdAt: string } | null;
  today: { questions: number; costUsd: number }; month: { questions: number; costUsd: number };
  budgetUsd: number; conversations30: number; failed30: number;
  daily: { date: string; questions: number; cost: number }[]; tools: Record<string, number>;
}
export type AdvisorMode = 'auto' | 'ai' | 'basic';
export interface AdvisorAnswer { id: string; key: string | null; question: string; keywords: string[]; answer: string; enabled: boolean; hits: number; updatedAt: string }
export interface Unanswered { question: string; count: number; last: string; conversationId: string; ids: string[] }
export interface AdvisorConversationRow {
  id: string; title: string | null; userId: string | null; startedOn: string | null; turns: number; costMicros: number; createdAt: string; updatedAt: string;
  user: { id: string; firstName: string; lastName: string; role: string } | null;
}
export interface AdvisorTurnRow { inputTokens: number; outputTokens: number; cacheRead: number; cacheWrite: number; costMicros: number; tools: string[]; outcome: string; createdAt: string; userId: string | null }

export const advisorAdminApi = {
  overview: () => apiClient.get<AdvisorOverview>('/admin/advisor/overview'),
  conversations: (page = 1, q?: string) => apiClient.get<{ total: number; rows: AdvisorConversationRow[] }>(`/admin/advisor/conversations?page=${page}${q ? `&q=${encodeURIComponent(q)}` : ''}`),
  conversation: (id: string) => apiClient.get<{
    id: string; title: string | null; startedOn: string | null; createdAt: string; costMicros: number;
    user: { id: string; firstName: string; lastName: string; email: string; role: string } | null;
    transcript: AdvisorEntry[]; turns: AdvisorTurnRow[];
  }>(`/admin/advisor/conversations/${id}`),
  guide: () => apiClient.get<{ body: string; edited: boolean; updatedAt: string | null }>('/admin/advisor/guide'),
  saveGuide: (body: string) => apiClient.put<{ body: string; edited: boolean; updatedAt: string | null }>('/admin/advisor/guide', { body }),
  resetGuide: () => apiClient.delete<{ body: string; edited: boolean; updatedAt: string | null }>('/admin/advisor/guide'),
  budget: (budgetUsd: number) => apiClient.patch<{ budgetUsd: number }>('/admin/advisor/budget', { budgetUsd }),
  mode: (mode: AdvisorMode) => apiClient.patch<{ mode: AdvisorMode }>('/admin/advisor/mode', { mode }),
  answers: () => apiClient.get<AdvisorAnswer[]>('/admin/advisor/answers'),
  saveAnswer: (id: string | null, body: { question: string; keywords: string[]; answer: string; enabled?: boolean }) =>
    (id ? apiClient.patch<AdvisorAnswer>(`/admin/advisor/answers/${id}`, body) : apiClient.post<AdvisorAnswer>('/admin/advisor/answers', body)),
  deleteAnswer: (id: string) => apiClient.delete<{ ok: true }>(`/admin/advisor/answers/${id}`),
  resetAnswer: (id: string) => apiClient.post<AdvisorAnswer>(`/admin/advisor/answers/${id}/reset`),
  unanswered: () => apiClient.get<Unanswered[]>('/admin/advisor/unanswered'),
  dismiss: (ids: string[]) => apiClient.post<{ ok: true }>('/admin/advisor/unanswered/dismiss', { ids }),
  tryIt: (question: string) => apiClient.post<{ text: string; cards: AdvisorCard[]; matched: string | null; answered: boolean }>('/admin/advisor/try', { question }),
};
