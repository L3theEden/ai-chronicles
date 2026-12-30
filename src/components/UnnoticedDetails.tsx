import { memo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { DiscoveryItem } from '../years/types';
import { soundscape } from '../lib/soundscape';
import { useReveal } from '../hooks/useReveal';
import { useCountUpText } from '../lib/motion';

interface UnnoticedDetailsProps {
  discoveries: DiscoveryItem[];
}

function DevelopingValue({ text }: { text: string }) {
  const out = useCountUpText(text, true, 1050);
  return (
    <span className="discovery-detail__value" aria-label={text}>
      {out}
    </span>
  );
}

export const UnnoticedDetails = memo(function UnnoticedDetails({
  discoveries,
}: UnnoticedDetailsProps) {
  const { ref, visible } = useReveal();
  const [activeId, setActiveId] = useState(discoveries[0]?.id ?? '');
  const currentIdx = Math.max(0, discoveries.findIndex((d) => d.id === activeId));
  const current = discoveries[currentIdx] ?? discoveries[0];

  if (!current) return null;

  const selectIdx = (idx: number) => {
    const wrapped = (idx + discoveries.length) % discoveries.length;
    const next = discoveries[wrapped];
    if (!next || next.id === current.id) return;
    soundscape.playApertureTick(wrapped + 3);
    setActiveId(next.id);
  };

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
          <div
            className="discoveries-list"
            role="tablist"
            aria-label="六枚年度底片列表"
            onKeyDown={(e) => {
              const next =
                e.key === 'ArrowDown'
                  ? currentIdx + 1
                  : e.key === 'ArrowUp'
                    ? currentIdx - 1
                    : currentIdx;
              if (next !== currentIdx && discoveries[next]) {
                e.preventDefault();
                selectIdx(next);
                (e.currentTarget.children[next] as HTMLElement | undefined)?.focus();
              }
            }}
          >
            {discoveries.map((item, idx) => {
              const selected = item.id === current.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`discovery-trigger ${selected ? 'discovery-trigger--active' : ''}`}
                  onClick={() => selectIdx(idx)}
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

          <article key={current.id} className="discovery-detail" role="tabpanel" data-tilt="3">
            <span className="discovery-detail__wash" aria-hidden="true" />
            <span className="discovery-detail__ghost" aria-hidden="true">
              {String(currentIdx + 1).padStart(2, '0')}
            </span>
            <span className="discovery-detail__glare" aria-hidden="true" />

            <div className="discovery-detail__head">
              <div className="discovery-detail__stat">
                <DevelopingValue text={current.metricValue} />
                <span className="discovery-detail__label">{current.metricLabel}</span>
              </div>

              <div className="discovery-detail__stepper" aria-label="切换底片">
                <span className="mono">
                  {String(currentIdx + 1).padStart(2, '0')} / {String(discoveries.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  className="micro-step-btn"
                  onClick={() => selectIdx(currentIdx - 1)}
                  aria-label="上一枚底片"
                >
                  <ChevronLeft size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="micro-step-btn"
                  onClick={() => selectIdx(currentIdx + 1)}
                  aria-label="下一枚底片"
                >
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            <h3 className="discovery-detail__headline">{current.headline}</h3>
            <p className="discovery-detail__body">{current.observation}</p>
            <p className="discovery-detail__evidence">{current.evidence}</p>
          </article>
        </div>
      </div>
    </section>
  );
});
