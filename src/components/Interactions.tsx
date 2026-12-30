import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';

const useDesktopCursor = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches;

/**
 * One delegated pointer listener drives every "tactile" detail on the page:
 *  · a rangefinder-style cursor (exact dot + lagging focus ring + contextual label)
 *  · magnetic buttons            [data-magnetic]
 *  · 3D tilt + light spot cards  [data-tilt]
 *  · spotlight-only surfaces     [data-spot]
 */
export function Interactions() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const reduced = prefersReducedMotion();
    const useCursor = useDesktopCursor() && !reduced;
    if (useCursor) document.documentElement.classList.add('has-cursor');

    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;

    const pos = { x: -100, y: -100, rx: -100, ry: -100 };
    let magnet: HTMLElement | null = null;
    let tilt: HTMLElement | null = null;
    let activeCtxEl: HTMLElement | null = null;
    let mode = '';
    let raf = 0;
    let visible = false;

    const setMode = (next: string, text = '') => {
      if (!ring || !dot || !label) return;
      if (next !== mode) {
        ring.dataset.mode = next;
        dot.dataset.mode = next;
        mode = next;
      }
      if (label.textContent !== text) label.textContent = text;
    };

    const syncCursorFromPoint = (x: number, y: number) => {
      if (!useCursor || !visible) return;
      const el = document.elementFromPoint(x, y);
      if (!el) {
        activeCtxEl = null;
        setMode('');
        return;
      }
      const ctxEl = el.closest<HTMLElement>('[data-cursor]');
      const interactive = el.closest('a, button, [role="tab"], select, label');
      activeCtxEl = ctxEl;
      if (ctxEl) setMode(ctxEl.dataset.cursor ?? 'hover', ctxEl.dataset.cursorLabel ?? '');
      else if (interactive) setMode('hover');
      else setMode('');

      if (ring) {
        ring.classList.toggle('cursor-ring--flip', x > window.innerWidth - 130);
      }
    };

    const resetMagnet = () => {
      if (magnet) {
        magnet.style.transform = '';
        magnet = null;
      }
    };
    const resetTilt = () => {
      if (tilt) {
        tilt.style.setProperty('--rx', '0deg');
        tilt.style.setProperty('--ry', '0deg');
        tilt.classList.remove('is-tilting');
        tilt = null;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (!visible && ring && dot && useCursor) {
        visible = true;
        pos.rx = pos.x;
        pos.ry = pos.y;
        ring.style.opacity = '1';
        dot.style.opacity = '1';
      }
      const target = e.target as Element | null;
      if (!target || !(target instanceof Element)) return;

      if (useCursor) {
        const ctxEl = target.closest<HTMLElement>('[data-cursor]');
        const interactive = target.closest('a, button, [role="tab"], select, label');
        activeCtxEl = ctxEl;
        if (ctxEl) setMode(ctxEl.dataset.cursor ?? 'hover', ctxEl.dataset.cursorLabel ?? '');
        else if (interactive) setMode('hover');
        else setMode('');
        ring?.classList.toggle('cursor-ring--flip', pos.x > window.innerWidth - 130);
      }

      if (reduced) return;

      // magnetic
      const m = target.closest<HTMLElement>('[data-magnetic]');
      if (m !== magnet) resetMagnet();
      if (m) {
        magnet = m;
        const r = m.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        m.style.transform = `translate3d(${dx * 0.22}px, ${dy * 0.32}px, 0)`;
      }

      // tilt + spot
      const t = target.closest<HTMLElement>('[data-tilt]');
      if (t !== tilt) resetTilt();
      if (t) {
        tilt = t;
        const r = t.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const max = Number(t.dataset.tilt || 6);
        t.classList.add('is-tilting');
        t.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`);
        t.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`);
        t.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        t.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      }
      const s = target.closest<HTMLElement>('[data-spot]');
      if (s && s !== t) {
        const r = s.getBoundingClientRect();
        s.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
        s.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      }
    };

    const onDown = () => ring?.classList.add('is-pressed');
    const onUp = () => {
      ring?.classList.remove('is-pressed');
      window.setTimeout(() => syncCursorFromPoint(pos.x, pos.y), 120);
    };
    const onScroll = () => {
      if (useCursor && visible) syncCursorFromPoint(pos.x, pos.y);
    };
    const onLeaveWindow = () => {
      visible = false;
      if (ring) ring.style.opacity = '0';
      if (dot) dot.style.opacity = '0';
      resetMagnet();
      resetTilt();
    };

    let frameTick = 0;
    const loop = () => {
      pos.rx += (pos.x - pos.rx) * 0.18;
      pos.ry += (pos.y - pos.ry) * 0.18;
      if (dot) dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (ring) ring.style.transform = `translate3d(${pos.rx}px, ${pos.ry}px, 0)`;
      // Clear stale cursor label if the hovered trigger unmounted or was covered by an overlay
      if (++frameTick % 12 === 0 && visible) {
        if ((activeCtxEl && !activeCtxEl.isConnected) || mode) {
          syncCursorFromPoint(pos.x, pos.y);
        }
      }
      raf = requestAnimationFrame(loop);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    if (useCursor) {
      document.addEventListener('pointerdown', onDown);
      document.addEventListener('pointerup', onUp);
      window.addEventListener('scroll', onScroll, { passive: true });
      document.documentElement.addEventListener('mouseleave', onLeaveWindow);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('mouseleave', onLeaveWindow);
      document.documentElement.classList.remove('has-cursor');
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="cursor-layer" aria-hidden="true">
      <div ref={ringRef} className="cursor-ring">
        <svg viewBox="0 0 60 60" className="cursor-ring__svg">
          <circle cx="30" cy="30" r="22" />
          <path d="M30 2v6M30 52v6M2 30h6M52 30h6" />
        </svg>
        <span ref={labelRef} className="cursor-ring__label" />
      </div>
      <div ref={dotRef} className="cursor-dot" />
    </div>
  );
}
