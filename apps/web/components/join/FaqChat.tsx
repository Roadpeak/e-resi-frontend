'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Questions, Title } from './kit';
import { chip } from './styles';

export interface FaqGroup { id: string; title: string; more: { label: string; href: string }; items: [string, string][] }

/** Choose who you are, then tap a question. */
export function FaqChat({ groups }: { groups: FaqGroup[] }) {
  const [at, setAt] = useState(groups[0].id);
  return (
    <section className="pt-8 text-center lg:pt-12">
      <Title>What would you like to know?</Title>
      <div className="mt-7 flex flex-wrap justify-center gap-2">
        {groups.map((g) => (
          <button key={g.id} type="button" aria-pressed={g.id === at} onClick={() => setAt(g.id)}
            className={cn(chip, g.id === at ? 'border-black bg-black text-white' : 'border-[var(--s-fill)] bg-[var(--s-fill)] hover:border-[var(--s-line)]')}>{g.title}</button>
        ))}
      </div>
      {groups.map((g) => (
        <div key={g.id} hidden={g.id !== at} className="-mt-10 text-left lg:-mt-16">
          <Questions items={g.items} title="" />
          <p className="mt-5 text-center"><Link href={g.more.href} className="inline-flex items-center gap-1.5 text-[16px] font-bold underline underline-offset-4">{g.more.label} <ArrowRight size={17} aria-hidden /></Link></p>
        </div>
      ))}
    </section>
  );
}
