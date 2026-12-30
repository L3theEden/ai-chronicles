import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { AnnualReport } from '../years/types';

interface MastheadProps {
  reports: AnnualReport[];
  activeYear: string;
  onSelectYear: (year: string) => void;
  soundOn: boolean;
  onToggleSound: () => void;
}

export function Masthead({
  reports,
  activeYear,
  onSelectYear,
  soundOn,
  onToggleSound,
}: MastheadProps) {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      setProgress(Math.min(1, Math.max(0, y / maxScroll)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header className={`masthead ${scrolled ? 'masthead--scrolled' : ''}`}>
      <div className="container masthead__inner">
        <a href="#top" className="masthead__brand">
          <span className="masthead__lens-mark" aria-hidden="true" />
          <span>AI Chronicles</span>
        </a>

        <nav className="masthead__nav" aria-label="年度档案导航">
          <a href="#pulse" className="masthead__link masthead__link--hide-mobile">
            光影刻度
          </a>
          <a href="#seasons" className="masthead__link masthead__link--hide-mobile">
            四季暗房
          </a>
          <a href="#discoveries" className="masthead__link masthead__link--hide-mobile">
            六枚底片
          </a>
          <a href="#works" className="masthead__link masthead__link--hide-mobile">
            器物群星
          </a>
          <a href="#letter" className="masthead__link">
            岁末长信
          </a>

          <div className="masthead__controls">
            <button
              type="button"
              className={`sound-toggle ${soundOn ? 'sound-toggle--on' : ''}`}
              onClick={onToggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? '关闭雾夜声景与快门音效' : '开启雾夜声景与快门音效'}
              title={soundOn ? '关闭声景' : '开启声景与快门音效'}
            >
              {soundOn ? (
                <span className="sound-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
              ) : (
                <VolumeX size={13} aria-hidden="true" />
              )}
              <span className="sound-toggle__label">
                {soundOn ? '声景开' : '声景'}
              </span>
              {!soundOn ? <Volume2 size={0} style={{ display: 'none' }} /> : null}
            </button>

            <label
              htmlFor="year-select"
              style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
            >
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
                  {r.year}
                </option>
              ))}
            </select>
          </div>
        </nav>
      </div>

      <div
        className="masthead__progress"
        style={{ transform: `scaleX(${progress})`, width: '100%' }}
        aria-hidden="true"
      />
    </header>
  );
}
