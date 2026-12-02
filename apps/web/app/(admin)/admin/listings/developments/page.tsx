import { redirect } from 'next/navigation';

/** "Back to the list" from the shared pages lands on the one Listings screen. */
export default function Page() {
  redirect('/admin/listings?type=SALE');
}
