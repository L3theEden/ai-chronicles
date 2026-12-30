import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AnnualReport } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { prefersReducedMotion } from '../lib/motion';

interface FilmStripProps {
  report: AnnualReport;
}

const MONTH_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/**
 * CONTACT STRIP · 十二格底片
 * Un-trapped 35mm darkroom light-table rail with damped-spring physics:
 * - Zero vertical scroll hijacking; natural section height
 * - Supports mouse/touch drag with inertia, trackpad horizontal swipe / Shift+Wheel,
 *   Leica mechanical advance levers, click-to-center frame, scrubbable 12-month
 *   mini-histogram bar, and keyboard arrows.
 * - Pure GPU opacity/transform exposure transition & 0% CPU at rest.
 */
export const FilmStrip = memo(function FilmStrip({ report }: FilmStripProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const ribbonRef = useRef<HTMLDivElement | null>(null);
  const firstFrameRef = useRef<HTMLElement | null>(null);
  const secondFrameRef = useRef<HTMLElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);

  const [active, setActive] = useState(0);
  const [draggingUi, setDraggingUi] = useState(false);
  const [loupeDay, setLoupeDay] = useState<{ date: string; val: number; note: string | null } | null>(
    null
  );

  const year = Number(report.year);

  const months = useMemo(() => {
    let offset = 0;
    return report.monthly.map((m, i) => {
      const daysIn = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
      const days = report.heatmap.days.slice(offset, offset + daysIn);
      offset += daysIn;
      const lit = days.filter((d) => d > 0).length;
      return { ...m, monthIdx: i, days, lit, note: report.frames?.[i] };
    });
  }, [report.monthly, report.heatmap.days, report.frames, year]);

  const maxDay = report.heatmap.maxDayValue;
  const maxMonth = Math.max(...report.monthly.map((m) => m.total), 1);
  const minNonZeroMonth = Math.min(
    ...report.monthly.map((m) => (m.total > 0 ? m.total : Infinity))
  );

  // Mutable physics state (zero React state churn during 120fps drag/spring)
  const physRef = useRef({
    x: 0,
    targetX: 0,
    vx: 0,
    step: 398,
    minX: -11 * 398,
    dragging: false,
    moved: false,
    startX: 0,
    startPhysX: 0,
    lastClientX: 0,
    lastT: 0,
    raf: 0,
    wheelSnapTimer: 0,
    activeIdx: 0,
    count: 12,
  });

  const applyTransform = useCallback((x: number) => {
    if (ribbonRef.current) {
      ribbonRef.current.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
    }
  }, []);

  const syncActiveIndex = useCallback((x: number, audioMode: 'none' | 'drag' | 'select') => {
    const p = physRef.current;
    const next = Math.min(p.count - 1, Math.max(0, Math.round(-x / Math.max(1, p.step))));
    if (next !== p.activeIdx) {
      p.activeIdx = next;
      setActive(next);
      setLoupeDay(null);
      if (audioMode === 'drag') {
        soundscape.playFilmDragTick(next, Math.min(1, Math.abs(p.vx) / 1400));
      } else if (audioMode === 'select') {
        soundscape.playFilmAdvance();
      }
    }
  }, []);

  const startLoop = useCallback(
    (audioMode: 'none' | 'drag' | 'select' = 'drag') => {
      const p = physRef.current;
      if (p.raf) return;
      let last = performance.now();
      const stiffness = 215;
      const damping = 25;

      const tick = (now: number) => {
        const dt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
        last = now;

        if (!p.dragging) {
          const force = (p.targetX - p.x) * stiffness;
          p.vx = (p.vx + force * dt) * Math.exp(-damping * dt);
          p.x += p.vx * dt;
          applyTransform(p.x);
          syncActiveIndex(p.x, audioMode);

          if (Math.abs(p.targetX - p.x) < 0.25 && Math.abs(p.vx) < 0.6) {
            p.x = p.targetX;
            p.vx = 0;
            applyTransform(p.x);
            syncActiveIndex(p.x, 'none');
            p.raf = 0;
            return;
          }
        }
        p.raf = requestAnimationFrame(tick);
      };
      p.raf = requestAnimationFrame(tick);
    },
    [applyTransform, syncActiveIndex]
  );

  const goTo = useCallback(
    (index: number, sound: 'advance' | 'select' | 'none' = 'advance') => {
      const p = physRef.current;
      const clamped = Math.min(p.count - 1, Math.max(0, index));
      const changed = clamped !== p.activeIdx;
      p.targetX = -clamped * p.step;
      if (prefersReducedMotion()) {
        p.x = p.targetX;
        p.vx = 0;
        applyTransform(p.x);
      } else {
        startLoop('none');
      }
      if (changed) {
        p.activeIdx = clamped;
        setActive(clamped);
        setLoupeDay(null);
        if (sound === 'select') soundscape.playFilmSelect(clamped);
        else if (sound === 'advance') soundscape.playFilmAdvance();
      }
    },
    [applyTransform, startLoop]
  );

  // Measure frame step cleanly via ResizeObserver (0px drift across any viewport)
  useEffect(() => {
    const vp = viewportRef.current;
    const frame = firstFrameRef.current;
    if (!vp || !frame) return;

    const p = physRef.current;
    p.count = months.length;

    const measure = () => {
      const f0 = firstFrameRef.current;
      const f1 = secondFrameRef.current;
      const fw = f0?.offsetWidth || 380;
      const measuredStep = f0 && f1 ? f1.offsetLeft - f0.offsetLeft : fw + 18;
      p.step = measuredStep > 0 ? measuredStep : fw + 18;
      p.minX = -(p.count - 1) * p.step;
      p.targetX = -p.activeIdx * p.step;
      p.x = p.targetX;
      p.vx = 0;
      applyTransform(p.x);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(vp);
    ro.observe(frame);
    return () => {
      ro.disconnect();
      if (p.raf) cancelAnimationFrame(p.raf);
      if (p.wheelSnapTimer) window.clearTimeout(p.wheelSnapTimer);
    };
  }, [months.length, applyTransform, report.year]);

  // Reset cleanly on year switch
  useEffect(() => {
    goTo(0, 'none');
  }, [report.year, goTo]);

  // Trackpad horizontal two-finger swipe + Shift+Wheel (never blocks vertical scrolling!)
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      const horizontal =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15 || (e.shiftKey && Math.abs(e.deltaY) > 0);
      if (!horizontal) return;
      e.preventDefault();
      const p = physRef.current;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const nextTarget = p.targetX - delta * 1.05;
      // Soft rubber-band outside bounds
      if (nextTarget > 0) p.targetX = nextTarget * 0.25;
      else if (nextTarget < p.minX) p.targetX = p.minX + (nextTarget - p.minX) * 0.25;
      else p.targetX = nextTarget;

      startLoop('drag');

      if (p.wheelSnapTimer) window.clearTimeout(p.wheelSnapTimer);
      p.wheelSnapTimer = window.setTimeout(() => {
        const snappedIdx = Math.min(p.count - 1, Math.max(0, Math.round(-p.targetX / p.step)));
        p.targetX = -snappedIdx * p.step;
        startLoop('none');
      }, 145);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [startLoop]);

  // Pointer drag with inertia
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button')) return;
    const p = physRef.current;
    p.dragging = true;
    p.moved = false;
    p.startX = e.clientX;
    p.startPhysX = p.x;
    p.lastClientX = e.clientX;
    p.lastT = performance.now();
    p.vx = 0;
    if (p.wheelSnapTimer) window.clearTimeout(p.wheelSnapTimer);
    setDraggingUi(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = physRef.current;
    if (!p.dragging) return;
    const dxTotal = e.clientX - p.startX;
    if (Math.abs(dxTotal) > 6) p.moved = true;

    const now = performance.now();
    const dt = Math.max(0.004, (now - p.lastT) / 1000);
    const instVx = (e.clientX - p.lastClientX) / dt;
    p.vx = p.vx * 0.65 + instVx * 0.35;
    p.lastClientX = e.clientX;
    p.lastT = now;

    let nextX = p.startPhysX + dxTotal;
    if (nextX > 0) nextX *= 0.28;
    else if (nextX < p.minX) nextX = p.minX + (nextX - p.minX) * 0.28;

    p.x = nextX;
    p.targetX = nextX;
    applyTransform(nextX);
    syncActiveIndex(nextX, 'drag');
  };

  const finishDrag = () => {
    const p = physRef.current;
    if (!p.dragging) return;
    p.dragging = false;
    setDraggingUi(false);

    // Project inertia and snap magnetically to nearest frame center
    const projected = p.x + p.vx * 0.19;
    const targetIdx = Math.min(p.count - 1, Math.max(0, Math.round(-projected / p.step)));
    p.targetX = -targetIdx * p.step;
    startLoop('drag');
  };

  // Interactive 12-month mini-histogram pointer scrubbing
  const scrubToClientX = (clientX: number, sound: 'select' | 'drag') => {
    const el = scrubberRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / Math.max(1, r.width)));
    const idx = Math.min(months.length - 1, Math.floor(ratio * months.length));
    goTo(idx, sound === 'select' ? 'select' : 'none');
    if (sound === 'drag') soundscape.playFilmDragTick(idx, 0.45);
  };

  const cur = months[active] ?? months[0];
  const sumTools = Math.max(1, cur.claude + cur.codex + cur.antigravity);

  return (
    <section id="frames" className="filmstrip" aria-label="十二格底片：逐月回看">
      {/* One shared SVG bar gradient for all 12 frames (eliminates 24 duplicated paint servers) */}
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="film-bar-grad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#b82d5a" />
            <stop offset="100%" stopColor="#ffb3cb" />
          </linearGradient>
        </defs>
      </svg>

      <div className="container filmstrip__head">
        <div>
          <div className="section-kicker">
            <span className="section-kicker__dot" aria-hidden="true" />
            <span>CONTACT STRIP · 十二格底片</span>
          </div>
          <h2 className="section-title">一年，刚好卷满十二格</h2>
        </div>

        <div className="filmstrip__head-right">
          <div className="filmstrip__levers" aria-label="机械过片拨杆">
            <button
              type="button"
              className="film-lever"
              onClick={() => goTo(active - 1, 'advance')}
              disabled={active <= 0}
              aria-label="上一格底片"
              data-magnetic
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <div className="filmstrip__counter" aria-live="polite">
              <span className="filmstrip__counter-label">FRAME</span>
              <span className="filmstrip__counter-num">
                <span key={active} className="filmstrip__counter-roll">
                  {String(active + 1).padStart(2, '0')}
                </span>
              </span>
              <span className="filmstrip__counter-total">/ 12</span>
            </div>
            <button
              type="button"
              className="film-lever"
              onClick={() => goTo(active + 1, 'advance')}
              disabled={active >= months.length - 1}
              aria-label="下一格底片"
              data-magnetic
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div
        className="filmstrip__gate"
        role="region"
        aria-roledescription="carousel"
        aria-label="2026 年十二格胶片灯箱"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            goTo(active + 1, 'advance');
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goTo(active - 1, 'advance');
          } else if (e.key === 'Home') {
            e.preventDefault();
            goTo(0, 'select');
          } else if (e.key === 'End') {
            e.preventDefault();
            goTo(months.length - 1, 'select');
          }
        }}
      >
        {/* Stationary backlit light-table loupe */}
        <div className="filmstrip__loupe" aria-hidden="true">
          <span className="loupe__tri loupe__tri--top">▾</span>
          <span className="loupe__corner loupe__corner--tl" />
          <span className="loupe__corner loupe__corner--tr" />
          <span className="loupe__corner loupe__corner--bl" />
          <span className="loupe__corner loupe__corner--br" />
          <span className="loupe__tri loupe__tri--bottom">▴</span>
        </div>

        <div
          ref={viewportRef}
          className={`filmstrip__viewport ${draggingUi ? 'filmstrip__viewport--drag' : ''}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
        >
          <div ref={ribbonRef} className="filmstrip__ribbon">
            <div className="filmstrip__cells">
              {/* Continuous 35mm sprocket rails running unbroken along the entire strip */}
              <div className="ribbon__sprockets ribbon__sprockets--top" aria-hidden="true" />
              <div className="ribbon__sprockets ribbon__sprockets--bottom" aria-hidden="true" />
              {months.map((m, i) => {
                const isActive = i === active;
                const glow = m.total / maxMonth;
                const isPeak = m.total >= maxMonth * 0.8;
                const isRest = m.total > 0 && m.total === minNonZeroMonth && i === 7;
                return (
                  <figure
                    key={m.month}
                    ref={i === 0 ? firstFrameRef : i === 1 ? secondFrameRef : undefined}
                    className={`frame ${isActive ? 'frame--active' : ''}`}
                    style={{ ['--glow' as string]: glow.toFixed(3) }}
                    data-cursor={isActive ? 'grab' : 'hover'}
                    data-cursor-label={isActive ? '拖拽过片' : '移入取景窗'}
                    onClick={() => {
                      if (physRef.current.moved) return;
                      if (!isActive) goTo(i, 'select');
                    }}
                  >
                    <div className="frame__edge frame__edge--top" aria-hidden="true">
                      <span>EDEN 3200</span>
                      <span>
                        {String(i + 1).padStart(2, '0')}
                        <i>▸</i>
                        {String(i + 1).padStart(2, '0')}A
                      </span>
                    </div>

                    <div
                      className="frame__image"
                      style={{
                        background: `radial-gradient(ellipse 80% 80% at 72% 28%, rgba(242,73,124,${(0.08 + glow * 0.34).toFixed(3)}), rgba(24,30,44,0.52) 55%, #090b10 100%)`,
                      }}
                      onMouseLeave={() => isActive && setLoupeDay(null)}
                    >
                      <div className="frame__inner">
                        <svg
                          viewBox="0 0 310 200"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          onMouseMove={(e) => {
                            if (!isActive) return;
                            const r = e.currentTarget.getBoundingClientRect();
                            const ratio = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width));
                            const dIdx = Math.floor(ratio * m.days.length);
                            const mm = String(i + 1).padStart(2, '0');
                            const dd = String(dIdx + 1).padStart(2, '0');
                            const dateStr = `${report.year}-${mm}-${dd}`;
                            setLoupeDay({
                              date: `${mm}.${dd}`,
                              val: m.days[dIdx] ?? 0,
                              note: report.heatmap.milestones[dateStr] ?? null,
                            });
                          }}
                        >
                          <line x1="0" y1="168" x2="310" y2="168" stroke="rgba(212,218,230,0.16)" />
                          {m.days.map((v, d) => {
                            const bw = 310 / m.days.length;
                            const h = v > 0 ? 6 + (Math.log1p(v) / Math.log1p(maxDay)) * 124 : 1.5;
                            return (
                              <rect
                                key={d}
                                x={d * bw + bw * 0.22}
                                y={168 - h}
                                width={bw * 0.56}
                                height={h}
                                rx={1}
                                fill={v > 0 ? 'url(#film-bar-grad)' : 'rgba(212,218,230,0.18)'}
                              />
                            );
                          })}
                        </svg>

                        <span className="frame__month">{String(i + 1).padStart(2, '0')}</span>
                        <span className="frame__en">{MONTH_EN[i]}</span>
                        {isPeak ? <span className="frame__stamp frame__stamp--peak">PEAK</span> : null}
                        {isRest ? <span className="frame__stamp frame__stamp--rest">REST · 留白</span> : null}
                        <span className="frame__total">
                          {m.total}
                          <small>轮</small>
                        </span>
                        <span className="frame__lit">
                          {isActive && loupeDay
                            ? `${loupeDay.date} · ${loupeDay.val} 轮${loupeDay.note ? ` · ${loupeDay.note}` : ''}`
                            : `${m.lit} 天亮灯`}
                        </span>
                      </div>
                      {/* GPU-only negative-to-positive exposure veil */}
                      <span className="frame__veil" aria-hidden="true" />
                    </div>

                    <div className="frame__edge frame__edge--bottom" aria-hidden="true">
                      <span>{report.year} · SAFETY FILM</span>
                      <span>◂ {String(i + 1).padStart(2, '0')}</span>
                    </div>

                    <figcaption className="frame__caption">
                      <strong>{m.note?.title ?? m.label}</strong>
                      <span>{m.note?.caption ?? ''}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="container filmstrip__foot">
        <div className="filmstrip__telemetry">
          <div className="filmstrip__readout">
            <span className="mono">{cur.month}</span>
            <span>
              <i className="dot dot--rose" aria-hidden="true" />
              Claude Code <b>{cur.claude}</b>
            </span>
            <span>
              <i className="dot dot--cyan" aria-hidden="true" />
              Codex <b>{cur.codex}</b>
            </span>
            {cur.antigravity > 0 ? (
              <span>
                <i className="dot dot--silver" aria-hidden="true" />
                Antigravity <b>{cur.antigravity}</b>
              </span>
            ) : null}
          </div>
          <div className="filmstrip__spectrum" aria-hidden="true">
            <span className="spec spec--rose" style={{ flexGrow: cur.claude / sumTools }} />
            <span className="spec spec--cyan" style={{ flexGrow: cur.codex / sumTools }} />
            <span className="spec spec--silver" style={{ flexGrow: cur.antigravity / sumTools }} />
          </div>
        </div>

        {/* Clickable & drag-scrubbable 12-month mini-histogram */}
        <div
          ref={scrubberRef}
          className="filmstrip__scrubber"
          role="tablist"
          aria-label="点击或滑动快速切换月份"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture?.(e.pointerId);
            scrubToClientX(e.clientX, 'select');
          }}
          onPointerMove={(e) => {
            if (e.buttons === 1) scrubToClientX(e.clientX, 'drag');
          }}
        >
          {months.map((m, i) => {
            const hPct = Math.max(18, Math.round((m.total / maxMonth) * 100));
            return (
              <button
                key={m.month}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`${m.label}，${m.total} 轮`}
                className={`scrub-bar ${i === active ? 'scrub-bar--active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  goTo(i, 'select');
                }}
              >
                <span className="scrub-bar__fill" style={{ height: `${hPct}%` }} />
                <span className="scrub-bar__num">{String(i + 1).padStart(2, '0')}</span>
              </button>
            );
          })}
        </div>

        <div className="filmstrip__hint">拖拽、触控板横滑、点选底片或使用 ← → 键过片</div>
      </div>
    </section>
  );
});
