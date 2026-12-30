import { useEffect, useMemo, useRef, useState } from 'react';
import type { AnnualReport } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { prefersReducedMotion } from '../lib/motion';

interface FilmStripProps {
  report: AnnualReport;
}

const MONTH_EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/**
 * 十二格底片 — a pinned, horizontally advancing 35mm strip. Each month is a frame
 * printed as a negative; the frame in the gate develops into a positive.
 */
export function FilmStrip({ report }: FilmStripProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const activeRef = useRef(0);
  const year = Number(report.year);

  const months = useMemo(() => {
    let offset = 0;
    return report.monthly.map((m, i) => {
      const daysIn = new Date(Date.UTC(year, i + 1, 0)).getUTCDate();
      const days = report.heatmap.days.slice(offset, offset + daysIn);
      offset += daysIn;
      const lit = days.filter((d) => d > 0).length;
      return { ...m, days, lit, note: report.frames?.[i] };
    });
  }, [report.monthly, report.heatmap.days, report.frames, year]);

  const maxDay = report.heatmap.maxDayValue;
  const maxMonth = Math.max(...report.monthly.map((m) => m.total), 1);

  const changeActive = (i: number) => {
    if (i === activeRef.current) return;
    activeRef.current = i;
    setActive(i);
    soundscape.playFilmAdvance();
  };

  // desktop: pin + translate the strip with vertical scroll
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const mq = window.matchMedia('(min-width: 900px)');
    let raf = 0;
    let dist = 0;

    const measure = () => {
      const canPin = mq.matches && !prefersReducedMotion();
      setPinned(canPin);
      if (!canPin) {
        section.style.height = '';
        track.style.transform = '';
        return;
      }
      dist = Math.max(0, track.scrollWidth - window.innerWidth + window.innerWidth * 0.08);
      section.style.height = `${window.innerHeight + dist}px`;
      update();
    };

    const update = () => {
      raf = 0;
      if (!mq.matches || prefersReducedMotion()) return;
      const r = section.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, dist)));
      track.style.transform = `translate3d(${(-p * dist).toFixed(1)}px,0,0)`;
      section.style.setProperty('--fp', p.toFixed(4));
      // which frame sits in the gate (viewport centre)?
      const frames = track.querySelectorAll<HTMLElement>('.frame');
      const mid = window.innerWidth / 2;
      let best = 0;
      let bestD = Infinity;
      frames.forEach((f, i) => {
        const fr = f.getBoundingClientRect();
        const d = Math.abs(fr.left + fr.width / 2 - mid);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (r.top < window.innerHeight * 0.5 && r.bottom > window.innerHeight * 0.5) changeActive(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    mq.addEventListener('change', measure);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', onScroll);
      mq.removeEventListener('change', measure);
      if (raf) cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // mobile: native horizontal scroll, develop whichever frame is centred
  useEffect(() => {
    if (pinned) return;
    const track = trackRef.current;
    if (!track) return;
    const frames = Array.from(track.querySelectorAll<HTMLElement>('.frame'));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) changeActive(frames.indexOf(e.target as HTMLElement));
        });
      },
      { root: track.parentElement, threshold: 0.65 }
    );
    frames.forEach((f) => io.observe(f));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinned]);

  const cur = months[active];

  return (
    <section
      id="frames"
      ref={sectionRef}
      className={`filmstrip ${pinned ? 'filmstrip--pinned' : ''}`}
      aria-label="十二格底片：逐月回看"
    >
      <div className="filmstrip__pin">
        <div className="container filmstrip__head">
          <div>
            <div className="section-kicker">
              <span className="section-kicker__dot" aria-hidden="true" />
              <span>CONTACT STRIP · 十二格底片</span>
            </div>
            <h2 className="section-title">一年，刚好卷满十二格</h2>
          </div>
          <div className="filmstrip__counter" aria-live="polite">
            <span className="filmstrip__counter-label">FRAME</span>
            <span className="filmstrip__counter-num">
              <span key={active} className="filmstrip__counter-roll">
                {String(active + 1).padStart(2, '0')}
              </span>
            </span>
            <span className="filmstrip__counter-total">/ 12</span>
          </div>
        </div>

        <div className="filmstrip__gate">
          <div className="filmstrip__viewport">
            <div className="filmstrip__track" ref={trackRef}>
              {months.map((m, i) => {
                const isActive = i === active;
                const glow = m.total / maxMonth;
                return (
                  <figure
                    key={m.month}
                    className={`frame ${isActive ? 'frame--active' : ''}`}
                    style={{ ['--glow' as string]: glow.toFixed(3) }}
                    data-cursor="hover"
                    data-cursor-label="显影"
                    onMouseEnter={() => !pinned && changeActive(i)}
                  >
                    <div className="frame__edge frame__edge--top" aria-hidden="true">
                      <span>EDEN 3200</span>
                      <span>
                        {i + 1}
                        <i>▸</i>
                        {i + 1}A
                      </span>
                    </div>
                    <div className="frame__image">
                      <svg viewBox="0 0 310 200" preserveAspectRatio="none" aria-hidden="true">
                        <defs>
                          <radialGradient id={`fg-${i}`} cx="72%" cy="30%" r="80%">
                            <stop offset="0%" stopColor={`rgba(242,73,124,${0.1 + glow * 0.45})`} />
                            <stop offset="55%" stopColor="rgba(30,36,52,0.6)" />
                            <stop offset="100%" stopColor="#0b0d12" />
                          </radialGradient>
                          <linearGradient id={`fb-${i}`} x1="0" y1="1" x2="0" y2="0">
                            <stop offset="0%" stopColor="#b82d5a" />
                            <stop offset="100%" stopColor="#ffb3cb" />
                          </linearGradient>
                        </defs>
                        <rect width="310" height="200" fill={`url(#fg-${i})`} />
                        <line x1="0" y1="168" x2="310" y2="168" stroke="rgba(212,218,230,0.16)" />
                        {m.days.map((v, d) => {
                          const bw = 310 / m.days.length;
                          const h = v > 0 ? 6 + (Math.log1p(v) / Math.log1p(maxDay)) * 128 : 1.5;
                          return (
                            <rect
                              key={d}
                              x={d * bw + bw * 0.22}
                              y={168 - h}
                              width={bw * 0.56}
                              height={h}
                              rx={1}
                              fill={v > 0 ? `url(#fb-${i})` : 'rgba(212,218,230,0.18)'}
                              opacity={v > 0 ? 0.95 : 1}
                            />
                          );
                        })}
                      </svg>
                      <span className="frame__month">{String(i + 1).padStart(2, '0')}</span>
                      <span className="frame__en">{MONTH_EN[i]}</span>
                      <span className="frame__total">
                        {m.total}
                        <small>轮</small>
                      </span>
                      <span className="frame__lit">{m.lit} 天亮灯</span>
                    </div>
                    <div className="frame__edge frame__edge--bottom" aria-hidden="true">
                      <span>{report.year}</span>
                      <span>◂ {String(i + 1).padStart(2, '0')}</span>
                    </div>
                    <figcaption className="frame__caption">
                      <strong>{m.note?.title ?? m.label}</strong>
                      <span>{m.note?.caption ?? ''}</span>
                    </figcaption>
                  </figure>
                );
              })}
              <div className="frame frame--leader" aria-hidden="true">
                <span>END OF ROLL</span>
                <span>2027 →</span>
              </div>
            </div>
          </div>
        </div>

        <div className="container filmstrip__foot">
          <div className="filmstrip__readout">
            <span className="mono">{cur.month}</span>
            <span>
              Claude Code <b>{cur.claude}</b>
            </span>
            <span>
              Codex <b>{cur.codex}</b>
            </span>
            {cur.antigravity > 0 ? (
              <span>
                Antigravity <b>{cur.antigravity}</b>
              </span>
            ) : null}
          </div>
          <div className="filmstrip__progress" aria-hidden="true">
            {months.map((m, i) => (
              <span key={m.month} className={i <= active ? 'is-on' : ''} />
            ))}
          </div>
          <div className="filmstrip__hint">{pinned ? '继续向下滚动，胶片会一格一格地走过取景窗' : '左右滑动胶片'}</div>
        </div>
      </div>
    </section>
  );
}
