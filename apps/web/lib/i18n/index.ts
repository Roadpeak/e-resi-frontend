import { Fragment, createElement, type ReactNode } from 'react';

/**
 * Dashboard translation.
 *
 * English is written in the code and doubles as the key: `tr('Add a unit')`,
 * `tr('{count} units left', { count })`. In any other language the text is
 * looked up in that language's dictionary (see zh.ts), and whatever is missing
 * shows in English rather than breaking.
 *
 * `tr` is a plain function, not a hook, so helpers, event handlers and shared
 * components can all call it. It only translates on the pages listed in SCOPE:
 * the public site, the agent portal and admin share many of these components
 * and stay in English. Changing language remounts the page (PortalLanguage),
 * so nothing needs to subscribe.
 *
 * After adding or changing dashboard wording, run `node scripts/check-i18n.js`
 * from the repo root to list text that has no Chinese yet.
 */

export type Locale = 'en' | 'zh';
export type Dictionary = Record<string, string>;

/** The developer dashboard and the sign-up steps that lead into it. */
const SCOPE = /^\/(dashboard|onboarding)(\/|$)/;

let inScope = false;
let locale: Locale = 'en';
const NONE: Dictionary = {};
let dict: Dictionary = NONE;
let loose = new Map<string, string>();
let patterns: { re: RegExp; names: string[]; out: string }[] = [];
const matched = new Map<string, string>();

/** Enum values and lower-cased labels find the same entry: OFF_PLAN, off plan, Off Plan. */
const normalise = (s: string) => s.replace(/_/g, ' ').trim().toLowerCase();

const PLACEHOLDER = /\{(\w+)\}/g;

/** Called while rendering, above every page, with the path being shown. Browser only. */
export function setLanguageScope(pathname: string) {
  if (typeof window !== 'undefined') inScope = SCOPE.test(pathname);
}

export function setLanguage(next: Locale, entries: Dictionary = NONE) {
  // The server renders for everyone at once, so it never leaves English.
  if (typeof window === 'undefined' || (next === locale && entries === dict)) return;
  locale = next;
  dict = entries;
  loose = new Map(Object.entries(entries).map(([k, v]) => [normalise(k), v]));
  matched.clear();
  // Text that arrives already filled in (notifications, API messages) is
  // matched against the entries with placeholders. Most specific first.
  patterns = Object.entries(entries)
    .filter(([k]) => k.includes('{') && k.replace(PLACEHOLDER, '').trim().length >= 7)
    .sort(([a], [b]) => b.replace(PLACEHOLDER, '').length - a.replace(PLACEHOLDER, '').length)
    .map(([k, out]) => {
      const names: string[] = [];
      const re = k
        .split(PLACEHOLDER)
        .map((part, i) => {
          if (i % 2 === 0) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          names.push(part);
          return '([\\s\\S]*?)';
        })
        .join('');
      return { re: new RegExp(`^${re}$`), names, out };
    });
}

export const currentLanguage = (): Locale => (inScope ? locale : 'en');

/** The locale to format dates in: the English one the page asked for, or Chinese. */
export function dateLocale(english?: string): string | undefined {
  return currentLanguage() === 'zh' ? 'zh-CN' : english;
}

function matchPattern(text: string): string {
  const seen = matched.get(text);
  if (seen !== undefined) return seen;
  let result = text;
  // Already Chinese, or too short to be a sentence from the server.
  if (text.length >= 8 && text.length < 600 && !/[一-鿿]/.test(text.slice(0, 1))) {
    for (const p of patterns) {
      const m = p.re.exec(text);
      if (m) {
        // A filled-in value can itself be a known term: a status, a service name.
        result = p.out.replace(PLACEHOLDER, (_, name: string) => {
          const value = m[p.names.indexOf(name) + 1] ?? '';
          return dict[value] ?? loose.get(normalise(value)) ?? value;
        });
        break;
      }
    }
  }
  if (matched.size > 2000) matched.clear();
  matched.set(text, result);
  return result;
}

type Plain = string | number | boolean | null | undefined;

export function tr(text: string, params?: Record<string, Plain>): string;
export function tr(text: string, params: Record<string, ReactNode>): ReactNode;
export function tr<T extends ReactNode>(text: T): T;
export function tr(text: ReactNode, params?: Record<string, ReactNode>): ReactNode {
  if (typeof text !== 'string' || !text) return text;

  let out = text;
  if (inScope && locale !== 'en') {
    out = dict[text] ?? loose.get(normalise(text)) ?? (params ? text : matchPattern(text));
  }
  if (!params) return out;

  // Split on placeholders: odd positions are names.
  const parts = out.split(PLACEHOLDER).map((part, i) => {
    if (i % 2 === 0) return part;
    const v = params[part];
    return v === null || v === undefined || typeof v === 'boolean' ? '' : v;
  });
  return parts.every((p) => typeof p === 'string' || typeof p === 'number')
    ? parts.join('')
    : createElement(Fragment, null, ...parts);
}

/** "Pool, Gym" or "泳池、健身房": a list of stored option names, for display only. */
export const trList = (items: readonly (string | null | undefined)[]) =>
  items.filter(Boolean).map((s) => tr(s)).join(currentLanguage() === 'zh' ? '、' : ', ');

/**
 * For an English word that needs two translations. `trIn('rent', 'Available')`
 * uses the entry "rent:Available" if there is one, else plain "Available".
 */
export function trIn(context: string, text: string): string {
  return (currentLanguage() !== 'en' && dict[`${context}:${text}`]) || tr(text);
}
