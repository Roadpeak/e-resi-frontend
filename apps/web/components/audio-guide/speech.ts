/**
 * Speaking a guide line: its natural-voice recording when there is one,
 * otherwise the most human voice this browser has, a sentence at a time
 * (some browsers stop long speech after about 15 seconds).
 */

export interface SpokenLine { text: string; audioUrl?: string | null }

export function bestVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => /^en(-|_|$)/i.test(v.lang));
  const score = (v: SpeechSynthesisVoice) => (/natural|neural|premium|enhanced/i.test(v.name) ? 6 : 0)
    + (/google uk english female|google us english|samantha|serena|daniel|karen|moira|sonia|libby/i.test(v.name) ? 4 : 0)
    + (/en-gb|en-ke|en-za/i.test(v.lang) ? 1 : 0) + (v.localService ? 0 : 1);
  return voices.sort((a, b) => score(b) - score(a))[0] ?? null;
}

export const sentencesOf = (t: string) => t.match(/[^.!?]+[.!?]+|\S[^.!?]*$/g)?.map((s) => s.trim()).filter(Boolean) ?? [t];

/** One voice at a time. `say` stops whatever was playing; `done` is not called for a line that was cut off. */
export function createSpeaker() {
  let audio: HTMLAudioElement | null = null;
  let token = 0;
  const stop = () => {
    token += 1;
    audio?.pause();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
  };
  const say = (line: SpokenLine, done?: () => void, onBlocked?: () => void) => {
    stop();
    const mine = token;
    const finish = () => { if (mine === token) done?.(); };
    const browser = () => {
      if (!('speechSynthesis' in window)) { setTimeout(finish, Math.min(12000, line.text.length * 55)); return; }
      const voice = bestVoice();
      const parts = sentencesOf(line.text);
      parts.forEach((p, n) => {
        const u = new SpeechSynthesisUtterance(p);
        if (voice) u.voice = voice;
        u.lang = voice?.lang ?? 'en-GB';
        if (n === parts.length - 1) u.onend = finish;
        u.onerror = (e) => { if (n === 0 && (e as SpeechSynthesisErrorEvent).error === 'not-allowed') onBlocked?.(); };
        window.speechSynthesis.speak(u);
      });
    };
    if (line.audioUrl) {
      audio ??= new Audio();
      const a = audio;
      a.src = line.audioUrl;
      a.onended = finish;
      a.onerror = () => { if (mine === token) browser(); };
      a.play().catch((e: Error) => { if (mine !== token) return; if (e?.name === 'NotAllowedError') onBlocked?.(); else browser(); });
    } else browser();
  };
  return { say, stop };
}
