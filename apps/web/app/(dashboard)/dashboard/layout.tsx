import { PortalFrame } from '../../../components/studio/PortalFrame';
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
        <PortalFrame rail={<DashboardIconRail />}>
          <StaffPageGuard>{children}</StaffPageGuard>
        </PortalFrame>
      </PortalLanguage>
    </RequireAuth>
  );
}
