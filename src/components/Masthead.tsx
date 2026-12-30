import { useEffect, useState } from 'react';
import type { AnnualReport } from '../years/types';

interface MastheadProps {
  reports: AnnualReport[];
  activeYear: string;
  onSelectYear: (year: string) => void;
}

export function Masthead({ reports, activeYear, onSelectYear }: MastheadProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`masthead ${scrolled ? 'masthead--scrolled' : ''}`}>
      <div className="container masthead__inner">
        <a href="#top" className="masthead__brand">
          AI Chronicles
        </a>

        <nav className="masthead__nav" aria-label="年度报告导航">
          <a href="#pulse" className="masthead__link masthead__link--hide-mobile">
            时间指纹
          </a>
          <a href="#seasons" className="masthead__link masthead__link--hide-mobile">
            四季轨迹
          </a>
          <a href="#discoveries" className="masthead__link masthead__link--hide-mobile">
            细微观察
          </a>
          <a href="#works" className="masthead__link masthead__link--hide-mobile">
            作品群星
          </a>
          <a href="#letter" className="masthead__link">
            岁末书信
          </a>

          <div className="masthead__select-wrap">
            <label htmlFor="year-select" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>
              选择年份
            </label>
            <select
              id="year-select"
              className="masthead__select"
              value={activeYear}
              onChange={(e) => onSelectYear(e.target.value)}
            >
              {reports.map((r) => (
                <option key={r.year} value={r.year}>
                  {r.year} 年
                </option>
              ))}
            </select>
          </div>
        </nav>
      </div>
    </header>
  );
}
