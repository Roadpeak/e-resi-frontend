import { apiClient } from './client';

export type CampaignKind = 'LEAD' | 'SALES';
export type CampaignStatus = 'DRAFT' | 'FUNDED' | 'ACTIVE' | 'PAUSED' | 'EXHAUSTED' | 'COMPLETED' | 'ARCHIVED';
export type LeadStatus = 'SUBMITTED' | 'PENDING_VERIFICATION' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REJECTED' | 'DISPUTED' | 'CREDITED';
export type ProspectStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'CONTACTED' | 'VIEWING' | 'NEGOTIATION' | 'RESERVED' | 'PAYMENT' | 'SOLD' | 'LOST';
type P = { id: string; slug: string; name: string; neighborhood: string | null; city: string; heroImageUrl: string | null; priceFrom: number | null; currency: string; category?: string };

export interface Campaign {
  id: string; kind: CampaignKind; status: CampaignStatus; name: string; propertyId: string; unitTypeIds: string[]; currency: string;
  startsAt: string | null; endsAt: string | null; openToAll: boolean; allowedPartnerIds: string[];
  budget: number | null; costPerLead: number | null; leadRequirements: { email?: boolean; budget?: boolean; timeline?: boolean; note?: string } | null; fundedAt: string | null;
  askingPrice: number | null; commissionType: 'FIXED' | 'PERCENT'; commission: number | null; conditions: string | null; inventory: number | null; protectionDays: number;
  createdAt: string; property: P | null; participants: number; remaining: number | null; spent: number;
  stats: { leads: Partial<Record<LeadStatus, number>>; paidLeads: number; prospects: Partial<Record<ProspectStatus, number>>; sales: number; commissionOwed: number; salesValue: number };
  invoice?: { id: string; number: string; total: number; currency: string; status: string } | null;
  partners?: { id: string; name: string; kind: string; status: string; joinedAt: string; leads: number; accepted: number; earned: number; prospects: number; sales: number }[];
}
export interface Lead {
  id: string; name: string; phone?: string; email?: string | null; message?: string | null; extra?: Record<string, string> | null; status: LeadStatus; rejectReason: string | null;
  flags?: string[]; amount: number; fee?: number; reviewUntil: string | null; disputeReason?: string | null; source: string; createdAt: string;
  partner?: { id: string; name: string; kind: string }; campaign?: { id: string; name: string };
}
export interface Prospect {
  id: string; campaignId: string; name: string; phone: string; email: string | null; unitLabel: string | null; notes: string | null; status: ProspectStatus;
  declineReason: string | null; flags: string[]; protectedUntil: string | null; approvedAt: string | null; history: { status: string; at: string; by: string; note: string | null }[]; createdAt: string;
  partner?: { id: string; name: string; kind: string };
  campaign?: { id: string; name: string; commission: number | null; commissionType: string; currency: string };
  sale?: { commission: number; fee: number; status: string; unitRef: string } | null;
}
export interface Opportunity {
  id: string; kind: CampaignKind; name: string; status: CampaignStatus; endsAt: string | null; currency: string; closed?: boolean;
  property: P & { has3DTour?: boolean; hasVRTour?: boolean; hasCinematicTour?: boolean; unitTypes?: { id: string; name: string; bedrooms: number; priceFrom: number | null; available: number }[] };
  developer: { id: string; name: string; logoUrl: string | null; verified?: boolean };
  askingPrice: number | null; commission: number | null; commissionType: string; commissionRate: number | null; conditions: string | null; inventory: number | null;
  protectionDays: number; available: number; costPerLead: number | null; leadRequirements: Campaign['leadRequirements']; joined: boolean;
}
export interface Partner {
  id: string; kind: 'AGENT' | 'AGENCY' | 'PORTAL' | 'MARKETER'; status: 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED'; name: string;
  website: string | null; contactEmail: string | null; phone: string | null; description: string | null; payoutMethod: string; payoutAccount: string | null;
  webhookUrl: string | null; webhookSecret?: string | null; rejectedReason: string | null; createdAt: string; agentProfileId?: string | null;
}
export interface Wallet {
  currency: string; pending: number; available: number; inPayout: number; paid: number; reversed: number; total: number; minPayout: number;
  payoutMethod: string; payoutAccount: string | null;
  byCampaign: { campaignId: string | null; name: string; earned: number }[];
  transactions: { id: string; kind: string; account: string; amount: number; currency: string; at: string; memo: string | null }[];
  payouts: { id: string; amount: number; status: string; reference: string | null; failureReason: string | null; requestedAt: string; paidAt: string | null; method: string; account: string }[];
}

const qs = (o: Record<string, unknown>) => { const s = new URLSearchParams(); for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== '' && v !== null) s.set(k, String(v)); const t = s.toString(); return t ? `?${t}` : ''; };

export const exchangeDev = {
  summary: () => apiClient.get<{ campaigns: number; spent: number; remaining: number; paidLeads: number; rejectedLeads: number; costPerLead: number | null; sales: number; commissions: number; commissionOwed: number }>('/exchange/dev/summary'),
  campaigns: () => apiClient.get<Campaign[]>('/exchange/dev/campaigns'),
  campaign: (id: string) => apiClient.get<Campaign>(`/exchange/dev/campaigns/${id}`),
  create: (body: Record<string, unknown>) => apiClient.post<Campaign>('/exchange/dev/campaigns', body),
  update: (id: string, body: Record<string, unknown>) => apiClient.patch<Campaign>(`/exchange/dev/campaigns/${id}`, body),
  publish: (id: string) => apiClient.post<Campaign>(`/exchange/dev/campaigns/${id}/publish`),
  status: (id: string, status: string) => apiClient.post<Campaign>(`/exchange/dev/campaigns/${id}/status`, { status }),
  leads: (id: string, status?: string) => apiClient.get<Lead[]>(`/exchange/dev/campaigns/${id}/leads${qs({ status })}`),
  prospects: (id: string) => apiClient.get<Prospect[]>(`/exchange/dev/campaigns/${id}/prospects`),
  history: (id: string) => apiClient.get<{ id: string; kind: string; data: Record<string, unknown> | null; createdAt: string }[]>(`/exchange/dev/campaigns/${id}/history`),
  dispute: (leadId: string, reason: string) => apiClient.post(`/exchange/dev/leads/${leadId}/dispute`, { reason }),
  decide: (prospectId: string, approve: boolean, reason?: string) => apiClient.post(`/exchange/dev/prospects/${prospectId}/decide`, { approve, reason }),
  step: (prospectId: string, status: string, note?: string) => apiClient.post(`/exchange/dev/prospects/${prospectId}/step`, { status, note }),
  sale: (prospectId: string, body: { unitRef: string; saleAmount: number; buyerRef?: string; evidence?: string }) => apiClient.post(`/exchange/dev/prospects/${prospectId}/sale`, body),
};

/** The same calls for an e-resi agent ('agent') and an external partner ('partner'). */
export const exchangeFor = (who: 'agent' | 'partner') => {
  const b = `/exchange/${who}`;
  return {
    me: () => apiClient.get<Partner | null>(`${b}/me`),
    update: (body: Record<string, unknown>) => apiClient.patch<Partner>(`${b}/me`, body),
    opportunities: (q: Record<string, unknown> = {}) => apiClient.get<Opportunity[]>(`${b}/opportunities${qs(q)}`),
    opportunity: (id: string) => apiClient.get<Opportunity>(`${b}/opportunities/${id}`),
    join: (id: string) => apiClient.post(`${b}/opportunities/${id}/join`, { accept: true }),
    leave: (id: string) => apiClient.post(`${b}/opportunities/${id}/leave`),
    prospects: (campaignId?: string) => apiClient.get<Prospect[]>(`${b}/prospects${qs({ campaignId })}`),
    register: (body: Record<string, unknown>) => apiClient.post<Prospect>(`${b}/prospects`, body),
    step: (id: string, status: string, note?: string) => apiClient.post(`${b}/prospects/${id}/step`, { status, note }),
    leads: (campaignId?: string) => apiClient.get<Lead[]>(`${b}/leads${qs({ campaignId })}`),
    wallet: () => apiClient.get<Wallet>(`${b}/wallet`),
    payout: (amount?: number) => apiClient.post(`${b}/payouts`, amount ? { amount } : {}),
    alerts: () => apiClient.get<{ email: boolean }>(`${b}/alerts`),
    setAlerts: (email: boolean) => apiClient.patch<{ email: boolean }>(`${b}/alerts`, { email }),
  };
};

export const exchangePartner = {
  ...exchangeFor('partner'),
  apply: (body: Record<string, unknown>) => apiClient.post<Partner>('/exchange/partner/apply', body),
  keys: () => apiClient.get<{ id: string; prefix: string; label: string | null; lastUsedAt: string | null; revokedAt: string | null; createdAt: string }[]>('/exchange/partner/keys'),
  createKey: (label?: string) => apiClient.post<{ key: string; prefix: string }>('/exchange/partner/keys', { label }),
  revokeKey: (id: string) => apiClient.delete(`/exchange/partner/keys/${id}`),
  inventory: () => apiClient.get<(P & { photos: string[]; url: string; campaigns: { id: string; kind: string; name: string; costPerLead: number | null; commission: number | null; joined: boolean }[] })[]>('/exchange/partner/inventory'),
  submitLead: (body: Record<string, unknown>) => apiClient.post<{ id: string; status: LeadStatus; reason: string | null; earning: number }>('/exchange/partner/leads', body),
};

export const exchangeAdmin = {
  overview: () => apiClient.get<{ partners: { status: string; _count: { _all: number } }[]; campaigns: { kind: string; status: string; _count: { _all: number } }[]; disputes: number; held: number; payouts: { count: number; amount: number }; fees: number; cash: number; settings: { feePercent: number; reviewDays: number; duplicateDays: number; minPayout: number } }>('/admin/exchange/overview'),
  settings: (body: Record<string, number>) => apiClient.patch('/admin/exchange/settings', body),
  partners: (status?: string) => apiClient.get<(Partner & { _count: { participations: number; leads: number; prospects: number } })[]>(`/admin/exchange/partners${qs({ status })}`),
  partnerStatus: (id: string, status: string, reason?: string) => apiClient.post(`/admin/exchange/partners/${id}/status`, { status, reason }),
  campaigns: () => apiClient.get<(Campaign & { developer: { companyName: string }; _count: { leads: number; prospects: number; participations: number } })[]>('/admin/exchange/campaigns'),
  campaignStatus: (id: string, status: string) => apiClient.post(`/admin/exchange/campaigns/${id}/status`, { status }),
  funded: (id: string, reference: string) => apiClient.post(`/admin/exchange/campaigns/${id}/funded`, { reference }),
  leads: (status: string) => apiClient.get<(Lead & { campaign: { id: string; name: string }; partner: { id: string; name: string } })[]>(`/admin/exchange/leads${qs({ status })}`),
  decideLead: (id: string, accept: boolean, reason?: string) => apiClient.post(`/admin/exchange/leads/${id}/decide`, { accept, reason }),
  payouts: (status?: string) => apiClient.get<(Wallet['payouts'][number] & { partner: { id: string; name: string; kind: string } })[]>(`/admin/exchange/payouts${qs({ status })}`),
  settle: (id: string, paid: boolean, reference?: string, reason?: string) => apiClient.post(`/admin/exchange/payouts/${id}/settle`, { paid, reference, reason }),
};
