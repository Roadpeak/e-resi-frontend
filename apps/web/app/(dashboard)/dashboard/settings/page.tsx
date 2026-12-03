'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { User, Loader2, Check } from 'lucide-react';
import { Button } from '../../../../components/ui/Button';
import { useAuthStore } from '../../../../lib/stores/auth.store';
import { authApi } from '../../../../lib/api/auth';
import { tr } from '../../../../lib/i18n';
import { usePortalLanguage } from '../../../../lib/i18n/PortalLanguage';

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-[#dadce0] bg-white">
      <div className="border-b border-[#dadce0] px-6 py-4">
        <h3 className="text-[18px] font-normal text-[#202124]">{tr(title)}</h3>
        {description && <p className="text-sm text-[#5f6368] mt-0.5">{tr(description)}</p>}
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:items-center">
      <label className="text-[13px] font-medium text-[#5f6368]">{tr(label)}</label>
      <div className="sm:col-span-2">{children}</div>
    </div>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full rounded-xl border border-[#dadce0] bg-white px-3 py-2 text-[15px] text-[#202124] placeholder:text-[#80868b] focus:border-[#1a73e8] focus:outline-none focus:ring-2 focus:ring-[#1a73e8]/20 disabled:bg-[#f8f9fa] disabled:text-[#80868b]"
    />
  );
}

export default function DashboardSettings() {
  const pathname = usePathname() ?? '';
  const { language, choose } = usePortalLanguage();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const accessToken = useAuthStore((s) => s.accessToken);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const updated = await authApi.updateProfile({ firstName, lastName, phone: phone || undefined });
      if (accessToken) setUser(updated, accessToken);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError(tr(err?.message) ?? tr('Failed to save profile.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-[26px] sm:text-[28px] font-normal text-[#202124]">{tr('Settings')}</h2>
        <p className="text-base text-[#5f6368] mt-1">{tr('Manage your account preferences.')}</p>
      </div>

      {/* Profile */}
      <Section title={tr('Profile')} description={tr('Update your personal information.')}>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-[#dadce0]">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#e8f0fe] text-[#1a73e8] text-lg font-medium shrink-0">
              {(user?.firstName?.[0] ?? '') + (user?.lastName?.[0] ?? '')}
            </div>
            <div>
              <p className="text-[15px] font-medium text-[#202124]">{user?.firstName} {user?.lastName}</p>
              <p className="text-[13px] text-[#5f6368]">{user?.email}</p>
              <span className="mt-1 inline-block rounded-full bg-[#e8f0fe] px-3 py-1 text-[13px] font-medium text-[#1967d2] capitalize">
                {tr(user?.role?.toLowerCase())}
              </span>
            </div>
          </div>

          <Field label={tr('First name')}>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder={tr('First name')} required />
          </Field>
          <Field label={tr('Last name')}>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder={tr('Last name')} required />
          </Field>
          <Field label={tr('Email')}>
            <Input value={user?.email ?? ''} disabled />
          </Field>
          <Field label={tr('Phone')}>
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 700 000 000" />
          </Field>

          {error && <p className="text-[13px] text-[#c5221f]">{tr(error)}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            {saved && (
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#188038]">
                <Check size={12} /> {tr('Saved')}
              </span>
            )}
            <Button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#1a73e8] hover:bg-[#1765cc] text-[15px] font-medium"
              icon={saving ? <Loader2 size={14} className="animate-spin" /> : <User size={14} />}
            >
              {saving ? tr('Saving…') : tr('Save Changes')}
            </Button>
          </div>
        </form>
      </Section>

      {/* Only the developer dashboard is translated; this page also serves the agent portal. */}
      {!pathname.startsWith('/agent') && (
        <Section title={tr('Language')} description={tr('The language of your dashboard on this device. What buyers see does not change.')}>
          <div className="flex gap-2">
            {([['en', 'English'], ['zh', '中文']] as const).map(([code, name]) => (
              <button
                key={code}
                type="button"
                lang={code === 'zh' ? 'zh-CN' : 'en'}
                aria-pressed={language === code}
                onClick={() => choose(code)}
                className={`cursor-pointer rounded-full px-5 py-2 text-[15px] font-medium transition-colors ${language === code ? 'picked bg-[#1a73e8] text-white' : 'border border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f1f3f4]'}`}
              >
                {name}
              </button>
            ))}
          </div>
        </Section>
      )}

      {/* Password */}
      <Section title={tr('Password & Security')} description={tr('Use the forgot password flow to reset your password.')}>
        <p className="text-[15px] text-[#5f6368]">
          {tr('To change your password, use the {link} flow — a reset link will be sent to your email address.', { link: <a href="/auth/forgot-password" className="text-[15px] font-medium text-[#1a73e8] hover:text-[#1765cc] underline-offset-2 underline">
            {tr('forgot password')}
          </a> })}
        </p>
      </Section>

      {/* Notifications (static UI) */}
      <Section title={tr('Notifications')} description={tr('Choose what updates you receive.')}>
        <div className="space-y-3">
          {[
            { label: tr('New inquiries'), description: tr('Get notified when a buyer submits an inquiry on your property.'), on: true },
            { label: tr('Booking requests'), description: tr('Alerts for new tour or viewing bookings.'), on: true },
            { label: tr('Reservation updates'), description: tr('Status changes on unit reservations.'), on: true },
            { label: tr('Weekly analytics digest'), description: tr('A summary of your property performance each week.'), on: false },
          ].map(({ label, description, on }) => (
            <div key={label} className="flex items-start justify-between gap-4 py-2 border-b border-[#dadce0] last:border-0">
              <div>
                <p className="text-[15px] text-[#202124]">{tr(label)}</p>
                <p className="text-[13px] text-[#5f6368] mt-0.5">{tr(description)}</p>
              </div>
              <div
                role="switch"
                aria-checked={on}
                className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors cursor-not-allowed ${on ? 'bg-[#1a73e8]' : 'bg-[#dadce0]'}`}
              >
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-4' : 'translate-x-0.5'}`} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-[#80868b]">{tr('Notification preferences coming soon.')}</p>
      </Section>

      {/* Danger zone */}
      <Section title={tr('Account')}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[15px] text-[#202124]">{tr('Delete account')}</p>
            <p className="text-[13px] text-[#5f6368] mt-0.5">{tr('Permanently remove your account and all associated data. This cannot be undone.')}</p>
          </div>
          <button
            type="button"
            className="shrink-0 rounded-full bg-[#fce8e6] px-5 py-2.5 text-[15px] font-medium text-[#c5221f] hover:bg-[#fad2cf] transition-colors"
          >
            {tr('Delete Account')}
          </button>
        </div>
      </Section>
    </div>
  );
}
