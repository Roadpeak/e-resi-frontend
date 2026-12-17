'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Megaphone, Percent } from 'lucide-react';
import { exchangeDev } from '../../lib/api/exchange';
import { propertiesApi } from '../../lib/api/properties';
import { unitTypesApi } from '../../lib/api/unit-types';
import { cn } from '../../lib/utils';
import { btn, card, errorOf, ghost, Head, input, label, money } from './ui';

const num = (v: string) => Number(v.replace(/[^\d.]/g, '')) || 0;

/** A new lead or sales campaign: the development, the money, the terms. */
export function CampaignForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const [kind, setKind] = useState<'LEAD' | 'SALES'>(sp.get('kind') === 'SALES' ? 'SALES' : 'LEAD');
  const [propertyId, setPropertyId] = useState('');
  const [name, setName] = useState('');
  const [types, setTypes] = useState<string[]>([]);
  const [budget, setBudget] = useState('50000');
  const [cpl, setCpl] = useState('200');
  const [needEmail, setNeedEmail] = useState(false);
  const [needBudget, setNeedBudget] = useState(false);
  const [needTimeline, setNeedTimeline] = useState(false);
  const [note, setNote] = useState('');
  const [commissionType, setCommissionType] = useState<'FIXED' | 'PERCENT'>('FIXED');
  const [commission, setCommission] = useState('');
  const [asking, setAsking] = useState('');
  const [inventory, setInventory] = useState('');
  const [protection, setProtection] = useState('90');
  const [conditions, setConditions] = useState('Commission is paid once the buyer has signed the sale agreement and paid the deposit, and the developer confirms the sale. The buyer must be registered and approved here before their first viewing.');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const { data: props } = useQuery({ queryKey: ['x-my-props'], queryFn: () => propertiesApi.myListings({ limit: 100 }) });
  const list = (props?.data ?? []) as { id: string; slug: string; name: string; priceFrom?: number | null }[];
  const chosen = list.find((p) => p.id === propertyId);
  const { data: unitTypes = [] } = useQuery({ queryKey: ['x-types', chosen?.slug], queryFn: () => unitTypesApi.list(chosen!.slug), enabled: !!chosen?.slug });
  const leads = Math.floor(num(budget) / Math.max(1, num(cpl)));

  async function save() {
    setErr('');
    if (!propertyId) { setErr('Choose the development'); return; }
    setBusy(true);
    try {
      const c = await exchangeDev.create({
        kind, propertyId, name: name.trim() || `${chosen?.name ?? 'Campaign'} — ${kind === 'LEAD' ? 'leads' : 'sales'}`, unitTypeIds: types,
        startsAt: startsAt ? new Date(startsAt).toISOString() : undefined, endsAt: endsAt ? new Date(endsAt).toISOString() : undefined,
        ...(kind === 'LEAD'
          ? { budget: num(budget), costPerLead: num(cpl), leadRequirements: { email: needEmail, budget: needBudget, timeline: needTimeline, note: note.trim() || undefined } }
          : { commissionType, commission: num(commission), askingPrice: asking ? num(asking) : undefined, inventory: inventory ? num(inventory) : undefined, protectionDays: num(protection) || 90, conditions }),
      });
      router.push(`/dashboard/exchange/${c.id}`);
    } catch (e) { setErr(errorOf(e)); setBusy(false); }
  }

  const tick = (on: boolean, set: (v: boolean) => void, text: string) => (
    <label className="flex cursor-pointer items-center gap-2.5 text-[14.5px]"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="h-4.5 w-4.5 accent-black" /> {text}</label>
  );

  return (
    <div className="max-w-[820px]">
      <Head title="New campaign" back={{ href: '/dashboard/exchange', label: 'Exchange' }} />
      <div className="grid gap-3 sm:grid-cols-2">
        {([['LEAD', Megaphone, 'Lead campaign', 'Pay a set amount for each verified buyer enquiry partners send. You fund the budget upfront.'], ['SALES', Percent, 'Sales campaign', 'Offer a commission for each completed sale. Agents and partners register buyers and sell.']] as const).map(([k, Icon, t, s]) => (
          <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k}
            className={cn(card, 'flex cursor-pointer gap-3 text-left ring-2', kind === k ? 'ring-[var(--s-ink)]' : 'ring-transparent hover:ring-[var(--s-line)]')}>
            <Icon size={22} className="mt-0.5 shrink-0" />
            <span><b className="block text-[16px]">{t}</b><span className="text-[13.5px] text-[var(--s-muted)]">{s}</span></span>
          </button>
        ))}
      </div>

      <section className={cn(card, 'mt-4 space-y-4')}>
        <label className="block"><span className={label}>Development</span>
          <select value={propertyId} onChange={(e) => { setPropertyId(e.target.value); setTypes([]); }} className={input}>
            <option value="">Choose…</option>{list.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        {unitTypes.length > 0 && (
          <div><span className={label}>Which homes (leave empty for the whole development)</span>
            <div className="flex flex-wrap gap-2">{unitTypes.map((t) => (
              <button key={t.id} type="button" onClick={() => setTypes((x) => (x.includes(t.id) ? x.filter((y) => y !== t.id) : [...x, t.id]))}
                className={cn('h-10 cursor-pointer rounded-full px-4 text-[14px] font-semibold', types.includes(t.id) ? 'bg-[var(--s-ink)] text-white' : 'bg-[var(--s-fill)]')}>{t.name}</button>
            ))}</div>
          </div>
        )}
        <label className="block"><span className={label}>Campaign name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder={chosen ? `${chosen.name} — ${kind === 'LEAD' ? 'leads' : 'sales'}` : ''} className={input} /></label>
      </section>

      {kind === 'LEAD' ? (
        <section className={cn(card, 'mt-4 space-y-4')}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label><span className={label}>Total budget (KES)</span><input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} className={input} /></label>
            <label><span className={label}>Paid per accepted lead (KES)</span><input inputMode="numeric" value={cpl} onChange={(e) => setCpl(e.target.value)} className={input} /></label>
          </div>
          <p className="rounded-xl bg-[var(--s-fill)] px-3.5 py-2.5 text-[14px]">About <b>{leads.toLocaleString()} leads</b> for {money(num(budget))}. You only pay for leads that pass the checks; the rest of the budget stays in the campaign.</p>
          <div className="space-y-2"><span className={label}>A lead must include (name, phone and consent always)</span>{tick(needEmail, setNeedEmail, 'Email address')}{tick(needBudget, setNeedBudget, 'Budget')}{tick(needTimeline, setNeedTimeline, 'When they plan to buy')}</div>
          <label className="block"><span className={label}>Anything else partners should know (optional)</span><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={cn(input, 'h-auto py-2.5')} /></label>
        </section>
      ) : (
        <section className={cn(card, 'mt-4 space-y-4')}>
          <div className="flex gap-2">{(['FIXED', 'PERCENT'] as const).map((t) => <button key={t} type="button" onClick={() => setCommissionType(t)} className={cn('h-10 cursor-pointer rounded-full px-4 text-[14px] font-semibold', commissionType === t ? 'bg-[var(--s-ink)] text-white' : 'bg-[var(--s-fill)]')}>{t === 'FIXED' ? 'Fixed amount' : 'Percent of price'}</button>)}</div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label><span className={label}>{commissionType === 'FIXED' ? 'Commission per sale (KES)' : 'Commission (%)'}</span><input inputMode="decimal" value={commission} onChange={(e) => setCommission(e.target.value)} placeholder={commissionType === 'FIXED' ? '100,000' : '3'} className={input} /></label>
            <label><span className={label}>Asking price (KES)</span><input inputMode="numeric" value={asking} onChange={(e) => setAsking(e.target.value)} placeholder={chosen?.priceFrom ? String(chosen.priceFrom) : ''} className={input} /></label>
            <label><span className={label}>Units included</span><input inputMode="numeric" value={inventory} onChange={(e) => setInventory(e.target.value)} placeholder="All" className={input} /></label>
          </div>
          <label className="block"><span className={label}>Buyer protection (days a registered buyer stays the agent’s)</span><input inputMode="numeric" value={protection} onChange={(e) => setProtection(e.target.value)} className={cn(input, 'max-w-[160px]')} /></label>
          <label className="block"><span className={label}>When the commission is paid</span><textarea value={conditions} onChange={(e) => setConditions(e.target.value)} rows={4} className={cn(input, 'h-auto py-2.5')} /></label>
          <p className="text-[13px] text-[var(--s-muted)]">You confirm each sale here. The commission is then invoiced to you, and the agent can withdraw it once you’ve paid.</p>
        </section>
      )}

      <section className={cn(card, 'mt-4 grid gap-3 sm:grid-cols-2')}>
        <label><span className={label}>Starts (optional)</span><input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={input} /></label>
        <label><span className={label}>Ends (optional)</span><input type="date" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={input} /></label>
      </section>

      {err && <p role="alert" className="mt-4 text-[14px] font-semibold text-[#b3261e]">{err}</p>}
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={save} disabled={busy} className={btn}>Save as draft</button>
        <button type="button" onClick={() => router.push('/dashboard/exchange')} className={ghost}>Cancel</button>
      </div>
    </div>
  );
}
