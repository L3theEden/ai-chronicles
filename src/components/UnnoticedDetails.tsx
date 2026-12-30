import { useState } from 'react';
import type { DiscoveryItem } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';

interface UnnoticedDetailsProps {
  discoveries: DiscoveryItem[];
}

export function UnnoticedDetails({ discoveries }: UnnoticedDetailsProps) {
  const { ref, visible } = useReveal();
  const [activeId, setActiveId] = useState(discoveries[0]?.id ?? '');
  const current = discoveries.find((d) => d.id === activeId) ?? discoveries[0];

  if (!current) return null;

  return (
    <section id="discoveries" className="section-block">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <div className="section-kicker">
          <span className="section-kicker__dot" aria-hidden="true" />
          <span>LIGHTBOX · 六枚未冲洗的底片</span>
        </div>
        <h2 className="section-title">六个你或许没有留意的回声</h2>
        <p className="section-intro">
          当事者往往只记得自己攻克了哪座山头，却很少回看留在字句间的口癖、作息与温柔反差。把这六张底片举到灯箱前，你会看见一个更立体的自己。
        </p>

        <div className="discoveries-grid">
          <div className="discoveries-list" role="tablist" aria-label="六枚年度底片列表">
            {discoveries.map((item, idx) => {
              const selected = item.id === current.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`discovery-trigger ${
                    selected ? 'discovery-trigger--active' : ''
                  }`}
                  onClick={() => {
                    soundscape.playApertureTick(idx + 3);
                    setActiveId(item.id);
                  }}
                >
                  <span className="discovery-trigger__left">
                    <span className="discovery-trigger__idx">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="discovery-trigger__title">{item.shortTitle}</span>
                  </span>
                  <span className="discovery-trigger__metric">{item.metricValue}</span>
                </button>
              );
            })}
          </div>

          <article key={current.id} className="discovery-detail" role="tabpanel">
            <div className="discovery-detail__stat">
              <span className="discovery-detail__value">{current.metricValue}</span>
              <span className="discovery-detail__label">{current.metricLabel}</span>
            </div>
            <h3 className="discovery-detail__headline">{current.headline}</h3>
            <p className="discovery-detail__body">{current.observation}</p>
            <p className="discovery-detail__evidence">{current.evidence}</p>
          </article>
        </div>
      </div>
    </section>
  );
}
