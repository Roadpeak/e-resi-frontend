'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../lib/stores/auth.store';
import { useDevelopmentStore } from '../../lib/stores/development.store';

const LAST = 'e-resi-last-account';

/**
 * One browser, several accounts. Whatever was loaded for one person must be
 * gone before the next one's pages are drawn, or they would see the other's
 * properties, leads and messages. Half-filled forms stay for the person who
 * wrote them and are cleared for anyone else.
 */
export function AccountSwitch() {
  const qc = useQueryClient();
  useEffect(() => {
    const check = (now: string | undefined, before: string | undefined) => {
      if (before && now !== before) {
        void qc.cancelQueries();
        qc.removeQueries({ type: 'inactive' });
        void qc.resetQueries({ type: 'active' });
        try {
          for (const k of Object.keys(sessionStorage)) if (k.startsWith('eresi-revealed-contact')) sessionStorage.removeItem(k);
        } catch { /* private mode */ }
      }
      if (!now) return;
      try {
        const last = localStorage.getItem(LAST);
        if (last && last !== now) {
          useDevelopmentStore.getState().reset();
          localStorage.removeItem('eresi:serviceRequestDraft');
        }
        localStorage.setItem(LAST, now);
      } catch { /* private mode */ }
    };
    // Staff act for their employer but are people of their own, so the sign-in is what counts.
    const id = (s: ReturnType<typeof useAuthStore.getState>) => s.user?.id && `${s.user.id}:${s.user.email}`;
    check(id(useAuthStore.getState()) || undefined, undefined);
    // Runs as the account changes, before the next page renders.
    return useAuthStore.subscribe((s, was) => { if (id(s) !== id(was)) check(id(s) || undefined, id(was) || undefined); });
  }, [qc]);
  return null;
}
