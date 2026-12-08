'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ArrowUp, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';

/** Real questions with the kind of answer the advisor gives. The facts match its guide. */
const EXAMPLES: { q: string; a: string }[] = [
  { q: '2-bedroom in Kilimani under KES 15M?', a: 'Here are the closest matches on e-resi, with tours, prices and who to talk to.' },
  { q: 'What do I pay on top of the price?', a: 'Stamp duty is 4% in Nairobi, plus legal fees of about 1–2% and a few small registry fees.' },
  { q: 'Can I buy from abroad?', a: 'Yes. Use your own advocate, sign through a power of attorney, and never pay into personal accounts.' },
  { q: 'Which agents work in Westlands?', a: 'These verified agents serve Westlands, most active first, with their live listings.' },
];

/**
 * A glimpse of the Property Advisor beside a page heading: example questions
 * type themselves out with a short answer, and a box to ask your own, which
 * opens the advisor with that question.
 */
export function AdvisorTeaser({ className }: { className?: string }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [typed, setTyped] = useState(EXAMPLES[0].q.length);
  const [answer, setAnswer] = useState(true);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let n = 0; let t: ReturnType<typeof setTimeout>;
    const next = () => {
      setAnswer(false); setTyped(0);
      const idx = (n += 1) % EXAMPLES.length; setI(idx);
      const q = EXAMPLES[idx].q;
      let c = 0;
      const type = () => {
        c += 1; setTyped(c);
        if (c < q.length) t = setTimeout(type, 38);
        else t = setTimeout(() => { setAnswer(true); t = setTimeout(next, 5200); }, 650);
      };
      t = setTimeout(type, 300);
    };
    t = setTimeout(next, 5200);
    return () => clearTimeout(t);
  }, []);

  const ask = (q: string) => router.push(`/advisor?q=${encodeURIComponent(q.trim().slice(0, 300))}`);
  const ex = EXAMPLES[i];

  return (
    <section aria-label="Property Advisor" className={cn('w-full max-w-[440px] rounded-[28px] border border-[var(--s-line)] bg-white p-4 shadow-[0_8px_30px_rgba(0,0,0,0.06)]', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-black text-white"><Sparkles size={16} /></span>
          <span className="text-[15px] font-extrabold tracking-[-0.01em]">Property Advisor</span>
          <span className="rounded-full bg-[#e8f0ff] px-2 py-0.5 text-[11.5px] font-bold text-[#2f6bff]">New</span>
        </span>
        <Link href="/advisor" className="flex items-center gap-1 text-[13px] font-bold text-[var(--s-muted)] hover:text-black">Open <ArrowRight size={14} /></Link>
      </div>

      {/* The glimpse: a question being asked, then the answer. Tap it to ask that one. */}
      <button type="button" onClick={() => ask(ex.q)} className="mt-3 block w-full cursor-pointer space-y-2 text-left" aria-label={`Ask: ${ex.q}`}>
        <span className="flex justify-end">
          <span className="max-w-[86%] rounded-[18px] rounded-br-md bg-black px-3.5 py-2 text-[14px] leading-5 text-white">
            {ex.q.slice(0, typed)}{typed < ex.q.length && <span className="ml-0.5 inline-block h-[14px] w-[2px] translate-y-[2px] animate-pulse bg-white" />}
          </span>
        </span>
        <span className={cn('flex min-h-[44px] items-start gap-2 transition-opacity duration-500', answer ? 'opacity-100' : 'opacity-0')}>
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--s-fill)]"><Sparkles size={12} /></span>
          <span className="rounded-[18px] rounded-tl-md bg-[var(--s-fill)] px-3.5 py-2 text-[13.5px] leading-5 text-[#2b2c31]">{ex.a}</span>
        </span>
      </button>

      <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) ask(draft); }} className="mt-3 flex items-center gap-2 rounded-full bg-[var(--s-fill)] p-1 pl-4">
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ask about areas, prices, mortgages…" aria-label="Ask the Property Advisor"
          className="h-9 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-[var(--s-faint)]" />
        <button type="submit" aria-label="Ask" className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--s-red)] text-white"><ArrowUp size={18} strokeWidth={2.6} /></button>
      </form>
    </section>
  );
}
