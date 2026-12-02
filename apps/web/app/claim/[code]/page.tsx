import type { Metadata } from 'next';
import { ClaimListing } from '../../../components/claim/ClaimListing';
import type { ClaimView } from '../../../lib/api/managed-listings';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

/** Link preview on WhatsApp and email. `preview=1` so crawlers don't count as the owner opening it. */
export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  let v: ClaimView | null = null;
  try {
    const res = await fetch(`${API}/claims/${encodeURIComponent(code)}?preview=1`, { next: { revalidate: 300 } });
    if (res.ok) { const body = await res.json(); v = body.data ?? body; }
  } catch { /* generic preview */ }
  const title = v ? `${v.name} is on e-resi` : 'Your property on e-resi';
  const description = 'Sign up to manage it yourself: reply to interested people, update it and see how it performs.';
  return {
    title: { absolute: title },
    description,
    // Personal links: never indexed, and not sent on to other sites.
    robots: { index: false, follow: false },
    referrer: 'no-referrer',
    openGraph: { type: 'website', siteName: 'E-resi', title, description, ...(v?.heroImageUrl && { images: [v.heroImageUrl] }) },
  };
}

export default async function ClaimPage({ params, searchParams }: {
  params: Promise<{ code: string }>; searchParams: Promise<{ stop?: string }>;
}) {
  const [{ code }, { stop }] = await Promise.all([params, searchParams]);
  return <ClaimListing code={code} stop={stop === '1'} />;
}
