import { useState } from 'react';
import type { DiscoveryItem } from '../years/types';

interface UnnoticedDetailsProps {
  discoveries: DiscoveryItem[];
}

export function UnnoticedDetails({ discoveries }: UnnoticedDetailsProps) {
  const [activeId, setActiveId] = useState(discoveries[0]?.id ?? '');
  const current = discoveries.find((d) => d.id === activeId) ?? discoveries[0];

  if (!current) return null;

  return (
    <section id="discoveries" className="section-block">
      <div className="container">
        <h2 className="section-title">六个你可能没有注意到的细节</h2>
        <p className="section-intro">
          当事者往往只记得自己攻克了哪个难题，却很少回看自己留在日志里的口癖、作息与温柔反差。以下是今年最值得停下来看一眼的六个切片。
        </p>

        <div className="discoveries-grid">
          <div className="discoveries-list" role="tablist" aria-label="年度细微观察列表">
            {discoveries.map((item) => {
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
                  onClick={() => setActiveId(item.id)}
                >
                  <span className="discovery-trigger__title">{item.shortTitle}</span>
                  <span className="discovery-trigger__metric">{item.metricValue}</span>
                </button>
              );
            })}
          </div>

          <article className="discovery-detail" role="tabpanel">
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
