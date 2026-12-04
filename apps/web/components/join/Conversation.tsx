'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { cn } from '../../lib/utils';
import { LogoMark } from '../brand/Logo';
import { chip } from './styles';

export type Answers = Record<string, string>;
export interface Ask {
  key: string;
  /** What e-resi says. */
  say: (a: Answers) => string;
  /** Answers to tap: what is kept, and what is shown. */
  options?: [value: string, label: string][];
  /** Type an answer instead; can be skipped. */
  type?: { placeholder: string; skip: string };
}

/**
 * A short chat that ends in a plan made for the person: tap an answer, the
 * next question comes. Any answer can be tapped again to change it.
 */
export function Conversation({ asks, label, tint, result, onAnswer }: {
  asks: Ask[]; label: string; tint: string;
  result: (a: Answers) => React.ReactNode;
  onAnswer?: (a: Answers) => void;
}) {
  const [a, setA] = useState<Answers>({});
  const [text, setText] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const at = asks.findIndex((q) => a[q.key] === undefined);
  const done = at === -1;
  const shown = done ? asks : asks.slice(0, at + 1);

  // Keep the newest message in view inside the chat, without moving the page.
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTo({ top: Object.keys(a).length ? el.scrollHeight : 0, behavior: 'smooth' });
  }, [a]);

  const answer = (key: string, value: string) => {
    const next = { ...a, [key]: value };
    setA(next); setText(''); onAnswer?.(next);
  };
  const back = (i: number) => {
    const next: Answers = {};
    for (const q of asks.slice(0, i)) next[q.key] = a[q.key];
    setA(next);
  };

  return (
    <div className="flex h-[480px] flex-col overflow-hidden rounded-[36px] lg:h-[620px]" style={{ background: tint }}>
      <div className="flex shrink-0 items-center gap-3 px-6 pb-3 pt-5">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white"><LogoMark size={26} /></span>
        <span><span className="block text-[17px] font-bold leading-5">e-resi</span><span className="block text-[14px] leading-5">{label}</span></span>
      </div>
      <div ref={box} role="log" aria-label={label} data-lenis-prevent className="flex flex-1 flex-col space-y-3 overflow-y-auto overscroll-contain px-5 pb-6 pt-3 lg:px-6 lg:[&>:first-child]:mt-auto">
        {shown.map((q, i) => {
          const said = a[q.key];
          return (
            <div key={q.key} className="space-y-3">
              <p className="join-in w-fit max-w-[88%] rounded-[22px] rounded-bl-lg bg-white px-4 py-2.5 text-[16px] leading-[22px]">{q.say(a)}</p>
              {said !== undefined && (
                <button type="button" onClick={() => back(i)} title="Change this" aria-label={`You said: ${labelOf(q, said)}. Change it`}
                  className="join-in ml-auto block w-fit max-w-[88%] cursor-pointer rounded-[22px] rounded-br-lg bg-black px-4 py-2.5 text-left text-[16px] font-bold leading-[22px] text-white [overflow-wrap:anywhere]">{labelOf(q, said)}</button>
              )}
              {said === undefined && q.options && (
                <div className="join-in flex flex-wrap gap-2 pt-1">
                  {q.options.map(([v, l]) => <button key={v} type="button" onClick={() => answer(q.key, v)} className={cn(chip, 'border-white bg-white hover:border-black')}>{l}</button>)}
                </div>
              )}
              {said === undefined && q.type && (
                <form className="join-in pt-1" onSubmit={(e) => { e.preventDefault(); if (text.trim()) answer(q.key, text.trim()); }}>
                  <span className="flex items-center gap-2 rounded-full border-2 border-white bg-white p-1.5 pl-5 focus-within:border-black">
                    <input value={text} onChange={(e) => setText(e.target.value)} maxLength={40} placeholder={q.type.placeholder} aria-label={q.say(a)} autoComplete="off" className="min-w-0 flex-1 bg-transparent text-[16px] font-medium outline-none placeholder:font-normal placeholder:text-[var(--s-faint)]" />
                    <button type="submit" aria-label="Send" disabled={!text.trim()} className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--s-red)] text-white disabled:bg-[var(--s-fill)] disabled:text-[var(--s-faint)]"><ArrowUp size={20} strokeWidth={2.8} /></button>
                  </span>
                  <button type="button" onClick={() => answer(q.key, '')} className="mt-2 cursor-pointer px-2 py-1.5 text-[15px] font-bold underline underline-offset-4">{q.type.skip}</button>
                </form>
              )}
            </div>
          );
        })}
        {done && <div className="join-in">{result(a)}</div>}
      </div>
    </div>
  );
}

const labelOf = (q: Ask, v: string) => q.options?.find(([k]) => k === v)?.[1] ?? (v || q.type?.skip || v);

/** The plan at the end of the chat. */
export function Plan({ title, steps, children }: { title: string; steps: string[]; children: React.ReactNode }) {
  return (
    <div className="rounded-[26px] bg-white p-5">
      <p className="text-[22px] font-extrabold leading-[26px] tracking-[-0.02em] [overflow-wrap:anywhere]">{title}</p>
      <ol className="mt-4 space-y-3">
        {steps.map((s, i) => <li key={s} className="flex gap-3 text-[16px] leading-[22px]"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black text-[14px] font-bold text-white">{i + 1}</span><span className="pt-0.5">{s}</span></li>)}
      </ol>
      <div className="mt-5">{children}</div>
    </div>
  );
}
