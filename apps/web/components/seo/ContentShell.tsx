import Link from 'next/link';
import { ExploreShell } from '../social/ExploreShell';

/** The frame of the guides: a trail back, and a narrow column to read. */
export function ContentShell({ trail, children }: { trail: { name: string; path?: string }[]; children: React.ReactNode }) {
  return (
    <ExploreShell fullFooter>
      <div className="mx-auto max-w-[760px] pb-10 pt-7 lg:pt-10">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-[14.5px] text-[var(--s-muted)]">
          {trail.map((t, i) => (
            <span key={t.name} className="flex items-center gap-2">
              {i > 0 && <span>/</span>}
              {t.path ? <Link href={t.path} className="hover:text-black">{t.name}</Link> : <span className="text-black">{t.name}</span>}
            </span>
          ))}
        </nav>
        {children}
      </div>
    </ExploreShell>
  );
}

/** A question and its answer, open by default on the page — crawlable and scannable. */
export function Faq({ items }: { items: [string, string][] }) {
  return (
    <div className="divide-y divide-[#ececec] border-y border-[#ececec]">
      {items.map(([q, a]) => (
        <details key={q} className="group py-4" open>
          <summary className="cursor-pointer list-none text-[17px] font-medium text-[#18181b] marker:hidden">{q}</summary>
          <p className="mt-2 text-[16px] leading-relaxed text-[#52525b]">{a}</p>
        </details>
      ))}
    </div>
  );
}

export const faqSchema = (items: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
