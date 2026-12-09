import type { Metadata } from 'next';
import { HelpScreen } from '../../components/support/SupportWidget';

export const metadata: Metadata = { title: 'Help', robots: { index: false, follow: false } };

/** The Help panel on its own page, for the phone app's Help button. */
export default function HelpPage() {
  return <HelpScreen />;
}
