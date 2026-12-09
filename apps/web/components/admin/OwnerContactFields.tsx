'use client';

import { useState } from 'react';
import { uploadFile } from '../../lib/api/media';
import type { OwnerContact } from '../../lib/api/managed-listings';
import { tr } from '../../lib/i18n';

/**
 * Who a listing belongs to while e-resi runs it: the developer of a
 * development, or the landlord of a single home.
 */

const inputCls = 'w-full rounded-xl border border-[#dadce0] bg-white px-4 py-2.5 text-[15px] text-[#202124] placeholder-[#80868b] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20';
const labelCls = 'mb-1.5 block text-[13px] font-medium text-[#5f6368]';

export type OwnerForm = Required<{ [K in keyof OwnerContact]: K extends 'showContact' | 'emailsEnabled' ? boolean : K extends 'ownerKind' ? NonNullable<OwnerContact['ownerKind']> : string }>;

export const EMPTY_OWNER: OwnerForm = {
  ownerKind: 'DEVELOPER', ownerName: '', contactName: '', email: '', phone: '', whatsapp: '', website: '',
  logoUrl: '', about: '', notes: '', showContact: true, emailsEnabled: true,
};

export function ownerFormOf(c: OwnerContact): OwnerForm {
  return {
    ownerKind: c.ownerKind ?? 'DEVELOPER', ownerName: c.ownerName, contactName: c.contactName ?? '', email: c.email ?? '', phone: c.phone ?? '',
    whatsapp: c.whatsapp ?? '', website: c.website ?? '', logoUrl: c.logoUrl ?? '', about: c.about ?? '', notes: c.notes ?? '',
    showContact: c.showContact ?? true, emailsEnabled: c.emailsEnabled ?? true,
  };
}

/** The first thing wrong with the form, or null. Mirrors the API's rules. */
export function ownerProblem(f: OwnerForm, rental: boolean): string | null {
  const who = rental ? 'landlord' : 'developer';
  if (f.ownerName.trim().length < 2) return tr('Enter the {who}\'s name.', { who: tr(who) });
  if (!f.email.trim() && !f.phone.trim() && !f.whatsapp.trim()) return tr('Add an email or phone number for the {who}.', { who: tr(who) });
  if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return tr('Check the {who}\'s email address.', { who: tr(who) });
  return null;
}

/** Trimmed, with "pristine.co.ke" accepted as a website. */
export function ownerPayload(f: OwnerForm): OwnerForm {
  const t = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as OwnerForm;
  if (t.website && !/^https?:\/\//i.test(t.website)) t.website = `https://${t.website}`;
  return t;
}

export function OwnerContactFields({ value, onChange, rental }: {
  value: OwnerForm; onChange: (v: OwnerForm) => void; rental: boolean;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const set = <K extends keyof OwnerForm>(k: K, v: OwnerForm[K]) => onChange({ ...value, [k]: v });
  const text = (k: 'ownerName' | 'contactName' | 'email' | 'phone' | 'whatsapp' | 'website', label: string, placeholder: string, max: number, type = 'text') => (
    <div>
      <label className={labelCls} htmlFor={`owner-${k}`}>{tr(label)}</label>
      <input id={`owner-${k}`} type={type} maxLength={max} value={value[k]} onChange={(e) => set(k, e.target.value)} placeholder={tr(placeholder)} className={inputCls} />
    </div>
  );

  async function onLogo(file?: File) {
    if (!file) return;
    setErr(''); setUploading(true);
    try { set('logoUrl', (await uploadFile(file, 'logos')).url); } catch (e) { setErr(e instanceof Error ? tr(e.message) : tr('Upload failed')); } finally { setUploading(false); }
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={labelCls} htmlFor="owner-kind">{tr('Who owns it')}</label>
        <select id="owner-kind" value={value.ownerKind} onChange={(e) => set('ownerKind', e.target.value as OwnerForm['ownerKind'])} className={inputCls}>
          <option value="DEVELOPER">{tr('Developer')}</option>
          <option value="AGENCY">{tr('Agency (letting or selling for others)')}</option>
          <option value="AGENT">{tr('Independent agent')}</option>
          <option value="LANDLORD">{tr('Landlord')}</option>
        </select>
        <p className="mt-1 text-[12.5px] text-[#5f6368]">{tr('Agencies and agents take it over into an agent account; developers and landlords into a developer account.')}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {text('ownerName', rental ? 'Landlord or company *' : 'Developer or company *', rental ? 'John Kamau' : 'Pristine Developments Ltd', 120)}
        {text('contactName', 'Contact person', 'Asha Mwangi', 80)}
        {text('email', 'Email (private)', 'asha@pristine.co.ke', 200, 'email')}
        {text('phone', 'Phone', '+254712345678', 30, 'tel')}
        {text('whatsapp', 'WhatsApp, if different', '+254712345678', 30, 'tel')}
        {text('website', 'Website', 'pristine.co.ke', 300)}
      </div>

      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#dadce0] bg-[#f8f9fa] text-[12px] text-[#80868b]">
          {value.logoUrl
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={value.logoUrl} alt="" className="h-full w-full object-cover" />
            : tr('Logo')}
        </div>
        <label className="cursor-pointer rounded-full border border-[#dadce0] bg-white px-4 py-2 text-[14px] font-medium text-[#1a73e8] hover:bg-[#f8f9fa]">
          {uploading ? tr('Uploading…') : value.logoUrl ? tr('Replace') : rental ? tr('Upload logo or photo') : tr('Upload logo')}
          <input type="file" accept="image/*" className="sr-only" disabled={uploading} onChange={(e) => { void onLogo(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
        {value.logoUrl && <button type="button" onClick={() => set('logoUrl', '')} className="text-[14px] text-[#5f6368] hover:text-[#202124]">{tr('Remove')}</button>}
        {err && <span className="text-[13px] text-[#c5221f]">{tr(err)}</span>}
      </div>

      {!rental && (
        <div>
          <label className={labelCls} htmlFor="owner-about">{tr('About the developer (public)')}</label>
          <textarea id="owner-about" rows={3} maxLength={1200} value={value.about} onChange={(e) => set('about', e.target.value)} className={inputCls} placeholder={tr('What they have built and what they are known for.')} />
        </div>
      )}
      <div>
        <label className={labelCls} htmlFor="owner-notes">{tr('Private notes (team only)')}</label>
        <input id="owner-notes" maxLength={2000} value={value.notes} onChange={(e) => set('notes', e.target.value)} className={inputCls} placeholder={tr('How we met them, what was agreed')} />
      </div>

      <div className="space-y-2.5">
        {([
          ['showContact', 'Show their phone and WhatsApp on the listing', 'Off: people reach them through enquiries, chat and viewing requests only.'],
          ['emailsEnabled', 'Email them about this listing', 'When it goes live, when someone is interested, and its numbers each week.'],
        ] as const).map(([k, title, body]) => (
          <label key={k} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#dadce0] p-3.5">
            <input type="checkbox" checked={value[k]} onChange={(e) => set(k, e.target.checked)} className="mt-1 h-4 w-4 accent-[#1a73e8]" />
            <span>
              <span className="block text-[14px] font-medium text-[#202124]">{tr(title)}</span>
              <span className="block text-[13px] text-[#5f6368]">{tr(body)}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}
