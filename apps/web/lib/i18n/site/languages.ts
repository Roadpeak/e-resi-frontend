/** Languages the whole site can be read in. English is what the site is written in. */
export const SITE_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'zh', name: '中文' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'ar', name: 'العربية', rtl: true },
  { code: 'ru', name: 'Русский' },
  { code: 'ja', name: '日本語' },
  { code: 'sw', name: 'Kiswahili' },
] as const;

export type SiteLanguage = (typeof SITE_LANGUAGES)[number]['code'];

const KEY = 'eresi-language';
/** The dashboard's own Chinese (lib/i18n) follows the site choice. */
const DASHBOARD_KEY = 'eresi-dashboard-language';

export function readSiteLanguage(): SiteLanguage {
  try {
    const v = localStorage.getItem(KEY);
    return SITE_LANGUAGES.some((l) => l.code === v) ? (v as SiteLanguage) : 'en';
  } catch {
    return 'en';
  }
}

/** Saves the choice and reloads, so every page starts clean in the new language. */
export function chooseSiteLanguage(code: SiteLanguage) {
  try {
    localStorage.setItem(KEY, code);
    localStorage.setItem(DASHBOARD_KEY, code === 'zh' ? 'zh' : 'en');
  } catch { /* private mode: nothing to keep */ }
  window.location.reload();
}
