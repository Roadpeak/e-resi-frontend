import { apiClient } from './client';

export type AdminRoleKey = 'OWNER' | 'OPERATIONS' | 'SUPPORT' | 'FINANCE' | 'CONTENT' | 'GROWTH' | 'CUSTOM';

export interface AdminMember {
  id: string;
  userId: string | null;
  email: string;
  name: string | null;
  role: AdminRoleKey;
  pages: string[];
  status: 'INVITED' | 'ACTIVE' | 'REVOKED';
  inviteExpiresAt: string | null;
  inviteExpired: boolean;
  invitedByName: string | null;
  createdAt: string;
  user: { id: string; firstName: string; lastName: string; avatarUrl: string | null; lastLoginAt: string | null; isActive: boolean } | null;
}

export interface AdminFounder { id: string; email: string; firstName: string; lastName: string; avatarUrl: string | null; lastLoginAt: string | null; createdAt: string }

export const adminTeamApi = {
  list: () => apiClient.get<{ founders: AdminFounder[]; members: AdminMember[]; roles: Record<AdminRoleKey, { label: string; pages: string[] | 'ALL' }> }>('/admin/team'),
  invite: (body: { email: string; name?: string; role: AdminRoleKey; pages?: string[] }) => apiClient.post<AdminMember>('/admin/team/invite', body),
  update: (id: string, body: { role?: AdminRoleKey; pages?: string[]; name?: string }) => apiClient.patch<AdminMember>(`/admin/team/${id}`, body),
  resend: (id: string) => apiClient.post<{ ok: true }>(`/admin/team/${id}/resend`),
  revoke: (id: string) => apiClient.post<{ ok: true }>(`/admin/team/${id}/revoke`),
  restore: (id: string) => apiClient.post<{ ok: true }>(`/admin/team/${id}/restore`),
  invite_details: (token: string) => apiClient.get<{ email: string; name: string | null; role: string; roleLabel: string; pages: string[] | 'ALL'; invitedBy: string | null }>(`/admin-invite/${encodeURIComponent(token)}`, { skipAuth: true }),
  accept: (token: string, body: { firstName: string; lastName: string; password: string }) => apiClient.post<{ email: string }>(`/admin-invite/${encodeURIComponent(token)}/accept`, body, { skipAuth: true }),
};
