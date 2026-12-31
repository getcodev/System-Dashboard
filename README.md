# 星辰发（Getfa）总管理后台 UI 迭代设计预览仓 (`System-Dashboard`)

> **定位说明**：本仓库为星辰发（Getfa）新一代总管理后台的**纯前端高仿真 UI 布局与视觉交互预览母版库**。用于在 **Antigravity 云端环境（Remote）** 与在线预览地址中快速微调视觉质感、栅格密度与交互细节；待视觉效果完全定稿后，再按页面无缝迁回主工程连接真实 NestJS API。

## 一、核心技术栈

- **前端底座**：`React 19` + `TypeScript` + `Vite`（默认端口 `:5285`）
- **组件与骨架**：基于官方 [`satnaing/shadcn-admin`](https://github.com/satnaing/shadcn-admin) 定制（`Shadcn UI` / 统一 `radix-ui` + `Tailwind CSS v4`）
- **路由与状态**：`TanStack Router`（URL 参数强类型同步）+ `TanStack Table v9` + `TanStack Query v5` + `Zustand v5`（`sessionStorage` 交互仿真引擎）
- **零重型图表遥测原语**：`100% 纯手写轻量交互式 SVG 遥测组件`（`<Sparkline />`、`<SvgTelemetryChart />` 磁吸十字准星趋势图、`<Tracker />` 24h 分时可用率条、`<BarList />`、`<CategoryBar />`），零 `Recharts` 依赖。

## 二、反“AI 廉价模板感”视觉铁律

1. **默认墨黑极简（Zinc Monochrome）**：全站 95% 采用纯白、冷灰与墨黑中性层，所有 KPI 核心大字号指标统一墨黑等宽数字（`tabular-nums`），严禁彩虹数字卡片与渐变玻璃光球。
2. **色彩仅作遥测信号**：彩色仅出现在 `6px` 状态圆点、24h 分时健康格、配额水位预警与 `1.5px` SVG 遥测曲线中；右上角外观抽屉支持随时切换「墨黑极简 / 商务钴蓝」与「浅色 / 深色 / 内嵌画布 / 通栏侧栏」。
3. **五大标准布局母版全覆盖**：
   - **母版 ① 极简居中登录门户**（`/sign-in`）与门禁异常页（`401/403/404/500/503`）
   - **母版 ② 遥测型经营驾驶舱**（`/`：双序列 SVG 磁吸趋势图 + 微型趋势卡 + 24h 资源池探针 + 待办收件箱）
   - **母版 ③ 高密客户治理表格 + 算力弹窗 + 5-Tab 全高抽屉**（`/users`：含 14 大自媒体平台账号绑定上限配置、套餐续费、财务账本保护拦截）
   - **母版 ④ 大模型通道池与分时健康遥测**（`/ai-models`：共享池预算水位条、单通道 24h `Tracker`、在线启停与限额治理抽屉）
   - **母版 ⑤ 双栏系统设置与指令变量编排**（`/settings` 提示词占位符含 `{地址}` 实时编译预览、`/settings/storage` OSS/COS 存储探测、`/settings/appearance` 视觉调校）及 12 个二级业务模块（`/module/$slug`）。

## 三、本地或 Antigravity 云端（Remote）启动

```bash
npm install
npm run dev
```

启动后访问 `http://localhost:5285`（所有增删改查、开户续费、算力调账、通道启停、指令编译与主题切换均在浏览器 `sessionStorage` 实时生效，右上角外观抽屉可一键重置演示数据）。

## 四、在线自动预览部署

仓库已内置三套零配置静态 SPA 部署清单，每次向 `main` 推送微调代码即可自动更新线上预览：

1. **GitHub Pages（已内置 Action）**：在 GitHub 仓库 `Settings -> Pages -> Build and deployment -> Source` 选择 **`GitHub Actions`**，推送 `main` 后自动发布至 `https://getcodev.github.io/System-Dashboard/`。
2. **Vercel / Cloudflare Pages**：直接导入本仓库（构建命令 `npm run build`，产物目录 `dist`），已内置 `vercel.json` 与 `public/_redirects` SPA 路由重写规则。
