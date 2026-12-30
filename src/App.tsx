import { useState } from 'react';
import { ANNUAL_REPORTS, getReportByYear } from './years/registry';
import { soundscape } from './lib/soundscape';
import { Masthead } from './components/Masthead';
import { OpeningStage } from './components/OpeningStage';
import { PulseOverview } from './components/PulseOverview';
import { FourSeasonsArc } from './components/FourSeasonsArc';
import { UnnoticedDetails } from './components/UnnoticedDetails';
import { WorksAndPantheon } from './components/WorksAndPantheon';
import { LetterToEden } from './components/LetterToEden';
import { ArchiveShelf } from './components/ArchiveShelf';

export function App() {
  const [activeYear, setActiveYear] = useState(ANNUAL_REPORTS[0].year);
  const [soundOn, setSoundOn] = useState(false);
  const [flashing, setFlashing] = useState(false);

  const report = getReportByYear(activeYear);

  const triggerShutter = (targetSelector: string, enableSound = false) => {
    if (enableSound && !soundscape.isEnabled()) {
      soundscape.enable();
      setSoundOn(true);
    }
    soundscape.playShutter(true);
    setFlashing(true);
    window.setTimeout(() => setFlashing(false), 440);
    const el = document.querySelector(targetSelector);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleToggleSound = () => {
    const next = soundscape.toggle();
    setSoundOn(next);
    if (next) {
      soundscape.playApertureTick(6);
    }
  };

  return (
    <>
      <div className="film-grain" aria-hidden="true" />
      {flashing ? <div className="shutter-flash" aria-hidden="true" /> : null}

      <Masthead
        reports={ANNUAL_REPORTS}
        activeYear={activeYear}
        onSelectYear={(y) => {
          soundscape.playApertureTick(3);
          setActiveYear(y);
        }}
        soundOn={soundOn}
        onToggleSound={handleToggleSound}
      />

      <main>
        <OpeningStage
          report={report}
          onEnterChronicle={() => triggerShutter('#pulse', true)}
          onJumpToLetter={() => triggerShutter('#letter', false)}
        />
        <PulseOverview report={report} />
        <FourSeasonsArc seasons={report.seasons} />
        <UnnoticedDetails discoveries={report.discoveries} />
        <WorksAndPantheon
          works={report.works}
          tools={report.tools}
          pantheon={report.pantheon}
        />
        <LetterToEden letter={report.letter} letterImage={report.letterImage} />
        <ArchiveShelf
          reports={ANNUAL_REPORTS}
          activeYear={activeYear}
          onSelectYear={setActiveYear}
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
    </>
  );
}
