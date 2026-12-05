'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { adminTeamApi } from '../../../lib/api/admin-team';
import { authApi } from '../../../lib/api/auth';
import { useAuthStore } from '../../../lib/stores/auth.store';
import { Logo } from '../../../components/brand/Logo';

const field = 'h-12 w-full rounded-xl bg-[#f2f2f2] px-4 text-[15.5px] text-black outline-none ring-black focus:bg-white focus:ring-2';

/** Where an admin-team invite lands: set a name and password, then straight into admin. */
function AdminInvite() {
  const token = useSearchParams().get('token') ?? '';
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);
  const { data: invite, isLoading, error } = useQuery({ queryKey: ['admin-invite', token], queryFn: () => adminTeamApi.invite_details(token), enabled: !!token, retry: false });
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [formError, setFormError] = useState('');

  const accept = useMutation({
    mutationFn: async () => {
      await adminTeamApi.accept(token, { firstName: first.trim(), lastName: last.trim(), password });
      return authApi.login({ email: invite!.email, password });
    },
    onSuccess: (res) => { setUser(res.user, res.accessToken); router.replace('/admin'); },
    onError: (e: Error) => setFormError(e.message),
  });

  const pages = invite?.pages;
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f5f5] px-4 py-10 [font-family:var(--font-tiktok),Arial,sans-serif]">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 sm:p-8">
        <Logo markSize={30} textClassName="text-black text-[1.35rem]" />
        {!token || error ? (
          <div className="mt-8 text-center">
            <p className="text-[19px] font-bold text-black">This invite doesn’t work any more</p>
            <p className="mt-2 text-[14.5px] text-[#5c5d63]">{(error as Error | undefined)?.message ?? 'It may have run out or been stopped. Ask whoever invited you for a new one.'}</p>
          </div>
        ) : isLoading || !invite ? (
          <div className="flex justify-center py-16"><Loader2 size={24} className="animate-spin text-black" /></div>
        ) : (
          <>
            <div className="mt-6 flex items-center gap-3 rounded-2xl bg-[#f2f2f2] px-4 py-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-black text-white"><ShieldCheck size={19} /></span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold text-black">e-resi admin team · {invite.roleLabel}</p>
                <p className="text-[13px] text-[#5c5d63]">{invite.invitedBy ? `Invited by ${invite.invitedBy} · ` : ''}{pages === 'ALL' ? 'every page' : `${pages?.length} pages`}</p>
              </div>
            </div>
            <h1 className="mt-6 text-[24px] font-bold text-black">{invite.name ? `Welcome, ${invite.name.split(' ')[0]}` : 'Welcome to the team'}</h1>
            <p className="mt-1 text-[14px] text-[#5c5d63]">You’ll sign in as <b className="text-black">{invite.email}</b></p>
            <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); setFormError(''); accept.mutate(); }}>
              <div className="grid grid-cols-2 gap-3">
                <input className={field} value={first} onChange={(e) => setFirst(e.target.value)} placeholder="First name" aria-label="First name" autoComplete="given-name" />
                <input className={field} value={last} onChange={(e) => setLast(e.target.value)} placeholder="Last name" aria-label="Last name" autoComplete="family-name" />
              </div>
              <div className="relative">
                <input className={`${field} pr-12`} type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Choose a password (8 or more)" aria-label="Password" autoComplete="new-password" />
                <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#5c5d63]">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
              </div>
              {formError && <p className="rounded-xl bg-[#ffe1e6] px-3.5 py-2.5 text-[13.5px] font-semibold text-[#b3123a]">{formError}</p>}
              <button type="submit" disabled={accept.isPending || !first.trim() || !last.trim() || password.length < 8}
                className="flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#fe2c55] text-[16px] font-bold text-white hover:bg-[#e9274d] disabled:opacity-50">
                {accept.isPending ? 'Joining…' : 'Join the team'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

export default function AdminInvitePage() {
  return <Suspense><AdminInvite /></Suspense>;
}
