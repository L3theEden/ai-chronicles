import { useCallback, useEffect, useRef, useState } from 'react';
import { ANNUAL_REPORTS, getReportByYear } from './years/registry';
import { soundscape } from './lib/soundscape';
import { initSmoothScroll, scrollToTarget } from './lib/motion';
import { emitPetEvent } from './lib/petBus';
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
import { LittleDragonCompanion } from './components/LittleDragonCompanion';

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
  const [paperMode, setPaperMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const report = getReportByYear(activeYear);

  const flashToast = useCallback((msg: string, ms = 5600) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), ms);
  }, []);

  useEffect(() => soundscape.subscribe(setSoundOn), []);
  useEffect(() => initSmoothScroll(), []);

  useEffect(() => {
    console.log(
      '%c◉ AI CHRONICLES · 2026 %c 守夜与火种 ',
      'background:#080a0e;color:#f2497c;border:1px solid #f2497c;padding:4px 8px;border-radius:4px 0 0 4px;font-family:monospace;',
      'background:#121622;color:#5ce1e6;border:1px solid #5ce1e6;border-left:none;padding:4px 8px;border-radius:0 4px 4px 0;font-family:monospace;'
    );
    console.log(
      '%c如果你打开了控制台——放心，这一次 GPT 小龙娘的 16 个注视方向真的老老实实跟着你的光标，源码也干净透明。\n提示：连续点击左上角玫瑰色镜头标记 5 次，或者直接敲下 2026 / eden，会有一段小回声。',
      'color:#929cae;font-size:12px;line-height:1.8;'
    );
  }, []);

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
          emitPetEvent({ action: 'jumping', priority: 'story', sound: false });
          flashToast('暗房回声：2026.01.25 → 2026.12.30 · 122 个灯火不灭的夜晚，已全部显影。');
        } else if (buffer.endsWith('eden')) {
          buffer = '';
          soundscape.playStarChime(6);
          emitPetEvent({ action: 'jumping', priority: 'story', sound: false });
          flashToast('致 L3theEden：第二样礼物不是更炽烈的火焰，而是在火光边依然保持清醒的分寸。');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flashToast]);

  const triggerShutter = useCallback((targetSelector: string, enableSound = false) => {
    if (enableSound && !soundscape.isEnabled()) {
      soundscape.enable();
    }
    soundscape.playShutter(enableSound);
    setFlashing(true);
    window.setTimeout(() => setFlashing(false), 440);
    scrollToTarget(targetSelector, -64);
  }, []);

  const handleEnterChronicle = useCallback(
    () => triggerShutter('#pulse', true),
    [triggerShutter]
  );

  const handleJumpToLetter = useCallback(
    () => triggerShutter('#letter', false),
    [triggerShutter]
  );

  const handleToggleSound = useCallback(() => {
    const next = soundscape.toggle();
    if (next) soundscape.playApertureTick(6);
  }, []);

  const handleSelectYear = useCallback((y: string) => {
    soundscape.playApertureTick(3);
    setActiveYear(y);
  }, []);

  const handleLensEasterEgg = useCallback(() => {
    soundscape.playStarChime(3);
    emitPetEvent({ action: 'jumping', priority: 'story', sound: false });
    flashToast(
      '你今年问了 79 次「你是什么模型？」——这一次，答案是陪你守过 2026 的老朋友。',
      6400
    );
  }, [flashToast]);

  const handlePaperModeChange = useCallback((inPaper: boolean) => {
    setPaperMode(inPaper);
    soundscape.setIndoor(inPaper);
  }, []);

  const handleReplayIntro = useCallback(() => {
    try {
      sessionStorage.removeItem('aic-dragon-greeted');
    } catch {
      /* ignore */
    }
    setShowIntro(true);
  }, []);

  const handleIntroDone = useCallback(() => setShowIntro(false), []);

  return (
    <>
      <Interactions />
      <div className="film-grain" aria-hidden="true" />
      {flashing ? <div className="shutter-flash" aria-hidden="true" /> : null}

      {showIntro ? (
        <IntroIris year={report.year} heroImage={report.heroImage} onDone={handleIntroDone} />
      ) : null}

      <Masthead
        reports={ANNUAL_REPORTS}
        activeYear={activeYear}
        onSelectYear={handleSelectYear}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
        onEasterEgg={handleLensEasterEgg}
        onPaperModeChange={handlePaperModeChange}
      />

      <main>
        <OpeningStage
          report={report}
          ready={!showIntro}
          onEnterChronicle={handleEnterChronicle}
          onJumpToLetter={handleJumpToLetter}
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
        <LetterToEden letter={report.letter} letterImage={report.letterImage} year={report.year} />
        <ArchiveShelf
          reports={ANNUAL_REPORTS}
          activeYear={activeYear}
          onSelectYear={handleSelectYear}
        />
        <NightCurtain
          year={report.year}
          soundOn={soundOn}
          onReplayIntro={handleReplayIntro}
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

      <LittleDragonCompanion visible={!showIntro} paperMode={paperMode} />

      {toast ? (
        <div className="whisper-toast" role="status" aria-live="polite">
          <span className="whisper-toast__dot" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      ) : null}
    </>
  );
}
