import { useState } from 'react';
import type { SeasonChapter } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';

interface FourSeasonsArcProps {
  seasons: SeasonChapter[];
}

export function FourSeasonsArc({ seasons }: FourSeasonsArcProps) {
  const { ref, visible } = useReveal();
  const [activeId, setActiveId] = useState(seasons[0]?.id ?? 'spring');
  const current = seasons.find((s) => s.id === activeId) ?? seasons[0];

  if (!current) return null;

  return (
    <section id="seasons" className="section-block">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <div className="section-kicker">
          <span className="section-kicker__dot" aria-hidden="true" />
          <span>FOUR SEASONS · 四季暗房</span>
        </div>
        <h2 className="section-title">四季里的焦距变化</h2>
        <p className="section-intro">
          从年初隔着玻璃反复叩问「你是什么模型」，到年底亲手立起规矩、调遣多端接力。这一年，四个季节把你的轮廓洗得越来越清。
        </p>

        <div className="seasons-controls">
          <div
            className="segmented-rail segmented-rail--slider"
            role="tablist"
            aria-label="2026 四季章节"
            style={{ ['--n' as string]: seasons.length, ['--k' as string]: seasons.findIndex((s) => s.id === current.id) }}
            onKeyDown={(e) => {
              const idx = seasons.findIndex((s) => s.id === current.id);
              const next = e.key === 'ArrowRight' ? idx + 1 : e.key === 'ArrowLeft' ? idx - 1 : idx;
              if (next !== idx && seasons[next]) {
                soundscape.playApertureTick(next * 2);
                setActiveId(seasons[next].id);
              }
            }}
          >
            <span className="segmented-rail__thumb" aria-hidden="true" />
            {seasons.map((season, idx) => {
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
                  onClick={() => {
                    soundscape.playApertureTick(idx * 2);
                    setActiveId(season.id);
                  }}
                >
                  {season.seasonLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div key={current.id} className={`season-spread season-spread--${current.id}`} role="tabpanel" data-spot>
          <div className="season-spread__accent" aria-hidden="true" />
          <div className="season-spread__glyph" aria-hidden="true">
            {current.seasonLabel.charAt(0)}
          </div>
          <div className="season-spread__text">
            <div className="season-spread__period">{current.period}</div>
            <h3 className="season-spread__title">{current.title}</h3>
            <p className="season-spread__summary">{current.summary}</p>
            <p className="season-spread__voice">{current.voiceShift}</p>
          </div>

          <ul className="season-events">
            {current.events.map((ev, i) => (
              <li
                key={`${ev.date}-${ev.heading}`}
                className="season-event"
                style={{ ['--i' as string]: i }}
              >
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
