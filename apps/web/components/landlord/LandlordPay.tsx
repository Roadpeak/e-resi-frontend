'use client';

import { useState } from 'react';
import { CreditCard, Loader2, Smartphone } from 'lucide-react';
import { billingApi } from '../../lib/api/billing';
import { landlordApi, type LandlordListing } from '../../lib/api/landlord';
import { ApiError } from '../../lib/api/client';
import { useAuthStore } from '../../lib/stores/auth.store';
import { input, plain, primary } from '../account/pieces';

/** The one-time fee that puts a landlord's listing live: M-Pesa or card. */
export function LandlordPay({ listing, onChanged }: { listing: LandlordListing; onChanged: () => void }) {
  const user = useAuthStore((s) => s.user);
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [busy, setBusy] = useState<'mpesa' | 'card' | null>(null);
  const [note, setNote] = useState('');
  const fee = listing.fee!;

  async function invoiceId() {
    if (fee.invoice && ['ISSUED', 'OVERDUE'].includes(fee.invoice.status)) return fee.invoice.id;
    const l = await landlordApi.pay(listing.id);
    if (l.status !== 'PENDING_PAYMENT') { onChanged(); return null; }
    return l.fee?.invoice?.id ?? null;
  }
  async function mpesa() {
    setBusy('mpesa'); setNote('');
    try {
      const id = await invoiceId(); if (!id) return;
      await billingApi.payInvoiceMpesa(id, phone.trim());
      setNote('Check your phone and enter your M-Pesa PIN. Your listing goes live as soon as the payment comes through.');
      // Payments land within a minute or so; look again a few times.
      for (const ms of [8000, 15000, 25000, 40000]) setTimeout(onChanged, ms);
    } catch (e) { setNote(e instanceof ApiError ? e.message : 'M-Pesa could not be started. Try again.'); }
    finally { setBusy(null); }
  }
  async function card() {
    setBusy('card'); setNote('');
    try {
      const id = await invoiceId(); if (!id) return;
      const r = await billingApi.payInvoice(id);
      if (r.paid) onChanged(); else window.location.href = r.authorizationUrl;
    } catch (e) { setNote(e instanceof ApiError ? e.message : 'Card payment could not be started. Try again.'); setBusy(null); }
  }

  return (
    <section className="rounded-3xl bg-[#0b1220] p-5 text-white sm:p-6">
      <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-[#8fb0f7]">One step left</p>
      <h2 className="mt-1 text-[22px] font-extrabold">Pay {fee.currency} {fee.amount.toLocaleString()} to put your home live</h2>
      <p className="mt-1.5 text-[14.5px] text-white/70">A one-time listing fee. No monthly charge. Tenants see your home on e-resi as soon as it’s paid.</p>
      <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
        <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value.slice(0, 20))} placeholder="M-Pesa number" aria-label="M-Pesa number" className={`${input} sm:max-w-[220px] !bg-white/10 !text-white placeholder:!text-white/45 focus:!bg-white/15`} />
        <button type="button" onClick={mpesa} disabled={!!busy || phone.replace(/\D/g, '').length < 9} className={`${primary} !bg-[#1aa34a] hover:!bg-[#168a3f]`}>
          {busy === 'mpesa' ? <Loader2 size={17} className="animate-spin" /> : <Smartphone size={17} />} Pay with M-Pesa
        </button>
        <button type="button" onClick={card} disabled={!!busy} className={`${plain} !bg-white/10 !text-white hover:!bg-white/20`}>
          {busy === 'card' ? <Loader2 size={17} className="animate-spin" /> : <CreditCard size={17} />} Card
        </button>
      </div>
      {note && <p className="mt-3 text-[14px] text-[#cfe0ff]">{note}</p>}
    </section>
  );
}
