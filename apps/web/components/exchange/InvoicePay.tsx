'use client';

import { useState } from 'react';
import { CreditCard, Loader2, Smartphone } from 'lucide-react';
import { billingApi } from '../../lib/api/billing';
import { useAuthStore } from '../../lib/stores/auth.store';
import { btn, errorOf, ghost, input } from './ui';

/** Pay an Exchange invoice (a campaign budget) by M-Pesa or card. */
export function InvoicePay({ invoiceId, onPaid }: { invoiceId: string; onPaid: () => void }) {
  const user = useAuthStore((s) => s.user);
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [busy, setBusy] = useState<'m' | 'c' | null>(null);
  const [note, setNote] = useState('');
  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="M-Pesa number" aria-label="M-Pesa number" className={`${input} sm:max-w-[220px]`} />
        <button type="button" disabled={!!busy || phone.replace(/\D/g, '').length < 9} className={btn}
          onClick={async () => { setBusy('m'); setNote(''); try { await billingApi.payInvoiceMpesa(invoiceId, phone); setNote('Check your phone and enter your M-Pesa PIN.'); for (const ms of [10000, 20000, 40000]) setTimeout(onPaid, ms); } catch (e) { setNote(errorOf(e)); } finally { setBusy(null); } }}>
          {busy === 'm' ? <Loader2 size={16} className="animate-spin" /> : <Smartphone size={16} />} Pay with M-Pesa
        </button>
        <button type="button" disabled={!!busy} className={ghost}
          onClick={async () => { setBusy('c'); try { const r = await billingApi.payInvoice(invoiceId); if (r.paid) onPaid(); else window.location.href = r.authorizationUrl; } catch (e) { setNote(errorOf(e)); setBusy(null); } }}>
          {busy === 'c' ? <Loader2 size={16} className="animate-spin" /> : <CreditCard size={16} />} Card
        </button>
      </div>
      {note && <p className="mt-2 text-[13.5px] text-[var(--s-muted)]">{note}</p>}
    </div>
  );
}
