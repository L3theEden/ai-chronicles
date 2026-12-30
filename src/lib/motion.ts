import { useEffect, useRef, useState, type RefObject } from 'react';
import Lenis from 'lenis';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const hasFinePointer = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

// ───────────────────────── unified scroll hub (0-frame lag with Lenis)
type ScrollListener = (scrollY: number) => void;
const scrollListeners = new Set<ScrollListener>();
let lenis: Lenis | null = null;
let fallbackRaf = 0;
let fallbackActive = false;

function notifyScroll(scrollY: number) {
  scrollListeners.forEach((fn) => fn(scrollY));
}

function onNativeScroll() {
  if (lenis) return;
  if (!fallbackRaf) {
    fallbackRaf = requestAnimationFrame(() => {
      fallbackRaf = 0;
      notifyScroll(window.scrollY);
    });
  }
}

export function subscribeScroll(fn: ScrollListener): () => void {
  scrollListeners.add(fn);
  if (!lenis && !fallbackActive && typeof window !== 'undefined') {
    fallbackActive = true;
    window.addEventListener('scroll', onNativeScroll, { passive: true });
  }
  return () => {
    scrollListeners.delete(fn);
    if (scrollListeners.size === 0 && fallbackActive && typeof window !== 'undefined') {
      fallbackActive = false;
      window.removeEventListener('scroll', onNativeScroll);
      if (fallbackRaf) {
        cancelAnimationFrame(fallbackRaf);
        fallbackRaf = 0;
      }
    }
  };
}

export function initSmoothScroll() {
  if (lenis || prefersReducedMotion()) return () => {};
  // Snappier lerp tuned for macOS Retina & 120Hz ProMotion
  lenis = new Lenis({ lerp: 0.115, wheelMultiplier: 0.96, smoothWheel: true });
  lenis.on('scroll', ({ scroll }: { scroll: number }) => {
    notifyScroll(scroll);
  });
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
    lenis.scrollTo(target, { offset, duration: 1.35 });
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

export function useCountUpText(text: string, run: boolean, duration = 1400) {
  const [out, setOut] = useState(() =>
    prefersReducedMotion() ? text : text.replace(NUM_RE, (m) => m.replace(/\d/g, '0'))
  );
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
    let lastFormatted = '';
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - p, 4);
      let i = 0;
      const next = text.replace(NUM_RE, () => {
        const t = targets[i++];
        const v = Math.round(t.value * e);
        let s = t.commas ? v.toLocaleString('en-US') : String(v);
        if (t.pad) s = s.padStart(t.pad, '0');
        return s;
      });
      if (next !== lastFormatted) {
        lastFormatted = next;
        setOut(next);
      }
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, text, duration]);
  return out;
}
