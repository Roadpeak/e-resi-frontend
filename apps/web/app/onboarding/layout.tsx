import type { Metadata } from 'next';
import { OnboardingHeader } from '../../components/onboarding/OnboardingHeader';
import { PortalLanguage } from '../../lib/i18n/PortalLanguage';

export const metadata: Metadata = {
  // Private, signed-in or personal pages: never in search results.
  robots: { index: false, follow: false },
  title: 'List your development',
  description: 'Developer onboarding — get your development live on e-resi.',
};

/** Pure light-mode shell — the onboarding flow does not follow the site theme. */
export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return (
    <PortalLanguage>
      <div className="min-h-screen bg-white text-gray-900 flex flex-col">
        <OnboardingHeader />
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 lg:py-12">
          {children}
        </main>
      </div>
    </PortalLanguage>
  );
}
