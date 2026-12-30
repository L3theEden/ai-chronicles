import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { AnnualReport, HighlightStat } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';
import { useCountUpText, useInView } from '../lib/motion';

interface PulseOverviewProps {
  report: AnnualReport;
}

function dayIndexToDateStr(year: string, dayIndex: number): string {
  const y = Number(year);
  const d = new Date(Date.UTC(y, 0, 1 + dayIndex));
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${mm}-${dd}`;
}

function heatColor(val: number, maxVal: number): string {
  if (val <= 0) return 'rgba(212, 218, 230, 0.055)';
  const ratio = Math.log1p(val) / Math.log1p(maxVal);
  if (ratio < 0.28) return '#3a1d2d';
  if (ratio < 0.52) return '#7b2848';
  if (ratio < 0.76) return '#be3665';
  return '#f2497c';
}

function getCircadianAura(hour: number): string {
  if (hour >= 5 && hour <= 7) return 'rgba(92, 225, 230, 0.22)';
  if (hour >= 22 || hour <= 4) return 'rgba(242, 73, 124, 0.24)';
  if (hour >= 18 && hour <= 21) return 'rgba(242, 169, 107, 0.20)';
  return 'rgba(212, 218, 230, 0.16)';
}

const FEATURED_MILESTONES = [
  { idx: 24, label: '01.25 第一枚光斑' },
  { idx: 130, label: '05.11 十五日沸点' },
  { idx: 283, label: '10.11 Eden OS' },
  { idx: 338, label: '12.05 年度沸点' },
  { idx: 341, label: '12.08 五只白龙' },
  { idx: 347, label: '12.14 凌晨孤帆' },
];

const MetricCard = memo(function MetricCard({
  item,
  index,
}: {
  item: HighlightStat;
  index: number;
}) {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.35 });
  const value = useCountUpText(item.value, inView, 1350 + index * 160);
  return (
    <div
      ref={ref}
      className={`metric-card ${inView ? 'metric-card--in' : ''}`}
      data-tilt="6"
      style={{ ['--d' as string]: `${index * 80}ms` }}
    >
      <span className="metric-card__glare" aria-hidden="true" />
      <span className="metric-card__idx" aria-hidden="true">
        {String(index + 1).padStart(2, '0')} / 04
      </span>
      <div className="metric-card__value" aria-label={item.value}>
        {value}
      </div>
      <div className="metric-card__label">{item.label}</div>
      <p className="metric-card__note">{item.note}</p>
    </div>
  );
});

const HeatmapPanel = memo(function HeatmapPanel({
  report,
  visible,
}: {
  report: AnnualReport;
  visible: boolean;
}) {
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(338);
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);

  const calendar = useMemo(() => {
    const yearNum = Number(report.year);
    const jan1Day = (new Date(Date.UTC(yearNum, 0, 1)).getUTCDay() + 6) % 7;
    const monthStarts: { col: number; label: string }[] = [];
    const byMonth: {
      month: number;
      cells: {
        idx: number;
        col: number;
        row: number;
        val: number;
        dateStr: string;
        milestone: string | null;
      }[];
    }[] = Array.from({ length: 12 }, (_, m) => ({ month: m, cells: [] }));

    let lastMonth = -1;
    const flat = report.heatmap.days.map((val, idx) => {
      const d = new Date(Date.UTC(yearNum, 0, 1 + idx));
      const m = d.getUTCMonth();
      const pos = jan1Day + idx;
      const col = Math.floor(pos / 7);
      const row = pos % 7;
      if (m !== lastMonth) {
        monthStarts.push({ col, label: `${m + 1}月` });
        lastMonth = m;
      }
      const dateStr = dayIndexToDateStr(report.year, idx);
      const cell = {
        idx,
        col,
        row,
        val,
        dateStr,
        milestone: report.heatmap.milestones[dateStr] ?? null,
      };
      byMonth[m].cells.push(cell);
      return cell;
    });

    const totalCols = Math.ceil((jan1Day + report.heatmap.days.length) / 7);
    return { flat, byMonth, monthStarts, totalCols };
  }, [report.heatmap.days, report.heatmap.milestones, report.year]);

  const activeCell = calendar.flat[selectedDayIdx] ?? calendar.flat[0];
  const svgW = calendar.totalCols * 15 + 36;
  const svgH = 7 * 15 + 32;
  const selX = 32 + activeCell.col * 15;
  const selY = 22 + activeCell.row * 15;

  const selectDay = (idx: number, centerInScroll = false) => {
    if (idx !== selectedDayIdx) {
      soundscape.playApertureTick(idx);
      setSelectedDayIdx(idx);
    }
    if (centerInScroll && scrollWrapRef.current) {
      const wrap = scrollWrapRef.current;
      const c = calendar.flat[idx];
      if (c && wrap.scrollWidth > wrap.clientWidth) {
        const targetLeft = ((32 + c.col * 15) / svgW) * wrap.scrollWidth - wrap.clientWidth / 2;
        wrap.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }
  };

  // Memoize all 365 cells grouped by 12 months (only 12 opacity transitions, zero per-cell closures!)
  const staticGrid = useMemo(
    () =>
      calendar.byMonth.map((mg) => (
        <g key={mg.month} className="heat-month" style={{ ['--m' as string]: mg.month }}>
          {mg.cells.map((cell) => (
            <rect
              key={cell.idx}
              data-idx={cell.idx}
              x={32 + cell.col * 15}
              y={22 + cell.row * 15}
              width={12}
              height={12}
              rx={2.5}
              fill={heatColor(cell.val, report.heatmap.maxDayValue)}
              stroke={cell.milestone ? 'rgba(255, 133, 173, 0.72)' : 'none'}
              strokeWidth={cell.milestone ? 1 : 0}
              style={{ cursor: 'pointer' }}
            />
          ))}
        </g>
      )),
    [calendar.byMonth, report.heatmap.maxDayValue]
  );

  return (
    <div className={`optical-panel ${visible ? 'optical-panel--develop' : ''}`}>
      <div className="optical-panel__head">
        <h3 className="optical-panel__title">{report.year} 全年 365 日接触印相</h3>
        <div className="optical-panel__readout">
          <strong>{activeCell.dateStr}</strong> · 灯火明暗 {activeCell.val} 轮
          {activeCell.milestone ? ` · ${activeCell.milestone}` : ''}
        </div>
      </div>

      <div className="milestone-pills" aria-label="快速跳转年度节点">
        {FEATURED_MILESTONES.map((m) => (
          <button
            key={m.idx}
            type="button"
            className={`milestone-pill ${selectedDayIdx === m.idx ? 'milestone-pill--active' : ''}`}
            onClick={() => selectDay(m.idx, true)}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div ref={scrollWrapRef} className="heatmap-scroll">
        <svg
          className="heatmap-svg"
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={`${report.year} 年 365 天日历热力图`}
          onMouseMove={(e) => {
            const idxAttr = (e.target as SVGElement).dataset?.idx;
            if (idxAttr !== undefined) {
              const idx = Number(idxAttr);
              if (idx !== selectedDayIdx) setSelectedDayIdx(idx);
            }
          }}
          onClick={(e) => {
            const idxAttr = (e.target as SVGElement).dataset?.idx;
            if (idxAttr !== undefined) selectDay(Number(idxAttr));
          }}
        >
          {calendar.monthStarts.map((m) => (
            <text
              key={m.label}
              x={32 + m.col * 15}
              y={14}
              fill="#7c879c"
              fontSize="11"
              fontFamily="var(--font-sans)"
            >
              {m.label}
            </text>
          ))}

          {[
            { row: 0, text: '一' },
            { row: 2, text: '三' },
            { row: 4, text: '五' },
            { row: 6, text: '日' },
          ].map((w) => (
            <text
              key={w.text}
              x={4}
              y={32 + w.row * 15}
              fill="#7c879c"
              fontSize="11"
              fontFamily="var(--font-sans)"
            >
              {w.text}
            </text>
          ))}

          {/* Hairline optical crosshair guides for active day */}
          <line
            x1={selX + 6}
            y1={20}
            x2={selX + 6}
            y2={svgH - 6}
            stroke="rgba(92,225,230,0.16)"
            strokeWidth="1"
            pointerEvents="none"
          />
          <line
            x1={30}
            y1={selY + 6}
            x2={svgW - 6}
            y2={selY + 6}
            stroke="rgba(242,73,124,0.14)"
            strokeWidth="1"
            pointerEvents="none"
          />

          {staticGrid}

          {/* Single active selection ring (diffs 1 SVG node on hover instead of 365!) */}
          <rect
            x={selX - 0.5}
            y={selY - 0.5}
            width={13}
            height={13}
            rx={3}
            fill="none"
            stroke="#5ce1e6"
            strokeWidth={1.8}
            pointerEvents="none"
          />
        </svg>
      </div>

      <div className="heatmap-legend">
        <span>
          移过任意光格查看当日灯火；带玫红细框的是年度节点（最长连拍 {report.heatmap.longestStreak} 天，
          {report.heatmap.longestStreakRange}）。
        </span>
        <span className="heatmap-scale" aria-hidden="true">
          <span>熄灯</span>
          <span className="heatmap-swatch" style={{ backgroundColor: 'rgba(212, 218, 230, 0.08)' }} />
          <span className="heatmap-swatch" style={{ backgroundColor: '#3a1d2d' }} />
          <span className="heatmap-swatch" style={{ backgroundColor: '#7b2848' }} />
          <span className="heatmap-swatch" style={{ backgroundColor: '#be3665' }} />
          <span className="heatmap-swatch" style={{ backgroundColor: '#f2497c' }} />
          <span>炽亮</span>
        </span>
      </div>
    </div>
  );
});

const CircadianPanel = memo(function CircadianPanel({
  report,
  inView,
}: {
  report: AnnualReport;
  inView: boolean;
}) {
  const [chartMode, setChartMode] = useState<'astrolabe' | 'monthly'>('astrolabe');
  const [selectedHour, setSelectedHour] = useState<number>(report.circadian.peakHour);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number>(11);
  const [handDeg, setHandDeg] = useState<number>((report.circadian.peakHour / 24) * 360);
  const handDegRef = useRef((report.circadian.peakHour / 24) * 360);
  const dialRef = useRef<SVGSVGElement | null>(null);
  const draggingDialRef = useRef(false);

  const maxHour = Math.max(...report.circadian.hourly, 1);
  const maxMonth = Math.max(...report.monthly.map((m) => m.total), 1);
  const activeHourVal = report.circadian.hourly[selectedHour] ?? 0;
  const activeMonthObj = report.monthly[hoveredMonthIdx] ?? report.monthly[11];

  // Shortest-angle midnight wrap-around (23:00 -> 00:00 glides +15° instead of whipping -345°!)
  const selectHour = (h: number) => {
    const wrapped = ((h % 24) + 24) % 24;
    if (wrapped === selectedHour) return;
    const targetDeg = (wrapped / 24) * 360;
    const prevMod = ((handDegRef.current % 360) + 360) % 360;
    const delta = ((targetDeg - prevMod + 540) % 360) - 180;
    handDegRef.current += delta;
    setHandDeg(handDegRef.current);
    setSelectedHour(wrapped);
    soundscape.playApertureTick(wrapped);
  };

  const hourFromPointer = (clientX: number, clientY: number) => {
    const svg = dialRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const deg = ((Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90 + 360) % 360;
    const h = Math.round(deg / 15) % 24;
    selectHour(h);
  };

  const monthlyAreaPath = useMemo(() => {
    const pts = report.monthly.map((m, idx) => {
      const x = 60 + idx * 76;
      const y = 204 - (m.total / maxMonth) * 162;
      return { x, y };
    });
    if (pts.length === 0) return { line: '', area: '' };
    let line = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const cx = (pts[i].x + pts[i + 1].x) / 2;
      line += ` C ${cx} ${pts[i].y}, ${cx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
    }
    const area = `${line} L ${pts[pts.length - 1].x} 204 L ${pts[0].x} 204 Z`;
    return { line, area };
  }, [report.monthly, maxMonth]);

  return (
    <div className="optical-panel">
      <div className="optical-panel__head">
        <div>
          <h3 className="optical-panel__title">
            {chartMode === 'astrolabe' ? '二十四小时光学星盘' : '十二个月流光曲线'}
          </h3>
          <div className="optical-panel__readout" style={{ marginTop: '0.35rem' }}>
            {chartMode === 'astrolabe' ? (
              <>
                <strong>{String(selectedHour).padStart(2, '0')}:00</strong> · 累计{' '}
                <strong>{activeHourVal}</strong> 轮对话
                {selectedHour >= 5 && selectedHour <= 7
                  ? ' · 破晓前彻底留白'
                  : selectedHour === 23
                    ? ' · 全年取景框最亮的时刻'
                    : selectedHour <= 4
                      ? ' · 零点后的深夜守夜'
                      : ''}
              </>
            ) : (
              <>
                <strong>{activeMonthObj.month}</strong> · 共{' '}
                <strong>{activeMonthObj.total}</strong> 轮（Codex {activeMonthObj.codex} · Claude
                Code {activeMonthObj.claude}
                {activeMonthObj.antigravity > 0
                  ? ` · Antigravity ${activeMonthObj.antigravity}`
                  : ''}
                ）
              </>
            )}
          </div>
        </div>

        <div
          className="segmented-rail segmented-rail--slider"
          role="tablist"
          aria-label="光影节律视图切换"
          style={{ ['--n' as string]: 2, ['--k' as string]: chartMode === 'astrolabe' ? 0 : 1 }}
        >
          <span className="segmented-rail__thumb" aria-hidden="true" />
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'astrolabe'}
            className={`segmented-rail__tab ${
              chartMode === 'astrolabe' ? 'segmented-rail__tab--active' : ''
            }`}
            onClick={() => {
              soundscape.playApertureTick(1);
              setChartMode('astrolabe');
            }}
          >
            光学星盘 (24h)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={chartMode === 'monthly'}
            className={`segmented-rail__tab ${
              chartMode === 'monthly' ? 'segmented-rail__tab--active' : ''
            }`}
            onClick={() => {
              soundscape.playApertureTick(4);
              setChartMode('monthly');
            }}
          >
            十二月流光
          </button>
        </div>
      </div>

      {chartMode === 'astrolabe' ? (
        <div className="astrolabe-grid">
          <div className="astrolabe-stage" data-cursor="grab" data-cursor-label="拨动表盘">
            {/* Dynamic circadian ambient glow */}
            <div
              className="astrolabe-aura"
              style={{
                background: `radial-gradient(circle, ${getCircadianAura(selectedHour)} 0%, rgba(92,225,230,0.04) 55%, transparent 72%)`,
              }}
              aria-hidden="true"
            />
            {/* Decoupled GPU-promoted orbit ring so spinning never repaints the main SVG */}
            <svg
              className={`astro-orbit-overlay ${inView ? '' : 'is-paused'}`}
              viewBox="0 0 360 360"
              aria-hidden="true"
            >
              <circle
                cx="180"
                cy="180"
                r="128"
                fill="none"
                stroke="rgba(242,73,124,0.22)"
                strokeDasharray="1 7"
              />
            </svg>

            <svg
              ref={dialRef}
              className="astrolabe-svg"
              viewBox="0 0 360 360"
              role="img"
              aria-label="2026年24小时圆形光学星盘，可拖拽旋转拨动"
              onPointerDown={(e) => {
                draggingDialRef.current = true;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                hourFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (draggingDialRef.current) hourFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                draggingDialRef.current = false;
              }}
              onPointerCancel={() => {
                draggingDialRef.current = false;
              }}
            >
              <defs>
                <linearGradient id="astroHand" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="rgba(92,225,230,0)" />
                  <stop offset="100%" stopColor="rgba(92,225,230,0.92)" />
                </linearGradient>
              </defs>

              <circle
                cx="180"
                cy="180"
                r="144"
                fill="none"
                stroke="rgba(212,218,230,0.12)"
                strokeWidth="1"
              />
              <circle
                cx="180"
                cy="180"
                r="110"
                fill="none"
                stroke="rgba(212,218,230,0.08)"
                strokeDasharray="3 5"
                strokeWidth="1"
              />
              <circle
                cx="180"
                cy="180"
                r="66"
                fill="rgba(8,10,14,0.78)"
                stroke="rgba(242,73,124,0.38)"
                strokeWidth="1"
              />

              {/* 05:00 - 07:59 Quiet dawn arc */}
              {(() => {
                const startAng = ((5 / 24) * 360 - 90) * (Math.PI / 180);
                const endAng = ((8 / 24) * 360 - 90) * (Math.PI / 180);
                const r = 144;
                const x1 = 180 + Math.cos(startAng) * r;
                const y1 = 180 + Math.sin(startAng) * r;
                const x2 = 180 + Math.cos(endAng) * r;
                const y2 = 180 + Math.sin(endAng) * r;
                return (
                  <path
                    d={`M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`}
                    fill="none"
                    stroke="#5ce1e6"
                    strokeWidth="2.5"
                    strokeOpacity="0.65"
                  />
                );
              })()}

              {report.circadian.hourly.map((val, hour) => {
                const angleDeg = (hour / 24) * 360 - 90;
                const rad = (angleDeg * Math.PI) / 180;
                const innerR = 72;
                const len = val > 0 ? 12 + (val / maxHour) * 66 : 5;
                const outerR = innerR + len;
                const x1 = 180 + Math.cos(rad) * innerR;
                const y1 = 180 + Math.sin(rad) * innerR;
                const x2 = 180 + Math.cos(rad) * outerR;
                const y2 = 180 + Math.sin(rad) * outerR;
                const hitX = 180 + Math.cos(rad) * 145;
                const hitY = 180 + Math.sin(rad) * 145;
                const labelX = 180 + Math.cos(rad) * 160;
                const labelY = 180 + Math.sin(rad) * 160;

                const isSelected = selectedHour === hour;
                const isPeak = hour === report.circadian.peakHour;
                const isQuiet = hour >= 5 && hour <= 7;
                const isNight = hour <= 4 || hour >= 22;

                const stroke = isSelected
                  ? '#5ce1e6'
                  : isPeak
                    ? '#f2497c'
                    : isQuiet
                      ? 'rgba(92,225,230,0.32)'
                      : isNight
                        ? '#d63f71'
                        : 'rgba(212,218,230,0.45)';

                return (
                  <g
                    key={hour}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => !draggingDialRef.current && selectHour(hour)}
                    onClick={() => selectHour(hour)}
                  >
                    <line x1={x1} y1={y1} x2={hitX} y2={hitY} stroke="transparent" strokeWidth={14} />
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke={stroke}
                      strokeWidth={isSelected || isPeak ? 5.5 : 3.5}
                      strokeLinecap="round"
                    />
                    {hour % 3 === 0 ? (
                      <text
                        x={labelX}
                        y={labelY + 4}
                        textAnchor="middle"
                        fill={isSelected ? '#5ce1e6' : '#8590a5'}
                        fontSize="11"
                        fontFamily="var(--font-mono)"
                      >
                        {String(hour).padStart(2, '0')}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {/* Sweeping hand with shortest-angle midnight wrap */}
              <g
                className="astro-hand"
                style={{ transform: `rotate(${handDeg}deg)` }}
                aria-hidden="true"
              >
                <line x1="180" y1="114" x2="180" y2="30" stroke="url(#astroHand)" strokeWidth="1.2" />
                <circle cx="180" cy="30" r="3.2" fill="#5ce1e6" />
              </g>

              <text
                x="180"
                y="174"
                textAnchor="middle"
                fill="#f4f6fa"
                fontSize="26"
                fontWeight="600"
                fontFamily="var(--font-display)"
              >
                {String(selectedHour).padStart(2, '0')}:00
              </text>
              <text
                x="180"
                y="198"
                textAnchor="middle"
                fill="#ff85ad"
                fontSize="12"
                fontFamily="var(--font-mono)"
              >
                {activeHourVal} TURNS
              </text>
            </svg>
          </div>

          <div className="astrolabe-info">
            <p style={{ color: 'var(--mist-silver)', maxWidth: '50ch' }}>
              {report.circadian.summary}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
              按住表盘旋转拨动，或移过任意刻度，都能听见细微的光圈定位声，并感受色温在夜色与破晓之间的明暗流转。青色弧段标出了清晨五点到八点的绝对留白。
            </p>

            <div className="astrolabe-stat-row">
              <div>
                <div className="astrolabe-stat__num astrolabe-stat__num--rose tabular">23:00</div>
                <div className="astrolabe-stat__cap">全年最亮峰值（195 轮）</div>
              </div>
              <div>
                <div className="astrolabe-stat__num astrolabe-stat__num--cyan tabular">0 次</div>
                <div className="astrolabe-stat__cap">05:00 — 07:59 清晨留白</div>
              </div>
              <div>
                <div className="astrolabe-stat__num tabular">275</div>
                <div className="astrolabe-stat__cap">零点至四点深夜守夜</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <svg
            className="chart-svg chart-svg--draw"
            viewBox="0 0 960 250"
            role="img"
            aria-label="2026年12个月流光曲线图"
          >
            <defs>
              <linearGradient id="monthWaveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(242,73,124,0.34)" />
                <stop offset="70%" stopColor="rgba(92,225,230,0.08)" />
                <stop offset="100%" stopColor="rgba(8,10,14,0)" />
              </linearGradient>
              <linearGradient id="monthWaveStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#5ce1e6" />
                <stop offset="48%" stopColor="#f2497c" />
                <stop offset="100%" stopColor="#ff85ad" />
              </linearGradient>
            </defs>

            <line x1="28" y1="204" x2="932" y2="204" stroke="rgba(212,218,230,0.12)" strokeWidth="1" />
            <path d={monthlyAreaPath.area} fill="url(#monthWaveFill)" />
            <path
              className="chart-wave-line"
              d={monthlyAreaPath.line}
              fill="none"
              stroke="url(#monthWaveStroke)"
              strokeWidth="2.5"
              pathLength={1}
            />

            {/* Sliding vertical readout hairline */}
            <line
              className="chart-hairline"
              x1={0}
              y1={24}
              x2={0}
              y2={204}
              stroke="rgba(92,225,230,0.45)"
              strokeDasharray="3 4"
              style={{ transform: `translateX(${60 + hoveredMonthIdx * 76}px)` }}
            />

            {report.monthly.map((m, idx) => {
              const x = 60 + idx * 76;
              const y = 204 - (m.total / maxMonth) * 162;
              const isActive = hoveredMonthIdx === idx;
              return (
                <g
                  key={m.month}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => {
                    if (hoveredMonthIdx !== idx) {
                      soundscape.playApertureTick(idx);
                      setHoveredMonthIdx(idx);
                    }
                  }}
                  onClick={() => {
                    soundscape.playApertureTick(idx);
                    setHoveredMonthIdx(idx);
                  }}
                >
                  <rect x={x - 28} y="16" width="56" height="214" fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isActive ? 6 : 3.5}
                    fill={isActive ? '#5ce1e6' : '#f2497c'}
                    stroke="#080a0e"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={Math.max(20, y - 12)}
                    textAnchor="middle"
                    fill={isActive ? '#f4f6fa' : '#929cae'}
                    fontSize="11"
                    fontFamily="var(--font-mono)"
                  >
                    {m.total}
                  </text>
                  <text
                    x={x}
                    y="228"
                    textAnchor="middle"
                    fill={isActive ? '#5ce1e6' : '#7c879c'}
                    fontSize="12"
                    fontFamily="var(--font-sans)"
                  >
                    {m.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="heatmap-legend">
            <span>
              5 月（674）与 12 月（801）是全年两座最明亮的峰峦，中间的 8 月（11）则是走出屏幕的一段长呼吸。
            </span>
            <span className="mono" style={{ fontSize: 'var(--text-xs)' }}>
              PEAK MAY 674 · REST AUG 11 · CRESCENDO DEC 801
            </span>
          </div>
        </div>
      )}
    </div>
  );
});

export const PulseOverview = memo(function PulseOverview({ report }: PulseOverviewProps) {
  const { ref, visible } = useReveal();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.01 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section id="pulse" ref={sectionRef} className="section-block">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <div className="section-kicker">
          <span className="section-kicker__dot" aria-hidden="true" />
          <span>OPTICAL TELEMETRY · 光影刻度 {report.year}</span>
        </div>
        <h2 className="section-title">时间的显影刻度</h2>
        <p className="section-intro">
          Codex、Claude Code 与 Antigravity 在 {report.year} 年共同留下的三百六十五日明暗。每一次深夜落键，都在暗房底片上烙出了清晰的光斑。
        </p>

        <div className="metrics-strip">
          {report.highlights.map((item, i) => (
            <MetricCard key={item.label} item={item} index={i} />
          ))}
        </div>

        <HeatmapPanel report={report} visible={visible} />
        <CircadianPanel report={report} inView={inView} />
      </div>
    </section>
  );
});
