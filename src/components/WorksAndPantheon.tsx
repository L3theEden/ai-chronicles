import { useState, type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { PantheonMember, ToolNode, WorkItem } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';

interface WorksAndPantheonProps {
  works: WorkItem[];
  tools: ToolNode[];
  pantheon: PantheonMember[];
}

export function WorksAndPantheon({ works, tools, pantheon }: WorksAndPantheonProps) {
  const { ref, visible } = useReveal();
  const [view, setView] = useState<'tools' | 'pantheon'>('tools');
  const maxCount = Math.max(...pantheon.map((p) => p.count), 1);

  const handleCardMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="works" className="section-block">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <div className="section-kicker">
          <span className="section-kicker__dot" aria-hidden="true" />
          <span>ARTIFACTS & CONSTELLATION · 器物与群星</span>
        </div>
        <h2 className="section-title">落地的器物与同行群星</h2>
        <p className="section-intro">
          所有深夜敲下的命令与推演，最终凝固成了可以运行、可以阅读，也经得起旁人细看的六件器物，与一片点亮过的工具星图。
        </p>

        <div className="works-grid">
          {works.map((work) => (
            <article key={work.title} className="work-card" onMouseMove={handleCardMove}>
              <div className="work-card__top">
                {work.href ? (
                  <a
                    href={work.href}
                    target="_blank"
                    rel="noreferrer"
                    className="work-card__title"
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
            </article>
          ))}
        </div>

        <div className="constellation-stage">
          <div className="constellation-head">
            <h3 className="constellation-title">
              {view === 'tools'
                ? '这一年亲手试过温度的十五款 AI 工具'
                : '并肩开路的十二位先哲子智能体'}
            </h3>

            <div className="segmented-rail" role="tablist" aria-label="工具与先哲切换">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'tools'}
                className={`segmented-rail__tab ${
                  view === 'tools' ? 'segmented-rail__tab--active' : ''
                }`}
                onClick={() => {
                  soundscape.playApertureTick(2);
                  setView('tools');
                }}
              >
                十五款 AI 工具
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'pantheon'}
                className={`segmented-rail__tab ${
                  view === 'pantheon' ? 'segmented-rail__tab--active' : ''
                }`}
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
            <div className="tools-grid">
              {tools.map((tool, idx) => (
                <div
                  key={tool.name}
                  className={`tool-chip ${tool.tier === 'core' ? 'tool-chip--core' : ''}`}
                  onMouseEnter={() => soundscape.playStarChime(idx)}
                >
                  <div className="tool-chip__name">
                    <span>{tool.name}</span>
                    {tool.tier === 'core' ? (
                      <span className="tool-chip__dot" aria-hidden="true" />
                    ) : null}
                  </div>
                  <div className="tool-chip__role">{tool.role}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="pantheon-list">
              {pantheon.map((member, idx) => (
                <div
                  key={member.name}
                  className="pantheon-row"
                  onMouseEnter={() => soundscape.playStarChime(idx)}
                >
                  <div className="pantheon-row__name">{member.name}</div>
                  <div className="pantheon-row__track">
                    <div
                      className="pantheon-row__bar"
                      style={{ width: `${(member.count / maxCount) * 100}%` }}
                    />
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
