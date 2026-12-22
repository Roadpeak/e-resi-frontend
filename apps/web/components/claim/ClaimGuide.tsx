'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Minus, Pause, Play, RotateCcw, SendHorizontal, Square } from 'lucide-react';
import { claimsApi, type ClaimView } from '../../lib/api/managed-listings';
import { PICKABLE, chooseSiteLanguage, readSiteLanguage, type SiteLanguage } from '../../lib/i18n/site/languages';
import { loadDictionary, makeLookup } from '../../lib/i18n/site/dictionaries';
import { cn } from '../../lib/utils';
import { AdvisorOrb } from '../advisor/AdvisorOrb';
import { SPEECH_LANG, answerFromList, languageAskedFor, type Line } from './claim-script';

const API = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
const resumeKey = (code: string) => `claim-guide:${code}`;

/* ── The page's words in the visitor's language ─────────────────── */

/** Translates English lines the same way the site does: dictionary first, then our translation service. */
function useTranslator(lang: SiteLanguage) {
  const lookup = useRef<(s: string) => string | undefined>(() => undefined);
  const cache = useRef(new Map<string, string>());
  const ready = useRef<Promise<void> | null>(null);
  if (!ready.current && typeof window !== 'undefined') {
    ready.current = lang === 'en' ? Promise.resolve() : loadDictionary(lang).then((d) => { lookup.current = makeLookup(d); }).catch(() => undefined);
  }
  return useCallback(async (texts: string[]): Promise<string[]> => {
    if (lang === 'en') return texts;
    await ready.current;
    const missing = [...new Set(texts.filter((t) => lookup.current(t) === undefined && !cache.current.has(t)))];
    if (missing.length) {
      try {
        const res = await fetch(`${API}/translate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, texts: missing.slice(0, 120) }) });
        const json = await res.json();
        const out: string[] = (json.data ?? json).texts ?? [];
        missing.forEach((t, i) => { if (typeof out[i] === 'string') cache.current.set(t, out[i]); });
      } catch { /* English it is */ }
    }
    return texts.map((t) => lookup.current(t) ?? cache.current.get(t) ?? t);
  }, [lang]);
}

/* ── Speaking ───────────────────────────────────────────────────── */

function voiceFor(lang: SiteLanguage): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const want = SPEECH_LANG[lang].toLowerCase();
  const prefix = want.split('-')[0];
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().replace('_', '-').startsWith(prefix));
  const score = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 6 : 0)
    + (/google|samantha|serena|daniel|sonia|libby|amelie|thomas|anna|monica|luciana|kyoko|milena|tingting|maged/i.test(v.name) ? 3 : 0)
    + (v.lang.toLowerCase().replace('_', '-') === want ? 2 : 0) + (v.localService ? 0 : 1);
  return voices.sort((a, b) => score(b) - score(a))[0] ?? null;
}

const sentencesOf = (t: string) => t.match(/[^.!?。！？]+[.!?。！？]+|\S[^.!?。！？]*$/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];

/* ── The guide ──────────────────────────────────────────────────── */

export interface GuideState {
  started: boolean;
  playing: boolean;
  line: GuideLine | null;
  /** The line being said, in the visitor's language. */
  caption: string;
  start: () => void;
}

interface Message { who: 'me' | 'guide'; text: string }

/**
 * The claim page's voice guide. It talks the owner through the page, scrolling
 * to each part as it goes, and answers their questions by text or voice, in
 * any language the site has. Browsers only let a page speak after a tap, so
 * the first tap (the intro's button) is what starts it.
 */
export function useClaimGuide(code: string, v: ClaimView, lines: Line[]) {
  return useSpeakingGuide({
    storageKey: resumeKey(code), lines,
    ask: async (question, lang, history) => (await claimsApi.ask(code, { question, lang, history })).answer,
    fallback: (q) => answerFromList(v, q),
  });
}

export interface GuideLine { section: string; text: string; slide?: number }

/** The speaking guide for any personal page: its lines, how it answers, and its written answers when the AI is off. */
export function useSpeakingGuide({ storageKey, lines, ask: askServer, fallback }: {
  storageKey: string; lines: GuideLine[];
  ask: (question: string, lang: SiteLanguage, history: { q: string; a: string }[]) => Promise<string | null>;
  fallback: (question: string) => string;
}) {
  const [lang] = useState<SiteLanguage>(() => (typeof window === 'undefined' ? 'en' : readSiteLanguage()));
  const translate = useTranslator(lang);
  const [said, setSaid] = useState<string[]>(lines.map((l) => l.text));
  const [idx, setIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [answer, setAnswer] = useState('');
  const [resume, setResume] = useState<number | null>(null);
  const [noVoice, setNoVoice] = useState(false);
  const token = useRef(0);
  const idxRef = useRef(-1);
  const follow = useRef(true);
  const ownScroll = useRef(0);
  const history = useRef<{ q: string; a: string }[]>([]);

  useEffect(() => { void translate(lines.map((l) => l.text)).then(setSaid); }, [lines, translate]);
  useEffect(() => {
    try {
      const r = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null') as { i: number } | null;
      if (r) { setResume(r.i); setStarted(true); sessionStorage.removeItem(storageKey); }
    } catch { /* nothing saved */ }
    // Voices arrive late in some browsers.
    if ('speechSynthesis' in window) window.speechSynthesis.getVoices();
  }, [storageKey]);

  // Scrolling by hand takes over: the guide keeps talking but stops moving the page.
  useEffect(() => {
    const mine = () => { if (Date.now() > ownScroll.current) follow.current = false; };
    window.addEventListener('wheel', mine, { passive: true });
    window.addEventListener('touchmove', mine, { passive: true });
    return () => { window.removeEventListener('wheel', mine); window.removeEventListener('touchmove', mine); };
  }, []);

  const silence = useCallback(() => {
    token.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setPlaying(false);
  }, []);
  useEffect(() => () => silence(), [silence]);

  const speak = useCallback((text: string, mine: number, done: () => void) => {
    const voice = voiceFor(lang);
    if (!('speechSynthesis' in window) || (!voice && lang !== 'en')) {
      // No voice for this language on the device: the words show, timed like speech.
      setNoVoice(true);
      setTimeout(() => mine === token.current && done(), Math.min(14000, 1800 + text.length * 55));
      return;
    }
    const parts = sentencesOf(text);
    parts.forEach((p, n) => {
      const u = new SpeechSynthesisUtterance(p);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? SPEECH_LANG[lang];
      u.rate = 1;
      if (n === parts.length - 1) {
        u.onend = () => mine === token.current && done();
        u.onerror = () => mine === token.current && done();
      }
      window.speechSynthesis.speak(u);
    });
  }, [lang]);

  const playAt = useCallback((i: number) => {
    silence();
    setAnswer('');
    if (i < 0 || i >= lines.length) { setIdx(-1); idxRef.current = -1; return; }
    idxRef.current = i;
    setIdx(i);
    const line = lines[i];
    if (follow.current && (i === 0 || lines[i - 1].section !== line.section)) {
      ownScroll.current = Date.now() + 1200;
      document.getElementById(line.section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const mine = token.current;
    setPlaying(true);
    speak(said[i] ?? line.text, mine, () => {
      setPlaying(false);
      setTimeout(() => { if (mine === token.current) playAt(i + 1); }, 450);
    });
  }, [lines, said, silence, speak]);

  const start = useCallback(() => {
    setStarted(true);
    follow.current = true;
    const from = resume ?? 0;
    setResume(null);
    playAt(from);
  }, [playAt, resume]);

  const toggle = () => {
    if (playing) { silence(); return; }
    follow.current = true;
    playAt(idxRef.current < 0 ? 0 : idxRef.current);
  };
  const replay = () => { follow.current = true; playAt(0); };

  const switchTo = (to: SiteLanguage) => {
    silence();
    try { sessionStorage.setItem(storageKey, JSON.stringify({ i: Math.max(0, idxRef.current) })); } catch { /* private mode */ }
    chooseSiteLanguage(to);
  };

  const ask = async (raw: string) => {
    const q = raw.trim();
    if (!q || busy) return;
    silence();
    const to = languageAskedFor(q);
    if (to && to !== lang) { switchTo(to); return; }
    setMessages((m) => [...m, { who: 'me' as const, text: q }].slice(-6));
    setBusy(true);
    let text: string | null = null;
    try { text = await askServer(q, lang, history.current); } catch { /* list below */ }
    if (!text) text = (await translate([fallback(q)]))[0];
    history.current = [...history.current, { q, a: text }].slice(-4);
    setBusy(false);
    setMessages((m) => [...m, { who: 'guide' as const, text: text! }].slice(-6));
    setAnswer(text);
    const mine = token.current;
    setPlaying(true);
    speak(text, mine, () => setPlaying(false));
  };

  const state: GuideState = { started, playing, line: idx >= 0 ? lines[idx] : null, caption: answer || (idx >= 0 ? said[idx] ?? '' : ''), start };
  return { state, panel: { ...state, lang, busy, messages, resume, noVoice, toggle, replay, ask, switchTo } };
}

type Panel = ReturnType<typeof useSpeakingGuide>['panel'];

/* ── The panel ──────────────────────────────────────────────────── */

export { GuidePanel as ClaimGuidePanel };

type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null };

export function GuidePanel({ g }: { g: Panel }) {
  const [open, setOpen] = useState(true);
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const [canListen, setCanListen] = useState(false);
  useEffect(() => { setCanListen(!!((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition)); }, []);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [g.messages.length]);

  const listen = () => {
    if (listening) { rec.current?.stop(); return; }
    const W = window as unknown as Record<string, new () => Recognition>;
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = SPEECH_LANG[g.lang];
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => { const said = e.results[0]?.[0]?.transcript ?? ''; if (said) void g.ask(said); };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    setListening(true);
    r.start();
  };

  const send = (e: React.FormEvent) => { e.preventDefault(); const q = text; setText(''); void g.ask(q); };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} aria-label="Open the e-resi Advisor"
        className="fixed bottom-24 left-4 z-40 flex items-center gap-2 rounded-full border border-black/10 bg-white py-1.5 pl-1.5 pr-4 text-[14px] font-medium shadow-lg lg:bottom-6">
        <AdvisorOrb size={34} thinking={g.playing} /> Ask the Advisor
      </button>
    );
  }

  return (
    <aside aria-label="e-resi Advisor" className="fixed inset-x-3 bottom-[84px] z-40 rounded-3xl border border-black/10 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.14)] sm:inset-x-auto sm:left-5 sm:w-[380px] lg:bottom-6">
      <header className="flex items-center gap-3 px-4 pt-4">
        <AdvisorOrb size={40} thinking={g.playing || g.busy} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-tight">e-resi Advisor</p>
          <p className="text-[12.5px] text-[#5f6368]">{g.busy ? 'Thinking…' : g.playing ? 'Speaking' : g.started ? 'Ask me anything' : 'Your guide to this page'}</p>
        </div>
        <select aria-label="Language" value={g.lang} onChange={(e) => g.switchTo(e.target.value as SiteLanguage)} translate="no"
          className="notranslate h-9 rounded-full border border-black/10 bg-white px-2 text-[13px] outline-none">
          {PICKABLE.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
        </select>
        <button type="button" onClick={() => setOpen(false)} aria-label="Minimise" className="grid h-9 w-9 place-items-center rounded-full text-[#5f6368] hover:bg-black/5"><Minus size={18} /></button>
      </header>

      <div className="px-4 pb-3 pt-3">
        {!g.started || g.resume !== null ? (
          <button type="button" onClick={g.start} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#202124] py-3 text-[15px] font-medium text-white">
            <Play size={16} fill="currentColor" /> {g.resume !== null ? 'Continue the tour' : 'Hear your guide'}
          </button>
        ) : (
          <>
            {g.caption && <p translate="no" className="notranslate max-h-28 overflow-y-auto text-[15px] leading-relaxed text-[#202124]" dir="auto">{g.caption}</p>}
            {g.noVoice && <p className="mt-1 text-[12px] text-[#80868b]">This device has no voice for this language, so I am writing instead.</p>}
            <div className="mt-3 flex items-center gap-1">
              <button type="button" onClick={g.toggle} aria-label={g.playing ? 'Pause' : 'Play'} className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f3f4] hover:bg-[#e8eaed]">
                {g.playing ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button type="button" onClick={g.replay} aria-label="Start again" className="grid h-9 w-9 place-items-center rounded-full hover:bg-black/5"><RotateCcw size={16} /></button>
            </div>
          </>
        )}
      </div>

      {g.messages.length > 0 && (
        <div ref={list} translate="no" className="notranslate max-h-48 space-y-2 overflow-y-auto border-t border-black/5 px-4 py-3">
          {g.messages.map((m, i) => (
            <p key={i} dir="auto" className={cn('w-fit max-w-[88%] rounded-2xl px-3.5 py-2 text-[14px] leading-snug', m.who === 'me' ? 'ml-auto bg-[#1a73e8] text-white' : 'bg-[#f1f3f4] text-[#202124]')}>{m.text}</p>
          ))}
        </div>
      )}

      <form onSubmit={send} className="flex items-center gap-2 border-t border-black/5 p-3">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about fees, leads, agents…" aria-label="Ask the Advisor" dir="auto"
          className="h-11 min-w-0 flex-1 rounded-full bg-[#f1f3f4] px-4 text-[15px] outline-none focus:ring-2 focus:ring-[#1a73e8]/30" />
        {canListen && (
          <button type="button" onClick={listen} aria-label={listening ? 'Stop listening' : 'Ask by voice'}
            className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-full', listening ? 'animate-pulse bg-[#d93025] text-white' : 'bg-[#f1f3f4] text-[#202124] hover:bg-[#e8eaed]')}>
            {listening ? <Square size={15} fill="currentColor" /> : <Mic size={18} />}
          </button>
        )}
        <button type="submit" disabled={!text.trim() || g.busy} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#1a73e8] text-white disabled:opacity-40"><SendHorizontal size={17} /></button>
      </form>
    </aside>
  );
}
