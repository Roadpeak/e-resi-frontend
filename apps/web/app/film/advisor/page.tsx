import type { Metadata } from 'next';
import { AdvisorFilm } from '../../../components/film/AdvisorFilm';

export const metadata: Metadata = { title: 'Meet the e-resi Advisor', robots: { index: false, follow: false } };

/** The Advisor film, played live. ?record=1 lets the recorder step it frame by frame. */
export default async function AdvisorFilmPage({ searchParams }: { searchParams: Promise<{ record?: string }> }) {
  const { record } = await searchParams;
  return <AdvisorFilm record={record === '1'} />;
}
