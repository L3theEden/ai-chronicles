import type { AnnualReport } from './types';
import { report2026 } from './2026';

export const ANNUAL_REPORTS: AnnualReport[] = [
  report2026,
];

export const FUTURE_YEAR_SLOTS = [
  {
    year: '2027',
    status: '待书写',
    note: '运行 npm run new-year 2027 即可生成下一年独立目录，延续这份跨年度的人机共行档案。',
  },
];

export function getReportByYear(year: string): AnnualReport {
  return ANNUAL_REPORTS.find((r) => r.year === year) ?? ANNUAL_REPORTS[0];
}
