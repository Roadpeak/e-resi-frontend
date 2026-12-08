'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';
import { STEP_VH, useScrollSteps, useWide } from './scroll-steps';

export interface StoryStep { label: string; line: string; screen: React.ReactNode }

const STEP_MS = 4800;

/**
 * One feature told as a short story on a phone: a few steps that play by
 * themselves, like stories in a social app. Computers get the steps listed
 * beside the phone (click any, hover to pause); phones get one card with
 * progress bars on top, tap right for next and left for back. Plays only
 * while on screen, and not at all for people who turn motion off.
 */
export function Story({ kicker, title, line, tint, steps, flip = false }: {
  kicker?: string; title: string; line?: string; tint: string; steps: StoryStep[]; flip?: boolean;
}) {
  const [at, setAt] = useState(0);
  const [visible, setVisible] = useState(false);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(false);
  const box = useRef<HTMLElement>(null);
  // Computers: scrolling reveals the steps while the story stays pinned. Phones: it plays by itself.
  const wide = useWide();
  const scroll = useScrollSteps(steps.length, wide);
  const dAt = scroll.at;

  useEffect(() => {
    setStill(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const playing = visible && !held && !still;
  const next = () => setAt((i) => (i + 1) % steps.length);
  const back = () => setAt((i) => (i - 1 + steps.length) % steps.length);
  const step = steps[at];
  /** The bar under the step that's showing; when it fills, the story moves on. */
  // A plain function, not a component, so re-renders (pausing) don't restart the bar.
  const fill = (className?: string) => (
    <span key={`${at}-${still}`} onAnimationEnd={next}
      className={cn('story-fill absolute inset-y-0 left-0 w-full rounded-full bg-black', className)}
      style={{ ['--d' as string]: `${STEP_MS}ms`, animationPlayState: playing ? 'running' : 'paused' } as React.CSSProperties} />
  );

  return (
    <section ref={box} className="mt-20 lg:mt-28">
      {/* Computers: a tall track; the story stays pinned while scrolling walks through the steps. */}
      <div ref={scroll.ref} className="relative hidden lg:block" style={{ height: `${steps.length * STEP_VH + 60}vh` }}>
      <div className="sticky top-[max(88px,calc(50vh-330px))]">
      <div className={cn('grid items-center gap-12 xl:gap-20', flip ? 'grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]' : 'grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]')}>
        <div className={cn(flip && 'order-2')}>
          {kicker && <span className="inline-block rounded-full px-3 py-1 text-[13px] font-bold" style={{ background: tint }}>{kicker}</span>}
          <h2 className="mt-3 text-[38px] font-extrabold tracking-[-0.02em]" style={{ lineHeight: 1.1, textWrap: 'balance' }}>{title}</h2>
          {line && <p className="mt-2 max-w-[44ch] text-[18px] leading-[26px] text-[var(--s-muted)]">{line}</p>}
          <ol className="mt-7 space-y-1">
            {steps.map((s, i) => (
              <li key={s.label}>
                <button type="button" onClick={() => scroll.goTo(i)} aria-current={i === dAt ? 'step' : undefined} className="flex w-full cursor-pointer gap-4 rounded-2xl py-2.5 text-left">
                  <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[14px] font-extrabold transition-colors', i === dAt ? 'bg-black text-white' : i < dAt ? 'bg-[var(--s-fill)] text-black' : 'bg-[var(--s-fill)] text-[#a3a4a9]')}>{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className={cn('block text-[19px] font-extrabold leading-8 transition-colors', i === dAt ? 'text-black' : 'text-[#a3a4a9]')}>{s.label}</span>
                    <span className={cn('grid transition-[grid-template-rows,opacity] duration-300', i === dAt ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                      <span className="overflow-hidden">
                        <span className="block max-w-[44ch] text-[16px] leading-6 text-[var(--s-muted)]">{s.line}</span>
                        <span className="relative mt-2.5 block h-[3px] max-w-[260px] overflow-hidden rounded-full bg-[var(--s-fill)]">{i === dAt && <span className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-black transition-transform duration-150" style={{ transform: `scaleX(${scroll.within})` }} />}</span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className={cn('relative flex h-[640px] items-center justify-center overflow-hidden rounded-[40px]', flip && 'order-1')} style={{ background: tint }}>
          <div key={dAt} className="join-in">{steps[dAt].screen}</div>
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/80 px-3 py-1 text-[12.5px] font-bold backdrop-blur">Step {dAt + 1} of {steps.length}</span>
        </div>
      </div>
      </div>
      </div>

      {/* Phones */}
      <div className="lg:hidden">
        {kicker && <span className="inline-block rounded-full px-3 py-1 text-[13px] font-bold" style={{ background: tint }}>{kicker}</span>}
        <h2 className="mt-3 text-[28px] font-extrabold tracking-[-0.02em]" style={{ lineHeight: 1.12, textWrap: 'balance' }}>{title}</h2>
        {line && <p className="mt-1.5 text-[16px] leading-6 text-[var(--s-muted)]">{line}</p>}
        <div className="relative mt-5 overflow-hidden rounded-[32px] px-5 pb-6 pt-4" style={{ background: tint }}
          onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
          <div className="flex gap-1.5" aria-hidden>
            {steps.map((s, i) => (
              <span key={s.label} className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-black/15">
                {i < at && <span className="absolute inset-0 rounded-full bg-black" />}
                {i === at && fill()}
              </span>
            ))}
          </div>
          <div className="relative mt-4 flex justify-center">
            <div key={at} className="join-in">{step.screen}</div>
            <button type="button" onClick={back} aria-label="Previous step" className="absolute inset-y-0 left-0 w-1/3 cursor-pointer" />
            <button type="button" onClick={next} aria-label="Next step" className="absolute inset-y-0 right-0 w-2/3 cursor-pointer" />
          </div>
          <p className="mt-5 text-[13px] font-bold text-black/60">Step {at + 1} of {steps.length}</p>
          <p className="mt-0.5 text-[21px] font-extrabold leading-7 tracking-[-0.01em]">{step.label}</p>
          <p className="mt-1 min-h-[48px] text-[15.5px] leading-[22px] text-black/80">{step.line}</p>
        </div>
      </div>
    </section>
  );
}
