import { memo, useEffect, useRef, useState } from 'react';
import { Aperture, Mail } from 'lucide-react';
import type { AnnualReport } from '../years/types';
import { prefersReducedMotion, subscribeScroll } from '../lib/motion';
import { soundscape } from '../lib/soundscape';

interface OpeningStageProps {
  report: AnnualReport;
  ready: boolean;
  onEnterChronicle: () => void;
  onJumpToLetter: () => void;
}

function LiveClock({ active }: { active: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!active) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [active]);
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

function createBokehSprite(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const g = c.getContext('2d');
  if (g) {
    const rad = g.createRadialGradient(12, 12, 1, 12, 12, 11);
    rad.addColorStop(0, `rgba(${rgb}, 0.95)`);
    rad.addColorStop(0.45, `rgba(${rgb}, 0.45)`);
    rad.addColorStop(1, `rgba(${rgb}, 0)`);
    g.fillStyle = rad;
    g.fillRect(0, 0, 24, 24);
  }
  return c;
}

export const OpeningStage = memo(function OpeningStage({
  report,
  ready,
  onEnterChronicle,
  onJumpToLetter,
}: OpeningStageProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLSpanElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const scaleTrackRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLButtonElement | null>(null);

  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(true);
  const parallaxRef = useRef({ x: 0, y: 0, hp: 0 });

  const active = ready && inView;

  // Observe Hero viewport visibility so offscreen animations & loops sleep at 0% CPU
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Unified Lenis-synchronized scroll parallax (direct leaf transforms, 0 CSS var cascades)
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || prefersReducedMotion()) return;
    let heroH = el.offsetHeight || window.innerHeight;
    let lastHp = -1;

    const applyScroll = (scrollY: number) => {
      const hp = Math.min(1, Math.max(0, scrollY / Math.max(1, heroH)));
      if (hp === lastHp) return;
      lastHp = hp;
      parallaxRef.current.hp = hp;

      const { x, y } = parallaxRef.current;
      if (mediaRef.current) {
        mediaRef.current.style.transform = `translate3d(${(x * -14).toFixed(1)}px, ${(
          y * -10 +
          hp * 86
        ).toFixed(1)}px, 0) scale(${(1.04 + hp * 0.08).toFixed(4)})`;
      }
      if (hudRef.current) {
        hudRef.current.style.opacity = String(Math.max(0, 1 - hp * 1.45).toFixed(3));
      }
      if (contentRef.current) {
        contentRef.current.style.transform = `translate3d(0, ${(-hp * 36).toFixed(1)}px, 0)`;
        contentRef.current.style.opacity = String(Math.max(0, 1 - hp * 1.15).toFixed(3));
      }
      if (scrollCueRef.current) {
        scrollCueRef.current.style.opacity = String(Math.max(0, 1 - hp * 3.5).toFixed(3));
      }
    };

    const onResize = () => {
      heroH = el.offsetHeight || window.innerHeight;
      applyScroll(window.scrollY);
    };

    applyScroll(window.scrollY);
    const unsub = subscribeScroll(applyScroll);
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      unsub();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Sleeping pointer parallax + Leica coincidence rangefinder focus lock
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !active || prefersReducedMotion()) return;

    let raf = 0;
    const target = { x: 0, y: 0, f: 11 };
    const cur = { x: parallaxRef.current.x, y: parallaxRef.current.y, f: 11 };
    let wasFocused = false;
    let cachedTitle = titleRef.current?.getBoundingClientRect() ?? null;
    let cachedBottom = el.getBoundingClientRect().bottom;

    const refreshRects = () => {
      cachedTitle = titleRef.current?.getBoundingClientRect() ?? null;
      cachedBottom = el.getBoundingClientRect().bottom;
    };

    const loop = () => {
      const dx = target.x - cur.x;
      const dy = target.y - cur.y;
      const df = target.f - cur.f;
      cur.x += dx * 0.08;
      cur.y += dy * 0.08;
      cur.f += df * 0.14;

      parallaxRef.current.x = cur.x;
      parallaxRef.current.y = cur.y;
      const hp = parallaxRef.current.hp;

      if (mediaRef.current) {
        mediaRef.current.style.transform = `translate3d(${(cur.x * -14).toFixed(1)}px, ${(
          cur.y * -10 +
          hp * 86
        ).toFixed(1)}px, 0) scale(${(1.04 + hp * 0.08).toFixed(4)})`;
      }
      if (ghostRef.current) {
        ghostRef.current.style.transform = `translate3d(${cur.f.toFixed(2)}px, ${(-cur.f * 0.18).toFixed(2)}px, 0)`;
        ghostRef.current.style.opacity = Math.min(0.42, cur.f * 0.032).toFixed(3);
      }
      if (scaleTrackRef.current) {
        // Couple rangefinder distance track directly to focus distance
        const focusShift = (cur.f / 18 - 0.5) * -42;
        scaleTrackRef.current.style.transform = `translate3d(${focusShift.toFixed(1)}px, 0, 0)`;
      }

      const isF = cur.f < 1.0;
      if (isF !== wasFocused) {
        wasFocused = isF;
        setFocused(isF);
        if (isF) soundscape.playFocusLock();
      }

      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001 || Math.abs(df) > 0.03) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = 0;
      }
    };

    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.clientY > cachedBottom) return;
      target.x = (e.clientX / window.innerWidth - 0.5) * 2;
      target.y = (e.clientY / window.innerHeight - 0.5) * 2;
      if (cachedTitle) {
        const dx = e.clientX - (cachedTitle.left + cachedTitle.width * 0.44);
        const dy = e.clientY - (cachedTitle.top + cachedTitle.height * 0.5);
        const d = Math.hypot(dx, dy);
        // Magnetic snap dead-zone inside 34px so rangefinder locks dead-sharp
        target.f = d < 34 ? 0 : Math.min(18, (d - 34) / 22);
      }
      wake();
    };

    wake();
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('resize', refreshRects, { passive: true });
    const unsub = subscribeScroll(refreshRects);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', refreshRects);
      unsub();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active]);

  // Zero-allocation batched rain + pre-rendered bokeh sprites canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let raf = 0;

    const sprites = [
      createBokehSprite('242, 73, 124'),
      createBokehSprite('92, 225, 230'),
      createBokehSprite('232, 238, 248'),
    ];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const lit = report.heatmap.days.map((v, i) => ({ v, i })).filter((d) => d.v > 0);
    const bokeh = lit.map((pt, i) => {
      const seed = (pt.i * 2654435761) % 10000;
      const k = Math.min(1, Math.log1p(pt.v) / Math.log1p(report.heatmap.maxDayValue));
      return {
        nx: (seed % 940) / 1000 + 0.03,
        ny: (Math.floor(seed / 13) % 780) / 1000 + 0.08,
        s: 3.4 + k * 6.2,
        a: 0.16 + k * 0.48,
        tone: k > 0.7 ? 0 : k > 0.48 ? 1 : 2,
        phase: (i * 0.61) % (Math.PI * 2),
        drift: 0.00018 + (i % 5) * 0.00004,
        depth: 0.4 + (seed % 7) / 10,
      };
    });

    const isNarrow = window.innerWidth < 760;
    const dropCount = isNarrow ? 48 : 96;
    const buckets: { x: number; y: number; len: number; speed: number }[][] = [[], [], []];
    for (let i = 0; i < dropCount; i++) {
      buckets[i % 3].push({
        x: Math.random(),
        y: Math.random(),
        len: 12 + Math.random() * 24,
        speed: 0.62 + Math.random() * 1.05,
      });
    }
    const bucketAlphas = [0.055, 0.105, 0.165];
    let last = 0;

    const render = (t: number) => {
      raf = 0;
      const dt = Math.min(50, t - (last || t));
      last = t;
      ctx.clearRect(0, 0, width, height);
      const sx = parallaxRef.current.x;

      // 1. 122 lit-day bokeh via pre-rendered sprites (0 string/gradient allocs)
      for (let i = 0; i < bokeh.length; i++) {
        const p = bokeh[i];
        const tw = reduced ? 1 : 0.72 + 0.28 * Math.sin(t * 0.001 + p.phase);
        const fy = reduced ? 0 : Math.sin(t * p.drift + p.phase) * 7;
        const x = p.nx * width - sx * 14 * p.depth;
        const y = p.ny * height + fy;
        ctx.globalAlpha = p.a * tw * (p.tone === 2 ? 0.62 : 0.92);
        ctx.drawImage(sprites[p.tone], x - p.s, y - p.s, p.s * 2, p.s * 2);
      }

      // 2. Batched 2-pass rain streaks (6 strokes total instead of 150 gradients!)
      ctx.lineWidth = 1;
      for (let b = 0; b < 3; b++) {
        const list = buckets[b];
        const baseA = bucketAlphas[b];

        // Tail pass (softer upper half)
        ctx.globalAlpha = baseA * 0.4;
        ctx.strokeStyle = '#dce4f0';
        ctx.beginPath();
        for (let i = 0; i < list.length; i++) {
          const d = list[i];
          if (!reduced) {
            d.y += (d.speed * dt) / 900;
            if (d.y > 1.05) {
              d.y = -0.05;
              d.x = Math.random();
            }
          }
          const x = d.x * width;
          const y = d.y * height;
          ctx.moveTo(x, y);
          ctx.lineTo(x - d.len * 0.09, y + d.len * 0.5);
        }
        ctx.stroke();

        // Head pass (crisper lower half catching streetlamps)
        ctx.globalAlpha = baseA;
        ctx.beginPath();
        for (let i = 0; i < list.length; i++) {
          const d = list[i];
          const x = d.x * width;
          const y = d.y * height;
          ctx.moveTo(x - d.len * 0.09, y + d.len * 0.5);
          ctx.lineTo(x - d.len * 0.18, y + d.len);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (!reduced && active && !document.hidden) {
        raf = requestAnimationFrame(render);
      }
    };

    const onVisibility = () => {
      if (!document.hidden && active && !reduced && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(render);
      }
    };

    if (active) {
      raf = requestAnimationFrame(render);
    } else {
      render(0);
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [active, report.heatmap.days, report.heatmap.maxDayValue]);

  const titleChars = Array.from(report.title);

  return (
    <section
      id="top"
      ref={sectionRef}
      className={`hero ${ready ? 'hero--ready' : ''} ${active ? 'hero--active' : ''}`}
    >
      <div ref={mediaRef} className="hero__media" aria-hidden="true">
        <img
          src={report.heroImage}
          alt=""
          width={1344}
          height={756}
          fetchPriority="high"
          decoding="async"
          className="hero__img"
        />
        <div className="hero__fog hero__fog--a" />
        <div className="hero__fog hero__fog--b" />
        <div className="hero__lamp" />
        <div className="hero__veil" />
      </div>

      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />

      <div ref={hudRef} className="viewfinder-frame" aria-hidden="true">
        <span className="vf-corner vf-corner--tl" />
        <span className="vf-corner vf-corner--tr" />
        <span className="vf-corner vf-corner--bl" />
        <span className="vf-corner vf-corner--br" />
        <div className="vf-top">
          <LiveClock active={active} />
          <span className="vf-sep" />
          <span>f/1.4</span>
          <span>1/30</span>
          <span>ISO 3200</span>
        </div>
        <div className={`vf-focus ${focused ? 'vf-focus--locked' : ''}`}>
          <span className="vf-focus__box" />
          <span className="vf-focus__txt">
            {focused ? 'FOCUS ● LOCKED' : 'FOCUS ○ 把光标移向标题对焦'}
          </span>
        </div>
        <div className="vf-telemetry">
          <span>M3 · 50MM</span>
          <span className="vf-telemetry__accent">{report.heatmap.activeDays} FRAMES LIT</span>
          <span className="vf-telemetry__cyan">PEAK 23:00</span>
          <span>{report.dateRange}</span>
        </div>
        <div className="vf-scale">
          <div ref={scaleTrackRef} className="vf-scale__track">
            {['∞', '10', '5', '3', '2', '1.5', '1.2', '1', '0.9', '0.8', '0.7'].map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <i className="vf-scale__needle" />
        </div>
      </div>

      <div className="container hero__container">
        <div ref={contentRef} className="hero__content">
          <div className="hero__eyebrow">
            <span className="hero__eyebrow-line" aria-hidden="true" />
            <span>EXPOSURE {report.year} · L3THEEDEN × AI</span>
          </div>

          <h1 className="hero__title" ref={titleRef} aria-label={report.title}>
            <span ref={ghostRef} className="hero__title-ghost" aria-hidden="true">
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

      <button
        ref={scrollCueRef}
        type="button"
        className="hero__scrollcue"
        onClick={onEnterChronicle}
        aria-label="向下滚动"
      >
        <span className="hero__scrollcue-line" />
        <span className="hero__scrollcue-txt">SCROLL · 过片</span>
      </button>
    </section>
  );
});
