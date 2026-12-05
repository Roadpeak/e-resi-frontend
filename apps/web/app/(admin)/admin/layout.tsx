import type { Metadata } from 'next';
import { AdminFrame } from '../../../components/admin/AdminFrame';
import { RequireAuth } from '../../../components/auth/RequireAuth';
import { DashboardThemeSync } from '../../../components/dashboard/DashboardTheme';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s — e-resi Admin' },
  // The console must never be indexed.
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth roles={['ADMIN']}>
      <DashboardThemeSync />
      <AdminFrame>{children}</AdminFrame>
    </RequireAuth>
  );
}
