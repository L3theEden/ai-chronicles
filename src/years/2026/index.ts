import type { AnnualReport } from '../types';
import {
  days365_2026,
  highlights2026,
  hourly2026,
  milestones2026,
  monthly2026,
} from './metrics';
import { seasons2026 } from './timeline';
import { discoveries2026 } from './discoveries';
import { pantheon2026, tools2026, works2026 } from './constellation';
import { letter2026 } from './letter';
import { frames2026 } from './frames';

export const report2026: AnnualReport = {
  year: '2026',
  title: '守夜与火种',
  subtitle:
    '暮色降下，湿黑的路面映着一盏未熄的窗。这是 L3theEden 与 AI 共同显影的 2026 年——三百六十五天里的光影刻度、几处未曾留意的回声、六件落地的器物，和一封趁夜写就的信。',
  dateRange: '2026.01.25 — 2026.12.30',
  heroImage: './assets/2026/hero-nightwatch.webp',
  letterImage: './assets/2026/letter-seal.webp',
  highlights: highlights2026,
  heatmap: {
    days: days365_2026,
    maxDayValue: 171,
    activeDays: 122,
    longestStreak: 15,
    longestStreakRange: '2026.05.09 — 2026.05.23',
    milestones: milestones2026,
  },
  circadian: {
    hourly: hourly2026,
    peakHour: 23,
    peakCount: 195,
    quietWindow: '05:00 — 07:59 · 彻底留白（0 次）',
    lateNightCount: 275,
    summary:
      '一整年的光斑落在午后与深夜两座波峰上。清晨五点到八点之间，屏幕完全熄灭，连一次试探也不曾落下；而晚上十一点，总是一天里取景框最亮的那一刻。',
  },
  monthly: monthly2026,
  frames: frames2026,
  seasons: seasons2026,
  discoveries: discoveries2026,
  works: works2026,
  tools: tools2026,
  pantheon: pantheon2026,
  letter: letter2026,
};
