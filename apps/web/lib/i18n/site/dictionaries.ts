/**
 * Hand-written translations of the site, one file per language in public/i18n,
 * keyed by the English exactly as it appears in the code (see source.json and
 * scripts/site-i18n.cjs). Each is downloaded only by people who choose it.
 */
export type SiteDictionary = Record<string, string>;

const LANGS = ['zh', 'de', 'fr', 'es', 'pt', 'ar', 'ru', 'ja', 'sw'];

export async function loadDictionary(lang: string): Promise<SiteDictionary> {
  if (!LANGS.includes(lang)) return {};
  // Revalidated with the server each time, so a new deploy's wording arrives at once.
  const res = await fetch(`/i18n/${lang}.json`, { cache: 'no-cache' });
  return res.ok ? ((await res.json()) as SiteDictionary) : {};
}

const PLACEHOLDER = /\{(\w+)\}/g;
const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Finds the translation of a piece of page text: exactly, ignoring case, or
 * through an entry with placeholders ("{0} homes" matches "12 homes", and the
 * 12 is carried into the translation).
 */
export function makeLookup(dict: SiteDictionary) {
  const loose = new Map(Object.entries(dict).map(([k, v]) => [norm(k), v]));
  const patterns = Object.entries(dict)
    .filter(([k]) => k.includes('{') && k.replace(PLACEHOLDER, '').trim().length >= 3)
    .sort(([a], [b]) => b.replace(PLACEHOLDER, '').length - a.replace(PLACEHOLDER, '').length)
    .map(([k, out]) => {
      const names: string[] = [];
      const re = k.split(PLACEHOLDER).map((part, i) => {
        if (i % 2) { names.push(part); return '(.*?)'; }
        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }).join('');
      return { re: new RegExp(`^${re}$`), names, out };
    });
  return (text: string): string | undefined => {
    const hit = dict[text] ?? loose.get(norm(text));
    if (hit !== undefined) return hit;
    for (const p of patterns) {
      const m = p.re.exec(text);
      if (!m) continue;
      const values = new Map(p.names.map((n, i) => [n, m[i + 1]]));
      // A filled-in value that is itself a known phrase is translated too.
      return p.out.replace(PLACEHOLDER, (_, n: string) => { const v = values.get(n) ?? ''; return dict[v] ?? v; });
    }
    return undefined;
  };
}
