import { DashboardTopnav } from '../../../components/dashboard/DashboardTopnav';
import { DashboardIconRail } from '../../../components/dashboard/DashboardIconRail';
import { RequireAuth } from '../../../components/auth/RequireAuth';
import { StaffPageGuard } from '../../../components/dashboard/StaffPageGuard';
import { DashboardThemeSync } from '../../../components/dashboard/DashboardTheme';
import { PortalLanguage } from '../../../lib/i18n/PortalLanguage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: { default: 'Dashboard', template: '%s — e-resi Dashboard' },
  // Private, signed-in or personal pages: never in search results.
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth roles={['DEVELOPER', 'ADMIN']}>
      <DashboardThemeSync />
      <PortalLanguage>
        <div className="dash-root flex min-h-screen flex-col bg-white font-google text-[#202124]">
          <div className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur">
            <DashboardTopnav />
          </div>
          <div className="flex flex-1">
            <DashboardIconRail />
            <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 pb-24 sm:px-6 md:py-6">
              <StaffPageGuard>{children}</StaffPageGuard>
            </main>
          </div>
        </div>
      </PortalLanguage>
    </RequireAuth>
  );
}
