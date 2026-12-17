'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { googleSignInUrl } from '../../lib/api/auth';
import { cn } from '../../lib/utils';

/** Google's four-colour "G", per their branding guidelines. */
function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * Starts Google sign-in with a full page redirect — the flow leaves our origin
 * for Google's consent screen, so this cannot be a fetch.
 *
 * `role` is only applied when the account is created. Someone who already has
 * an account keeps whatever role they have, whichever button they arrive from.
 */
export function GoogleButton({
  role,
  label = 'Continue with Google',
  className,
  next,
}: {
  role: 'INVESTOR' | 'TENANT' | 'LANDLORD';
  label?: string;
  className?: string;
  /** Internal path to land on after sign-in. */
  next?: string | null;
}) {
  const [redirecting, setRedirecting] = useState(false);

  return (
    <button
      type="button"
      disabled={redirecting}
      onClick={() => {
        setRedirecting(true);
        window.location.href = googleSignInUrl(role, next);
      }}
      className={cn(
        'flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-5 py-3',
        'text-[15px] font-medium text-gray-700 transition-colors hover:bg-gray-50',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      {redirecting ? <Loader2 size={18} className="animate-spin" /> : <GoogleG />}
      {redirecting ? 'Redirecting…' : label}
    </button>
  );
}

/** "or" rule, for placing the button alongside an email/password form. */
export function AuthDivider({ text = 'or' }: { text?: string }) {
  return (
    <div className="flex items-center gap-4" role="separator">
      <span className="h-px flex-1 bg-gray-200" />
      <span className="text-[13px] text-gray-400">{text}</span>
      <span className="h-px flex-1 bg-gray-200" />
    </div>
  );
}
