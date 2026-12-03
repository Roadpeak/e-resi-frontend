import type { Metadata } from 'next';
import { NotificationsFeed } from '../../../components/notifications/NotificationsFeed';
import { ExploreShell } from '../../../components/social/ExploreShell';

export const metadata: Metadata = {
  title: 'Notifications',
  // Personal: never in search results.
  robots: { index: false, follow: false },
};

export default function Notifications() {
  return <ExploreShell section="notifications"><div className="pt-5 lg:pt-9"><NotificationsFeed /></div></ExploreShell>;
}
