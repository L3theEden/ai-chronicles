import { useEffect, useRef } from 'react';
import { Aperture, Mail } from 'lucide-react';
import type { AnnualReport } from '../years/types';

interface OpeningStageProps {
  report: AnnualReport;
  onEnterChronicle: () => void;
  onJumpToLetter: () => void;
}

export function OpeningStage({
  report,
  onEnterChronicle,
  onJumpToLetter,
}: OpeningStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const activePoints = report.heatmap.days
      .map((val, idx) => ({ val, idx }))
      .filter((d) => d.val > 0);

    let width = 0;
    let height = 0;
    let rafId = 0;

    // Smooth damped cursor position for optical holographic reticle
    const pointer = { tx: -999, ty: -999, x: -999, y: -999, active: false };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY <= rect.bottom && e.clientY >= rect.top) {
        pointer.tx = e.clientX - rect.left;
        pointer.ty = e.clientY - rect.top;
        if (!pointer.active) {
          pointer.x = pointer.tx;
          pointer.y = pointer.ty;
        }
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    // Map 122 active 2026 days into delicate floating silver/rose/cyan bokeh dust
    const particles = activePoints.map((pt, i) => {
      const seed = (pt.idx * 2654435761) % 10000;
      const nx = (seed % 940) / 1000 + 0.03;
      const ny = (Math.floor(seed / 13) % 780) / 1000 + 0.08;
      const intensity = Math.min(1, Math.log1p(pt.val) / Math.log1p(report.heatmap.maxDayValue));
      return {
        nx,
        ny,
        r: 0.9 + intensity * 2.1,
        alpha: 0.18 + intensity * 0.56,
        tone: intensity > 0.7 ? 'rose' : intensity > 0.48 ? 'cyan' : 'silver',
        phase: (i * 0.61) % (Math.PI * 2),
        drift: 0.00018 + (i % 5) * 0.00004,
      };
    });

    const render = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      // 1. Subtle 122-day bokeh particles
      for (const p of particles) {
        const twinkle = prefersReduced ? 1 : 0.7 + 0.3 * Math.sin(t * 0.001 + p.phase);
        const floatY = prefersReduced ? 0 : Math.sin(t * p.drift + p.phase) * 8;
        const x = p.nx * width;
        const y = p.ny * height + floatY;

        ctx.beginPath();
        ctx.arc(x, y, p.r, 0, Math.PI * 2);
        if (p.tone === 'rose') {
          ctx.fillStyle = `rgba(242, 73, 124, ${(p.alpha * twinkle).toFixed(3)})`;
        } else if (p.tone === 'cyan') {
          ctx.fillStyle = `rgba(92, 225, 230, ${(p.alpha * 0.85 * twinkle).toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(232, 238, 248, ${(p.alpha * 0.58 * twinkle).toFixed(3)})`;
        }
        ctx.fill();
      }

      // 2. Interactive Holographic Optical Reticle (echoing the Leica M3 lens HUD)
      if (!prefersReduced && pointer.active && width > 720) {
        pointer.x += (pointer.tx - pointer.x) * 0.12;
        pointer.y += (pointer.ty - pointer.y) * 0.12;

        const rx = pointer.x;
        const ry = pointer.y;
        const rot = t * 0.00028;

        ctx.save();
        ctx.translate(rx, ry);

        // Soft rose glow
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 62);
        grad.addColorStop(0, 'rgba(242, 73, 124, 0.12)');
        grad.addColorStop(0.55, 'rgba(92, 225, 230, 0.04)');
        grad.addColorStop(1, 'rgba(242, 73, 124, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fill();

        // Outer rotating graduated arc
        ctx.save();
        ctx.rotate(rot);
        ctx.strokeStyle = 'rgba(242, 73, 124, 0.42)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0.25, Math.PI * 1.45);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(92, 225, 230, 0.34)';
        ctx.beginPath();
        ctx.arc(0, 0, 26, Math.PI * 0.7, Math.PI * 1.9);
        ctx.stroke();

        // Delicate calibration ticks
        for (let i = 0; i < 12; i++) {
          const ang = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 32, Math.sin(ang) * 32);
          ctx.lineTo(Math.cos(ang) * 36, Math.sin(ang) * 36);
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(255, 133, 173, 0.55)' : 'rgba(212, 218, 230, 0.22)';
          ctx.stroke();
        }
        ctx.restore();

        // Inner focus dot
        ctx.fillStyle = 'rgba(92, 225, 230, 0.75)';
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(0);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [report.heatmap.days, report.heatmap.maxDayValue]);

  return (
    <section id="top" className="hero">
      <div className="hero__media" aria-hidden="true">
        <img src={report.heroImage} alt="" className="hero__img" />
        <div className="hero__veil" />
      </div>

      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />

      <div className="viewfinder-frame" aria-hidden="true">
        <span className="vf-corner vf-corner--tl" />
        <span className="vf-corner vf-corner--tr" />
        <span className="vf-corner vf-corner--bl" />
        <span className="vf-corner vf-corner--br" />
        <div className="vf-telemetry">
          <span>M3 · 50MM F/1.4</span>
          <span className="vf-telemetry__accent">{report.heatmap.activeDays} FRAMES</span>
          <span className="vf-telemetry__cyan">PEAK 23:00</span>
          <span>{report.dateRange}</span>
        </div>
      </div>

      <div className="container">
        <div className="hero__content">
          <div className="hero__eyebrow">
            <span className="hero__eyebrow-line" aria-hidden="true" />
            <span>EXPOSURE · L3THEEDEN × AI</span>
          </div>

          <h1 className="hero__title">
            {report.title}
            <span className="hero__year-script">Chronicle {report.year}</span>
          </h1>

          <p className="hero__subtitle">{report.subtitle}</p>

          <div className="hero__actions">
            <button type="button" className="shutter-btn" onClick={onEnterChronicle}>
              <Aperture size={18} aria-hidden="true" />
              按下快门，回看 {report.year}
            </button>

            <button type="button" className="ghost-link" onClick={onJumpToLetter}>
              <Mail size={15} aria-hidden="true" />
              直接读岁末长信
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
