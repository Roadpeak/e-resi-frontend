import { apiClient } from './client';

export type Furnishing = 'UNFURNISHED' | 'SEMI_FURNISHED' | 'FURNISHED';
export interface LandlordListingInput {
  kind: 'unit' | 'house';
  name?: string; buildingName?: string; propertyId?: string;
  neighborhood: string; city?: string; latitude?: number; longitude?: number; hideExactLocation?: boolean;
  bedrooms: number; bathrooms?: number; sqm?: number; rent: number; furnishing?: Furnishing;
  availableFrom?: string; minLeaseTerm?: number; description?: string; features?: string[]; images: string[]; phone?: string;
}
export interface LandlordListing {
  id: string; slug: string; name: string;
  status: 'AVAILABLE' | 'PARTIALLY_AVAILABLE' | 'FULLY_LET' | 'ARCHIVED' | 'PENDING_PAYMENT';
  neighborhood: string | null; city: string; heroImageUrl: string | null; priceFrom: number | null; currency: string;
  description: string | null; furnishing: Furnishing; availableFrom: string | null; minLeaseTerm: number; features: string[];
  hideExactLocation: boolean; buildingName: string | null; category: string | null; createdAt: string;
  property: { name: string; slug: string } | null;
  unit: { bedrooms: number; bathrooms: number; sqm: number | null } | null;
  images: string[];
  stats: { views: number; enquiries: number; reels: number };
  fee: { amount: number; currency: string; invoice: { id: string; number: string; total: number; currency: string; status: string } | null } | null;
}
export interface LandlordLead {
  id: string; name: string; phone: string | null; email: string | null; message: string | null; status: string; createdAt: string; userId: string | null;
  rentListing: { id: string; name: string; slug: string } | null;
}

export const landlordApi = {
  fee: () => apiClient.get<{ enabled: boolean; amount: number; currency: string; due: number }>('/landlord/fee', { skipAuth: true }),
  myFee: () => apiClient.get<{ enabled: boolean; amount: number; currency: string; waived: boolean; due: number }>('/landlord/fee/mine'),
  become: () => apiClient.post<{ role: string }>('/landlord/become'),
  buildings: (q: string) => apiClient.get<{ id: string; name: string; neighborhood: string | null; city: string; heroImageUrl: string | null }[]>(`/landlord/buildings?q=${encodeURIComponent(q)}`),
  mine: () => apiClient.get<LandlordListing[]>('/landlord/listings'),
  one: (id: string) => apiClient.get<LandlordListing>(`/landlord/listings/${id}`),
  create: (body: LandlordListingInput) => apiClient.post<LandlordListing>('/landlord/listings', body),
  update: (id: string, body: Partial<LandlordListingInput> & { status?: 'AVAILABLE' | 'FULLY_LET' | 'ARCHIVED' }) => apiClient.patch<LandlordListing>(`/landlord/listings/${id}`, body),
  pay: (id: string) => apiClient.post<LandlordListing>(`/landlord/listings/${id}/pay`),
  remove: (id: string) => apiClient.delete<{ ok: true }>(`/landlord/listings/${id}`),
  leads: () => apiClient.get<LandlordLead[]>('/landlord/leads'),
  // Admin
  settings: () => apiClient.get<{ enabled: boolean; amount: number; currency: string }>('/admin/landlord/settings'),
  saveSettings: (body: { enabled?: boolean; amount?: number }) => apiClient.patch<{ enabled: boolean; amount: number; currency: string }>('/admin/landlord/settings', body),
};
