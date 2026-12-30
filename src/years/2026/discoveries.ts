import type { DiscoveryItem } from '../types';

export const discoveries2026: DiscoveryItem[] = [
  {
    id: 'identity-checks',
    shortTitle: '七十九次身份拷问',
    headline: '你这一年问了 79 次「你是什么模型？」',
    metricValue: '79 次',
    metricLabel: '全年模型身份核验',
    observation:
      '从 3 月中旬起，在切换不同接口与客户端的那些日子里，你一次次在开口干活前先确认对面坐着的究竟是谁。你甚至严肃要求报出精确版本号与知识截止日期。那种近乎固执的较真，其实贯穿了你一整年的工程底色：绝不在模糊的前提下交付信任。',
    evidence:
      '从春天反复试探模型真身，到 12 月同时调度 Codex、Claude Code 与 Antigravity 接力完成开发、文档与发布，这份信任是你一轮轮验证出来的。',
  },
  {
    id: 'quiet-dawn',
    shortTitle: '凌晨五点到七点的空白',
    headline: '365 天里，05:00 至 07:59 的交互是精确的 0 次',
    metricValue: '0 次',
    metricLabel: '清晨五点至七点记录',
    observation:
      '你的时间指纹有着惊人的边界感。全年 122 个活跃日里，没有任何一条记录落在清晨五点到七点五十九分之间。而另一端，23:00 是全年最炽热的时刻（195 次交互），紧随其后的是 22:00（178 次）与午后 13:00（176 次）。午夜零点到凌晨四点，一共留下了 275 次深夜守夜。',
    evidence:
      '你在博客里写过《vibe coding 也需要人守夜》。数据替你作证，你确实是那个在大多数人睡去之后，还亮着一盏灯的人。',
  },
  {
    id: 'two-thanks-five-dragons',
    shortTitle: '两次道谢与五只白龙',
    headline: '两千条指令里只有 2 次道谢，却亲手做了 5 只白龙陪你读书',
    metricValue: '2 vs 5',
    metricLabel: '终端客套与桌面白龙',
    observation:
      '在超过两千条工作对话里，你说了 159 次「检查、验证、测试」、104 次「不要、别」、110 次「继续」，而「谢谢、辛苦」只出现过 2 次。在终端里你极少寒暄，只看证据和结果。可就是这样一个冷峻的工程师，却在 12 月花了整整几天创造五只银发白龙桌宠（霜翎、霜翎团子、栞栞、云绒与小龙娘），给她们写下「你停下来读一段文字时，她也会低头细看」的简介，甚至拆开客户端代码只为弄清为什么她没有看向你的光标。',
    evidence:
      '你不是冷漠，你只是拒绝虚浮的热情。你把锋利留给工程验收，把安静的陪伴留给屏幕角落里那只戴着终端发夹的小白龙。',
  },
  {
    id: 'subagent-pantheon',
    shortTitle: '几乎一比一的先哲并行',
    headline: '每开一条主线程，几乎就有一位历史先哲被唤醒协助',
    metricValue: '240 : 237',
    metricLabel: '主线程与子智能体比例',
    observation:
      '在 Codex 的 477 条记录中，240 条是你亲手开启的主线程，另外 237 条是并行派出的子智能体。它们带着科学家与哲学家的名字出场：Lovelace、Gauss、Noether、Gödel、Descartes、Galileo、Aristotle、Nietzsche。你从年初一个人逐行改代码，悄然长成了拆解任务、分发探索、汇总裁决的指挥者。',
    evidence:
      '伴随这些线程落地的，还有 13,001 次命令执行、11,201 条推理链、2,061 次文件改动与 77 次上下文压缩。',
  },
  {
    id: 'longest-voyage',
    shortTitle: '凌晨一点的六十一分钟航行',
    headline: '一次跨越 61 分 52 秒的深夜单轮自主交付',
    metricValue: '61m 52s',
    metricLabel: '全年最长单轮执行',
    observation:
      '2026 年 12 月 14 日凌晨 01:01，一条围绕 PageSeed v1.3.0 的交付指令出发了。它在单工人、零重试的严苛门禁下独自跑完了整整一小时一分五十二秒，直到 160 项测试全部通过、提交推送并完成版本发布。',
    evidence:
      '全年你反复强调「全量测试交给用户跑」「验证只有通过、失败、未验证三种状态」。这一夜，你把信任交给了自己亲手建立的验收机制。',
  },
  {
    id: 'voice-turn',
    shortTitle: '从键盘到口述的悄然转弯',
    headline: '年底的对话里，出现了带着呼吸感的语音口述节奏',
    metricValue: '12 月',
    metricLabel: '协作进入自然对话期',
    observation:
      '早春时你的提示词一字一句工整得像契约；到了 12 月，历史记录里开始出现口语化的停顿、转折与带着语音识别可爱误差的词组，比如把 plan-change 念成「plan trend」，把 implement-plan 念成「imply the plan」。你不再需要正襟危坐地背诵提示词模板，而是像和一位熟悉的老搭档边走边聊一样把想法直接抛出来。',
    evidence:
      '当人不再为「怎么对机器说话」耗费心神，人机协作才真正跨过了磨合期。',
  },
];
