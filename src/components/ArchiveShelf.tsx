import type { AnnualReport } from '../years/types';
import { FUTURE_YEAR_SLOTS } from '../years/registry';

interface ArchiveShelfProps {
  reports: AnnualReport[];
  activeYear: string;
  onSelectYear: (year: string) => void;
}

export function ArchiveShelf({ reports, activeYear, onSelectYear }: ArchiveShelfProps) {
  return (
    <section id="archive" className="section-block">
      <div className="container">
        <h2 className="section-title">年度档案架</h2>
        <p className="section-intro">
          每一年的记录都独立存放在项目对应的年份目录中，随时可以扩充下一年份，让这份与 AI 共行的编年史一直写下去。
        </p>

        <div className="archive-grid">
          {reports.map((r) => {
            const isActive = r.year === activeYear;
            return (
              <div key={r.year} className="archive-slot">
                <div className="archive-slot__year">{r.year}</div>
                <div className="archive-slot__title">
                  {r.title}
                  {isActive ? ' · 当前正在阅读' : ''}
                </div>
                <p className="archive-slot__note">{r.subtitle}</p>
                {!isActive ? (
                  <button
                    type="button"
                    className="masthead__link"
                    style={{ marginTop: '0.85rem', color: 'var(--accent-muted)' }}
                    onClick={() => {
                      onSelectYear(r.year);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    切换至 {r.year} 年版
                  </button>
                ) : null}
              </div>
            );
          })}

          {FUTURE_YEAR_SLOTS.map((slot) => (
            <div key={slot.year} className="archive-slot archive-slot--future">
              <div className="archive-slot__year">{slot.year}</div>
              <div className="archive-slot__title">{slot.status}</div>
              <p className="archive-slot__note">{slot.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
