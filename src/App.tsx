import { useState } from 'react';
import { ANNUAL_REPORTS, getReportByYear } from './years/registry';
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
  const report = getReportByYear(activeYear);

  return (
    <>
      <Masthead
        reports={ANNUAL_REPORTS}
        activeYear={activeYear}
        onSelectYear={setActiveYear}
      />

      <main>
        <OpeningStage report={report} />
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
          <span>AI Chronicles · L3theEden 年度人机共行档案</span>
          <span className="tabular">{report.dateRange} · 公开脱敏版</span>
        </div>
      </footer>
    </>
  );
}
