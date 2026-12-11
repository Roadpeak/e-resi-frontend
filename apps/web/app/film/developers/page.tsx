import type { Metadata } from 'next';
import { DevelopersFilm } from '../../../components/film/DevelopersFilm';

export const metadata: Metadata = { title: 'e-resi for developers', robots: { index: false, follow: false } };

/** The developers film, played live. ?record=1 lets the recorder step it frame by frame. */
export default async function DevelopersFilmPage({ searchParams }: { searchParams: Promise<{ record?: string }> }) {
  const { record } = await searchParams;
  return <DevelopersFilm record={record === '1'} />;
}
