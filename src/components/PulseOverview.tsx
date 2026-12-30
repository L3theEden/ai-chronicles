import { useMemo, useState } from 'react';
import type { AnnualReport } from '../years/types';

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
  if (val <= 0) return '#152030';
  const ratio = Math.log1p(val) / Math.log1p(maxVal);
  if (ratio < 0.28) return '#3b2d2f';
  if (ratio < 0.52) return '#7c3f2c';
  if (ratio < 0.76) return '#ba542c';
  return '#e86a33';
}

export function PulseOverview({ report }: PulseOverviewProps) {
  const [chartMode, setChartMode] = useState<'hourly' | 'monthly'>('hourly');
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(338); // 2026-12-05 peak day
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);

  const calendarCells = useMemo(() => {
    const yearNum = Number(report.year);
    // Jan 1 weekday (0=Sun .. 6=Sat), shift so Mon=0 .. Sun=6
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

  const activeHourIdx = hoveredHour ?? report.circadian.peakHour;
  const activeHourVal = report.circadian.hourly[activeHourIdx] ?? 0;

  const activeMonthObj =
    hoveredMonthIdx !== null ? report.monthly[hoveredMonthIdx] : report.monthly[11];

  return (
    <section id="pulse" className="section-block">
      <div className="container">
        <h2 className="section-title">时间的指纹</h2>
        <p className="section-intro">
          汇集 Codex、Claude Code 与 Antigravity 在 {report.year} 年留下的全部公开安全时间轨迹。每一次落键与运行，都在日历与钟面上留下了清晰的呼吸起伏。
        </p>

        <div className="metrics-strip">
          {report.highlights.map((item) => (
            <div key={item.label} className="metric-cell">
              <div className="metric-cell__value">{item.value}</div>
              <div className="metric-cell__label">{item.label}</div>
              <p className="metric-cell__note">{item.note}</p>
            </div>
          ))}
        </div>

        {/* 365-Day Heatmap */}
        <div className="visual-stage">
          <div className="visual-stage__head">
            <h3 className="visual-stage__title">{report.year} 全年 365 天活跃图谱</h3>
            <div className="visual-stage__readout">
              <strong>{activeCell.dateStr}</strong> · 互动强度 {activeCell.val} 次
              {activeCell.milestone ? ` · ${activeCell.milestone}` : ''}
            </div>
          </div>

          <div className="heatmap-scroll">
            <svg
              className="heatmap-svg"
              viewBox={`0 0 ${calendarCells.totalCols * 15 + 36} ${7 * 15 + 32}`}
              role="img"
              aria-label={`${report.year} 年 365 天 AI 协作热力图`}
            >
              {calendarCells.monthStarts.map((m) => (
                <text
                  key={m.label}
                  x={32 + m.col * 15}
                  y={14}
                  fill="#7f91a8"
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
                  fill="#7f91a8"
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
                  <g key={cell.dateStr}>
                    <rect
                      x={x}
                      y={y}
                      width={12}
                      height={12}
                      rx={2}
                      fill={heatColor(cell.val, report.heatmap.maxDayValue)}
                      stroke={
                        isSelected
                          ? '#eef2f6'
                          : cell.milestone
                            ? 'rgba(240, 136, 87, 0.7)'
                            : 'transparent'
                      }
                      strokeWidth={isSelected ? 1.5 : 1}
                      style={{ cursor: 'pointer' }}
                      onMouseEnter={() => setSelectedDayIdx(cell.idx)}
                      onClick={() => setSelectedDayIdx(cell.idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="heatmap-legend">
            <span>
              移至或点选任意方格查看当日记录；带浅橙描边的日期标记了年度节点（最长连续 {report.heatmap.longestStreak} 天，{report.heatmap.longestStreakRange}）。
            </span>
            <span className="heatmap-scale" aria-hidden="true">
              <span>静默</span>
              <span className="heatmap-swatch" style={{ backgroundColor: '#152030' }} />
              <span className="heatmap-swatch" style={{ backgroundColor: '#3b2d2f' }} />
              <span className="heatmap-swatch" style={{ backgroundColor: '#7c3f2c' }} />
              <span className="heatmap-swatch" style={{ backgroundColor: '#ba542c' }} />
              <span className="heatmap-swatch" style={{ backgroundColor: '#e86a33' }} />
              <span>炽热</span>
            </span>
          </div>
        </div>

        {/* 24-Hour Circadian vs 12-Month Curve */}
        <div className="chart-panel">
          <div className="visual-stage__head">
            <div>
              <h3 className="visual-stage__title">
                {chartMode === 'hourly' ? '二十四小时生物钟分布' : '十二个月起伏曲线'}
              </h3>
              <div className="visual-stage__readout" style={{ marginTop: '0.35rem' }}>
                {chartMode === 'hourly' ? (
                  <>
                    <strong>{String(activeHourIdx).padStart(2, '0')}:00</strong> 时段累计{' '}
                    <strong>{activeHourVal}</strong> 次交互
                    {activeHourIdx >= 5 && activeHourIdx <= 7
                      ? ' · 清晨留白区间，全年零打扰'
                      : activeHourIdx === 23
                        ? ' · 全年最炽热的守夜峰值'
                        : activeHourIdx <= 4
                          ? ' · 午夜守夜时段'
                          : ''}
                  </>
                ) : (
                  <>
                    <strong>{activeMonthObj.month}</strong> 共计{' '}
                    <strong>{activeMonthObj.total}</strong> 次（Codex {activeMonthObj.codex}，Claude Code{' '}
                    {activeMonthObj.claude}
                    {activeMonthObj.antigravity > 0
                      ? `，Antigravity ${activeMonthObj.antigravity}`
                      : ''}
                    ）
                  </>
                )}
              </div>
            </div>

            <div className="segmented-rail" role="tablist" aria-label="图表视图切换">
              <button
                type="button"
                role="tab"
                aria-selected={chartMode === 'hourly'}
                className={`segmented-rail__tab ${
                  chartMode === 'hourly' ? 'segmented-rail__tab--active' : ''
                }`}
                onClick={() => setChartMode('hourly')}
              >
                按小时节律
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={chartMode === 'monthly'}
                className={`segmented-rail__tab ${
                  chartMode === 'monthly' ? 'segmented-rail__tab--active' : ''
                }`}
                onClick={() => setChartMode('monthly')}
              >
                按月份起伏
              </button>
            </div>
          </div>

          {chartMode === 'hourly' ? (
            <svg
              className="chart-svg"
              viewBox="0 0 960 250"
              role="img"
              aria-label="2026年24小时交互分布柱状图"
            >
              {/* Quiet dawn highlight band (05:00 - 07:59) */}
              <rect
                x={32 + 5 * 38}
                y={16}
                width={3 * 38 - 6}
                height={186}
                fill="rgba(154, 168, 188, 0.06)"
                rx={4}
              />
              <text
                x={32 + 6.5 * 38 - 3}
                y={36}
                textAnchor="middle"
                fill="#7f91a8"
                fontSize="11"
                fontFamily="var(--font-sans)"
              >
                05:00 至 07:59 · 零记录
              </text>

              <line x1={24} y1={202} x2={944} y2={202} stroke="#1f2d40" strokeWidth={1} />

              {report.circadian.hourly.map((val, hour) => {
                const barH = Math.max(val > 0 ? 4 : 0, (val / maxHour) * 168);
                const x = 32 + hour * 38;
                const y = 202 - barH;
                const isPeak = hour === report.circadian.peakHour;
                const isLate = hour <= 4 || hour >= 22;
                const isActive = activeHourIdx === hour;
                const fill = isPeak || isActive
                  ? '#e86a33'
                  : isLate
                    ? '#a6502d'
                    : '#445973';

                return (
                  <g
                    key={hour}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredHour(hour)}
                    onClick={() => setHoveredHour(hour)}
                  >
                    <rect
                      x={x - 3}
                      y={16}
                      width={34}
                      height={196}
                      fill="transparent"
                    />
                    <rect
                      x={x}
                      y={y}
                      width={26}
                      height={barH}
                      rx={3}
                      fill={fill}
                    />
                    {hour % 2 === 0 || hour === 23 ? (
                      <text
                        x={x + 13}
                        y={226}
                        textAnchor="middle"
                        fill={isActive ? '#eef2f6' : '#7f91a8'}
                        fontSize="11"
                        fontFamily="var(--font-sans)"
                      >
                        {String(hour).padStart(2, '0')}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          ) : (
            <svg
              className="chart-svg"
              viewBox="0 0 960 250"
              role="img"
              aria-label="2026年12个月交互起伏图"
            >
              <line x1={24} y1={202} x2={944} y2={202} stroke="#1f2d40" strokeWidth={1} />

              {report.monthly.map((m, idx) => {
                const totalH = Math.max(m.total > 0 ? 5 : 0, (m.total / maxMonth) * 168);
                const codexH = (m.codex / maxMonth) * 168;
                const claudeH = (m.claude / maxMonth) * 168;
                const agyH = (m.antigravity / maxMonth) * 168;
                const x = 44 + idx * 75;
                const isActive = (hoveredMonthIdx ?? 11) === idx;

                return (
                  <g
                    key={m.month}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onClick={() => setHoveredMonthIdx(idx)}
                  >
                    <rect x={x - 10} y={14} width={66} height={200} fill="transparent" />
                    {/* Codex bottom */}
                    <rect
                      x={x}
                      y={202 - codexH}
                      width={42}
                      height={codexH}
                      rx={2}
                      fill={isActive ? '#e86a33' : '#b8532a'}
                    />
                    {/* Claude middle */}
                    <rect
                      x={x}
                      y={202 - codexH - claudeH}
                      width={42}
                      height={claudeH}
                      rx={2}
                      fill={isActive ? '#8ba7c7' : '#536c8a'}
                    />
                    {/* Antigravity top */}
                    {agyH > 0 ? (
                      <rect
                        x={x}
                        y={202 - codexH - claudeH - agyH}
                        width={42}
                        height={Math.max(agyH, 4)}
                        rx={2}
                        fill="#eef2f6"
                      />
                    ) : null}
                    <text
                      x={x + 21}
                      y={Math.max(18, 202 - totalH - 8)}
                      textAnchor="middle"
                      fill={isActive ? '#eef2f6' : '#9aa8bc'}
                      fontSize="11"
                      fontFamily="var(--font-sans)"
                    >
                      {m.total}
                    </text>
                    <text
                      x={x + 21}
                      y={226}
                      textAnchor="middle"
                      fill={isActive ? '#eef2f6' : '#7f91a8'}
                      fontSize="12"
                      fontFamily="var(--font-sans)"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}

          <div className="chart-note-row">
            <span>
              {chartMode === 'hourly'
                ? report.circadian.summary
                : '5 月（674）与 12 月（801）构成了全年的双峰，中间的 8 月（11）是走出屏幕的盛夏呼吸。'}
            </span>
            <span className="tabular">
              {chartMode === 'hourly'
                ? `午夜至凌晨四点累计 ${report.circadian.lateNightCount} 轮`
                : '橙色：Codex · 钢蓝：Claude Code · 银白：Antigravity'}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
