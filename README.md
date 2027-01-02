# 星辰发（Getfa）总管理后台 v2 · Draft 3.6 生产级定稿仓 (`System-Dashboard`)

> 本仓库为星辰发（Getfa）总管理后台 v2（**Draft 3.6 量化规范定稿版**）的 React 19 工程实现仓，支持在 **Antigravity 云端环境（Remote）** 与 GitHub Pages（`https://getcodev.github.io/System-Dashboard/`）实时预览和协同验收。

## 一、技术栈与零造轮子架构原则

所有视觉与交互均 **100% 基于既有技术栈原生组件就地改造与组合**，零手写浮层/弹窗/图标轮子：

- **应用底座**：`React 19` + `TypeScript` + `Vite`（默认端口 `:5285`）
- **组件原语**：`shadcn/ui`（统一 `radix-ui` Portal 浮层、焦点陷阱与无障碍键盘导航）+ `Tailwind CSS v4`
- **路由与状态**：`@tanstack/react-router`（支持子路径 `basepath`）+ `@tanstack/react-table` v9 + `@tanstack/react-query` v5 + `zustand` v5（`gf_admin_v2_prefs_d3` 外观偏好持久化 & `sessionStorage` 业务仿真库）
- **表单与反馈**：`react-hook-form` + `zod` + `input-otp` + `sonner`（双通道分流：顶部居中 `appMessage` 轻提示 + 右上角含 `trackId` 的 `appNotify` 系统通知）+ `cmdk` + `lucide-react`
- **图表与遥测**：Shadcn 官方 `ChartContainer`（`recharts` 双序列渐变面积图）+ Radix `Tooltip` 驱动的 24h 分时 `Tracker` 探针

## 二、Draft 3.6 核心视觉与交互规范

1. **双档克制字重（`400 / 500`）**：锁定 `Inter` + `Noto Sans SC` + `Geist Mono`，全站仅使用 `400` 与 `500` 两档字重，消除 `600/700` 中文粗黑压迫感；数值指标统一 `tabular-nums`。
2. **冷灰画布独立白卡流（图五升级标准）**：`#f2f4f8` 冷灰画布（暗色 `#090b10`）承托 `#ffffff` 独立纯白卡片；单行 `56px` `TopBar` 面包屑承担唯一页面标题锚点，`TopBar` 下方 `16px` 直接进入首排白卡，列表页采用 `<DataTableFilterCard />` + `<DataTablePanel />` 独立双卡架构（间距 `14px`）。
3. **品牌主色 `#377DFF` 与 9 级 `color-mix` 灰阶**：支持 7 种品牌主色预设、浅色/暗色/跟随系统、独立深色侧栏（`#12151f`）、三档内边距驱动表格密度（`compact / default / comfortable`）、`100% / 1200px` 容器宽度切换与两帧禁过渡无闪切主题。
4. **六大核心页面全覆盖**：
   - `/`：**经营总览**（`useCountTo` KPI 卡、可开关图例 Recharts 面积图、可跨页钻取套餐分布、任务回执弹窗、24h 通道水位）
   - `/users`：**终端客户管理**（`/` 搜索快捷键、多维虚线筛选胶囊、状态计数快筛、四态视图演示器、丝滑无频闪 **5-Tab 客户治理抽屉**、幂等键 + `≥100,000` 大额二次确认**算力调账弹窗**、财务账本防物理删除红线 D-12、30s 免密代登票据 D-03）
   - `/ai-models`：**大模型通道池**（共享预算多段水位、2×2 通道治理卡、`SecretCopy` 脱敏复制 D-02、360px 限额抽屉、今日/近 7 日场景消耗切换）
   - `/approvals`：**实名认证审核**（主从分栏工作台、`A/R/↑↓` 快捷键、信用代码唯一性冲突阻断、D-09 结构化驳回理由校验、实时联动侧栏红色待审角标）
   - `/sign-in`：**会员与总控双域认证登录页**（Client / Admin 双域切换、丝滑滑动 Tabs、60s 短信倒计时、`InputOTP` 6 位动态码、`CapsLock` 大写锁定检测、登录后实时同步顶栏右上角当前账号）
   - `/design-system`：**量化令牌与组件规范画廊**（7 大章节 100% 真实渲染工程 React 组件与反馈真机触发台）

## 三、启动与构建校验

```bash
npm install
npm run dev
npm run build
```
