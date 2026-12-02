'use client';

import { Fragment, useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { setLanguage, setLanguageScope, type Dictionary, type Locale } from './index';

const KEY = 'eresi-dashboard-language';
const EVENT = 'eresi-dashboard-language';

// Holds the choice when the browser refuses storage, for this page view.
let unsaved: Locale | null = null;

function read(): Locale {
  try {
    return (localStorage.getItem(KEY) ?? unsaved) === 'zh' ? 'zh' : 'en';
  } catch {
    return unsaved ?? 'en';
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
}

export function usePortalLanguage() {
  const language = useSyncExternalStore(subscribe, read, () => 'en' as Locale);
  const choose = (next: Locale) => {
    unsaved = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the choice still holds for this page view.
    }
    window.dispatchEvent(new Event(EVENT));
  };
  return { language, choose };
}

/** Above every page in the app, so the new page knows its scope as it renders. */
export function LanguageScope({ children }: { children: React.ReactNode }) {
  setLanguageScope(usePathname() ?? '/');
  return <>{children}</>;
}

/**
 * Wraps a portal that can be read in Chinese. The dictionary is only downloaded
 * by people who choose it. Switching remounts the portal in the new language.
 */
export function PortalLanguage({ children }: { children: React.ReactNode }) {
  const { language } = usePortalLanguage();
  const [zh, setZh] = useState<Dictionary | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (language !== 'zh' || zh) return;
    let live = true;
    setFailed(false);
    import('./zh')
      .then((m) => { if (live) setZh(m.zh); })
      // Offline or a stale build: English is better than an endless spinner.
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [language, zh]);

  const shown: Locale = language === 'zh' && zh ? 'zh' : 'en';

  // Tells the browser which language to hyphenate, read aloud and pick glyphs for.
  useEffect(() => {
    document.documentElement.lang = shown === 'zh' ? 'zh-CN' : 'en';
    return () => { document.documentElement.lang = 'en'; };
  }, [shown]);

  if (language === 'zh' && !zh && !failed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 size={28} className="animate-spin text-gray-400" />
      </div>
    );
  }

  setLanguage(shown, shown === 'zh' && zh ? zh : undefined);
  return <Fragment key={shown}>{children}</Fragment>;
}

/** Round button for a top bar. Each language is named in itself. */
export function LanguageToggle({ className = '' }: { className?: string }) {
  const { language, choose } = usePortalLanguage();
  const zh = language === 'zh';
  return (
    <button
      type="button"
      lang={zh ? 'en' : 'zh-CN'}
      onClick={() => choose(zh ? 'en' : 'zh')}
      aria-label={zh ? 'Switch to English' : '切换到中文'}
      title={zh ? 'English' : '中文'}
      className={`h-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-white px-3 text-[13px] font-medium text-gray-600 transition-colors hover:text-gray-900 ${className || 'flex'}`}
    >
      {zh ? 'EN' : '中文'}
    </button>
  );
}
