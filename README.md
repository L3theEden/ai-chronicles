# AI Chronicles

L3theEden 的跨年度人机共行显影志。每一年以独立文件夹安放，收录那一年与 AI 共同走过的光影刻度、四季暗房、未曾留意的细节、落地的器物，以及一封待拆封的岁末长信。

- 线上访问：https://l3theeden.github.io/ai-chronicles/

## 目录结构

```text
ai-chronicles/
├── public/assets/<YYYY>/    # 对应年份的定制视觉画作
├── src/
│   ├── years/
│   │   ├── types.ts         # 年度档案结构定义
│   │   ├── registry.ts      # 多年度胶片注册表
│   │   └── 2026/            # 2026 年完整底片（刻度、四季、细节、器物、长信）
│   ├── lib/soundscape.ts    # Web Audio 机械快门、光圈刻度与雾夜声景合成器
│   ├── components/          # 取景器开篇、24h 光学星盘、灯箱、星图与火漆信纸
│   └── styles/              # 暮雾、银铝、玫红取景光与棉纸视觉系统
├── scripts/new-year.mjs     # 一键装卷下一年目录
└── .github/workflows/       # GitHub Pages 自动构建发布
```

## 装入下一年底片

```bash
npm run new-year 2027
```

在 `src/years/registry.ts` 中引入新年份并推送到 `main`，GitHub Actions 会自动构建并发布到 GitHub Pages。

## 本地预览

```bash
npm install
npm run dev
npm run build
npm run preview
```

私人细处已随暮雾隐去，仅留时间刻度与公开作品。
