'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { savedApi } from '../../lib/api/saved';
import { useSavedProperties } from '../../lib/api/queries';
import { track } from '../../lib/analytics/track';
import { useAuthStore } from '../../lib/stores/auth.store';

const KEY = 'eresi:saved-homes';

interface Kept {
  /** Saved on this device by someone who has not signed in. */
  local: string[]; ready: boolean;
  /** Hearts just tapped, until the account's list catches up. */
  flips: Record<string, boolean>;
}
const useKept = create<Kept>(() => ({ local: [], ready: false, flips: {} }));

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch { return []; }
}
function write(local: string[]) {
  try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* private mode */ }
  useKept.setState({ local });
}

/**
 * Homes for sale someone has saved, by slug. Signed in, they are in the
 * account; otherwise on this device, so nobody has to join to keep a list.
 */
export function useSavedHomes() {
  const qc = useQueryClient();
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const { data, isLoading } = useSavedProperties();
  const { local, ready, flips } = useKept();
  useEffect(() => { if (!useKept.getState().ready) useKept.setState({ local: read(), ready: true }); }, []);

  const account = (data ?? []).map((s) => s.property.slug);
  const base = signedIn ? account : local;
  const slugs = signedIn ? [...base.filter((s) => flips[s] !== false), ...Object.keys(flips).filter((s) => flips[s] && !base.includes(s))] : base;
  const has = (slug: string) => slugs.includes(slug);

  async function toggle(slug: string, propertyId?: string) {
    const on = !has(slug);
    if (on && propertyId) track({ type: 'PROPERTY_SAVED', propertyId });
    if (!signedIn) { write(on ? [...local, slug] : local.filter((s) => s !== slug)); return; }
    useKept.setState((s) => ({ flips: { ...s.flips, [slug]: on } }));
    try { await (on ? savedApi.save(slug) : savedApi.remove(slug)); } catch { /* the refreshed list below shows what is true */ }
    await qc.invalidateQueries({ queryKey: ['saved-properties'] });
    useKept.setState((s) => { const { [slug]: _done, ...flips } = s.flips; return { flips }; });
  }

  return { slugs, has, toggle, ready: signedIn ? !isLoading : ready };
}

/** After signing in, what was saved on this device moves into the account. */
export function useMoveSavedToAccount() {
  const qc = useQueryClient();
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  useEffect(() => {
    const local = signedIn ? read() : [];
    if (!local.length) return;
    write([]);
    void Promise.allSettled(local.map((s) => savedApi.save(s))).then(() => qc.invalidateQueries({ queryKey: ['saved-properties'] }));
  }, [signedIn, qc]);
}
