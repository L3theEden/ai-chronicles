import type { DiscoveryItem } from '../types';

export const discoveries2026: DiscoveryItem[] = [
  {
    id: 'identity-checks',
    shortTitle: '七十九次叩问',
    headline: '这一年，你在开口之前问了 79 次「你是什么模型？」',
    metricValue: '79 次',
    metricLabel: '对镜验明真身',
    observation:
      '从 3 月中旬开始，每逢切换接口与窗口，你总要先确认帘幕后面坐着的究竟是谁，连版本号与知识截止日期都不肯放过半分含糊。那不是多疑，而是你在暗房里举起取景器前的老习惯——看不清焦平面，绝不轻信任何一张成片。',
    evidence:
      '从春天对着陌生窗口反复试温，到 12 月从容调度 Codex、Claude Code 与 Antigravity 接力干活，这份信任，是你一帧一帧亲手洗出来的。',
  },
  {
    id: 'quiet-dawn',
    shortTitle: '破晓前的绝对空白',
    headline: '365 天里，05:00 至 07:59 刚好是零次',
    metricValue: '0 次',
    metricLabel: '破晓前的静音',
    observation:
      '你的生物钟冷峻得像一支刻在银壳上的表盘。122 个活跃日里，没有任何一条记录落进清晨五点至七点五十九分；而另一端，23:00 点亮全年最高峰（195 轮），紧随其后的是 22:00（178 轮）与午后 13:00（176 轮）。零点到凌晨四点，则静静攒下了 275 轮守夜。',
    evidence:
      '你在博客里写过《vibe coding 也需要人守夜》。这串沉默的数字替你作了证：当大多数窗口渐渐黑下去，你桌前那盏灯仍亮着。',
  },
  {
    id: 'two-thanks-five-dragons',
    shortTitle: '两次道谢，五只白龙',
    headline: '两千余条对话里只说了 2 次谢谢，却亲手造了 5 只白龙陪你读书',
    metricValue: '2 vs 5',
    metricLabel: '终端里的克制与桌角的体温',
    observation:
      '超过两千条并肩工作的往来里，「检查、验证、测试」出现了 159 次，「不要、别」104 次，「继续」110 次，而「谢谢、辛苦」只有寥寥 2 次。在终端里你不爱寒暄，只认事实与成色。可偏偏是这样冷硬的你，在 12 月花掉整整几天时间，一笔一笔绘出霜翎（Frostquill）、霜翎团子、栞栞、云绒与小龙娘五只银发白龙，写下「你停下来读一段文字时，她也会低头细看」——甚至拆开客户端源码，只为弄清她的目光为什么没跟上你的光标。',
    evidence:
      '你从不冷漠，只是对虚浮的热情天生过敏。你把所有锋利留给要交给世界的代码，把最安静的温柔，留给了屏幕角落里那枚戴着终端发夹的小身影。',
  },
  {
    id: 'subagent-pantheon',
    shortTitle: '几乎对等的先哲列阵',
    headline: '每点亮一条主线程，几乎就有一位历史先哲被唤醒',
    metricValue: '240 : 237',
    metricLabel: '主线与分身',
    observation:
      '在 Codex 的 477 条记录里，240 条由你亲自启程，另 237 条是并行放飞的子智能体。它们带着科学家与哲学家的旧姓走入黑夜：Lovelace、Gauss、Noether、Gödel、Descartes、Galileo、Aristotle、Nietzsche。年初还是一个人俯身改代码，年底你已经学会拆开迷雾、分发提灯，等所有回音汇到桌前再落锤。',
    evidence:
      '随它们一道落地的，还有 13,001 次命令、11,201 条推理链、2,061 次文件改动，与 77 次收起旧页、重新翻开的上下文压缩。',
  },
  {
    id: 'longest-voyage',
    shortTitle: '凌晨一点的孤帆',
    headline: '61 分 52 秒，一场在零点后独自靠岸的交付',
    metricValue: '61m 52s',
    metricLabel: '最长单轮夜航',
    observation:
      '12 月 14 日凌晨 01:01，一条送往 PageSeed v1.3.0 的指令驶入夜雾。在单工人、零重试的严苛闸门下，它没有呼救，也没有回头，独自航行了整整一小时一分五十二秒，直到 160 项测试全部点亮、提交推送、稳稳靠岸。',
    evidence:
      '这一年你反复写下「验证只有通过、失败、未验证三种状态」。那一夜，你终于敢把自己亲手立好的准星，暂时交给风浪去跑。',
  },
  {
    id: 'voice-turn',
    shortTitle: '当键盘开始学会呼吸',
    headline: '年底的对话里，慢慢出现了带着呼吸与口误的声音',
    metricValue: '12 月',
    metricLabel: '松弛下来的对白',
    observation:
      '早春的提示词工整得像一张刚校对完的清样，标点都怕落歪半分；到了 12 月，字句间开始飘进语音口述的停顿、转折，和几处可爱的误听——比如把 plan-change 念成「plan trend」，把 implement-plan 听作「imply the plan」。你不再正襟危坐地默写模板，而是像和熟悉的老友并肩走在夜路上，边走边把念头递过来。',
    evidence:
      '当你不再为了「怎么对机器开口」而绷紧肩膀，这场长途同行才算真正融进了日常。',
  },
];
