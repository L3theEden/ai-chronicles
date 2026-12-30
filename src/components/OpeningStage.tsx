import { useEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import type { AnnualReport } from '../years/types';

interface OpeningStageProps {
  report: AnnualReport;
}

export function OpeningStage({ report }: OpeningStageProps) {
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

    // Deterministically map active 2026 days onto gentle nocturnal stars
    const stars = activePoints.map((pt, i) => {
      const seed = (pt.idx * 2654435761) % 10000;
      const nx = (seed % 940) / 1000 + 0.03;
      const ny = ((Math.floor(seed / 13) % 720) / 1000) + 0.06;
      const intensity = Math.min(1, Math.log1p(pt.val) / Math.log1p(report.heatmap.maxDayValue));
      return {
        nx,
        ny,
        r: 1.0 + intensity * 1.9,
        alpha: 0.22 + intensity * 0.55,
        ember: intensity > 0.68,
        phase: (i * 0.73) % (Math.PI * 2),
      };
    });

    const render = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        const twinkle = prefersReduced ? 1 : 0.78 + 0.22 * Math.sin(t * 0.0008 + s.phase);
        const x = s.nx * width;
        const y = s.ny * height;
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.ember
          ? `rgba(232, 106, 51, ${(s.alpha * twinkle).toFixed(3)})`
          : `rgba(220, 232, 246, ${(s.alpha * 0.65 * twinkle).toFixed(3)})`;
        ctx.fill();
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(render);
      }
    };

    render(0);

    return () => {
      window.removeEventListener('resize', resize);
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

      <div className="container">
        <div className="hero__content">
          <h1 className="hero__title">
            {report.title} {report.year}
          </h1>
          <p className="hero__subtitle">{report.subtitle}</p>
          <div className="hero__actions">
            <a href="#pulse" className="primary-btn">
              翻开 {report.year} 年度档案
              <ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
