import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { PantheonMember, ToolNode, WorkItem } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';

interface WorksAndPantheonProps {
  works: WorkItem[];
  tools: ToolNode[];
  pantheon: PantheonMember[];
}

const STAR_POS: Record<string, [number, number]> = {
  'Claude Code': [232, 214],
  Codex: [432, 148],
  Antigravity: [648, 226],
  'Gemini Local Desk': [566, 382],
  Cursor: [330, 366],
  'GitHub Copilot': [108, 96],
  'Kimi Code': [86, 326],
  OpenCode: [176, 462],
  Ollama: [452, 474],
  'Cherry Studio': [730, 452],
  Lingma: [868, 362],
  Qoder: [908, 168],
  Grok: [786, 84],
  Doubao: [598, 58],
  'MiniMax Agent': [298, 58],
};

function seeded(n: number) {
  const x = Math.sin(n * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function WorksAndPantheon({ works, tools, pantheon }: WorksAndPantheonProps) {
  const { ref, visible } = useReveal();
  const [view, setView] = useState<'tools' | 'pantheon'>('tools');
  const [hot, setHot] = useState(0);
  const maxCount = Math.max(...pantheon.map((p) => p.count), 1);

  const stars = useMemo(
    () =>
      tools.map((t, i) => {
        const pos = STAR_POS[t.name] ?? [80 + seeded(i) * 840, 60 + seeded(i + 99) * 400];
        return { ...t, x: pos[0], y: pos[1], i };
      }),
    [tools]
  );
  const core = stars.filter((s) => s.tier === 'core');
  const corePath = useMemo(() => {
    // walk the core stars around their centroid so the outline never crosses itself
    const cx = core.reduce((a, s) => a + s.x, 0) / Math.max(1, core.length);
    const cy = core.reduce((a, s) => a + s.y, 0) / Math.max(1, core.length);
    const sorted = [...core].sort(
      (a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx)
    );
    return sorted.map((s, k) => `${k ? 'L' : 'M'} ${s.x} ${s.y}`).join(' ') + ' Z';
  }, [core]);

  const links = useMemo(
    () =>
      stars
        .filter((s) => s.tier !== 'core')
        .map((s) => {
          let best = core[0];
          let bd = Infinity;
          core.forEach((c) => {
            const d = Math.hypot(c.x - s.x, c.y - s.y);
            if (d < bd) {
              bd = d;
              best = c;
            }
          });
          return { from: s, to: best };
        }),
    [stars, core]
  );

  const dust = useMemo(
    () =>
      Array.from({ length: 140 }, (_, i) => ({
        x: seeded(i * 3.1) * 1000,
        y: seeded(i * 7.7) * 520,
        r: 0.3 + seeded(i * 1.3) * 0.9,
        o: 0.12 + seeded(i * 5.3) * 0.4,
        d: seeded(i * 2.2) * 6,
      })),
    []
  );

  const hotStar = stars[hot] ?? stars[0];

  const focusStar = (i: number) => {
    if (i === hot) return;
    setHot(i);
    soundscape.playStarChime(i);
  };

  return (
    <section id="works" className="section-block">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <div className="section-kicker">
          <span className="section-kicker__dot" aria-hidden="true" />
          <span>ARTIFACTS &amp; CONSTELLATION · 器物与群星</span>
        </div>
        <h2 className="section-title">落地的器物与同行群星</h2>
        <p className="section-intro">
          深夜里敲下的命令和推演，最后变成了六件能运行、能阅读、经得起旁人细看的东西，还有一片亲手点亮过的星图。
        </p>

        <div className="works-grid">
          {works.map((work, i) => (
            <article
              key={work.title}
              className="work-card"
              data-tilt="5"
              style={{ ['--d' as string]: `${i * 80}ms` }}
            >
              <span className="work-card__glare" aria-hidden="true" />
              <div className="work-card__index" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </div>
              <div className="work-card__top">
                {work.href ? (
                  <a
                    href={work.href}
                    target="_blank"
                    rel="noreferrer"
                    className="work-card__title"
                    data-cursor="hover"
                    data-cursor-label="打开"
                  >
                    {work.title}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                ) : (
                  <h3 className="work-card__title">{work.title}</h3>
                )}
                <span className="work-card__meta">{work.period}</span>
              </div>
              <div className="work-card__kind">{work.kind}</div>
              <p className="work-card__summary">{work.summary}</p>
              <span className="work-card__line" aria-hidden="true" />
            </article>
          ))}
        </div>

        <div className="constellation-stage" data-spot>
          <div className="constellation-head">
            <h3 className="constellation-title">
              {view === 'tools' ? '这一年亲手试过温度的十五款 AI 工具' : '并肩开路的十二位先哲子智能体'}
            </h3>

            <div
              className="segmented-rail segmented-rail--slider"
              role="tablist"
              aria-label="工具与先哲切换"
              style={{ ['--n' as string]: 2, ['--k' as string]: view === 'tools' ? 0 : 1 }}
            >
              <span className="segmented-rail__thumb" aria-hidden="true" />
              <button
                type="button"
                role="tab"
                aria-selected={view === 'tools'}
                className={`segmented-rail__tab ${view === 'tools' ? 'segmented-rail__tab--active' : ''}`}
                onClick={() => {
                  soundscape.playApertureTick(2);
                  setView('tools');
                }}
              >
                星图
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'pantheon'}
                className={`segmented-rail__tab ${view === 'pantheon' ? 'segmented-rail__tab--active' : ''}`}
                onClick={() => {
                  soundscape.playApertureTick(6);
                  setView('pantheon');
                }}
              >
                先哲列阵
              </button>
            </div>
          </div>

          {view === 'tools' ? (
            <div className={`starmap ${visible ? 'starmap--in' : ''}`}>
              <svg viewBox="0 0 1000 520" className="starmap__svg" role="img" aria-label="十五款 AI 工具组成的星图">
                <defs>
                  <radialGradient id="starHalo">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
                    <stop offset="22%" stopColor="rgba(255,182,206,0.55)" />
                    <stop offset="100%" stopColor="rgba(242,73,124,0)" />
                  </radialGradient>
                  <radialGradient id="starHaloCyan">
                    <stop offset="0%" stopColor="rgba(255,255,255,0.9)" />
                    <stop offset="25%" stopColor="rgba(150,239,242,0.45)" />
                    <stop offset="100%" stopColor="rgba(92,225,230,0)" />
                  </radialGradient>
                </defs>

                {dust.map((d, i) => (
                  <circle
                    key={i}
                    cx={d.x}
                    cy={d.y}
                    r={d.r}
                    fill="#dfe6f2"
                    opacity={d.o}
                    className="starmap__dust"
                    style={{ animationDelay: `${d.d}s` }}
                  />
                ))}

                {links.map(({ from, to }) => (
                  <line
                    key={from.name}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    className={`starmap__link ${hotStar.name === from.name || hotStar.name === to.name ? 'is-hot' : ''}`}
                  />
                ))}
                <path d={corePath} className="starmap__core" pathLength={1} />

                {stars.map((s) => {
                  const isHot = s.i === hot;
                  const isCore = s.tier === 'core';
                  const r = isCore ? 5 : 2.8;
                  return (
                    <g
                      key={s.name}
                      className={`star ${isCore ? 'star--core' : ''} ${isHot ? 'star--hot' : ''}`}
                      style={{ ['--i' as string]: s.i }}
                      tabIndex={0}
                      role="button"
                      aria-label={`${s.name}：${s.role}`}
                      onMouseEnter={() => focusStar(s.i)}
                      onFocus={() => focusStar(s.i)}
                      onClick={() => focusStar(s.i)}
                      data-cursor="hover"
                    >
                      <circle cx={s.x} cy={s.y} r={28} fill="transparent" />
                      <circle
                        cx={s.x}
                        cy={s.y}
                        r={isCore ? 26 : 16}
                        fill={isCore ? 'url(#starHalo)' : 'url(#starHaloCyan)'}
                        className="star__halo"
                      />
                      <circle cx={s.x} cy={s.y} r={r} className="star__core" />
                      {isHot ? (
                        <circle cx={s.x} cy={s.y} r={r + 9} className="star__ring" />
                      ) : null}
                      <text
                        x={s.x}
                        y={s.y + (isCore ? 30 : 22)}
                        textAnchor="middle"
                        className="star__label"
                      >
                        {s.name}
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="starmap__pills" role="list" aria-label="快速点亮星图中的工具">
                {stars.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    className={`starmap__pill ${s.tier === 'core' ? 'starmap__pill--core' : ''} ${
                      s.i === hot ? 'starmap__pill--hot' : ''
                    }`}
                    onClick={() => focusStar(s.i)}
                  >
                    {s.name}
                  </button>
                ))}
              </div>

              <div key={hotStar.name} className="starmap__card">
                <span className="starmap__tier">{hotStar.tier === 'core' ? '主星 · CORE' : '远星 · EXPLORED'}</span>
                <strong>{hotStar.name}</strong>
                <p>{hotStar.role}</p>
              </div>
            </div>
          ) : (
            <div className={`pantheon-list ${visible ? 'pantheon-list--in' : ''}`}>
              {pantheon.map((member, idx) => (
                <div
                  key={member.name}
                  className="pantheon-row"
                  style={{ ['--i' as string]: idx }}
                  onMouseEnter={() => soundscape.playStarChime(idx)}
                >
                  <div className="pantheon-row__name">
                    {member.name}
                    <small>{member.discipline}</small>
                  </div>
                  <div className="pantheon-row__track">
                    <div className="pantheon-row__bar" style={{ width: `${(member.count / maxCount) * 100}%` }} />
                  </div>
                  <div className="pantheon-row__meta">{member.count} 次</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
