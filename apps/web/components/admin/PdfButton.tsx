'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { btnInCard } from './ui';

/** Runs a report builder (see lib/report-pdf.ts) and shows progress while it works. */
export function PdfButton({ make, disabled }: { make: () => Promise<void>; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);

  async function run() {
    if (busy) return;
    setBusy(true);
    try {
      await make();
    } catch (e) {
      console.error('Report failed', e);
      window.alert('The report could not be made. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={run} disabled={busy || disabled} className={`${btnInCard} inline-flex items-center gap-1.5 disabled:opacity-60`}>
      <Download size={15} strokeWidth={2.4} /> {busy ? 'Making report…' : 'Download report'}
    </button>
  );
}
