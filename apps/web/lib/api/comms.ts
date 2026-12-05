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
