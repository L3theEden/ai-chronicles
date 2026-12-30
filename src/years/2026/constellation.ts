import type { PantheonMember, ToolNode, WorkItem } from '../types';

export const works2026: WorkItem[] = [
  {
    title: 'PageSeed',
    period: '2026.12',
    kind: '开源自动化工具',
    summary:
      '以 Excel 驱动浏览器表单填写与验证的 CLI 引擎。在单工人、零重试的严苛测试门禁下迭代至 v1.3.0，实现了 160 项自动化用例全绿与可追溯运行台账。',
    href: 'https://github.com/L3theEden/PageSeed',
  },
  {
    title: 'gemini-local-desk',
    period: '2026.12',
    kind: '本地智能体桥接',
    summary:
      '为普通网页对话赋予本地工作区与工具执行能力的桌面协作项目。12 月投入最密集的架构打磨与检查点恢复验证，让想法与本地文件系统真正打通。',
    href: 'https://github.com/L3theEden/gemini-local-desk',
  },
  {
    title: 'dev-workflow',
    period: '2026.11 至 12',
    kind: '中文开发 Skill 套件',
    summary:
      '将一整年人机协作踩过的坑沉淀成可复用的工作流规范，确立「流程轻量、细节完整」「删除测试」与「证据诚实」等工程契约。',
    href: 'https://github.com/L3theEden/dev-workflow',
  },
  {
    title: 'coderEdenBlog',
    period: '2026.04 至 11',
    kind: '个人技术与随笔志',
    summary:
      '把并发锁、构建卡死、AI 捷径与深夜调试写进普罗米修斯、浮士德、西西弗斯与俄耳甫斯的隐喻里，为每一篇感性随笔配上一份冷静的技术注疏。',
    href: 'https://github.com/L3theEden/coderEdenBlog',
  },
  {
    title: 'SukiReader 与全本地收藏夹',
    period: '2026.05 至 07',
    kind: '跨平台个人应用',
    summary:
      '横跨 Flutter 与 Kotlin Multiplatform 的两次跨端实践，覆盖 Android、iOS 与桌面端，坚持本地优先、数据可导入导出，为未来接入 AI 预留接口。',
  },
  {
    title: 'Eden OS 与五只白龙桌宠',
    period: '2026.10 至 12',
    kind: '生活协议与桌面陪伴',
    summary:
      '一方面用结构化目录和协议让不同 AI 接力陪伴日常计划与复盘；另一方面亲手绘制并打包霜翎、栞栞、云绒等五只银发白龙，在写代码和阅读时静静守在一旁。',
  },
];

export const tools2026: ToolNode[] = [
  { name: 'Codex', role: '主力深度工程与多智能体编排', tier: 'core' },
  { name: 'Claude Code', role: '全年最早的终端搭档，贯穿春夏冬三季', tier: 'core' },
  { name: 'Antigravity', role: '12 月加入的高维设计、规划与全链路协作', tier: 'core' },
  { name: 'Cursor', role: '编辑器内交互与工作流试验场', tier: 'core' },
  { name: 'Gemini Local Desk', role: '亲手打造的本地对话桥接实验', tier: 'core' },
  { name: 'GitHub Copilot', role: '日常补全与轻量协作', tier: 'explored' },
  { name: 'Kimi Code', role: '终端编码体验对比', tier: 'explored' },
  { name: 'OpenCode', role: '开源终端 Agent 架构探索', tier: 'explored' },
  { name: 'Ollama', role: '本地离线模型运行环境', tier: 'explored' },
  { name: 'Cherry Studio', role: '多模型桌面客户端', tier: 'explored' },
  { name: 'Lingma', role: 'IDE 辅助编码体验', tier: 'explored' },
  { name: 'Qoder', role: '国产 Agent 编程工具探索', tier: 'explored' },
  { name: 'Grok', role: '对话与信息检索对照', tier: 'explored' },
  { name: 'Doubao', role: '中文日常交互体验', tier: 'explored' },
  { name: 'MiniMax Agent', role: '早春主力模型之一与 Agent 尝试', tier: 'explored' },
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
