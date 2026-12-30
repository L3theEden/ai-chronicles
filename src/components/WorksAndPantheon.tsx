import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { PantheonMember, ToolNode, WorkItem } from '../years/types';

interface WorksAndPantheonProps {
  works: WorkItem[];
  tools: ToolNode[];
  pantheon: PantheonMember[];
}

export function WorksAndPantheon({ works, tools, pantheon }: WorksAndPantheonProps) {
  const [view, setView] = useState<'tools' | 'pantheon'>('tools');
  const maxCount = Math.max(...pantheon.map((p) => p.count), 1);

  return (
    <section id="works" className="section-block">
      <div className="container">
        <h2 className="section-title">这一年留下的作品与群星</h2>
        <p className="section-intro">
          所有深夜的推理链与终端命令，最终落成了可以运行、可以阅读、也可以交给世界检视的公开作品与个人实验。
        </p>

        <div className="works-list">
          {works.map((work) => (
            <article key={work.title} className="work-row">
              <div>
                <div className="work-row__top">
                  {work.href ? (
                    <a
                      href={work.href}
                      target="_blank"
                      rel="noreferrer"
                      className="work-row__title"
                    >
                      {work.title}
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  ) : (
                    <h3 className="work-row__title">{work.title}</h3>
                  )}
                  <span className="work-row__meta">{work.period}</span>
                </div>
                <div className="work-row__kind">{work.kind}</div>
                <p className="work-row__summary" style={{ marginTop: '0.6rem' }}>
                  {work.summary}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div className="constellation-block">
          <div className="constellation-head">
            <div>
              <h3 className="constellation-title">
                {view === 'tools'
                  ? '十五种并肩试探过的 AI 工具足迹'
                  : '在多智能体协作中最常登场的十二位先哲代号'}
              </h3>
            </div>

            <div className="segmented-rail" role="tablist" aria-label="生态与先哲切换">
              <button
                type="button"
                role="tab"
                aria-selected={view === 'tools'}
                className={`segmented-rail__tab ${
                  view === 'tools' ? 'segmented-rail__tab--active' : ''
                }`}
                onClick={() => setView('tools')}
              >
                十五种 AI 工具
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === 'pantheon'}
                className={`segmented-rail__tab ${
                  view === 'pantheon' ? 'segmented-rail__tab--active' : ''
                }`}
                onClick={() => setView('pantheon')}
              >
                先哲子智能体
              </button>
            </div>
          </div>

          {view === 'tools' ? (
            <div className="tools-grid">
              {tools.map((tool) => (
                <div
                  key={tool.name}
                  className={`tool-entry ${tool.tier === 'core' ? 'tool-entry--core' : ''}`}
                >
                  <div className="tool-entry__name">{tool.name}</div>
                  <div className="tool-entry__role">{tool.role}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="pantheon-list">
              {pantheon.map((member) => (
                <div key={member.name} className="pantheon-row">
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
