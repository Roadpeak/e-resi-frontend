import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DeveloperSite, type DeveloperSiteData } from '../../../../components/developer-site/DeveloperSite';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://e-resi.com';

async function load(key: string): Promise<DeveloperSiteData | null> {
  try {
    const res = await fetch(`${API_BASE}/users/developers/site/${encodeURIComponent(key)}`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    const body = await res.json();
    return (body?.data ?? body) as DeveloperSiteData;
  } catch {
    return null;
  }
}

type Props = { params: Promise<{ key: string }>; searchParams: Promise<{ template?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const data = await load(key);
  if (!data) return { title: 'Not found' };
  const d = data.developer;
  const title = { absolute: d.companyName };
  const description = d.siteTagline ?? d.description?.slice(0, 160) ?? `Developments and homes by ${d.companyName}.`;
  const image = data.sale.find((s) => s.heroImageUrl)?.heroImageUrl ?? d.logoUrl ?? undefined;
  const url = `${SITE_URL}/by/${d.key}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title: d.companyName, description, url, ...(image && { images: [image] }) } };
}

/** A developer's own website: only their company and homes, to share with clients. */
export default async function DeveloperSitePage({ params, searchParams }: Props) {
  const { key } = await params;
  const { template } = await searchParams;
  const data = await load(key);
  if (!data) notFound();
  return <DeveloperSite data={data} template={template && ['ATELIER', 'HORIZON', 'GALLERY'].includes(template) ? template : undefined} />;
}
