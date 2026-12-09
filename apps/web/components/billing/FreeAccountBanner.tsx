'use client';

import { useQuery } from '@tanstack/react-query';
import { Gift } from 'lucide-react';
import { billingApi } from '../../lib/api/billing';
import { tr, dateLocale } from '../../lib/i18n';

/** Whether this account is free, and until when. Shared by the banner and price quotes. */
export function useFreeAccount() {
  const { data } = useQuery({ queryKey: ['billing', 'free-account'], queryFn: () => billingApi.freeAccount(), staleTime: 5 * 60_000 });
  return data?.freeAccount ?? null;
}

/**
 * Shown on the dashboard and billing pages of an account the e-resi team made
 * free: nothing is charged except production work.
 */
export function FreeAccountBanner({ className = '' }: { className?: string }) {
  const free = useFreeAccount();
  if (!free) return null;
  const until = free.until ? new Date(free.until).toLocaleDateString(dateLocale('en-KE'), { day: 'numeric', month: 'long', year: 'numeric' }) : null;
  return (
    <div role="status" className={`flex items-start gap-3 rounded-2xl bg-[#e6f4ea] px-4 py-3.5 text-[#0d652d] ${className}`}>
      <Gift size={20} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="text-[15px] font-bold">{until ? tr('Your account is free until {date}', { date: until }) : tr('Your account is free')}</p>
        <p className="mt-0.5 text-[13.5px] leading-5">{tr('No listing fees, website templates, reels, addresses or domains are charged. Only production work, like photos, video and 3D tours, is paid.')}</p>
      </div>
    </div>
  );
}
