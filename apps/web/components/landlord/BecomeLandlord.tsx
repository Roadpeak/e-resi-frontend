'use client';

import { useState } from 'react';
import { Loader2, Signpost } from 'lucide-react';
import { landlordApi } from '../../lib/api/landlord';
import { useAuthStore } from '../../lib/stores/auth.store';
import { primary } from '../account/pieces';

/** A buyer, tenant or investor who wants to let their home switches to a landlord account first. */
export function BecomeLandlord() {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  return (
    <section className="rounded-3xl border border-[var(--s-hair)] p-6 text-center">
      <Signpost size={30} className="mx-auto" />
      <h2 className="mt-3 text-[20px] font-extrabold">List your home for rent</h2>
      <p className="mx-auto mt-1.5 max-w-md text-[15px] text-[var(--s-muted)]">Switch to a landlord account to list your unit or house, post reels and get tenants’ enquiries. Your saved homes and messages stay.</p>
      <button type="button" disabled={busy} className={`${primary} mt-5`}
        onClick={async () => { setBusy(true); try { await landlordApi.become(); setUser({ ...user, role: 'LANDLORD' }, token ?? ''); } finally { setBusy(false); } }}>
        {busy && <Loader2 size={17} className="animate-spin" />} Switch to a landlord account
      </button>
    </section>
  );
}
