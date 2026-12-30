# AI Chronicles

L3theEden 的年度人机共行档案库。用来按年份整理每一年与 AI 共同经历的轨迹、时间节律、未曾察觉的细微观察、公开发布的作品，以及一封写给自己的年终信。

## 目录结构

```text
ai-chronicles/
├── public/assets/<YYYY>/    # 对应年份的定制视觉资源
├── src/
│   ├── years/
│   │   ├── types.ts         # 年度报告统一数据结构
│   │   ├── registry.ts      # 多年度档案注册表
│   │   └── 2026/            # 2026 年度完整档案（数据、四季、细节、作品、书信）
│   ├── components/          # 界面模块与可视化组件
│   └── styles/tokens.css    # 色彩与字阶设计令牌
├── scripts/new-year.mjs     # 新建下一年目录脚手架
└── .github/workflows/       # GitHub Pages 自动构建与部署
```

## 添加新的一年

```bash
npm run new-year 2027
```

随后在 `src/years/registry.ts` 中注册新生成的年份模块，推送至 `main` 分支即可由 GitHub Actions 自动部署至 GitHub Pages。

## 本地开发与构建

```bash
npm install
npm run dev
npm run build
npm run preview
```

## 隐私说明

本仓库为公开展示项目。所有年度统计与叙事均经过严格脱敏，仅呈现公开项目、匿名化的时间节律与个人成长观察，不包含任何密钥、私人财务数据、内部系统信息或个人敏感资料。
