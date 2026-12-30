import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { AnnualReport } from '../years/types';
import { scrollToTarget } from '../lib/motion';

interface MastheadProps {
  reports: AnnualReport[];
  activeYear: string;
  onSelectYear: (year: string) => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onEasterEgg: () => void;
}

const NAV_ITEMS = [
  { id: 'pulse', label: '光影刻度' },
  { id: 'frames', label: '十二格' },
  { id: 'seasons', label: '四季暗房' },
  { id: 'discoveries', label: '六枚底片' },
  { id: 'works', label: '器物群星' },
  { id: 'letter', label: '岁末长信', alwaysShow: true },
];

export function Masthead({
  reports,
  activeYear,
  onSelectYear,
  soundOn,
  onToggleSound,
  onEasterEgg,
}: MastheadProps) {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('');
  const clicksRef = useRef({ count: 0, timer: 0 });

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, y / maxScroll)));

      let current = '';
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= window.innerHeight * 0.36) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const state = clicksRef.current;
    state.count += 1;
    if (state.timer) window.clearTimeout(state.timer);
    if (state.count >= 5) {
      state.count = 0;
      onEasterEgg();
      return;
    }
    state.timer = window.setTimeout(() => {
      state.count = 0;
    }, 1800);
    if (window.scrollY > 40) {
      scrollToTarget(0, 0);
    }
  };

  return (
    <header className={`masthead ${scrolled ? 'masthead--scrolled' : ''}`}>
      <div className="container masthead__inner">
        <a
          href="#top"
          className="masthead__brand"
          onClick={handleBrandClick}
          title="回到顶部（连点五下有回声）"
        >
          <span className="masthead__lens-mark" aria-hidden="true" />
          <span>AI Chronicles</span>
        </a>

        <nav className="masthead__nav" aria-label="年度档案导航">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className={`masthead__link ${item.alwaysShow ? '' : 'masthead__link--hide-mobile'} ${
                activeSection === item.id ? 'masthead__link--active' : ''
              }`}
              onClick={(e) => {
                e.preventDefault();
                scrollToTarget(`#${item.id}`, item.id === 'frames' ? 0 : -64);
              }}
            >
              {item.label}
            </a>
          ))}

          <div className="masthead__controls">
            <button
              type="button"
              className={`sound-toggle ${soundOn ? 'sound-toggle--on' : ''}`}
              onClick={onToggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? '关闭雾夜声景与快门音效' : '开启雾夜声景与快门音效'}
              title={soundOn ? '关闭声景' : '开启声景与快门音效'}
              data-magnetic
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
              <span className="sound-toggle__label">{soundOn ? '雨夜声景' : '声景'}</span>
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
