'use client';

import { SocialShell } from '../social/SocialShell';
import { useSavedRentals } from '../rent/RentShell';

const LINKS = { home: '/rent', search: '/rent?view=search', saved: '/rent?view=saved', reels: '/reels' };

/** The agents pages' frame: the shared social one, with Agents in the phone's bottom bar. */
export function AgentsShell({ children }: { children: React.ReactNode }) {
  const { ids } = useSavedRentals();
  return <SocialShell section="agents" links={LINKS} saved={ids.length}>{children}</SocialShell>;
}
