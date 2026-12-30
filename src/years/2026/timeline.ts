import type { SeasonChapter } from '../types';

export const seasons2026: SeasonChapter[] = [
  {
    id: 'spring',
    seasonLabel: '春 · 1月至3月',
    title: '试探、借火与七十九次身份拷问',
    period: '2026.01 至 2026.03',
    summary:
      '一切始于 1 月 25 日终端里敲下的第一条消息。整个春天你在不同模型和工具之间反复试探边界，从最初用「你是一名资深工程师」这样的角色提示起步，很快转向用 TDD 和验收标准把 AI 纳入工程纪律。',
    voiceShift: '常用口吻：从「你是什么模型？」「帮我建一个项目」走向「先输出可以落地的验收标准定义」。',
    events: [
      {
        date: '01.25',
        heading: '第一束终端微光',
        detail: '在 Claude Code 里开启 2026 年第一场会话，从好奇尝试走向高频日常协作。',
      },
      {
        date: '02.12',
        heading: '第一次全速运转',
        detail: '单日完成上百次工具调用，探索 Java 与前端全栈协作，并开始安装外部 Skill 扩展能力。',
      },
      {
        date: '03.11',
        heading: '引入验收标准与 TDD',
        detail: '开始要求先写清 AC 定义再写代码，并在 3 月正式让 Codex 进入日常主力工具链。',
      },
    ],
  },
  {
    id: 'summer',
    seasonLabel: '夏 · 4月至6月',
    title: '十五天无休冲刺与跨端创造',
    period: '2026.04 至 2026.06',
    summary:
      '这是上半年最密集的建造季。你一边在博客里用普罗米修斯、西西弗斯与浮士德写下对工程与 AI 的思考，一边打赢了毕业论文排版与答辩的硬仗，紧接着没有停歇，接连做出跨端本地收藏应用与 Kotlin Multiplatform 阅读器。',
    voiceShift: '常用口吻：「先不要修改代码」「把编译过程写入缓存文件」「全本地服务，后续可能会引入 AI」。',
    events: [
      {
        date: '04.21',
        heading: '写下属于自己的技术神话',
        detail: '搭建 coderEdenBlog，写下《偷来的火也要有人看管》与《vibe coding 也需要人守夜》。',
      },
      {
        date: '05.09 至 05.23',
        heading: '全年最长的 15 天连续纪录',
        detail: '从 66 页 LaTeX 毕业论文封面下划线与字体的逐像素校对，无缝切换到全本地跨端收藏应用。',
      },
      {
        date: '06.20',
        heading: '跨平台阅读器密集落地',
        detail: '6 月单月在 Claude Code 交互 226 次，用 Compose Multiplatform 与 SQLDelight 持续打磨 SukiReader。',
      },
    ],
  },
  {
    id: 'autumn',
    seasonLabel: '秋 · 7月至10月',
    title: '盛夏留白与生活系统的诞生',
    period: '2026.07 至 2026.10',
    summary:
      '7 月和 8 月曲线骤然沉静，8 月全年仅留下 11 条记录，那是走出屏幕、经历现实换季的呼吸期。9 月底你带着轻快的好奇心回归，10 月 11 日起，你开始把 AI 请出代码仓库，用 Eden OS 梳理日常计划与身体节律。',
    voiceShift: '常用口吻：「你应该主动去估算一下，而不是每次等我来推进」「先检查当前状态和遗漏记录」。',
    events: [
      {
        date: '08.01 至 08.31',
        heading: '全年最安静的月份',
        detail: '告别高频终端冲刺，把时间还给真实生活的过渡与喘息，整月仅 11 次 AI 交互。',
      },
      {
        date: '09.27',
        heading: '秋日午后的轻盈回归',
        detail: '没有沉重的需求文档，只是一时兴起折腾起小应用与解谜小游戏，重新找回做东西的玩心。',
      },
      {
        date: '10.11',
        heading: 'Eden OS 正式启动',
        detail: '搭建跨 AI 工具共享上下文的个人工作目录，用协议与摘要让不同助手接力陪伴日常生活。',
      },
    ],
  },
  {
    id: 'winter',
    seasonLabel: '冬 · 11月至12月',
    title: '建立秩序、多端接力与五只白龙',
    period: '2026.11 至 2026.12',
    summary:
      '年末迎来全年最高峰：12 月单月交互 801 次。你不再只是使用 AI，而是开始为 AI 制定方法论与边界：开源 dev-workflow、打磨 gemini-local-desk、发布 PageSeed v1.3.0，并在忙碌的缝隙里亲手创造了五只陪伴读书写代码的白龙桌宠。',
    voiceShift: '常用口吻：「我的轻量是流程的轻量，细节需要完善清楚」「和旧流程比对」「证据诚实」。',
    events: [
      {
        date: '11.29',
        heading: '沉淀自己的开发工作流',
        detail: '将长期磨合出的规划、重构、实施与评审经验凝练成 dev-workflow 开源 Skill 套件。',
      },
      {
        date: '12.05 至 12.08',
        heading: '最繁忙的深夜与最柔软的桌宠',
        detail: '12 月 5 日创下 171 次交互年度峰值；三天后，霜翎、栞栞、云绒等五只白龙悄然落户桌面。',
      },
      {
        date: '12.14',
        heading: '凌晨一点的 61 分钟独自航行',
        detail: '单轮最长自主执行跨越 61 分 52 秒，160 项测试零重试全绿，正式发布 PageSeed v1.3.0。',
      },
    ],
  },
];
