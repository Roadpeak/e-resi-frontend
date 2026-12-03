'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { apiClient } from '../../lib/api/client';
import { rentListingsApi } from '../../lib/api/rent-listings';
import { tr } from '../../lib/i18n';
import { useRentalPaths } from './PropertyBase';

/**
 * Keeps the portal's property pages to whoever manages the property. The API
 * refuses changes to anyone else's anyway; this stops the page from opening.
 * The keys are the ones the pages use, so nothing is fetched twice.
 */
export function OwnDevelopment({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const { developments } = useRentalPaths();
  const q = useQuery({ queryKey: ['dash-property', slug], queryFn: () => apiClient.get<{ canManage?: boolean }>(`/properties/${slug}`), retry: false });
  return <Gate loading={q.isLoading} blocked={!!q.data && !q.data.canManage} back={developments}>{children}</Gate>;
}

export function OwnRental({ children }: { children: React.ReactNode }) {
  const { slug } = useParams<{ slug: string }>();
  const { base } = useRentalPaths();
  const q = useQuery({ queryKey: ['rent-listing', slug], queryFn: () => rentListingsApi.get(slug), retry: false });
  return <Gate loading={q.isLoading} blocked={!!q.data && !(q.data as { canManage?: boolean }).canManage} back={`${base}/rentals`}>{children}</Gate>;
}

function Gate({ loading, blocked, back, children }: { loading: boolean; blocked: boolean; back: string; children: React.ReactNode }) {
  if (loading) return <div className="flex h-64 items-center justify-center"><Loader2 size={28} className="animate-spin text-[#80868b]" /></div>;
  if (!blocked) return <>{children}</>;
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="text-[20px] font-medium text-[#202124]">{tr('This is not one of your listings')}</p>
      <p className="mt-1 text-[15px] text-[#5f6368]">{tr('Only the account that manages it can open it here.')}</p>
      <Link href={back} className="mt-5 inline-flex rounded-full bg-[#1a73e8] px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1765cc]">{tr('See my listings')}</Link>
    </div>
  );
}
