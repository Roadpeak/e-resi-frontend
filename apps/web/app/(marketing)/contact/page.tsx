import type { Metadata } from 'next';
import { ContactTiles } from '../../../components/join/ContactTiles';
import { ExploreShell } from '../../../components/social/ExploreShell';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Get in touch with e-resi — for developers listing a development, buyers with a question about a property, or press and partnership enquiries.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return <ExploreShell fullFooter><ContactTiles /></ExploreShell>;
}
