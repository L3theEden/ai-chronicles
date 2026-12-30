import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '../lib/motion';

const useDesktopCursor = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches;

/**
 * High-performance delegated pointer controller:
 * - Sleeping RAF loop: runs ONLY while cursor ring is gliding to settle (0% idle CPU)
 * - Cached DOMRect for hovered magnetic/tilt elements (0 per-pixel layout reflows)
 * - Debounced post-scroll cursor sync (0 elementFromPoint() during scrolling!)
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
    let magnetRect: DOMRect | null = null;
    let tilt: HTMLElement | null = null;
    let tiltRect: DOMRect | null = null;
    let activeCtxEl: HTMLElement | null = null;
    let mode = '';
    let raf = 0;
    let scrollSyncTimer = 0;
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

      ring?.classList.toggle('cursor-ring--flip', x > window.innerWidth - 135);
    };

    const resetMagnet = () => {
      if (magnet) {
        magnet.style.transform = '';
        magnet = null;
        magnetRect = null;
      }
    };

    const resetTilt = () => {
      if (tilt) {
        tilt.style.setProperty('--rx', '0deg');
        tilt.style.setProperty('--ry', '0deg');
        tilt.classList.remove('is-tilting');
        tilt = null;
        tiltRect = null;
      }
    };

    const invalidateRects = () => {
      magnetRect = null;
      tiltRect = null;
    };

    const loop = () => {
      const dx = pos.x - pos.rx;
      const dy = pos.y - pos.ry;
      pos.rx += dx * 0.2;
      pos.ry += dy * 0.2;

      if (dot) dot.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (ring) ring.style.transform = `translate3d(${pos.rx.toFixed(1)}px, ${pos.ry.toFixed(1)}px, 0)`;

      if (Math.abs(dx) > 0.2 || Math.abs(dy) > 0.2) {
        raf = requestAnimationFrame(loop);
      } else {
        pos.rx = pos.x;
        pos.ry = pos.y;
        if (ring) ring.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
        raf = 0;
      }
    };

    const wakeCursor = () => {
      if (useCursor && !raf) raf = requestAnimationFrame(loop);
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
      wakeCursor();

      const target = e.target as Element | null;
      if (!target || !(target instanceof Element)) return;

      if (useCursor) {
        const ctxEl = target.closest<HTMLElement>('[data-cursor]');
        const interactive = target.closest('a, button, [role="tab"], select, label');
        activeCtxEl = ctxEl;
        if (ctxEl) setMode(ctxEl.dataset.cursor ?? 'hover', ctxEl.dataset.cursorLabel ?? '');
        else if (interactive) setMode('hover');
        else setMode('');
        ring?.classList.toggle('cursor-ring--flip', pos.x > window.innerWidth - 135);
      }

      if (reduced) return;

      // Magnetic button (cached DOMRect)
      const m = target.closest<HTMLElement>('[data-magnetic]');
      if (m !== magnet) {
        resetMagnet();
        if (m) {
          magnet = m;
          magnetRect = m.getBoundingClientRect();
        }
      }
      if (magnet) {
        if (!magnetRect) magnetRect = magnet.getBoundingClientRect();
        const dx = e.clientX - (magnetRect.left + magnetRect.width * 0.5);
        const dy = e.clientY - (magnetRect.top + magnetRect.height * 0.5);
        magnet.style.transform = `translate3d(${(dx * 0.22).toFixed(1)}px, ${(dy * 0.3).toFixed(1)}px, 0)`;
      }

      // 3D tilt card (cached DOMRect)
      const t = target.closest<HTMLElement>('[data-tilt]');
      if (t !== tilt) {
        resetTilt();
        if (t) {
          tilt = t;
          tiltRect = t.getBoundingClientRect();
        }
      }
      if (tilt) {
        if (!tiltRect) tiltRect = tilt.getBoundingClientRect();
        const px = Math.min(1, Math.max(0, (e.clientX - tiltRect.left) / Math.max(1, tiltRect.width)));
        const py = Math.min(1, Math.max(0, (e.clientY - tiltRect.top) / Math.max(1, tiltRect.height)));
        const max = Number(tilt.dataset.tilt || 5);
        tilt.classList.add('is-tilting');
        tilt.style.setProperty('--rx', `${((0.5 - py) * max).toFixed(2)}deg`);
        tilt.style.setProperty('--ry', `${((px - 0.5) * max).toFixed(2)}deg`);
        tilt.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        tilt.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      }
    };

    const onDown = () => ring?.classList.add('is-pressed');
    const onUp = () => {
      ring?.classList.remove('is-pressed');
      if (useCursor) {
        window.setTimeout(() => {
          if (activeCtxEl && !activeCtxEl.isConnected) setMode('');
          syncCursorFromPoint(pos.x, pos.y);
        }, 140);
      }
    };
    const onClick = () => {
      if (useCursor) {
        window.setTimeout(() => syncCursorFromPoint(pos.x, pos.y), 180);
      }
    };
    const onScroll = () => {
      invalidateRects();
      if (!useCursor || !visible) return;
      if (scrollSyncTimer) window.clearTimeout(scrollSyncTimer);
      scrollSyncTimer = window.setTimeout(() => {
        scrollSyncTimer = 0;
        syncCursorFromPoint(pos.x, pos.y);
      }, 150);
    };
    const onLeaveWindow = () => {
      visible = false;
      if (ring) ring.style.opacity = '0';
      if (dot) dot.style.opacity = '0';
      resetMagnet();
      resetTilt();
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', invalidateRects, { passive: true });
    if (useCursor) {
      document.addEventListener('pointerdown', onDown);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('click', onClick);
      document.documentElement.addEventListener('mouseleave', onLeaveWindow);
    }

    return () => {
      document.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', invalidateRects);
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('click', onClick);
      document.documentElement.removeEventListener('mouseleave', onLeaveWindow);
      document.documentElement.classList.remove('has-cursor');
      if (raf) cancelAnimationFrame(raf);
      if (scrollSyncTimer) window.clearTimeout(scrollSyncTimer);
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
