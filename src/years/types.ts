export interface HighlightStat {
  label: string;
  value: string;
  note: string;
}

export interface MonthlyPoint {
  month: string;
  label: string;
  claude: number;
  codex: number;
  antigravity: number;
  total: number;
}

export interface SeasonChapter {
  id: string;
  seasonLabel: string;
  title: string;
  period: string;
  summary: string;
  voiceShift: string;
  events: {
    date: string;
    heading: string;
    detail: string;
  }[];
}

export interface DiscoveryItem {
  id: string;
  shortTitle: string;
  headline: string;
  metricValue: string;
  metricLabel: string;
  observation: string;
  evidence: string;
}

export interface WorkItem {
  title: string;
  period: string;
  kind: string;
  summary: string;
  href?: string;
}

export interface ToolNode {
  name: string;
  role: string;
  tier: 'core' | 'explored';
}

export interface PantheonMember {
  name: string;
  count: number;
  discipline: string;
}

export interface AnnualLetter {
  heading: string;
  dateLabel: string;
  salutation: string;
  paragraphs: string[];
  signoff: string;
  postscript: string;
}

export interface FrameNote {
  title: string;
  caption: string;
}

export interface AnnualReport {
  year: string;
  title: string;
  subtitle: string;
  dateRange: string;
  heroImage: string;
  letterImage: string;
  highlights: HighlightStat[];
  heatmap: {
    days: number[];
    maxDayValue: number;
    activeDays: number;
    longestStreak: number;
    longestStreakRange: string;
    milestones: Record<string, string>;
  };
  circadian: {
    hourly: number[];
    peakHour: number;
    peakCount: number;
    quietWindow: string;
    lateNightCount: number;
    summary: string;
  };
  monthly: MonthlyPoint[];
  frames?: FrameNote[];
  seasons: SeasonChapter[];
  discoveries: DiscoveryItem[];
  works: WorkItem[];
  tools: ToolNode[];
  pantheon: PantheonMember[];
  letter: AnnualLetter;
}
