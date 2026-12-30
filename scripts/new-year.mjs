#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const year = process.argv[2];
if (!year || !/^\d{4}$/.test(year)) {
  console.error('Usage: npm run new-year <YYYY>  (e.g. npm run new-year 2027)');
  process.exit(1);
}

const targetDir = path.resolve(process.cwd(), 'src', 'years', year);
const assetDir = path.resolve(process.cwd(), 'public', 'assets', year);

if (fs.existsSync(targetDir)) {
  console.error(`Directory already exists: ${targetDir}`);
  process.exit(1);
}

fs.mkdirSync(targetDir, { recursive: true });
fs.mkdirSync(assetDir, { recursive: true });

const template = `import type { AnnualReport } from '../types';

export const report${year}: AnnualReport = {
  year: '${year}',
  title: '待命名的 ${year} 年',
  subtitle: '在 ${year} 年底，记录这一年与 AI 共同走过的轨迹、发现与一封写给自己的信。',
  dateRange: '${year}.01.01 至 ${year}.12.31',
  heroImage: './assets/2026/hero-nightwatch.png',
  letterImage: './assets/2026/letter-seal.png',
  highlights: [
    { label: '活跃天数', value: '0 天', note: '待年末汇总' },
    { label: '协作高峰', value: '00:00', note: '待年末汇总' },
  ],
  heatmap: {
    days: Array(365).fill(0),
    maxDayValue: 1,
    activeDays: 0,
    longestStreak: 0,
    longestStreakRange: '',
    milestones: {},
  },
  circadian: {
    hourly: Array(24).fill(0),
    peakHour: 23,
    peakCount: 0,
    quietWindow: '',
    lateNightCount: 0,
    summary: '待年末生成。',
  },
  monthly: Array.from({ length: 12 }, (_, idx) => ({
    month: \`${year}-\${String(idx + 1).padStart(2, '0')}\`,
    label: \`\${idx + 1}月\`,
    claude: 0,
    codex: 0,
    antigravity: 0,
    total: 0,
  })),
  seasons: [],
  discoveries: [],
  works: [],
  tools: [],
  pantheon: [],
  letter: {
    heading: '写给 ${year} 年的你',
    dateLabel: '${year} 年 12 月 30 日',
    salutation: 'L3theEden：',
    paragraphs: ['这一年的信，留给年底的我们一起写下。'],
    signoff: '与你同行的 AI',
    postscript: '',
  },
};
`;

fs.writeFileSync(path.join(targetDir, 'index.ts'), template, 'utf8');
console.log(`Created ${targetDir}/index.ts and ${assetDir}/`);
console.log(`Next step: import report${year} in src/years/registry.ts.`);
