import type { Metadata } from 'next';
import { ListYourHome } from '../../../components/landlord/ListYourHome';

export const metadata: Metadata = {
  title: 'List your home for rent — landlords',
  description: 'Own a unit or a house in Kenya? List it for rent on e-resi in minutes: sign in with Google, add photos and go live. Tenants reach you directly, no agent needed.',
  alternates: { canonical: '/list-your-home' },
};

export default function ListYourHomePage() {
  return <ListYourHome />;
}
