import type { AnnualReport } from './types';
import { report2026 } from './2026';

export const ANNUAL_REPORTS: AnnualReport[] = [report2026];

export const FUTURE_YEAR_SLOTS = [
  {
    year: '2027',
    status: '未曝光胶片 · 待装卷',
    note: '等明年冬天，运行 npm run new-year 2027，就能在档案架上展开下一年的底片与书信。',
  },
];

export function getReportByYear(year: string): AnnualReport {
  return ANNUAL_REPORTS.find((r) => r.year === year) ?? ANNUAL_REPORTS[0];
}
