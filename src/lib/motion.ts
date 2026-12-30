import { useEffect, useRef, useState, type RefObject } from 'react';
import Lenis from 'lenis';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const hasFinePointer = () =>
  typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// ───────────────────────── smooth scrolling (Lenis)
let lenis: Lenis | null = null;

export function initSmoothScroll() {
  if (lenis || prefersReducedMotion()) return () => {};
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
  let raf = 0;
  const loop = (t: number) => {
    lenis?.raf(t);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(raf);
    lenis?.destroy();
    lenis = null;
  };
}

export function scrollToTarget(target: string | HTMLElement | number, offset = -64) {
  if (lenis) {
    lenis.scrollTo(target, { offset, duration: 1.6 });
    return;
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  el?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export function lockScroll(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.classList.toggle('is-locked', locked);
}

// ───────────────────────── in-view (fires once)
export function useInView<T extends Element>(
  options: IntersectionObserverInit = { threshold: 0.18 }
): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setInView(true);
        obs.disconnect();
      }
    }, options);
    obs.observe(el);
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, inView];
}

// ───────────────────────── count every number inside a string up from zero
const NUM_RE = /\d[\d,]*(?:\.\d+)?/g;

export function useCountUpText(text: string, run: boolean, duration = 1600) {
  const [out, setOut] = useState(() => (prefersReducedMotion() ? text : text.replace(NUM_RE, (m) => m.replace(/\d/g, '0'))));
  useEffect(() => {
    if (!run) return;
    if (prefersReducedMotion()) {
      setOut(text);
      return;
    }
    const tokens = text.match(NUM_RE) ?? [];
    if (!tokens.length) {
      setOut(text);
      return;
    }
    const targets = tokens.map((t) => ({
      value: Number(t.replace(/,/g, '')),
      commas: t.includes(','),
      pad: /^0\d/.test(t) ? t.length : 0,
    }));
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 4);
      let i = 0;
      setOut(
        text.replace(NUM_RE, () => {
          const t = targets[i++];
          let v = Math.round(t.value * e);
          let s = t.commas ? v.toLocaleString('en-US') : String(v);
          if (t.pad) s = s.padStart(t.pad, '0');
          return s;
        })
      );
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, text, duration]);
  return out;
}

// ───────────────────────── section scroll progress written straight into a CSS var
export function useScrollVar<T extends HTMLElement>(
  ref: RefObject<T | null>,
  varName: string,
  mode: 'leave' | 'through' = 'leave'
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p =
        mode === 'leave'
          ? Math.min(1, Math.max(0, -r.top / Math.max(1, r.height)))
          : Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
      el.style.setProperty(varName, p.toFixed(4));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, varName, mode]);
}
