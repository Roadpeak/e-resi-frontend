'use client';

import { useEffect } from 'react';
import { SITE_LANGUAGES, readSiteLanguage } from './languages';
import { loadDictionary, makeLookup } from './dictionaries';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

/** Never translated: code, media, form fields people type in, and anything marked translate="no". */
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'TEXTAREA', 'svg', 'SVG', 'CANVAS', 'VIDEO', 'AUDIO', 'IFRAME', 'MATH']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'] as const;
const BATCH = 120;
/** Translations kept in the browser, so pages already seen open in the language at once. */
const KEEP = 6000;

/** Text worth sending: has words, and is not a link, email or bare number. */
function worth(s: string) {
  const t = s.trim();
  return t.length >= 2 && t.length <= 5000 && /[A-Za-z]{2,}/.test(t) && !/^(https?:\/\/|www\.)\S+$/.test(t) && !/^\S+@\S+\.\S+$/.test(t);
}

function skipped(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    if (SKIP.has(e.tagName) || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate') || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

/**
 * Reads the whole site in the chosen language. After the page has drawn, its
 * text (and labels, placeholders and alt text) is swapped for the hand-written
 * translation of that language (public/i18n). Text no dictionary has, such as a
 * listing's description, goes to our API, which asks Claude once per phrase
 * and language and keeps the answer for everyone. New text, as pages change,
 * is caught as it appears. English needs nothing, so this does nothing for
 * most visitors.
 */
export function SiteTranslator() {
  useEffect(() => {
    const lang = readSiteLanguage();
    if (lang === 'en') return;
    const html = document.documentElement;
    html.lang = lang;
    html.dir = SITE_LANGUAGES.find((l) => l.code === lang && 'rtl' in l) ? 'rtl' : 'ltr';

    let lookup: (s: string) => string | undefined = () => undefined;
    const store = `eresi-tr-${lang}`;
    const cache = new Map<string, string>();
    try { for (const [k, v] of JSON.parse(localStorage.getItem(store) ?? '[]') as [string, string][]) cache.set(k, v); } catch { /* start empty */ }
    const failed = new Set<string>();
    /** What we last wrote into each node or attribute, so our own writes are not taken for new text. */
    const wroteText = new WeakMap<Text, string>();
    const wroteAttr = new WeakMap<Element, Map<string, string>>();
    const waitingText = new Map<Text, string>();
    const waitingAttr: { el: Element; name: string; src: string }[] = [];
    const need = new Set<string>();
    let timer = 0;

    const split = (s: string) => {
      const lead = s.match(/^\s*/)![0];
      const trail = s.slice(lead.length).match(/\s*$/)![0];
      return { lead, key: s.slice(lead.length, s.length - trail.length), trail };
    };

    const doText = (node: Text) => {
      const cur = node.data;
      if (wroteText.get(node) === cur || !worth(cur)) return;
      const { lead, key, trail } = split(cur);
      const hit = lookup(key) ?? cache.get(key);
      if (hit !== undefined) {
        const out = lead + hit + trail;
        wroteText.set(node, out);
        if (out !== cur) node.data = out;
      } else if (!failed.has(key)) {
        waitingText.set(node, cur); need.add(key); later();
      }
    };

    const doAttr = (el: Element, name: string) => {
      const cur = el.getAttribute(name);
      if (!cur || wroteAttr.get(el)?.get(name) === cur || !worth(cur)) return;
      const key = cur.trim();
      const hit = lookup(key) ?? cache.get(key);
      const mark = (v: string) => { const m = wroteAttr.get(el) ?? new Map(); m.set(name, v); wroteAttr.set(el, m); };
      if (hit !== undefined) { mark(hit); if (hit !== cur) el.setAttribute(name, hit); }
      else if (!failed.has(key)) { waitingAttr.push({ el, name, src: cur }); need.add(key); later(); }
    };

    const scan = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) { doText(root as Text); return; }
      if (root.nodeType !== Node.ELEMENT_NODE) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
          if (n.nodeType === Node.ELEMENT_NODE) {
            const e = n as Element;
            if (SKIP.has(e.tagName) || e.getAttribute('translate') === 'no' || e.classList.contains('notranslate')) return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });
      const visit = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) doText(n as Text);
        else for (const a of ATTRS) if ((n as Element).hasAttribute(a)) doAttr(n as Element, a);
      };
      visit(root);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) visit(n);
    };

    const save = () => {
      try { localStorage.setItem(store, JSON.stringify([...cache].slice(-KEEP))); } catch { /* storage full: keep in memory */ }
    };

    const flush = async () => {
      timer = 0;
      const keys = [...need]; need.clear();
      for (let i = 0; i < keys.length; i += BATCH) {
        const part = keys.slice(i, i + BATCH);
        try {
          const res = await fetch(`${API}/translate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, texts: part }) });
          if (!res.ok) throw new Error(String(res.status));
          const json = await res.json();
          const texts: string[] = (json.data ?? json).texts ?? [];
          part.forEach((k, j) => { if (typeof texts[j] === 'string' && texts[j] !== k) cache.set(k, texts[j]); else failed.add(k); });
        } catch {
          part.forEach((k) => failed.add(k));
        }
      }
      // Put the answers in, where the text is still what we sent.
      for (const [node, src] of waitingText) if (node.isConnected && node.data === src) doText(node);
      waitingText.clear();
      for (const w of waitingAttr.splice(0)) if (w.el.isConnected && w.el.getAttribute(w.name) === w.src) doAttr(w.el, w.name);
      save();
    };

    function later() { if (!timer) timer = window.setTimeout(flush, 150); }

    const observer = new MutationObserver((list) => {
      for (const m of list) {
        if (m.type === 'childList') {
          if (skipped(m.target as Element)) continue;
          m.addedNodes.forEach(scan);
        } else if (m.type === 'characterData') {
          if (!skipped((m.target as Text).parentElement)) doText(m.target as Text);
        } else if (m.type === 'attributes' && m.attributeName) {
          if (!skipped(m.target as Element)) doAttr(m.target as Element, m.attributeName);
        }
      }
    });

    // After hydration settles and the dictionary has arrived, so React's first render is left alone.
    let stopped = false;
    let start = 0;
    const settled = new Promise((ok) => { start = window.setTimeout(ok, 250); });
    Promise.all([loadDictionary(lang).catch(() => ({})), settled]).then(([dict]) => {
      if (stopped) return;
      lookup = makeLookup(dict);
      scan(document.body);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATTRS] });
    });
    return () => { stopped = true; window.clearTimeout(start); window.clearTimeout(timer); observer.disconnect(); };
  }, []);
  return null;
}
