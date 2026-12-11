import type { Metadata } from 'next';
import { AgentsFilm } from '../../../components/film/AgentsFilm';

export const metadata: Metadata = { title: 'e-resi for agents', robots: { index: false, follow: false } };

/** The agents film, played live. ?record=1 lets the recorder step it frame by frame. */
export default async function AgentsFilmPage({ searchParams }: { searchParams: Promise<{ record?: string }> }) {
  const { record } = await searchParams;
  return <AgentsFilm record={record === '1'} />;
}
