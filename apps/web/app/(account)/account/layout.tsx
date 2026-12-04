import type { Metadata } from 'next';
import { AccountShell } from '../../../components/account/AccountShell';
import { PhoneNumberPrompt } from '../../../components/account/PhoneNumberPrompt';
import { RequireAuth } from '../../../components/auth/RequireAuth';

export const metadata: Metadata = {
  title: { default: 'My account', template: '%s | e-resi' },
  // Private, signed-in or personal pages: never in search results.
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <AccountShell>{children}</AccountShell>
      {/* Until they add one, every sign-in asks for a phone number. */}
      <PhoneNumberPrompt />
    </RequireAuth>
  );
}
