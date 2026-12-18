'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Headphones, Pause, Play, SkipForward, X } from 'lucide-react';
import { audioGuideApi, type GuideOption, type GuideSegment } from '../../lib/api/audio-guide';
import { cn } from '../../lib/utils';

/**
 * The smart audio guide on a listing page, for owners who switched it on.
 *
 * Off until the visitor taps it (browsers only play sound after a tap anyway).
 * "Guide me" scrolls the page as it talks; "I'll scroll" talks about whatever
 * part the visitor scrolls to. Scrolling by hand during "Guide me" hands
 * control back to them. Choices are buttons, and the visitor's tap on one is
 * what opens the tour or the booking form: the guide never clicks for them.
 */

type Mode = 'auto' | 'follow';
type Persona = 'home' | 'invest' | null;

const LABEL: Record<string, string> = {
  top: 'Welcome', overview: 'Overview', gallery: 'Photos', tours: 'Tours', units: 'The homes', 'unit-list': 'The homes',
  floorplans: 'Floor plans', construction: 'Building progress', location: 'Location', amenities: 'Amenities', booking: 'Next steps',
};

const resumeKey = (slug: string) => `eresi-guide:${slug}`;

/** The most human-sounding voice this browser has, for guides without a recording. */
function bestVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang));
  const score = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 6 : 0)
    + (/google uk english female|google us english|samantha|serena|daniel|karen|moira|sonia|libby/i.test(v.name) ? 4 : 0)
    + (/en-gb|en-ke|en-za/i.test(v.lang) ? 1 : 0) + (v.localService ? 0 : 1);
  return voices.sort((a, b) => score(b) - score(a))[0] ?? null;
}

const sentencesOf = (t: string) => t.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];

export function AudioGuide({ slug, name }: { slug: string; name: string }) {
  const [segs, setSegs] = useState<GuideSegment[] | null>(null);
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [mode, setModeState] = useState<Mode>('auto');
  const [notice, setNotice] = useState('');
  const [resumeAt, setResumeAt] = useState<{ i: number; persona: Persona } | null>(null);
  const [heardCount, setHeardCount] = useState(0);

  const audio = useRef<HTMLAudioElement | null>(null);
  const segsRef = useRef<GuideSegment[]>([]);
  const idxRef = useRef(-1);
  const modeRef = useRef<Mode>('auto');
  const persona = useRef<Persona>(null);
  const heard = useRef(new Set<number>());
  const token = useRef(0);
  const ownScrollUntil = useRef(0);
  /** Where play carries on after the visitor went to look at something. */
  const pending = useRef<number | null>(null);

  useEffect(() => {
    let live = true;
    audioGuideApi.get(slug).then((g) => {
      if (!live || !g.available || !g.segments.length) return;
      segsRef.current = g.segments;
      setSegs(g.segments);
      try {
        const saved = JSON.parse(sessionStorage.getItem(resumeKey(slug)) ?? 'null') as { i: number; persona: Persona } | null;
        if (saved && saved.i < g.segments.length) setResumeAt(saved);
      } catch { /* nothing saved */ }
    }).catch(() => undefined);
    return () => { live = false; };
  }, [slug]);

  const setMode = (m: Mode) => { modeRef.current = m; setModeState(m); };
  const fits = (s: GuideSegment) => !s.for || s.for === persona.current;
  const nextIndex = (from: number) => {
    const list = segsRef.current;
    for (let i = from + 1; i < list.length; i += 1) if (fits(list[i])) return i;
    return -1;
  };

  const silence = useCallback(() => {
    token.current += 1;
    audio.current?.pause();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    setPlaying(false);
  }, []);

  useEffect(() => () => silence(), [silence]);

  const scrollTo = (section: string | null) => {
    if (!section) return;
    ownScrollUntil.current = Date.now() + 1600;
    if (section === 'top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /** Say one part, with its recording or the browser's voice, then call done. */
  const say = (s: GuideSegment, mine: number, done: () => void) => {
    const browser = () => {
      if (!('speechSynthesis' in window)) { setTimeout(() => mine === token.current && done(), Math.min(12000, s.text.length * 55)); return; }
      const voice = bestVoice();
      const parts = sentencesOf(s.text);
      // One sentence at a time: some browsers stop long speech after about 15 seconds.
      parts.forEach((p, n) => {
        const u = new SpeechSynthesisUtterance(p);
        if (voice) u.voice = voice;
        u.lang = voice?.lang ?? 'en-GB';
        u.rate = 1;
        if (n === parts.length - 1) u.onend = () => mine === token.current && done();
        window.speechSynthesis.speak(u);
      });
    };
    if (s.audioUrl) {
      audio.current ??= new Audio();
      const a = audio.current;
      a.src = s.audioUrl;
      a.onended = () => mine === token.current && done();
      a.onerror = () => mine === token.current && browser();
      a.play().catch(() => mine === token.current && browser());
    } else browser();
  };

  const finish = () => {
    silence();
    setChoosing(false);
    void audioGuideApi.event(slug, 'finish');
  };

  const playAt = (i: number) => {
    silence();
    pending.current = null;
    const list = segsRef.current;
    if (i < 0 || i >= list.length) { finish(); return; }
    const s = list[i];
    idxRef.current = i;
    setIdx(i);
    setChoosing(false);
    setPaused(false);
    heard.current.add(i);
    setHeardCount(heard.current.size);
    if (modeRef.current === 'auto') scrollTo(s.section);
    const mine = token.current;
    setPlaying(true);
    say(s, mine, () => {
      setPlaying(false);
      if (s.options?.length) { setChoosing(true); if (s.id === 'end') void audioGuideApi.event(slug, 'finish'); return; }
      const n = nextIndex(i);
      if (n < 0) { finish(); return; }
      // Following the visitor: carry on only within the part they are looking at.
      if (modeRef.current === 'follow' && list[n].section !== s.section) return;
      setTimeout(() => { if (mine === token.current) playAt(n); }, 650);
    });
  };

  const start = (from = 0, who: Persona = null) => {
    persona.current = who;
    heard.current = new Set();
    setOpen(true);
    setMode('auto');
    setNotice('');
    setResumeAt(null);
    try { sessionStorage.removeItem(resumeKey(slug)); } catch { /* private mode */ }
    void audioGuideApi.event(slug, 'play');
    playAt(from);
  };

  const close = () => { silence(); setOpen(false); setChoosing(false); setIdx(-1); idxRef.current = -1; };

  const togglePause = () => {
    if (playing) {
      silence();
      setPaused(true);
    } else if (pending.current !== null) { const n = pending.current; pending.current = null; setNotice(''); playAt(n); }
    else if (idxRef.current >= 0) playAt(idxRef.current);
  };

  const choose = (o: GuideOption) => {
    const a = o.action;
    void audioGuideApi.event(slug, 'action', a);
    const i = idxRef.current;
    if (a === 'next') { playAt(nextIndex(i)); return; }
    if (a === 'persona:home' || a === 'persona:invest') { persona.current = a === 'persona:home' ? 'home' : 'invest'; playAt(nextIndex(i)); return; }
    if (a === 'restart') { start(0, persona.current); return; }
    if (a === 'end') { finish(); return; }
    if (a.startsWith('goto:')) {
      silence();
      ownScrollUntil.current = Date.now() + 1600;
      document.getElementById(a.slice(5))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setChoosing(false);
      setNotice('Take a look. Tap play when you want me to carry on.');
      pending.current = nextIndex(i);
      setPaused(true);
      return;
    }
    if (a.startsWith('open:')) {
      // A tour opens its own page: remember where we were, to carry on after.
      try { sessionStorage.setItem(resumeKey(slug), JSON.stringify({ i, persona: persona.current })); } catch { /* private mode */ }
      silence();
      window.location.href = a.slice(5);
      return;
    }
    if (a === 'book') { finish(); scrollTo('booking'); setNotice('Pick a day and time below, and the seller confirms it.'); return; }
    if (a === 'chat') {
      finish();
      const btn = [...document.querySelectorAll<HTMLElement>('button, a')].find((el) => /chat with/i.test(el.getAttribute('aria-label') ?? el.textContent ?? '') && el.offsetParent !== null);
      if (btn) btn.click(); else scrollTo('booking');
      return;
    }
    if (a === 'advisor') { finish(); window.location.href = `/advisor?q=${encodeURIComponent(`Tell me about ${name}`)}`; }
  };

  // Scrolling by hand while it guides: it follows the visitor instead.
  useEffect(() => {
    if (!open) return;
    const onHand = () => {
      if (modeRef.current !== 'auto' || Date.now() < ownScrollUntil.current) return;
      setMode('follow');
      setNotice('You’re scrolling, so I’ll follow you. Tap “Guide me” to hand back.');
    };
    const onKey = (e: KeyboardEvent) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) onHand(); };
    window.addEventListener('wheel', onHand, { passive: true });
    window.addEventListener('touchmove', onHand, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('wheel', onHand); window.removeEventListener('touchmove', onHand); window.removeEventListener('keydown', onKey); };
  }, [open]);

  // Following: talk about the part in the middle of the screen, once.
  useEffect(() => {
    if (!open) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const check = () => {
      t = null;
      if (modeRef.current !== 'follow') return;
      const list = segsRef.current;
      const line = window.innerHeight * 0.45;
      const sections = [...new Set(list.map((s) => s.section).filter((s): s is string => !!s && s !== 'top'))];
      const inView = sections.find((id) => { const r = document.getElementById(id)?.getBoundingClientRect(); return r && r.top <= line && r.bottom > line; });
      if (!inView || inView === list[idxRef.current]?.section) return;
      const i = list.findIndex((s, n) => s.section === inView && fits(s) && !heard.current.has(n));
      if (i >= 0) playAt(i);
    };
    const onScroll = () => { if (!t) t = setTimeout(check, 450); };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); if (t) clearTimeout(t); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!segs) return null;

  const pos = 'fixed left-3 z-[60] bottom-[calc(env(safe-area-inset-bottom)+84px)] sm:left-6 sm:bottom-6';

  if (!open) {
    return (
      <button type="button" onClick={() => (resumeAt ? start(nextIndex(resumeAt.i) >= 0 ? nextIndex(resumeAt.i) : 0, resumeAt.persona) : start())}
        className={cn(pos, 'flex items-center gap-2.5 rounded-full bg-[#141414] py-2.5 pl-2.5 pr-4 text-[14.5px] font-semibold text-white shadow-[0_10px_30px_rgb(0_0_0/0.25)] transition-transform hover:scale-[1.03]')}>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15"><Headphones size={17} aria-hidden /></span>
        {resumeAt ? 'Continue the guided tour' : <><span className="sm:hidden">Audio guide</span><span className="hidden sm:inline">Listen to a guided tour</span></>}
      </button>
    );
  }

  const s = idx >= 0 ? segs[idx] : null;
  const total = segs.filter(fits).length;

  return (
    <div role="region" aria-label="Audio guide" className={cn(pos, 'w-[min(420px,calc(100vw-24px))] overflow-hidden rounded-[22px] bg-white text-[#141414] shadow-[0_18px_50px_rgb(0_0_0/0.22)] ring-1 ring-black/5')}>
      <div className="h-[3px] bg-black/5"><div className="h-full bg-[#141414] transition-[width] duration-500" style={{ width: `${Math.min(100, (heardCount / Math.max(1, total)) * 100)}%` }} /></div>
      <div className="p-4">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="flex h-5 items-end gap-[3px]">
            {[0, 1, 2, 3].map((b) => <span key={b} className={cn('w-[3px] origin-bottom rounded-full bg-[#141414]', playing ? 'animate-[guidebar_0.9s_ease-in-out_infinite]' : 'h-1.5')} style={playing ? { animationDelay: `${b * 0.15}s`, height: '100%' } : undefined} />)}
          </span>
          <p className="min-w-0 flex-1 truncate text-[13px] font-semibold text-black/55">Audio guide · {LABEL[s?.section ?? ''] ?? name}</p>
          <button type="button" onClick={close} aria-label="Close the audio guide" className="-mr-1 rounded-full p-1.5 text-black/55 hover:bg-black/5"><X size={18} /></button>
        </div>

        <p aria-live="polite" className="mt-2 max-h-[7.2rem] overflow-y-auto text-[15px] leading-[1.5]">{s?.text ?? 'That’s the end of the tour.'}</p>

        {choosing && s?.options?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {s.options.map((o, n) => (
              <button key={o.action + o.label} type="button" onClick={() => choose(o)}
                className={cn('rounded-full px-3.5 py-2 text-[14px] font-semibold transition-colors', n === 0 ? 'bg-[#141414] text-white hover:bg-black/80' : 'bg-black/[0.06] hover:bg-black/10')}>
                {o.label}
              </button>
            ))}
          </div>
        ) : null}

        {notice && <p className="mt-2 text-[12.5px] text-black/55">{notice}</p>}

        <div className="mt-3 flex items-center gap-2">
          <button type="button" onClick={togglePause} aria-label={playing ? 'Pause' : 'Play'} className="flex h-10 w-10 items-center justify-center rounded-full bg-[#141414] text-white hover:bg-black/80">
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" className="ml-0.5" />}
          </button>
          <button type="button" onClick={() => playAt(nextIndex(idxRef.current))} aria-label="Skip to the next part" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-black/5"><SkipForward size={19} /></button>
          <div role="group" aria-label="How to guide" className="ml-auto flex rounded-full bg-black/[0.06] p-1 text-[13px] font-semibold">
            {([['auto', 'Guide me'], ['follow', 'I’ll scroll']] as const).map(([m, l]) => (
              <button key={m} type="button" aria-pressed={mode === m}
                onClick={() => { setMode(m); setNotice(''); if (m === 'auto' && !playing && !choosing && !paused) playAt(nextIndex(idxRef.current)); else if (m === 'auto' && s) scrollTo(s.section); }}
                className={cn('rounded-full px-3 py-1.5 transition-colors', mode === m ? 'bg-white shadow-sm' : 'text-black/55')}>{l}</button>
            ))}
          </div>
        </div>
      </div>
      <style>{'@keyframes guidebar{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}'}</style>
    </div>
  );
}
