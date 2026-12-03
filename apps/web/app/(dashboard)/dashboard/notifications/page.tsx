import type { Metadata } from 'next';
import { NotificationsFeed } from '../../../../components/notifications/NotificationsFeed';

export const metadata: Metadata = { title: 'Notifications' };

export default function Notifications() {
  return <div className="rounded-2xl bg-[var(--s-card,#fff)] px-5 py-6 sm:px-8 sm:py-8"><NotificationsFeed /></div>;
}
