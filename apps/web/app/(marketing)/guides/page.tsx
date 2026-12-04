import type { Metadata } from 'next';
import Link from 'next/link';
import { TINT } from '../../../components/join/styles';
import { ContentShell } from '../../../components/seo/ContentShell';
import { JsonLd, breadcrumbs, itemList } from '../../../components/seo/JsonLd';
import { GUIDES } from '../../../lib/guides';

export const metadata: Metadata = {
  title: 'Property Guides — Buying and Renting in Kenya',
  description: 'Practical guides to buying off-plan, renting in Nairobi and buying property in Kenya from abroad.',
  alternates: { canonical: '/guides' },
  openGraph: { siteName: 'E-resi', title: 'Property Guides — E-resi', description: 'Buying and renting property in Kenya, step by step.', url: '/guides', type: 'website' },
};

export default function Guides() {
  return (
    <ContentShell trail={[{ name: 'Home', path: '/' }, { name: 'Guides' }]}>
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }])} />
      <JsonLd data={itemList('Property guides', GUIDES.map((g) => ({ url: `/guides/${g.slug}`, name: g.title })))} />
      <h1 className="text-[40px] font-extrabold tracking-[-0.03em] sm:text-[52px]" style={{ lineHeight: 1.06 }}>Good to know first</h1>
      <p className="mt-3 text-[18px] leading-[26px] text-[var(--s-muted)]">Short guides to buying and renting in Kenya.</p>
      <ul className="mt-9 space-y-4">
        {GUIDES.map((g, i) => (
          <li key={g.slug}>
            <Link href={`/guides/${g.slug}`} className="block rounded-[28px] p-6 transition-transform hover:-translate-y-1 lg:p-8" style={{ background: [TINT.cyan, TINT.yellow, TINT.pink, TINT.green][i % 4] }}>
              <h2 className="text-[23px] font-extrabold tracking-[-0.02em] lg:text-[28px]" style={{ lineHeight: 1.15 }}>{g.title}</h2>
              <p className="mt-2 text-[16px] leading-[23px]">{g.summary}</p>
            </Link>
          </li>
        ))}
      </ul>
    </ContentShell>
  );
}
