import { useEffect, useRef, useState } from 'react';
import { Aperture, Mail } from 'lucide-react';
import type { AnnualReport } from '../years/types';
import { prefersReducedMotion, useScrollVar } from '../lib/motion';

interface OpeningStageProps {
  report: AnnualReport;
  ready: boolean;
  onEnterChronicle: () => void;
  onJumpToLetter: () => void;
}

function LiveClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  return (
    <span className="vf-clock">
      <i className="vf-rec" aria-hidden="true" />
      {hh}
      <b>:</b>
      {mm}
      <b>:</b>
      {ss}
    </span>
  );
}

export function OpeningStage({ report, ready, onEnterChronicle, onJumpToLetter }: OpeningStageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const [focused, setFocused] = useState(false);
  const parallaxRef = useRef({ x: 0 });

  useScrollVar(sectionRef, '--hp', 'leave');

  // pointer parallax + rangefinder double-image focus on the title
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion()) return;
    let raf = 0;
    const target = { x: 0, y: 0, f: 14 };
    const cur = { x: 0, y: 0, f: 14 };
    let wasFocused = false;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      if (e.clientY > r.bottom) return;
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      const t = titleRef.current?.getBoundingClientRect();
      if (t) {
        const dx = e.clientX - (t.left + t.width * 0.4);
        const dy = e.clientY - (t.top + t.height / 2);
        const d = Math.hypot(dx, dy);
        target.f = Math.min(18, d / 24);
      }
    };
    const loop = () => {
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      cur.f += (target.f - cur.f) * 0.12;
      parallaxRef.current.x = cur.x;
      el.style.setProperty('--px', cur.x.toFixed(4));
      el.style.setProperty('--py', cur.y.toFixed(4));
      el.style.setProperty('--focus', `${cur.f.toFixed(2)}px`);
      const isF = cur.f < 1.2;
      if (isF !== wasFocused) {
        wasFocused = isF;
        setFocused(isF);
      }
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  // rain + 122 bokeh points (one per lit day of the year)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;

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

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduced) raf = requestAnimationFrame(render);
    });
    io.observe(canvas);

    const lit = report.heatmap.days.map((v, i) => ({ v, i })).filter((d) => d.v > 0);
    const bokeh = lit.map((pt, i) => {
      const seed = (pt.i * 2654435761) % 10000;
      const k = Math.min(1, Math.log1p(pt.v) / Math.log1p(report.heatmap.maxDayValue));
      return {
        nx: (seed % 940) / 1000 + 0.03,
        ny: (Math.floor(seed / 13) % 780) / 1000 + 0.08,
        r: 0.8 + k * 2.4,
        a: 0.14 + k * 0.5,
        tone: k > 0.7 ? 0 : k > 0.48 ? 1 : 2,
        phase: (i * 0.61) % (Math.PI * 2),
        drift: 0.00018 + (i % 5) * 0.00004,
        depth: 0.4 + (seed % 7) / 10,
      };
    });

    const drops = Array.from({ length: 150 }, () => ({
      x: Math.random(),
      y: Math.random(),
      len: 10 + Math.random() * 26,
      speed: 0.6 + Math.random() * 1.1,
      a: 0.05 + Math.random() * 0.14,
    }));

    const tones = ['242, 73, 124', '92, 225, 230', '232, 238, 248'];
    let last = 0;

    const render = (t: number) => {
      raf = 0;
      const dt = Math.min(50, t - (last || t));
      last = t;
      ctx.clearRect(0, 0, width, height);
      const sx = parallaxRef.current.x;

      for (const p of bokeh) {
        const tw = reduced ? 1 : 0.7 + 0.3 * Math.sin(t * 0.001 + p.phase);
        const fy = reduced ? 0 : Math.sin(t * p.drift + p.phase) * 8;
        const x = p.nx * width - sx * 14 * p.depth;
        const y = p.ny * height + fy;
        ctx.beginPath();
        ctx.arc(x, y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${tones[p.tone]}, ${(p.a * tw * (p.tone === 2 ? 0.6 : 0.9)).toFixed(3)})`;
        ctx.fill();
      }

      // slanted rain streaks catching the sodium lamps
      ctx.lineWidth = 1;
      for (const d of drops) {
        if (!reduced) {
          d.y += (d.speed * dt) / 900;
          if (d.y > 1.05) {
            d.y = -0.05;
            d.x = Math.random();
          }
        }
        const x = d.x * width;
        const y = d.y * height;
        const g = ctx.createLinearGradient(x, y, x - d.len * 0.18, y + d.len);
        g.addColorStop(0, 'rgba(220,228,240,0)');
        g.addColorStop(1, `rgba(220,228,240,${d.a.toFixed(3)})`);
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - d.len * 0.18, y + d.len);
        ctx.stroke();
      }

      if (!reduced && visible) raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [report.heatmap.days, report.heatmap.maxDayValue]);

  const titleChars = Array.from(report.title);

  return (
    <section id="top" ref={sectionRef} className={`hero ${ready ? 'hero--ready' : ''}`}>
      <div className="hero__media" aria-hidden="true">
        <img src={report.heroImage} alt="" className="hero__img" />
        <div className="hero__fog hero__fog--a" />
        <div className="hero__fog hero__fog--b" />
        <div className="hero__lamp" />
        <div className="hero__veil" />
      </div>

      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />

      <div className="viewfinder-frame" aria-hidden="true">
        <span className="vf-corner vf-corner--tl" />
        <span className="vf-corner vf-corner--tr" />
        <span className="vf-corner vf-corner--bl" />
        <span className="vf-corner vf-corner--br" />
        <div className="vf-top">
          <LiveClock />
          <span className="vf-sep" />
          <span>f/1.4</span>
          <span>1/30</span>
          <span>ISO 3200</span>
        </div>
        <div className={`vf-focus ${focused ? 'vf-focus--locked' : ''}`}>
          <span className="vf-focus__box" />
          <span className="vf-focus__txt">{focused ? 'FOCUS ● LOCKED' : 'FOCUS ○ 把光标移向标题对焦'}</span>
        </div>
        <div className="vf-telemetry">
          <span>M3 · 50MM</span>
          <span className="vf-telemetry__accent">{report.heatmap.activeDays} FRAMES LIT</span>
          <span className="vf-telemetry__cyan">PEAK 23:00</span>
          <span>{report.dateRange}</span>
        </div>
        <div className="vf-scale">
          <div className="vf-scale__track">
            {['∞', '10', '5', '3', '2', '1.5', '1.2', '1', '0.9', '0.8', '0.7'].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <i className="vf-scale__needle" />
        </div>
      </div>

      <div className="container hero__container">
        <div className="hero__content">
          <div className="hero__eyebrow">
            <span className="hero__eyebrow-line" aria-hidden="true" />
            <span>EXPOSURE {report.year} · L3THEEDEN × AI</span>
          </div>

          <h1 className="hero__title" ref={titleRef} aria-label={report.title}>
            <span className="hero__title-ghost" aria-hidden="true">
              {report.title}
            </span>
            <span className="hero__title-main" aria-hidden="true">
              {titleChars.map((ch, i) => (
                <span key={i} className="hero__char" style={{ ['--i' as string]: i }}>
                  {ch}
                </span>
              ))}
            </span>
          </h1>
          <div className="hero__year-script" aria-hidden="true">
            <span>Chronicle</span>
            <span className="hero__year-digits">{report.year}</span>
          </div>

          <p className="hero__subtitle">{report.subtitle}</p>

          <div className="hero__actions">
            <button
              type="button"
              className="shutter-btn"
              data-magnetic
              data-cursor="hover"
              data-cursor-label="过片"
              onClick={onEnterChronicle}
            >
              <span className="shutter-btn__shine" aria-hidden="true" />
              <Aperture size={18} aria-hidden="true" className="shutter-btn__icon" />
              按下快门，回看 {report.year}
            </button>

            <button type="button" className="ghost-link" data-magnetic onClick={onJumpToLetter}>
              <Mail size={15} aria-hidden="true" />
              先读那封信
            </button>
          </div>
        </div>
      </div>

      <button type="button" className="hero__scrollcue" onClick={onEnterChronicle} aria-label="向下滚动">
        <span className="hero__scrollcue-line" />
        <span className="hero__scrollcue-txt">SCROLL · 过片</span>
      </button>
    </section>
  );
}
