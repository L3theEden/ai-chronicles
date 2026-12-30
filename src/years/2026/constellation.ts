import type { PantheonMember, ToolNode, WorkItem } from '../types';

export const works2026: WorkItem[] = [
  {
    title: 'PageSeed',
    period: '2026.12',
    kind: '表单与验证器',
    summary:
      '由一张 Excel 表格出发，让浏览器自己走完填写、核对与留痕的 CLI 工具。在单工人、零重试的冷峻考场里迭代至 v1.3.0——160 项测试一次点亮，每一步都留得住诚实的脚印。',
    href: 'https://github.com/L3theEden/PageSeed',
  },
  {
    title: 'gemini-local-desk',
    period: '2026.12',
    kind: '本地书桌桥接',
    summary:
      '替网页里的对话开一扇通往本地书桌的窗，让文字能亲手触碰到文件与终端。那是 12 月夜灯照得最久的地方，反复拆解中断、接续与记忆，只为把漂浮的念头稳稳接回硬盘。',
    href: 'https://github.com/L3theEden/gemini-local-desk',
  },
  {
    title: 'dev-workflow',
    period: '2026.11 — 12',
    kind: '开发手记与规矩',
    summary:
      '把一年来与 AI 磕碰出的经验收成几册趁手的小工具，记下「流程要轻、细节要实」，也写下「删除测试」与「证据诚实」——不是束缚人的教条，而是夜航时彼此认得的灯塔。',
    href: 'https://github.com/L3theEden/dev-workflow',
  },
  {
    title: 'coderEdenBlog',
    period: '2026.04 — 11',
    kind: '随笔与技术注疏',
    summary:
      '把并发锁、构建卡顿、AI 的捷径和深夜调试，悄悄放进普罗米修斯、浮士德、西西弗斯与俄耳甫斯的旧故事里。每一篇带着雾气的文字背后，都附着一页清醒冷静的注疏。',
    href: 'https://github.com/L3theEden/coderEdenBlog',
  },
  {
    title: 'SukiReader 与全本地收藏夹',
    period: '2026.05 — 07',
    kind: '跨端个人器物',
    summary:
      '跨越 Flutter 与 Kotlin Multiplatform 的两次实践，落在手机与桌面之间。始终守着「本地优先」的底线——数据装在自己口袋里，进出自由，也为未来的智能留一扇轻掩的门。',
  },
  {
    title: 'Eden OS 与五只白龙桌宠',
    period: '2026.10 — 12',
    kind: '日常协议与桌面陪伴',
    summary:
      '一半是秩序，用干净的目录与交接页让不同 AI 轮流照看计划与复盘；一半是温柔，亲手绘出霜翎（Frostquill）、霜翎团子、栞栞、云绒与小龙娘，在你伏案阅读时，替你守住屏幕那一角安静的雪。',
  },
];

export const tools2026: ToolNode[] = [
  { name: 'Codex', role: '深水区的主力搭档，与并行派出的子智能体一同开路', tier: 'core' },
  { name: 'Claude Code', role: '这一年最早亮起的终端窗口，陪你走过春夏冬三季', tier: 'core' },
  { name: 'Antigravity', role: '12 月入席，共担构思、视觉与长线规划', tier: 'core' },
  { name: 'Cursor', role: '编辑器里的试音间，用来推演新的手感与流程', tier: 'core' },
  { name: 'Gemini Local Desk', role: '亲手搭起的桥，让网页对话框接上本地书桌', tier: 'core' },
  { name: 'GitHub Copilot', role: '行间的轻声补全与顺手照应', tier: 'explored' },
  { name: 'Kimi Code', role: '另一扇终端窗口的对照体验', tier: 'explored' },
  { name: 'OpenCode', role: '翻看开源终端智能体的内部构造', tier: 'explored' },
  { name: 'Ollama', role: '断网也亮着的本地火塘', tier: 'explored' },
  { name: 'Cherry Studio', role: '并排陈列不同模型的桌面窗台', tier: 'explored' },
  { name: 'Lingma', role: '编辑器里的随手助力', tier: 'explored' },
  { name: 'Qoder', role: '国产智能体编程的新试探', tier: 'explored' },
  { name: 'Grok', role: '对照阅读与信息检索的另一束光', tier: 'explored' },
  { name: 'Doubao', role: '中文日常聊天的随身对照', tier: 'explored' },
  { name: 'MiniMax Agent', role: '早春常驻的火种之一与早期试验', tier: 'explored' },
];

export const pantheon2026: PantheonMember[] = [
  { name: 'Lovelace', count: 5, discipline: '计算先驱' },
  { name: 'Gauss', count: 5, discipline: '数学与结构' },
  { name: 'Noether', count: 4, discipline: '抽象代数' },
  { name: 'Gödel', count: 4, discipline: '形式逻辑' },
  { name: 'Descartes', count: 4, discipline: '方法论' },
  { name: 'Galileo', count: 4, discipline: '实证观察' },
  { name: 'Nietzsche', count: 4, discipline: '哲学叩问' },
  { name: 'Copernicus', count: 4, discipline: '视角翻转' },
  { name: 'Helmholtz', count: 4, discipline: '系统守恒' },
  { name: 'Newton', count: 3, discipline: '经典力学' },
  { name: 'Kuhn', count: 3, discipline: '范式转移' },
  { name: 'Aristotle', count: 2, discipline: '第一性原理' },
];
