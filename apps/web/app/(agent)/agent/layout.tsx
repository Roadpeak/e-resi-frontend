import type { Metadata } from 'next';
import { AgentIconRail } from '../../../components/agent/AgentIconRail';
import { PortalFrame } from '../../../components/studio/PortalFrame';
import { DashboardThemeSync } from '../../../components/dashboard/DashboardTheme';
import { RequireAuth } from '../../../components/auth/RequireAuth';
import { StaffPageGuard } from '../../../components/dashboard/StaffPageGuard';

export const metadata: Metadata = {
  title: { default: 'Agent', template: '%s — e-resi Agent' },
  // Private, signed-in or personal pages: never in search results.
  robots: { index: false, follow: false },
};

export default function AgentLayout({ children }: { children: React.ReactNode }) {
  return (
    // ADMIN included so support can open an agent's workspace when helping
    // with a verification or billing problem.
    <RequireAuth roles={['AGENT', 'ADMIN']}>
      <DashboardThemeSync />
      <PortalFrame rail={<AgentIconRail />}>
        <StaffPageGuard>{children}</StaffPageGuard>
      </PortalFrame>
    </RequireAuth>
  );
}
