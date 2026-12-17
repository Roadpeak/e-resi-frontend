import type { UserRole } from '../types';

/**
 * Where a signed-in user belongs, by role.
 *
 * Centralised because this decision was previously duplicated across the
 * login redirect, three navbars and the auth guard as
 * `role === 'DEVELOPER' ? '/dashboard' : '/account'`. Adding the agent role
 * meant every one of those needed updating, and the ones that were missed
 * silently dropped agents into the tenant account view.
 */
export function homePathFor(role?: UserRole | null): string {
  switch (role) {
    case 'DEVELOPER':
      return '/dashboard';
    // Not the developer portal: there the team would see every listing e-resi runs as if it were theirs.
    case 'ADMIN':
      return '/admin';
    case 'AGENT':
      return '/agent';
    case 'LANDLORD':
      return '/account/listings';
    default:
      return '/account';
  }
}

/** Label for the link that leads there — "Dashboard" reads wrong for a tenant. */
export function homeLabelFor(role?: UserRole | null): string {
  switch (role) {
    case 'DEVELOPER':
      return 'Dashboard';
    case 'ADMIN':
      return 'Admin';
    case 'AGENT':
      return 'Agent dashboard';
    default:
      return 'My account';
  }
}
