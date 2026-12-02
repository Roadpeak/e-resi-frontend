'use client';

import Link from 'next/link';
import { Logo } from '../brand/Logo';
import { tr } from '../../lib/i18n';
import { LanguageToggle } from '../../lib/i18n/PortalLanguage';

export function OnboardingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-gray-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between gap-3 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" aria-label={tr('e-resi home')}>
            <Logo markSize={26} textClassName="text-gray-900 text-[1.2rem]" />
          </Link>
          <span className="h-5 w-px bg-gray-200" />
          <span className="truncate text-sm text-gray-600">{tr('Become a developer')}</span>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <p className="text-sm text-gray-500">
            <span className="hidden sm:inline">{tr('Already onboarded?')} </span>
            <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700 transition-colors">
              {tr('Sign in')}
            </Link>
          </p>
          <LanguageToggle />
        </div>
      </div>
    </header>
  );
}
