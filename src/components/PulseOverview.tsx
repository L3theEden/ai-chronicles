import { useMemo, useState } from 'react';
import type { AnnualReport, HighlightStat } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';
import { useCountUpText, useInView } from '../lib/motion';

function MetricCard({ item, index }: { item: HighlightStat; index: number }) {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.4 });
  const value = useCountUpText(item.value, inView, 1500 + index * 180);
  return (
    <div
      ref={ref}
      className={`metric-card ${inView ? 'metric-card--in' : ''}`}
      data-tilt="7"
      style={{ ['--d' as string]: `${index * 90}ms` }}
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
}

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

const FEATURED_MILESTONES = [
  { idx: 24, label: '01.25 第一枚光斑' },
  { idx: 130, label: '05.11 十五日沸点' },
  { idx: 283, label: '10.11 Eden OS' },
  { idx: 338, label: '12.05 年度沸点' },
  { idx: 341, label: '12.08 五只白龙' },
  { idx: 347, label: '12.14 凌晨孤帆' },
];

export function PulseOverview({ report }: PulseOverviewProps) {
  const { ref, visible } = useReveal();
  const [chartMode, setChartMode] = useState<'astrolabe' | 'monthly'>('astrolabe');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(338); // 2026-12-05
  const [selectedHour, setSelectedHour] = useState<number>(report.circadian.peakHour);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number>(11);

  const calendarCells = useMemo(() => {
    const yearNum = Number(report.year);
    const jan1Day = (new Date(Date.UTC(yearNum, 0, 1)).getUTCDay() + 6) % 7;
    const monthStarts: { col: number; label: string }[] = [];
    let lastMonth = -1;

    const cells = report.heatmap.days.map((val, idx) => {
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
      return {
        idx,
        col,
        row,
        val,
        dateStr,
        milestone: report.heatmap.milestones[dateStr] ?? null,
      };
    });

    const totalCols = Math.ceil((jan1Day + report.heatmap.days.length) / 7);
    return { cells, monthStarts, totalCols };
  }, [report.heatmap.days, report.heatmap.milestones, report.year]);

  const activeCell = calendarCells.cells[selectedDayIdx] ?? calendarCells.cells[0];
  const maxHour = Math.max(...report.circadian.hourly, 1);
  const maxMonth = Math.max(...report.monthly.map((m) => m.total), 1);

  const activeHourVal = report.circadian.hourly[selectedHour] ?? 0;
  const activeMonthObj = report.monthly[hoveredMonthIdx] ?? report.monthly[11];

  const handleSelectDay = (idx: number) => {
    if (idx !== selectedDayIdx) {
      soundscape.playApertureTick(idx);
      setSelectedDayIdx(idx);
    }
  };

  const handleSelectHour = (h: number) => {
    if (h !== selectedHour) {
      soundscape.playApertureTick(h);
      setSelectedHour(h);
    }
  };

  // Smooth SVG path for monthly total silhouette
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
    <section id="pulse" className="section-block">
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

        <div className={`optical-panel ${visible ? 'optical-panel--develop' : ''}`} data-spot>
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
                className={`milestone-pill ${
                  selectedDayIdx === m.idx ? 'milestone-pill--active' : ''
                }`}
                onClick={() => handleSelectDay(m.idx)}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="heatmap-scroll">
            <svg
              className="heatmap-svg"
              viewBox={`0 0 ${calendarCells.totalCols * 15 + 36} ${7 * 15 + 32}`}
              role="img"
              aria-label={`${report.year} 年 365 天日历热力图`}
            >
              {calendarCells.monthStarts.map((m) => (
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

              {calendarCells.cells.map((cell) => {
                const isSelected = cell.idx === selectedDayIdx;
                const x = 32 + cell.col * 15;
                const y = 22 + cell.row * 15;
                return (
                  <rect
                    key={cell.dateStr}
                    className={`heat-cell ${cell.val > 0 ? 'heat-cell--lit' : ''} ${isSelected ? 'heat-cell--sel' : ''}`}
                    x={x}
                    y={y}
                    width={12}
                    height={12}
                    rx={2.5}
                    fill={heatColor(cell.val, report.heatmap.maxDayValue)}
                    style={{ ['--c' as string]: cell.col, cursor: 'pointer' }}
                    stroke={
                      isSelected
                        ? '#5ce1e6'
                        : cell.milestone
                          ? 'rgba(255, 133, 173, 0.72)'
                          : 'transparent'
                    }
                    strokeWidth={isSelected ? 1.6 : 1}
                    onMouseEnter={() => setSelectedDayIdx(cell.idx)}
                    onClick={() => handleSelectDay(cell.idx)}
                  />
                );
              })}
            </svg>
          </div>

          <div className="heatmap-legend">
            <span>
              移过任意光格查看当日灯火；带玫红细框的是年度节点（最长连拍 {report.heatmap.longestStreak} 天，{report.heatmap.longestStreakRange}）。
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

        {/* Interactive Optical 24-Hour Astrolabe Dial vs Monthly Wave */}
        <div className="optical-panel" data-spot>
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
                    <strong>{activeMonthObj.total}</strong> 轮（Codex {activeMonthObj.codex} · Claude Code{' '}
                    {activeMonthObj.claude}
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
              <svg
                className="astrolabe-svg"
                viewBox="0 0 360 360"
                role="img"
                aria-label="2026年24小时圆形光学星盘"
              >
                <defs>
                  <linearGradient id="astroHand" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="rgba(92,225,230,0)" />
                    <stop offset="100%" stopColor="rgba(92,225,230,0.9)" />
                  </linearGradient>
                  <radialGradient id="astrolabeGlow" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(242,73,124,0.20)" />
                    <stop offset="65%" stopColor="rgba(92,225,230,0.05)" />
                    <stop offset="100%" stopColor="rgba(8,10,14,0)" />
                  </radialGradient>
                </defs>

                <circle cx="180" cy="180" r="158" fill="url(#astrolabeGlow)" />
                {/* Concentric Leica reticle rings */}
                <circle cx="180" cy="180" r="144" fill="none" stroke="rgba(212,218,230,0.12)" strokeWidth="1" />
                <circle cx="180" cy="180" r="110" fill="none" stroke="rgba(212,218,230,0.08)" strokeDasharray="3 5" strokeWidth="1" />
                <circle cx="180" cy="180" r="66" fill="rgba(8,10,14,0.75)" stroke="rgba(242,73,124,0.38)" strokeWidth="1" />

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
                      strokeOpacity="0.6"
                    />
                  );
                })()}

                {/* 24 radial rays */}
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
                        ? 'rgba(92,225,230,0.3)'
                        : isNight
                          ? '#d63f71'
                          : 'rgba(212,218,230,0.45)';

                  return (
                    <g
                      key={hour}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => handleSelectHour(hour)}
                      onClick={() => handleSelectHour(hour)}
                    >
                      {/* Invisible wider hit line */}
                      <line
                        x1={x1}
                        y1={y1}
                        x2={hitX}
                        y2={hitY}
                        stroke="transparent"
                        strokeWidth={14}
                      />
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

                {/* Sweeping hand that glides to the selected hour */}
                <g
                  className="astro-hand"
                  style={{ transform: `rotate(${(selectedHour / 24) * 360}deg)` }}
                  aria-hidden="true"
                >
                  <line x1="180" y1="114" x2="180" y2="30" stroke="url(#astroHand)" strokeWidth="1.2" />
                  <circle cx="180" cy="30" r="3" fill="#5ce1e6" />
                </g>
                <circle className="astro-orbit" cx="180" cy="180" r="128" fill="none" stroke="rgba(242,73,124,0.18)" strokeDasharray="1 7" />

                {/* Center Reticle Readout */}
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

              <div className="astrolabe-info">
                <p style={{ color: 'var(--mist-silver)', maxWidth: '50ch' }}>
                  {report.circadian.summary}
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: 'var(--text-sm)' }}>
                  移动指针拨动星盘刻度，可以听见细微的光圈定位声，并查看每一个小时留下的灯火数量。青色弧段标出了清晨五点到八点的绝对静默带。
                </p>

                <div className="astrolabe-stat-row">
                  <div>
                    <div className="astrolabe-stat__num astrolabe-stat__num--rose tabular">
                      23:00
                    </div>
                    <div className="astrolabe-stat__cap">全年最亮峰值（195 轮）</div>
                  </div>
                  <div>
                    <div className="astrolabe-stat__num astrolabe-stat__num--cyan tabular">
                      0 次
                    </div>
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
                className="chart-svg"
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
                  d={monthlyAreaPath.line}
                  fill="none"
                  stroke="url(#monthWaveStroke)"
                  strokeWidth="2.5"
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
                      {isActive ? (
                        <line
                          x1={x}
                          y1={y}
                          x2={x}
                          y2="204"
                          stroke="rgba(92,225,230,0.45)"
                          strokeDasharray="3 4"
                        />
                      ) : null}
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
      </div>
    </section>
  );
}
