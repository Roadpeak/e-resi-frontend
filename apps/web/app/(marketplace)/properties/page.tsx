import { permanentRedirect } from 'next/navigation';

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Homes for sale moved to the homepage. Old links keep their filters, page and view. */
export default async function Properties({ searchParams }: Props) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) for (const one of [v].flat()) if (one !== undefined) qs.append(k, one);
  permanentRedirect(qs.size ? `/?${qs}` : '/');
}
