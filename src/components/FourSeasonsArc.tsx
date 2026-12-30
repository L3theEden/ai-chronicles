import { useState } from 'react';
import type { SeasonChapter } from '../years/types';

interface FourSeasonsArcProps {
  seasons: SeasonChapter[];
}

export function FourSeasonsArc({ seasons }: FourSeasonsArcProps) {
  const [activeId, setActiveId] = useState(seasons[0]?.id ?? 'spring');
  const current = seasons.find((s) => s.id === activeId) ?? seasons[0];

  if (!current) return null;

  return (
    <section id="seasons" className="section-block">
      <div className="container">
        <h2 className="section-title">四季的轨迹</h2>
        <p className="section-intro">
          从年初反复确认「你是什么模型」，到年底亲手制定工作流、调度多智能体接力。你的 2026 年，按四个季节缓慢长出了清晰的骨架。
        </p>

        <div className="seasons-controls">
          <div className="segmented-rail" role="tablist" aria-label="2026 四季章节">
            {seasons.map((season) => {
              const selected = season.id === current.id;
              return (
                <button
                  key={season.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`segmented-rail__tab ${
                    selected ? 'segmented-rail__tab--active' : ''
                  }`}
                  onClick={() => setActiveId(season.id)}
                >
                  {season.seasonLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="season-spread" role="tabpanel">
          <div>
            <div className="season-spread__period">{current.period}</div>
            <h3 className="season-spread__title">{current.title}</h3>
            <p className="season-spread__summary">{current.summary}</p>
            <p className="season-spread__voice">{current.voiceShift}</p>
          </div>

          <ul className="season-events">
            {current.events.map((ev) => (
              <li key={`${ev.date}-${ev.heading}`} className="season-event">
                <div className="season-event__date">{ev.date}</div>
                <div>
                  <div className="season-event__heading">{ev.heading}</div>
                  <p className="season-event__detail">{ev.detail}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
