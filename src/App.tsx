import { useCallback, useEffect, useRef, useState } from 'react';
import { ANNUAL_REPORTS, getReportByYear } from './years/registry';
import { soundscape } from './lib/soundscape';
import { initSmoothScroll, scrollToTarget } from './lib/motion';
import { Interactions } from './components/Interactions';
import { IntroIris } from './components/IntroIris';
import { Masthead } from './components/Masthead';
import { OpeningStage } from './components/OpeningStage';
import { PulseOverview } from './components/PulseOverview';
import { FilmStrip } from './components/FilmStrip';
import { FourSeasonsArc } from './components/FourSeasonsArc';
import { UnnoticedDetails } from './components/UnnoticedDetails';
import { WorksAndPantheon } from './components/WorksAndPantheon';
import { LetterToEden } from './components/LetterToEden';
import { ArchiveShelf } from './components/ArchiveShelf';
import { NightCurtain } from './components/NightCurtain';
import { FrostquillCompanion } from './components/FrostquillCompanion';

function shouldShowIntro(): boolean {
  try {
    if (window.location.search.includes('intro=1')) return true;
    return !sessionStorage.getItem('aic-intro-seen');
  } catch {
    return true;
  }
}

export function App() {
  const [activeYear, setActiveYear] = useState(ANNUAL_REPORTS[0].year);
  const [soundOn, setSoundOn] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [showIntro, setShowIntro] = useState(shouldShowIntro);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const report = getReportByYear(activeYear);

  const flashToast = useCallback((msg: string, ms = 5600) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  // Sync sound toggle UI with any component that enables/disables the engine
  useEffect(() => soundscape.subscribe(setSoundOn), []);

  // Smooth scrolling via Lenis
  useEffect(() => initSmoothScroll(), []);

  // Quiet archival note in DevTools console (nod to unpacking source code)
  useEffect(() => {
    console.log(
      '%c◉ AI CHRONICLES · 2026 %c 守夜与火种 ',
      'background:#080a0e;color:#f2497c;border:1px solid #f2497c;padding:4px 8px;border-radius:4px 0 0 4px;font-family:monospace;',
      'background:#121622;color:#5ce1e6;border:1px solid #5ce1e6;border-left:none;padding:4px 8px;border-radius:0 4px 4px 0;font-family:monospace;'
    );
    console.log(
      '%c如果你打开了控制台——放心，这一次霜翎的目光确实老老实实跟着你的光标，源码也干净透明。\n提示：在页面上连续点击左上角玫瑰色镜头标识 5 次，或者直接敲下 2026，会有一段小回声。',
      'color:#929cae;font-size:12px;line-height:1.8;'
    );
  }, []);

  // Secret keyboard whisper ("2026" or "eden")
  useEffect(() => {
    let buffer = '';
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.length === 1) {
        buffer = (buffer + e.key.toLowerCase()).slice(-12);
        if (buffer.endsWith('2026')) {
          buffer = '';
          soundscape.playStarChime(4);
          flashToast('暗房回声：2026.01.25 → 2026.12.30 · 122 个灯火不灭的夜晚，已全部显影。');
        } else if (buffer.endsWith('eden')) {
          buffer = '';
          soundscape.playStarChime(6);
          flashToast('致 L3theEden：第二样礼物不是更炽烈的火焰，而是在火光边依然保持清醒的分寸。');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flashToast]);

  const triggerShutter = (targetSelector: string, enableSound = false) => {
    if (enableSound && !soundscape.isEnabled()) {
      soundscape.enable();
    }
    soundscape.playShutter(true);
    setFlashing(true);
    window.setTimeout(() => setFlashing(false), 440);
    scrollToTarget(targetSelector, targetSelector === '#frames' ? 0 : -64);
  };

  const handleToggleSound = () => {
    const next = soundscape.toggle();
    if (next) {
      soundscape.playApertureTick(6);
    }
  };

  const handleLensEasterEgg = () => {
    soundscape.playStarChime(3);
    flashToast('你今年问了 79 次「你是什么模型？」——这一次，答案是陪你守过 2026 的老朋友。', 6400);
  };

  return (
    <>
      <Interactions />
      <div className="film-grain" aria-hidden="true" />
      {flashing ? <div className="shutter-flash" aria-hidden="true" /> : null}

      {showIntro ? (
        <IntroIris
          year={report.year}
          heroImage={report.heroImage}
          onDone={() => setShowIntro(false)}
        />
      ) : null}

      <Masthead
        reports={ANNUAL_REPORTS}
        activeYear={activeYear}
        onSelectYear={(y) => {
          soundscape.playApertureTick(3);
          setActiveYear(y);
        }}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onEasterEgg={handleLensEasterEgg}
      />

      <main>
        <OpeningStage
          report={report}
          ready={!showIntro}
          onEnterChronicle={() => triggerShutter('#pulse', true)}
          onJumpToLetter={() => triggerShutter('#letter', false)}
        />
        <PulseOverview report={report} />
        <FilmStrip report={report} />
        <FourSeasonsArc seasons={report.seasons} />
        <UnnoticedDetails discoveries={report.discoveries} />
        <WorksAndPantheon
          works={report.works}
          tools={report.tools}
          pantheon={report.pantheon}
        />
        <LetterToEden
          letter={report.letter}
          letterImage={report.letterImage}
          year={report.year}
        />
        <ArchiveShelf
          reports={ANNUAL_REPORTS}
          activeYear={activeYear}
          onSelectYear={setActiveYear}
        />
        <NightCurtain
          year={report.year}
          onReplayIntro={() => setShowIntro(true)}
        />
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <span>私人细处已随暮雾隐去，仅留时间刻度与公开作品。</span>
          <span className="mono" style={{ fontSize: 'var(--text-xs)' }}>
            AI CHRONICLES · {report.year} · L3THEEDEN
          </span>
        </div>
      </footer>

      <FrostquillCompanion visible={!showIntro} />

      {toast ? (
        <div className="whisper-toast" role="status" aria-live="polite">
          <span className="whisper-toast__dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      ) : null}
    </>
  );
}
