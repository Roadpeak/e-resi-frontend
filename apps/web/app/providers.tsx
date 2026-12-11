'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { SmoothScroll } from '../components/layout/SmoothScroll';
import { PageTransition } from '../components/layout/PageTransition';
import { useAuthStore } from '../lib/stores/auth.store';
import { AccountSwitch } from '../components/auth/AccountSwitch';
import { SiteTracker } from '../components/analytics/SiteTracker';
import { SupportWidget } from '../components/support/SupportWidget';
import { InstallPrompt } from '../components/pwa/InstallPrompt';
import { PageTransitions } from '../components/transitions/PageTransitions';
import { Suspense } from 'react';
import { LanguageScope } from '../lib/i18n/PortalLanguage';
import { SiteTranslator } from '../lib/i18n/site/SiteTranslator';

function AuthHydrator() {
  useEffect(() => {
    useAuthStore.getState().hydrate();
  }, []);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60 * 1000, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AccountSwitch />
      <AuthHydrator />
      <SiteTracker />
      <SmoothScroll>
        <PageTransition>
          <LanguageScope>{children}</LanguageScope>
        </PageTransition>
      </SmoothScroll>
      {/* After the page in the tree, so its effects see the new route rendered. */}
      <Suspense fallback={null}><PageTransitions /></Suspense>
      <SupportWidget />
      <SiteTranslator />
      <InstallPrompt />
    </QueryClientProvider>
  );
}
