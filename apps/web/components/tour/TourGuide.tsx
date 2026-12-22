'use client';

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Footprints, Mic, Send, X } from 'lucide-react';
import { GuideOrb } from '../audio-guide/GuideOrb';
import { createSpeaker, type SpokenLine } from '../audio-guide/speech';
import { audioGuideApi, type TourAnswer, type TourScript, type TourStopScript, type TourTwinScript } from '../../lib/api/audio-guide';
import { cn } from '../../lib/utils';

/**
 * The smart audio guide inside a 3D or VR tour.
 *
 * It greets the visitor and asks: guided, or on your own? Guided, it talks
 * about each room, asks if they have questions (size, finishes, light, price,
 * anything), answers, then takes them to the next room: in 3D it walks them
 * there along the floor; in VR it lays a path and says "follow me", and
 * carries on when they arrive. On their own, it offers to explain each room
 * they walk into. Questions it has no written answer for go to the API, which
 * answers from the listing or passes them to the seller.
 */

export type GuideHow = 'walk' | 'follow' | 'jump';

export interface TourGuideHandle {
  /** The visitor is standing at this stop now. */
  arrived: (id: string) => void;
  /** They walked off by themselves. */
  wandered: () => void;
  /** The room they are in as they walk about, or null between rooms. */
  near: (id: string | null) => void;
  /** A choice made in a headset, by its place in the last list sent. */
  pick: (i: number) => void;
}

interface GuideStop { id: string; label: string; caption: string | null }
type Phase = 'off' | 'welcome' | 'talk' | 'ask' | 'moving' | 'alone' | 'offer' | 'outro' | 'paused';
interface Choice { label: string; primary?: boolean; run: () => void }

interface Props {
  slug: string;
  name: string;
  twinId: string | null;
  twinLabel: string;
  stops: GuideStop[];
  how: GuideHow;
  /** Rough room size from the model, only when its scale has been checked on site. */
  measure?: (id: string) => { w: number; l: number } | null;
  /** Guided was chosen: get ready to move (show the walk view, load the model). */
  onBegin?: () => void;
  /** Take the visitor to a stop: walk them (3D) or jump. */
  onGo: (id: string, how: 'walk' | 'jump') => void;
  /** Lead the visitor to a stop while they walk (VR), or stop leading. */
  onLead?: (id: string | null) => void;
  /** What a headset should show: the line and the choices to point at. */
  onChoices?: (line: string, choices: string[]) => void;
  /** Keep talking but hide the panel (another panel needs the space). */
  hide?: boolean;
}

const the = (label: string) => (/^(the|a|an)\s/i.test(label) ? label.toLowerCase() : `the ${label.toLowerCase()}`);
const memo = (slug: string) => `eresi-tour-guide:${slug}`;
const visitorId = () => {
  try {
    let v = localStorage.getItem('eresi-visitor');
    if (!v) { v = Math.random().toString(36).slice(2, 12); localStorage.setItem('eresi-visitor', v); }
    return v;
  } catch { return undefined; }
};
const NEXT = /^(no|nope|nothing|next|move on|go on|carry on|continue|let'?s go|lets go|no thanks|no questions?)\b/i;
const YES = /^(yes|yeah|yep|sure|ok|okay|please|go ahead|tell me)\b/i;

/** The words for a room nobody has written yet: its name, its line, and the measured size. */
function localStop(s: GuideStop, next: GuideStop | undefined, first: boolean, size: string | null): TourStopScript {
  const room = the(s.label);
  return {
    id: s.id, label: s.label,
    intro: { text: [first ? `We're starting in ${room}.` : `This is ${room}.`, s.caption ?? '', size ? `Going by the 3D model, it's ${size}.` : ''].filter(Boolean).join(' ') },
    ask: { text: `Do you have any questions about ${room}? ${next ? `Or shall we move on to ${the(next.label)}?` : 'Or shall I wrap up the tour?'}` },
    answers: [],
    walk: { text: `Let's head to ${room}. I'll walk you there.` },
    follow: { text: `Follow me to ${room}. Look for the glowing path on the floor.` },
    offer: { text: `This is ${room}. Would you like me to tell you about it?` },
  };
}

export const TourGuide = forwardRef<TourGuideHandle, Props>(function TourGuide({ slug, name, twinId, twinLabel, stops, how, measure, onBegin, onGo, onLead, onChoices, hide }, ref) {
  const [available, setAvailable] = useState(false);
  const [script, setScript] = useState<TourScript | null>(null);
  const [phase, setPhaseState] = useState<Phase>('off');
  const [at, setAt] = useState(0);
  const [text, setText] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [small, setSmall] = useState(false);
  const [more, setMore] = useState(false);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [mode, setMode] = useState<'guided' | 'alone'>('guided');

  const speaker = useMemo(() => (typeof window === 'undefined' ? null : createSpeaker()), []);
  const phaseRef = useRef<Phase>('off');
  const atRef = useRef(0);
  const target = useRef<string | null>(null);
  const arrivedEarly = useRef<string | null>(null);
  const talkingRef = useRef(false);
  const offered = useRef(new Set<string>());
  const hereRef = useRef<string | null>(null);
  const history = useRef<{ q: string; a: string }[]>([]);
  const choicesRef = useRef<Choice[]>([]);
  const waiting = useRef<number | null>(null);

  const setPhase = (p: Phase) => { phaseRef.current = p; setPhaseState(p); };
  const setStop = (i: number) => { atRef.current = i; setAt(i); };

  useEffect(() => {
    let live = true;
    audioGuideApi.tour(slug).then((g) => {
      if (!live || !g.available) return;
      setAvailable(true);
      setScript(g.tour);
      let choice: string | null = null;
      try { choice = sessionStorage.getItem(memo(slug)); } catch { /* private mode */ }
      if (choice !== 'off') setPhase('welcome');
    }).catch(() => undefined);
    return () => { live = false; };
  }, [slug]);

  useEffect(() => () => speaker?.stop(), [speaker]);

  const twin: TourTwinScript | null = script?.twins.find((t) => t.twinId === twinId) ?? null;
  const sizeOf = useCallback((id: string) => {
    const m = measure?.(id);
    if (!m) return null;
    const area = Math.round(m.w * m.l);
    return `about ${m.w.toFixed(1)} by ${m.l.toFixed(1)} metres, roughly ${area} square metres`;
  }, [measure]);
  const stopScript = useCallback((i: number): TourStopScript | null => {
    const s = stops[i];
    if (!s) return null;
    const written = twin?.stops.find((x) => x.id === s.id);
    if (written) return written;
    return localStop(s, stops[i + 1], i === 0, sizeOf(s.id));
  }, [stops, twin, sizeOf]);

  const welcomeLine: SpokenLine = twin?.welcome ?? { text: `Welcome to ${twinLabel && twinLabel !== 'Full building' ? `the ${twinLabel} at ${name}` : name}. I'm your smart audio guide. Would you like me to guide you through it, room by room, or would you rather walk through on your own?` };

  /** Say a line, show it, then carry on. */
  const say = useCallback((line: SpokenLine, then?: () => void) => {
    setText(line.text);
    setSpeaking(true);
    talkingRef.current = true;
    if (!speaker) { talkingRef.current = false; setSpeaking(false); then?.(); return; }
    speaker.say(line, () => { talkingRef.current = false; setSpeaking(false); then?.(); }, () => { setBlocked(true); talkingRef.current = false; setSpeaking(false); });
  }, [speaker]);
  const hush = useCallback(() => { speaker?.stop(); talkingRef.current = false; setSpeaking(false); }, [speaker]);

  // Greet them. Browsers often block sound until a tap: then the words show, and the first tap speaks.
  const greeted = useRef(false);
  useEffect(() => {
    if (phase !== 'welcome' || greeted.current) return;
    greeted.current = true;
    say(welcomeLine);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const track = (a: string) => void audioGuideApi.event(slug, 'action', `in-tour:${a}`);
  const remember = (v: string) => { try { sessionStorage.setItem(memo(slug), v); } catch { /* private mode */ } };

  // ── The guided walk ──

  const askAbout = useCallback((i: number) => {
    const s = stopScript(i);
    if (!s) return;
    setPhase('ask');
    setMore(false);
    say(s.ask);
  }, [stopScript, say]);

  const introduce = useCallback((i: number) => {
    const s = stopScript(i);
    if (!s) return;
    setStop(i);
    setPhase('talk');
    say(s.intro, () => { if (phaseRef.current === 'talk') askAbout(i); });
  }, [stopScript, say, askAbout]);

  const finishTour = useCallback(() => {
    target.current = null;
    onLead?.(null);
    setPhase('outro');
    track('finished');
    say(twin?.outro ?? { text: `That's the tour. If you like what you've seen, the next step is to see it for yourself. Would you like to book a viewing, go round again, or explore on your own?` });
  }, [onLead, say, twin]); // eslint-disable-line react-hooks/exhaustive-deps

  const moveTo = useCallback((i: number) => {
    const s = stopScript(i);
    if (!s) { finishTour(); return; }
    target.current = s.id;
    arrivedEarly.current = null;
    setStop(i);
    setPhase('moving');
    if (how === 'follow') {
      onLead?.(s.id);
      say(s.follow);
    } else {
      say(s.walk, () => {
        // Got there while still talking: introduce it now.
        if (arrivedEarly.current === s.id && phaseRef.current === 'moving') { target.current = null; introduce(i); }
      });
      onGo(s.id, how === 'walk' ? 'walk' : 'jump');
    }
  }, [stopScript, how, onLead, onGo, say, introduce, finishTour]);

  const next = useCallback(() => {
    const i = atRef.current + 1;
    if (mode === 'alone') { setPhase('alone'); hush(); setText(script?.alone.text ?? 'Explore at your own pace. I’ll offer to tell you about each room you walk into.'); return; }
    if (i >= stops.length) finishTour(); else moveTo(i);
  }, [mode, stops.length, finishTour, moveTo, hush, script]);

  const begin = useCallback((from = 0) => {
    setMode('guided');
    remember('guided');
    track('guided');
    setBlocked(false);
    onBegin?.();
    if (!stops.length) {
      // The rooms are found once the model has loaded: start as soon as they are.
      waiting.current = from;
      setPhase('talk');
      setText('Getting the home ready. One moment…');
      return;
    }
    waiting.current = null;
    say(twin?.start ?? { text: 'Wonderful. You can pause me or take over at any time.' }, () => {
      if (phaseRef.current !== 'talk') return;
      // Start where they stand: the first room is shown straight away.
      target.current = stops[from]!.id;
      arrivedEarly.current = null;
      setStop(from);
      setPhase('moving');
      onGo(stops[from]!.id, 'jump');
    });
    setPhase('talk');
  }, [stops, twin, onBegin, onGo, say]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (waiting.current === null) return undefined;
    if (stops.length) { const from = waiting.current; waiting.current = null; begin(from); return undefined; }
    const t = setTimeout(() => {
      if (waiting.current === null) return;
      waiting.current = null;
      say({ text: 'This model has no rooms marked yet, so explore freely: drag to look round and tap the floor to walk. Ask me anything about the home.' });
      setMode('alone');
      setPhase('alone');
    }, 25000);
    return () => clearTimeout(t);
  }, [stops.length, begin, say]);

  const alone = useCallback(() => {
    setMode('alone');
    remember('alone');
    track('alone');
    setBlocked(false);
    target.current = null;
    onLead?.(null);
    setPhase('alone');
    say(script?.alone ?? { text: 'No problem. Explore at your own pace. When you walk into a room I’ll offer to tell you about it, and you can ask me anything at any time.' });
  }, [onLead, say, script]); // eslint-disable-line react-hooks/exhaustive-deps

  const off = () => { hush(); remember('off'); setPhase('off'); onLead?.(null); target.current = null; };

  // ── Questions ──

  const answers = useMemo(() => {
    const s = stopScript(at);
    const room = s?.answers ?? [];
    const out: TourAnswer[] = [...room.slice(0, 4)];
    const st = stops[at];
    if (st && !room.some((a) => a.id === 'size')) {
      const size = sizeOf(st.id);
      if (size) out.unshift({ id: 'size', label: 'How big is it?', keys: [], line: { text: `Going by the 3D model, ${the(st.label)} is ${size}. Ask the seller to confirm exact sizes.` } });
    }
    const home = twin?.answers ?? [];
    for (const a of home) if (!out.some((o) => o.id === a.id)) out.push(a);
    const general = (script?.general ?? []).filter((g) => !out.some((o) => o.id === g.id));
    return { main: out.slice(0, 6), more: general };
  }, [at, stopScript, stops, twin, script, sizeOf]);

  const answer = (a: TourAnswer) => {
    track(`q:${a.id}`);
    setPhase('ask');
    say(a.line);
    history.current = [...history.current, { q: a.label, a: a.line.text }].slice(-4);
  };

  const askFree = async (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setQuestion('');
    if (NEXT.test(q) && (phaseRef.current === 'ask' || phaseRef.current === 'talk')) { next(); return; }
    if (YES.test(q) && phaseRef.current === 'offer') { tellHere(); return; }
    setThinking(true);
    setText(`“${q}”`);
    hush();
    const st = stops[atRef.current];
    try {
      const r = await audioGuideApi.ask(slug, { question: q, twinId: twinId ?? undefined, stopId: (mode === 'alone' ? hereRef.current : st?.id) ?? undefined, visitor: visitorId(), history: history.current });
      const written = r.answerId ? [...answers.main, ...answers.more].find((a) => a.id === r.answerId && a.line.text === r.answer) : null;
      history.current = [...history.current, { q, a: r.answer }].slice(-4);
      track('asked');
      say(written?.line ?? { text: r.answer });
    } catch {
      say({ text: 'Sorry, I couldn’t get an answer just now. Try again in a moment.' });
    } finally {
      setThinking(false);
    }
  };

  const listen = () => {
    const W = window as unknown as { SpeechRecognition?: new () => SpeechRecognitionLike; webkitSpeechRecognition?: new () => SpeechRecognitionLike };
    const R = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!R) { setAsking(true); return; }
    hush();
    const rec = new R();
    rec.lang = 'en-GB';
    rec.interimResults = false;
    rec.onresult = (e) => { const t = e.results[0]?.[0]?.transcript ?? ''; setListening(false); void askFree(t); };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  // ── Exploring alone ──

  const tellHere = () => {
    const id = hereRef.current;
    const i = stops.findIndex((s) => s.id === id);
    if (i < 0) return;
    introduce(i);
  };

  // ── Events from the viewer ──

  useImperativeHandle(ref, () => ({
    arrived: (id) => {
      if (phaseRef.current !== 'moving' || target.current !== id) return;
      const i = stops.findIndex((s) => s.id === id);
      if (i < 0) return;
      onLead?.(null);
      if (talkingRef.current) { arrivedEarly.current = id; return; }
      target.current = null;
      introduce(i);
    },
    wandered: () => {
      const p = phaseRef.current;
      if (mode !== 'guided' || !['talk', 'ask', 'moving'].includes(p) || how === 'follow') return;
      hush();
      setPhase('paused');
      setText('You’re exploring by yourself. Carry on whenever you like, and I’ll pick up the tour.');
    },
    near: (id) => {
      hereRef.current = id;
      if (phaseRef.current !== 'alone' || !id || offered.current.has(id) || talkingRef.current) return;
      const i = stops.findIndex((s) => s.id === id);
      const s = stopScript(i);
      if (!s) return;
      offered.current.add(id);
      setStop(i);
      setPhase('offer');
      say(s.offer);
    },
    pick: (i) => choicesRef.current[i]?.run(),
  }), [stops, onLead, introduce, hush, mode, how, stopScript, say]);

  // ── What can be chosen now ──

  const nextStop = stops[at + 1];
  const choices: Choice[] = (() => {
    switch (phase) {
      case 'welcome': return [
        { label: 'Guide me', primary: true, run: () => begin(0) },
        { label: 'I’ll explore alone', run: alone },
      ];
      case 'ask': return [
        ...answers.main.map((a) => ({ label: a.label, run: () => answer(a) })),
        ...(more ? answers.more.map((a) => ({ label: a.label, run: () => answer(a) })) : []),
        mode === 'alone'
          ? { label: 'Carry on exploring', primary: true, run: () => { hush(); setPhase('alone'); setText('Explore away. I’ll be here when you walk into the next room.'); } }
          : { label: nextStop ? `Next: ${nextStop.label}` : 'Finish the tour', primary: true, run: next },
      ];
      case 'talk': return mode === 'alone' ? [] : [{ label: nextStop ? `Skip to ${nextStop.label}` : 'Finish', run: next }];
      case 'moving': return how === 'follow' && target.current ? [{ label: 'Take me there', run: () => { const id = target.current!; onGo(id, 'jump'); } }] : [];
      case 'offer': return [
        { label: 'Yes, tell me', primary: true, run: tellHere },
        { label: 'Guide me from here', run: () => { const i = stops.findIndex((s) => s.id === hereRef.current); setMode('guided'); introduce(Math.max(0, i)); } },
        { label: 'No thanks', run: () => { hush(); setPhase('alone'); setText('Okay. Ask me anything whenever you like.'); } },
      ];
      case 'paused': return [
        { label: target.current ? 'Carry on the tour' : `Carry on from ${stops[at]?.label ?? 'here'}`, primary: true, run: () => (target.current ? moveTo(atRef.current) : askAbout(atRef.current)) },
        { label: 'Explore alone', run: alone },
      ];
      case 'outro': return [
        { label: 'Book a viewing', primary: true, run: () => { track('book'); hush(); window.location.href = `/${slug}#booking`; } },
        { label: 'Chat with the seller', run: () => { track('chat'); hush(); window.location.href = `/${slug}#booking`; } },
        { label: 'Go round again', run: () => { offered.current.clear(); begin(0); } },
        { label: 'Explore on my own', run: alone },
      ];
      case 'alone': return hereRef.current ? [{ label: `Tell me about ${stops.find((s) => s.id === hereRef.current)?.label ?? 'this room'}`, run: tellHere }, { label: 'Guide me instead', run: () => begin(Math.max(0, stops.findIndex((s) => s.id === hereRef.current))) }] : [{ label: 'Guide me instead', run: () => begin(0) }];
      default: return [];
    }
  })();
  choicesRef.current = choices;

  // A headset cannot show this panel: send it the words and the choices.
  const choiceKey = choices.map((c) => c.label).join('|');
  useEffect(() => { onChoices?.(phase === 'off' ? '' : text, phase === 'off' ? [] : choices.map((c) => c.label)); }, [text, choiceKey, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!available) return null;

  if (phase === 'off') {
    return (
      <button type="button" onClick={() => { remember(''); greeted.current = false; setPhase('welcome'); }}
        className="absolute left-3 top-[124px] z-30 flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-[14px] font-bold text-black shadow-[0_2px_10px_rgb(0_0_0/0.16)] sm:left-4 sm:top-[84px]">
        <GuideOrb size={30} /> Audio guide
      </button>
    );
  }

  const roomName = phase === 'moving' ? `On the way to ${stops[at]?.label ?? ''}` : mode === 'alone' && phase === 'alone' ? 'Exploring on your own' : stops[at]?.label ?? twinLabel;
  const step = stops.length ? `${Math.min(at + 1, stops.length)} of ${stops.length}` : '';

  if (hide && phase !== 'welcome') return null;

  if (phase === 'welcome') {
    return (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/35 p-3">
        <div role="dialog" aria-label="Smart audio guide" className="w-[min(440px,100%)] rounded-[24px] bg-white p-5 text-[#141414] shadow-2xl">
          <div className="flex items-center gap-3">
            <GuideOrb size={52} speaking={speaking} />
            <div className="min-w-0">
              <p className="text-[18px] font-extrabold leading-tight">Your smart audio guide</p>
              <p className="text-[13.5px] text-black/55">{blocked ? 'Tap a choice and I’ll start talking' : speaking ? 'Talking…' : 'Ready when you are'}</p>
            </div>
          </div>
          <p className="mt-3 text-[15.5px] leading-relaxed">{text || welcomeLine.text}</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={() => begin(0)} className="flex h-12 items-center justify-center gap-2 rounded-full bg-[#141414] text-[15.5px] font-bold text-white hover:bg-black/85"><Footprints size={18} /> Guide me</button>
            <button type="button" onClick={alone} className="h-12 rounded-full bg-black/[0.06] text-[15.5px] font-bold hover:bg-black/10">I’ll explore alone</button>
          </div>
          <p className="mt-3 text-[12.5px] text-black/50">
            {how === 'follow' ? 'Guided, I lead the way and you walk: follow the glowing path.' : 'Guided, I walk you from room to room and you can ask questions in each.'}
            {' '}<button type="button" onClick={off} className="font-semibold underline">No guide, thanks</button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div role="region" aria-label="Smart audio guide" className="absolute left-3 top-[124px] z-30 w-[min(390px,calc(100%-24px))] overflow-hidden rounded-[20px] bg-white text-[#141414] shadow-[0_12px_36px_rgb(0_0_0/0.25)] sm:left-4 sm:top-[84px]">
      {stops.length > 0 && mode === 'guided' && <div className="h-[3px] bg-black/5"><div className="h-full bg-[#4A80F5] transition-[width] duration-500" style={{ width: `${((at + (phase === 'moving' ? 0.5 : 1)) / stops.length) * 100}%` }} /></div>}
      <div className="p-3.5">
        <div className="flex items-center gap-2.5">
          <GuideOrb size={34} speaking={speaking} />
          <p className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[14.5px] font-bold first-letter:uppercase">{roomName}</span>
            <span className="block truncate text-[12.5px] text-black/55">{thinking ? 'Thinking…' : listening ? 'Listening…' : speaking ? 'Talking' : phase === 'moving' && how === 'follow' ? 'Follow the path on the floor' : mode === 'guided' && step ? `Room ${step}` : 'Smart audio guide'}</span>
          </p>
          <button type="button" onClick={() => setSmall((v) => !v)} aria-label={small ? 'Show the guide' : 'Make the guide smaller'} className="rounded-full p-1.5 text-black/55 hover:bg-black/5">{small ? <ChevronDown size={18} /> : <ChevronUp size={18} />}</button>
          <button type="button" onClick={off} aria-label="Turn the guide off" className="-mr-1 rounded-full p-1.5 text-black/55 hover:bg-black/5"><X size={18} /></button>
        </div>
        {!small && (
          <>
            <p aria-live="polite" className="mt-2 max-h-[6.6rem] overflow-y-auto text-[14.5px] leading-[1.5]">{text}</p>
            {blocked && <button type="button" onClick={() => { setBlocked(false); say({ text }); }} className="mt-1 text-[12.5px] font-semibold text-[#4A80F5]">Tap to hear the guide</button>}
            {choices.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {choices.map((c) => (
                  <button key={c.label} type="button" onClick={c.run}
                    className={cn('flex items-center gap-1 rounded-full px-3 py-1.5 text-[13.5px] font-semibold transition-colors', c.primary ? 'bg-[#141414] text-white hover:bg-black/80' : 'bg-black/[0.06] hover:bg-black/10')}>
                    {c.label}{c.primary && phase === 'ask' && <ArrowRight size={14} />}
                  </button>
                ))}
                {phase === 'ask' && answers.more.length > 0 && !more && <button type="button" onClick={() => setMore(true)} className="rounded-full px-3 py-1.5 text-[13.5px] font-semibold text-black/60 hover:bg-black/5">More questions</button>}
              </div>
            )}
            {(
              asking ? (
                <form className="mt-2.5 flex items-center gap-1.5" onSubmit={(e) => { e.preventDefault(); void askFree(question); }}>
                  <input autoFocus value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={400} placeholder={`Ask about ${stops[at] ? the(stops[at]!.label) : 'this home'}…`}
                    className="h-10 min-w-0 flex-1 rounded-full bg-black/[0.06] px-4 text-[14px] outline-none focus:ring-2 focus:ring-[#4A80F5]" />
                  <button type="submit" disabled={!question.trim() || thinking} aria-label="Ask" className="flex h-10 w-10 items-center justify-center rounded-full bg-[#141414] text-white disabled:opacity-40"><Send size={16} /></button>
                </form>
              ) : (
                <div className="mt-2.5 flex items-center gap-1.5">
                  <button type="button" onClick={() => setAsking(true)} className="h-9 flex-1 rounded-full bg-black/[0.06] px-3.5 text-left text-[13.5px] text-black/55 hover:bg-black/10">Ask me anything…</button>
                  <button type="button" onClick={listen} aria-label="Ask with your voice" className={cn('flex h-9 w-9 items-center justify-center rounded-full', listening ? 'bg-[#fe2c55] text-white' : 'bg-black/[0.06] hover:bg-black/10')}><Mic size={16} /></button>
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
});

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
}
