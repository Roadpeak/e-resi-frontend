'use client';

import { useEffect, useRef, useState } from 'react';

/** True on computers (the scroll-driven layout); phones keep their swipe and tap. */
export function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 1024px)');
    const on = () => setWide(m.matches);
    on(); m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

/** How much page each step takes up while its section is pinned, in screen heights. */
export const STEP_VH = 45;

/**
 * Scroll-driven steps, the way Apple and Meta reveal features: a tall section
 * whose content stays pinned while scrolling moves from one step to the next.
 * `at` is the step showing and `within` how far through it the reader is.
 */
export function useScrollSteps(count: number, enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ at: 0, within: 0 });
  useEffect(() => {
    if (!enabled) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = ref.current; if (!el) return;
      const room = Math.max(1, el.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / room));
      const x = Math.min(count - 0.0001, p * count);
      const at = Math.floor(x); const within = x - at;
      setState((s) => (s.at === at && Math.abs(s.within - within) < 0.01 ? s : { at, within }));
    };
    const on = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); if (frame) cancelAnimationFrame(frame); };
  }, [count, enabled]);

  /** Scrolls to the start of a step, for clicks on the list. */
  const goTo = (i: number) => {
    const el = ref.current; if (!el) return;
    const room = Math.max(1, el.offsetHeight - window.innerHeight);
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + room * ((i + 0.02) / count), behavior: 'smooth' });
  };
  return { ref, at: state.at, within: state.within, goTo };
}
