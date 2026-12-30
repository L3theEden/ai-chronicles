import { memo } from 'react';
import type { AnnualReport } from '../years/types';
import { FUTURE_YEAR_SLOTS } from '../years/registry';
import { useReveal } from '../hooks/useReveal';
import { scrollToTarget } from '../lib/motion';

interface ArchiveShelfProps {
  reports: AnnualReport[];
  activeYear: string;
  onSelectYear: (year: string) => void;
}

export const ArchiveShelf = memo(function ArchiveShelf({
  reports,
  activeYear,
  onSelectYear,
}: ArchiveShelfProps) {
  const { ref, visible } = useReveal();

  return (
    <section id="archive" className="section-block">
      <div ref={ref} className={`container reveal-stage ${visible ? 'reveal-stage--in' : ''}`}>
        <div className="section-kicker">
          <span className="section-kicker__dot" aria-hidden="true" />
          <span>FILM VAULT · 跨年度底片柜</span>
        </div>
        <h2 className="section-title">每一年的底片，各有归处</h2>
        <p className="section-intro">
          每一年都以独立目录安放。等下一个冬天降临，只需要装入新的一卷，这份编年史便会继续向下显影。
        </p>

        <div className="archive-grid">
          {reports.map((r) => {
            const isActive = r.year === activeYear;
            return (
              <div key={r.year} className="archive-vault" data-tilt="4">
                <span className="archive-vault__glare" aria-hidden="true" />
                <div className="archive-vault__code">
                  <span>
                    REEL {r.year} · {isActive ? 'NOW VIEWING' : 'ARCHIVED'}
                  </span>
                  <span className="archive-vault__iso">ISO 3200</span>
                </div>
                <div className="archive-vault__year">{r.year}</div>
                <div className="archive-vault__title">{r.title}</div>
                <p className="archive-vault__note">{r.subtitle}</p>
                {!isActive ? (
                  <button
                    type="button"
                    className="ghost-link"
                    style={{ marginTop: '1.15rem' }}
                    onClick={() => {
                      onSelectYear(r.year);
                      scrollToTarget(0, 0);
                    }}
                  >
                    切换至 {r.year} 卷
                  </button>
                ) : (
                  <div className="archive-vault__meta mono">
                    <span>{r.heatmap.activeDays} FRAMES</span>
                    <span>·</span>
                    <span>{r.dateRange}</span>
                  </div>
                )}
              </div>
            );
          })}

          {FUTURE_YEAR_SLOTS.map((slot) => (
            <div key={slot.year} className="archive-vault archive-vault--future">
              <div className="archive-vault__code">
                <span>REEL {slot.year} · UNEXPOSED</span>
                <span className="archive-vault__iso">SEALED</span>
              </div>
              <div className="archive-vault__year">{slot.year}</div>
              <div className="archive-vault__title">{slot.status}</div>
              <p className="archive-vault__note">{slot.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});
