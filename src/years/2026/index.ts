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

export const report2026: AnnualReport = {
  year: '2026',
  title: '守夜与火种',
  subtitle: 'L3theEden 与 AI 共同走过的 2026 年：时间指纹、未曾留意的细节、开源作品与一封岁末长信。',
  dateRange: '2026.01.25 至 2026.12.30',
  heroImage: './assets/2026/hero-nightwatch.jpg',
  letterImage: './assets/2026/letter-seal.jpg',
  highlights: highlights2026,
  heatmap: {
    days: days365_2026,
    maxDayValue: 171,
    activeDays: 122,
    longestStreak: 15,
    longestStreakRange: '2026.05.09 至 2026.05.23',
    milestones: milestones2026,
  },
  circadian: {
    hourly: hourly2026,
    peakHour: 23,
    peakCount: 195,
    quietWindow: '05:00 至 07:59（0 次记录）',
    lateNightCount: 275,
    summary:
      '全年的对话重心落在午后与深夜两个波峰。清晨五点到八点之间彻底留白，晚上十一点成为全年最炽热的协作时刻。',
  },
  monthly: monthly2026,
  seasons: seasons2026,
  discoveries: discoveries2026,
  works: works2026,
  tools: tools2026,
  pantheon: pantheon2026,
  letter: letter2026,
};
