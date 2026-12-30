import { useEffect, useRef, type ReactNode } from 'react';
import { prefersReducedMotion } from '../lib/motion';

interface IrisOverlayProps {
  /** 0 = blades closed, 1 = fully open (overlay invisible) */
  target: 0 | 1;
  initial: 0 | 1;
  duration?: number;
  onSettled?: (value: 0 | 1) => void;
  children?: ReactNode;
  className?: string;
}

const BLADES = 9;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * A canvas-drawn lens diaphragm. Nine blades rotate as the polygonal hole widens,
 * with brushed-metal sheen, blade seams and a rose rim glow on the aperture edge.
 */
export function IrisOverlay({
  target,
  initial,
  duration = 1350,
  onSettled,
  children,
  className = '',
}: IrisOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const valueRef = useRef<number>(initial);
  const settledRef = useRef(onSettled);
  settledRef.current = onSettled;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0;
    let h = 0;

    const draw = (a: number, time: number) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const dpr = canvas.width / Math.max(1, w);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (a >= 0.999) return;

      const cx = w / 2;
      const cy = h / 2;
      const halfDiag = Math.hypot(w, h) / 2;
      const Rmax = (halfDiag / Math.cos(Math.PI / BLADES)) * 1.04;
      const r = Math.max(0, a) * Rmax;
      const phi = (1 - a) * 1.05 + time * 0.00002;

      // blade body: dark anodised metal with a conic sheen, one lobe per blade
      ctx.save();
      const anyCtx = ctx as CanvasRenderingContext2D & {
        createConicGradient?: (a: number, x: number, y: number) => CanvasGradient;
      };
      if (anyCtx.createConicGradient) {
        const g = anyCtx.createConicGradient(phi, cx, cy);
        for (let i = 0; i <= BLADES; i++) {
          const o = i / BLADES;
          g.addColorStop(Math.min(1, o), '#0c0e13');
          if (i < BLADES) {
            g.addColorStop(o + 0.35 / BLADES, '#1a1e28');
            g.addColorStop(o + 0.62 / BLADES, '#10131a');
          }
        }
        ctx.fillStyle = g;
      } else {
        ctx.fillStyle = '#0d1016';
      }
      ctx.fillRect(0, 0, w, h);

      // radial vignette for depth
      const vg = ctx.createRadialGradient(cx, cy, Math.max(4, r * 0.9), cx, cy, halfDiag * 1.1);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.65)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, w, h);

      // polygon vertices of the aperture
      const verts: [number, number][] = [];
      for (let k = 0; k < BLADES; k++) {
        const ang = phi + (k * Math.PI * 2) / BLADES;
        verts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
      }

      // blade seams: extend each polygon edge tangentially outward
      ctx.lineCap = 'round';
      for (let k = 0; k < BLADES; k++) {
        const [x0, y0] = verts[k];
        const [x1, y1] = verts[(k + 1) % BLADES];
        let dx = x1 - x0;
        let dy = y1 - y0;
        let len = Math.hypot(dx, dy);
        if (len < 0.001) {
          const ang = phi + (k * Math.PI * 2) / BLADES + Math.PI / 2 + Math.PI / BLADES;
          dx = Math.cos(ang);
          dy = Math.sin(ang);
          len = 1;
        }
        dx /= len;
        dy /= len;
        const ex = x1 + dx * halfDiag * 2.2;
        const ey = y1 + dy * halfDiag * 2.2;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(214,222,238,0.075)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1 + dy * 1.6, y1 - dx * 1.6);
        ctx.lineTo(ex + dy * 1.6, ey - dx * 1.6);
        ctx.stroke();
      }

      // cut the aperture hole
      if (r > 0.5) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        verts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';

        // rose rim light along the blade edges
        const rimAlpha = Math.max(0, 0.7 - a * 0.9);
        if (rimAlpha > 0.01) {
          ctx.strokeStyle = `rgba(242,73,124,${rimAlpha.toFixed(3)})`;
          ctx.shadowColor = 'rgba(242,73,124,0.8)';
          ctx.shadowBlur = 14;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          verts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.closePath();
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
      }
      ctx.restore();
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      draw(valueRef.current, performance.now());
    };
    resize();
    window.addEventListener('resize', resize);

    let raf = 0;
    const from = valueRef.current;
    if (from === target) {
      // idle: closed iris gently breathes
      if (target === 0 && !prefersReducedMotion()) {
        const idle = (t: number) => {
          const breath = 0.012 + Math.sin(t * 0.0016) * 0.004;
          draw(breath, t);
          raf = requestAnimationFrame(idle);
        };
        raf = requestAnimationFrame(idle);
      } else {
        draw(target, 0);
      }
    } else {
      const dur = prefersReducedMotion() ? 1 : duration;
      const start = performance.now();
      const startVal = from === 0 ? 0.012 : from;
      const step = (t: number) => {
        const p = Math.min(1, (t - start) / dur);
        const v = startVal + (target - startVal) * ease(p);
        valueRef.current = v;
        draw(v, t);
        if (p < 1) raf = requestAnimationFrame(step);
        else {
          valueRef.current = target;
          settledRef.current?.(target);
        }
      };
      raf = requestAnimationFrame(step);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [target, duration]);

  return (
    <div className={`iris-overlay ${className}`}>
      <canvas ref={canvasRef} className="iris-overlay__canvas" aria-hidden="true" />
      {children}
    </div>
  );
}
