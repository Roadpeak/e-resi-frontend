'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from './AdvisorOrb';

const QUESTIONS = [
  '2-bedroom in Kilimani under KES 15M?',
  'What do I pay on top of the price?',
  'How do mortgages work in Kenya?',
  'Which agents work in Westlands?',
  'Can I buy from abroad?',
];

/**
 * A slim pill beside a page heading: example questions slide through, and a
 * tap asks the one showing in the Property Advisor. One line tall, so it
 * never changes the spacing of what's around it.
 */
export function AdvisorTeaser({ className }: { className?: string }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % QUESTIONS.length), 3600);
    return () => clearInterval(t);
  }, []);

  return (
    <button type="button" onClick={() => router.push(`/advisor?q=${encodeURIComponent(QUESTIONS[i])}`)}
      aria-label={`Ask the Property Advisor: ${QUESTIONS[i]}`}
      className={cn('group flex h-11 w-[400px] max-w-full cursor-pointer items-center gap-2.5 rounded-full border border-[var(--s-line)] bg-white pl-1.5 pr-1.5 text-left shadow-[0_4px_16px_rgba(0,0,0,0.05)] transition-colors hover:border-black/25', className)}>
      <span className="flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-black pl-0.5 pr-3 text-[12.5px] font-bold text-white"><AdvisorOrb size={28} /> Advisor</span>
      {/* The questions stack in one line and slide up in turn. */}
      <span className="relative h-5 min-w-0 flex-1 overflow-hidden text-[14px] text-[#2b2c31]">
        {QUESTIONS.map((q, n) => (
          <span key={q} aria-hidden={n !== i}
            className={cn('absolute inset-0 truncate leading-5 transition-all duration-500 ease-out',
              n === i ? 'translate-y-0 opacity-100' : n === (i - 1 + QUESTIONS.length) % QUESTIONS.length ? '-translate-y-full opacity-0' : 'translate-y-full opacity-0')}>
            {q}
          </span>
        ))}
      </span>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--s-red)] text-white transition-transform group-hover:translate-x-0.5"><ArrowRight size={16} strokeWidth={2.5} /></span>
    </button>
  );
}
