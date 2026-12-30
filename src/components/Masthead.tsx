import { memo, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import type { AnnualReport } from '../years/types';
import { scrollToTarget, subscribeScroll } from '../lib/motion';

interface MastheadProps {
  reports: AnnualReport[];
  activeYear: string;
  onSelectYear: (year: string) => void;
  soundOn: boolean;
  onToggleSound: () => void;
  onEasterEgg: () => void;
  onPaperModeChange?: (inPaper: boolean) => void;
}

const NAV_ITEMS = [
  { id: 'pulse', label: '光影刻度' },
  { id: 'frames', label: '十二格' },
  { id: 'seasons', label: '四季暗房' },
  { id: 'discoveries', label: '六枚底片' },
  { id: 'works', label: '器物群星' },
  { id: 'letter', label: '岁末长信', alwaysShow: true },
];

const CHAPTER_RAIL = [
  { id: 'top', num: '00', label: '取景器' },
  { id: 'pulse', num: '01', label: '光影刻度' },
  { id: 'frames', num: '02', label: '十二格' },
  { id: 'seasons', num: '03', label: '四季暗房' },
  { id: 'discoveries', num: '04', label: '六枚底片' },
  { id: 'works', num: '05', label: '器物群星' },
  { id: 'letter', num: '06', label: '岁末长信' },
  { id: 'finale', num: '07', label: '守夜终章' },
];

export const Masthead = memo(function Masthead({
  reports,
  activeYear,
  onSelectYear,
  soundOn,
  onToggleSound,
  onEasterEgg,
  onPaperModeChange,
}: MastheadProps) {
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('top');
  const [paperMode, setPaperMode] = useState(false);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const clicksRef = useRef({ count: 0, timer: 0 });
  const stateRef = useRef({ scrolled: false, section: 'top', paper: false });

  // Zero-re-render scroll progress + cached section offsetTops
  useEffect(() => {
    let maxScroll = 1;
    let offsets: { id: string; top: number; bottom: number }[] = [];

    const measure = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      offsets = CHAPTER_RAIL.map((item) => {
        const el = document.getElementById(item.id);
        if (!el) return { id: item.id, top: Infinity, bottom: Infinity };
        const rect = el.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        return { id: item.id, top, bottom: top + rect.height };
      });
    };

    const onScroll = (y: number) => {
      if (progressRef.current) {
        const p = Math.min(1, Math.max(0, y / maxScroll));
        progressRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      const nextScrolled = y > 32;
      if (nextScrolled !== stateRef.current.scrolled) {
        stateRef.current.scrolled = nextScrolled;
        setScrolled(nextScrolled);
      }

      const probe = y + window.innerHeight * 0.34;
      let current = 'top';
      let inLetter = false;
      for (let i = 0; i < offsets.length; i++) {
        const o = offsets[i];
        if (probe >= o.top) current = o.id;
        if (o.id === 'letter' && y + 56 >= o.top && y + 56 < o.bottom) {
          inLetter = true;
        }
      }
      if (current !== stateRef.current.section) {
        stateRef.current.section = current;
        setActiveSection(current);
      }
      if (inLetter !== stateRef.current.paper) {
        stateRef.current.paper = inLetter;
        setPaperMode(inLetter);
        onPaperModeChange?.(inLetter);
      }
    };

    measure();
    onScroll(window.scrollY);
    const unsub = subscribeScroll(onScroll);
    const ro = new ResizeObserver(() => {
      measure();
      onScroll(window.scrollY);
    });
    ro.observe(document.body);
    window.addEventListener('resize', measure, { passive: true });
    return () => {
      unsub();
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [onPaperModeChange]);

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
    if (window.scrollY > 40) scrollToTarget(0, 0);
  };

  return (
    <>
      <header
        className={`masthead ${scrolled ? 'masthead--scrolled' : ''} ${
          paperMode ? 'masthead--paper' : ''
        }`}
      >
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
                  scrollToTarget(`#${item.id}`, -64);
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

        <div ref={progressRef} className="masthead__progress" aria-hidden="true" />
      </header>

      {/* Discreet desktop left-edge optical chapter rail */}
      <nav
        className={`chapter-rail ${paperMode ? 'chapter-rail--paper' : ''}`}
        aria-label="章节光圈刻度"
      >
        {CHAPTER_RAIL.map((ch) => (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            className={`chapter-rail__item ${
              activeSection === ch.id ? 'chapter-rail__item--active' : ''
            }`}
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget(ch.id === 'top' ? 0 : `#${ch.id}`, ch.id === 'top' ? 0 : -64);
            }}
            aria-label={`跳至 ${ch.label}`}
          >
            <span className="chapter-rail__tick" aria-hidden="true" />
            <span className="chapter-rail__label">
              <em>{ch.num}</em> {ch.label}
            </span>
          </a>
        ))}
      </nav>
    </>
  );
});
