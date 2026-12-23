import { apiClient } from './client';

export type EmailKind = 'MARKETING' | 'NOTICE';
export interface Audience {
  users?: { roles?: string[]; verifiedOnly?: boolean; activeWithinDays?: number; inactiveForDays?: number; joinedWithinDays?: number; kyb?: string[] } | null;
  contacts?: { tags?: string[] } | null;
  owners?: boolean;
  invited?: boolean;
  emails?: string[];
}
export interface EmailParts { subject: string; preheader?: string | null; heading: string; body: string; ctaLabel?: string | null; ctaUrl?: string | null; imageUrl?: string | null; kind: EmailKind }
export interface EmailTemplate extends EmailParts { id: string; key: string | null; name: string; purpose: string; updatedAt: string }
export interface Campaign extends EmailParts {
  id: string; name: string; templateId: string | null; audience: Audience;
  status: 'DRAFT' | 'SCHEDULED' | 'SENDING' | 'SENT' | 'CANCELLED';
  scheduledAt: string | null; startedAt: string | null; sentAt: string | null;
  total: number; sent: number; failed: number; skipped: number; opened: number; clicked: number;
  createdByName: string | null; createdAt: string; updatedAt: string;
}
export interface Recipient { id: string; email: string; name: string | null; userId: string | null; source: string; status: string; error: string | null; sentAt: string | null; openedAt: string | null; clickedAt: string | null }
export interface Contact { id: string; email: string; name: string | null; phone: string | null; company: string | null; tags: string[]; source: string | null; createdAt: string; unsubscribed: boolean }

export const commsApi = {
  templates: () => apiClient.get<EmailTemplate[]>('/admin/comms/templates'),
  saveTemplate: (id: string | null, body: Omit<EmailTemplate, 'id' | 'key' | 'updatedAt'>) =>
    (id ? apiClient.patch<EmailTemplate>(`/admin/comms/templates/${id}`, body) : apiClient.post<EmailTemplate>('/admin/comms/templates', body)),
  resetTemplate: (id: string) => apiClient.post<EmailTemplate>(`/admin/comms/templates/${id}/reset`),
  deleteTemplate: (id: string) => apiClient.delete<{ ok: true }>(`/admin/comms/templates/${id}`),

  contacts: (p: { q?: string; tag?: string; page?: number }) => {
    const qs = new URLSearchParams(Object.entries(p).filter(([, v]) => v).map(([k, v]) => [k, String(v)]));
    return apiClient.get<{ rows: Contact[]; total: number; pages: number; tags: { name: string; count: number }[] }>(`/admin/comms/contacts?${qs}`);
  },
  importContacts: (body: { rows: { email: string; name?: string; phone?: string; company?: string }[]; tags: string[]; source?: string }) =>
    apiClient.post<{ added: number; updated: number; invalid: number }>('/admin/comms/contacts/import', body),
  deleteContact: (id: string) => apiClient.delete<{ ok: true }>(`/admin/comms/contacts/${id}`),
  unsubscribed: () => apiClient.get<{ email: string; reason: string | null; createdAt: string }[]>('/admin/comms/unsubscribed'),
  resubscribe: (email: string) => apiClient.post<{ ok: true }>('/admin/comms/unsubscribed/remove', { email }),

  count: (audience: Audience, kind: EmailKind) =>
    apiClient.post<{ total: number; unsubscribed: number; bySource: Record<string, number>; sample: { email: string; name: string | null }[] }>('/admin/comms/count', { audience, kind }),
  preview: (parts: EmailParts) => apiClient.post<{ subject: string; html: string }>('/admin/comms/preview', parts),

  campaigns: () => apiClient.get<Campaign[]>('/admin/comms/campaigns'),
  campaign: (id: string) => apiClient.get<Campaign & { recipients: Recipient[]; bySource: { label: string; value: number }[]; opens: string[] }>(`/admin/comms/campaigns/${id}`),
  save: (id: string | null, body: EmailParts & { name: string; templateId?: string | null; audience: Audience }) =>
    (id ? apiClient.patch<Campaign>(`/admin/comms/campaigns/${id}`, body) : apiClient.post<Campaign>('/admin/comms/campaigns', body)),
  send: (id: string, scheduledAt?: string) => apiClient.post<{ status: string; total?: number }>(`/admin/comms/campaigns/${id}/send`, { scheduledAt }),
  cancel: (id: string) => apiClient.post<{ ok: true }>(`/admin/comms/campaigns/${id}/cancel`),
  remove: (id: string) => apiClient.delete<{ ok: true }>(`/admin/comms/campaigns/${id}`),
  test: (body: EmailParts & { name: string; audience: Audience; to: string }) => apiClient.post<{ ok: true }>('/admin/comms/test', body),

  unsubscribe: (r: string, s: string) => apiClient.post<{ email: string }>('/comms/unsubscribe', { r, s }, { skipAuth: true }),
};

export const SOURCE_LABEL: Record<string, string> = { USER: 'On e-resi', CONTACT: 'Contacts', OWNER: 'Owners we list for', INVITE: 'Invited, not joined', MANUAL: 'Typed in' };

// ─── Automatic emails ──────────────────────────────────────────────────────

export interface AutoSettings { enabled: boolean; gapSeconds: number; dailyLimit: number; startHour: number; endHour: number; restDays: number; verifiedOnly: boolean; invitesPerDay: number }
export interface AutoCopy { subject: string; preheader: string; heading: string; body: string; ctaLabel: string; cooldownDays: number; maxPerPerson: number | null }
export interface AutoRule extends AutoCopy {
  key: string; id: string; name: string; group: 'PRO' | 'SEEKER' | 'OWNER' | 'INVITE'; when: string; roles: string[]; priority: number; urgent: boolean;
  variables: { name: string; about: string }[];
  enabled: boolean; edited: boolean; sent: number; opened: number; clicked: number; week: number; lastSentAt: string | null; waiting: number;
}
export interface AutoOverview { settings: AutoSettings; state: string; sentToday: number; waiting: number; nextAt: string | null; rules: AutoRule[]; owners: AutoRule[]; ownersClaimed: number; invites?: AutoRule[]; invitesJoined?: number; invitesToday?: number }
export interface InviteSend { id: string; kind: string; key: string | null; subject: string; sentTo: string; ok: boolean; createdAt: string; inviteId: string; name: string; inviteKind: 'AGENT' | 'DEVELOPER' }
export interface OwnerSend { id: string; kind: 'REMINDER' | 'UNFINISHED'; subject: string; ok: boolean; at: string; listingId: string; name: string; owner: string; claimed: boolean }
export interface AutoSend { id: string; userId: string; email: string; name: string | null; subject: string; status: string; error: string | null; sentAt: string; openedAt: string | null; clickedAt: string | null; key: string; summary: string | null }
export interface SentEmail { subject: string; to: string; at: string; html: string | null; rebuilt: boolean }
export interface AutoPreview { real: boolean; fits: boolean; name: string; summary?: string; subject: string; html: string }

export const autoApi = {
  overview: () => apiClient.get<AutoOverview>('/admin/comms/automations'),
  settings: (body: Partial<AutoSettings>) => apiClient.patch<AutoSettings>('/admin/comms/automations/settings', body),
  save: (key: string, body: Partial<AutoCopy> & { enabled?: boolean }) => apiClient.patch<{ ok: true }>(`/admin/comms/automations/${key}`, body),
  reset: (key: string) => apiClient.post<{ ok: true }>(`/admin/comms/automations/${key}/reset`),
  preview: (key: string, body: Partial<AutoCopy> & { email?: string }) => apiClient.post<AutoPreview>(`/admin/comms/automations/${key}/preview`, body),
  test: (key: string, body: Partial<AutoCopy> & { to: string }) => apiClient.post<{ ok: true; name: string }>(`/admin/comms/automations/${key}/test`, body),
  /** One sent email as the person got it; `rebuilt` when it predates kept copies. */
  view: (id: string, from: boolean | 'invite' = false) => apiClient.get<SentEmail>(`/admin/comms/automations/${from === 'invite' ? 'invite-sends' : from ? 'owner-sends' : 'sends'}/${id}`),
  sends: (key?: string, page = 1) => apiClient.get<{ total: number; rows: AutoSend[]; next: { userId: string; key: string; name: string; role: string | null }[]; owners: OwnerSend[]; invites?: InviteSend[]; ownersNext: { listingId: string; kind: string; name: string; owner: string }[] }>(`/admin/comms/automations/sends?page=${page}${key ? `&key=${key}` : ''}`),
};
