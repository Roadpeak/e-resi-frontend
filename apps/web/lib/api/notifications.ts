import { apiClient } from './client';

export interface AppNotification {
  id: string;
  type:
    | 'SYSTEM_ANNOUNCEMENT'
    | 'INQUIRY_RECEIVED' | 'INQUIRY_REPLIED' | 'BOOKING_CONFIRMED' | 'BOOKING_CANCELLED'
    | 'RESERVATION_UPDATED' | 'RESERVATION_EXPIRING' | 'PAYMENT_RECEIVED'
    | 'INVOICE_ISSUED' | 'INVOICE_REMINDER' | 'RECEIPT_ISSUED' | 'PAYMENT_METHOD_UPDATED'
    | 'KYB_APPROVED' | 'KYB_REJECTED' | 'PROPERTY_PUBLISHED'
    | 'UNIT_OWNERSHIP_GRANTED' | 'DOCUMENT_SHARED' | 'DEAL_UPDATED' | 'MANDATE_UPDATED' | 'SERVICE_REQUEST_UPDATED' | 'GENERAL';
  title: string;
  body: string;
  read: boolean;
  resourceId?: string | null;
  /** A small preview, on notifications about a reel (views, likes, comments). */
  reel?: { id: string; thumbnailUrl: string | null; title: string | null; views: number; likes: number; comments: number; live: boolean };
  /** Page this opens for the signed-in reader, resolved by the API for their portal. */
  link?: string | null;
  resourceType?: string | null;
  createdAt: string;
}

interface NotificationsResponse {
  data: AppNotification[];
  meta: { total: number; page?: number; totalPages?: number };
  unreadCount: number;
}

export const notificationsApi = {
  list: (limit = 8, opts: { page?: number; unreadOnly?: boolean } = {}) => {
    const qs = new URLSearchParams({ limit: String(limit) });
    if (opts.page) qs.set('page', String(opts.page));
    if (opts.unreadOnly) qs.set('unreadOnly', 'true');
    return apiClient.get<NotificationsResponse>(`/notifications?${qs}`);
  },
  markRead: (id: string) => apiClient.patch<AppNotification>(`/notifications/${id}/read`),
  remove: (id: string) => apiClient.delete<unknown>(`/notifications/${id}`),
  markAllRead: () => apiClient.patch<{ message: string }>('/notifications/read-all'),
};
