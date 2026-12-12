import type { Metadata } from 'next';
import { DemoPlayer } from '../../components/demo/DemoPlayer';

export const metadata: Metadata = {
  title: 'Property exploration demo',
  description: 'A guided walk through everything a home on e-resi can do: tours, VR, viewings, chat and reservations.',
  robots: { index: false, follow: true },
};

/** The guided demo the first listings card opens. */
export default function DemoPage() {
  return <DemoPlayer />;
}
