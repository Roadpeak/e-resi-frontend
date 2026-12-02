'use client';

import { createContext, useContext } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Where development-management pages live in the current portal. The same
 * pages serve developers (/dashboard/properties) and agents managing their
 * own listings (/agent/listings); every internal link is built from this so
 * neither portal sends its user into the other.
 */
const PropertyBaseContext = createContext('/dashboard/properties');

export function PropertyBaseProvider({ base, children }: { base: string; children: React.ReactNode }) {
  return <PropertyBaseContext.Provider value={base}>{children}</PropertyBaseContext.Provider>;
}

export function usePropertyPaths() {
  const base = useContext(PropertyBaseContext);
  const agent = base.startsWith('/agent');
  // The e-resi team, listing for a developer who has not taken it over yet.
  const admin = base.startsWith('/admin');
  return { base, newHref: agent ? '/agent/listings/new' : admin ? `${base}/new` : '/dashboard/developments/new', agent, admin };
}

/** Rental pages are shared too: `${base}/rentals` and `${developments}/<slug>` stay in the current portal. */
export function useRentalPaths() {
  const path = usePathname() ?? '';
  if (path.startsWith('/agent')) return { base: '/agent', developments: '/agent/listings', newDevelopment: '/agent/listings/new', admin: false };
  if (path.startsWith('/admin')) return { base: '/admin/listings', developments: '/admin/listings/developments', newDevelopment: '/admin/listings/developments/new', admin: true };
  return { base: '/dashboard', developments: '/dashboard/properties', newDevelopment: '/dashboard/developments/new', admin: false };
}
