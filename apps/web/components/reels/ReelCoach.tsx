'use client';

import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, CircleAlert, Loader2, TrendingUp } from 'lucide-react';
import { reelsApi } from '../../lib/api/reels';
import { tr } from '../../lib/i18n';
import { cn } from '../../lib/utils';

/**
 * The advisor's notes on one of your reels: what to fix first, what would
 * help, and a caption written from the listing to start from.
 */
export function ReelCoach({ reelId, onUseCaption, saving }: { reelId: string; onUseCaption: (c: string) => void; saving?: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ['reel-coach', reelId], queryFn: () => reelsApi.coach(reelId), staleTime: 30_000 });
  if (isLoading || !data) return <div className="mt-3 flex justify-center py-3"><Loader2 size={18} className="animate-spin text-[#9aa0a6]" /></div>;
  const tone = data.score >= 80 ? 'text-[#188038] bg-[#e6f4ea]' : data.score >= 50 ? 'text-[#1a73e8] bg-[#e8f0fe]' : 'text-[#c5221f] bg-[#fce8e6]';
  return (
    <div className="mt-3 rounded-2xl bg-[#f8f9fa] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13.5px] font-semibold text-[#202124]">{tr('How to get more from this reel')}</p>
        <span className={cn('rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums', tone)}>{data.score}/100</span>
      </div>
      <ul className="mt-2.5 space-y-2">
        {data.tips.map((t) => (
          <li key={t.text} className="flex gap-2 text-[13px] leading-[18px] text-[#3c4043]">
            {t.level === 'fix' ? <CircleAlert size={15} className="mt-0.5 shrink-0 text-[#c5221f]" />
              : t.level === 'good' ? <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-[#188038]" />
                : <TrendingUp size={15} className="mt-0.5 shrink-0 text-[#1a73e8]" />}
            <span>{tr(t.text)}</span>
          </li>
        ))}
      </ul>
      {data.caption && (
        <div className="mt-3 rounded-xl border border-[#dadce0] bg-white p-3">
          <p className="text-[12px] font-semibold text-[#5f6368]">{tr('A caption to start from')}</p>
          <p className="mt-1 text-[13px] leading-[18px] text-[#202124]">{data.caption}</p>
          <button type="button" disabled={saving} onClick={() => onUseCaption(data.caption!)} className="mt-2 rounded-full bg-[#1a73e8] px-3 py-1 text-[12.5px] font-medium text-white disabled:opacity-60">{tr('Use this caption')}</button>
        </div>
      )}
    </div>
  );
}
