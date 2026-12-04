'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Camera, Check, Loader2, LogOut, Trash2 } from 'lucide-react';
import { Confirm } from '../../../../components/account/Confirm';
import { input, PageTitle, plain, primary } from '../../../../components/account/pieces';
import { UserAvatar } from '../../../../components/account/UserAvatar';
import { authApi } from '../../../../lib/api/auth';
import { ApiError } from '../../../../lib/api/client';
import { uploadAvatar } from '../../../../lib/api/media';
import { supportApi } from '../../../../lib/api/support';
import { useAuthStore } from '../../../../lib/stores/auth.store';

const label = 'mb-1.5 block text-[14.5px] font-bold';

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  return user && <Settings key={user.id} user={user} />;
}

function Settings({ user }: { user: NonNullable<ReturnType<typeof useAuthStore.getState>['user']> }) {
  const router = useRouter();
  const { patchUser, logout } = useAuthStore();
  const file = useRef<HTMLInputElement>(null);
  const was = { firstName: user.firstName ?? '', lastName: user.lastName ?? '', phone: user.phone ?? '' };
  const [form, setForm] = useState(was);
  const [busy, setBusy] = useState<'save' | 'photo' | 'delete' | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const changed = form.firstName !== was.firstName || form.lastName !== was.lastName || form.phone !== was.phone;
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => { setForm({ ...form, [k]: e.target.value }); setDone(''); };
  const why = (e: unknown, otherwise: string) => (e instanceof ApiError ? e.message : otherwise);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setDone('');
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const phone = form.phone.replace(/[\s()-]/g, '');
    if (firstName.length < 2 || lastName.length < 2) return setError('Your first and last name each need at least 2 letters.');
    if (phone && !/^\+?[0-9]{7,15}$/.test(phone)) return setError('Enter a full phone number, such as +254712345678.');
    if (!phone && was.phone) return setError('Enter a phone number, so people can reach you about viewings.');
    setBusy('save');
    try {
      const me = await authApi.updateProfile({ firstName, lastName, ...(phone && { phone }) });
      patchUser(me);
      setForm({ firstName, lastName, phone });
      setDone('Saved');
    } catch (err) { setError(why(err, 'Your changes were not saved. Try again.')); } finally { setBusy(null); }
  }

  async function photo(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;
    setError('');
    setDone('');
    setBusy('photo');
    try {
      const { url } = await uploadAvatar(picked);
      patchUser(await authApi.updateProfile({ avatarUrl: url }));
      setDone('Photo changed');
    } catch (err) { setError(why(err, 'That photo did not upload. Try another one.')); } finally { setBusy(null); }
  }

  /** Goes to the team as a message, so the person can see it arrived and what was said. */
  async function remove() {
    setAskError('');
    setBusy('delete');
    try {
      const t = await supportApi.create({ category: 'ACCOUNT', subject: 'Delete my account', message: 'Please delete my account and the information in it.' });
      router.push(`/account/support?thread=${t.id}`);
    } catch (err) { setAskError(why(err, 'Your request was not sent. Try again.')); setBusy(null); }
  }

  return (
    <div className="max-w-[640px]">
      <PageTitle title="Settings" />
      <div className="mb-8 flex items-center gap-5">
        <UserAvatar user={user} size={96} />
        <div>
          <input ref={file} type="file" accept="image/*" className="hidden" onChange={photo} />
          <button type="button" onClick={() => file.current?.click()} disabled={busy === 'photo'} className={plain}>{busy === 'photo' ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Camera size={18} aria-hidden />} {user.avatarUrl ? 'Change photo' : 'Add a photo'}</button>
        </div>
      </div>

      <form onSubmit={save} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="first" className={label}>First name</label><input id="first" autoComplete="given-name" className={input} value={form.firstName} onChange={set('firstName')} /></div>
          <div><label htmlFor="last" className={label}>Last name</label><input id="last" autoComplete="family-name" className={input} value={form.lastName} onChange={set('lastName')} /></div>
        </div>
        <div><label htmlFor="phone" className={label}>Phone number</label><input id="phone" type="tel" autoComplete="tel" placeholder="+254712345678" className={input} value={form.phone} onChange={set('phone')} /></div>
        <div>
          <label htmlFor="email" className={label}>Email</label><input id="email" className={input} value={user.email} disabled readOnly />
          <p className="mt-1.5 text-[14px] text-[var(--s-muted)]">{user.emailVerified ? 'Confirmed. ' : 'Not confirmed yet. '}To change it, message us from Help.</p>
        </div>
        {error && <p role="alert" className="text-[15px] font-semibold text-[var(--s-red-text)]">{error}</p>}
        <div className="flex items-center gap-4">
          <button type="submit" disabled={!changed || busy === 'save'} className={primary}>{busy === 'save' && <Loader2 size={18} className="animate-spin" aria-hidden />} Save changes</button>
          {done && <p role="status" className="flex items-center gap-1.5 text-[15.5px] font-bold"><Check size={19} strokeWidth={3} className="text-[#12873f]" aria-hidden /> {done}</p>}
        </div>
      </form>

      <section className="mt-12 border-t border-[var(--s-hair)] pt-8">
        <h2 className="mb-4 text-[20px]">Your account</h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={async () => { await logout(); router.push('/'); }} className={plain}><LogOut size={18} aria-hidden /> Log out</button>
          <button type="button" onClick={() => setAsking(true)} className={`${plain} !text-[var(--s-red-text)]`}><Trash2 size={18} aria-hidden /> Delete account</button>
        </div>
      </section>
      {asking && <Confirm title="Delete your account?" body="We will send your request to our team. Once they delete it, your saved homes, viewings and messages are gone for good." yes="Ask to delete" no="Keep my account" busy={busy === 'delete'} error={askError} onYes={() => void remove()} onNo={() => setAsking(false)} />}
    </div>
  );
}
