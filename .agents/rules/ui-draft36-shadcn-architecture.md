# System-Dashboard UI 架构与 Draft 3.8 视觉铁律

1. **技术栈原生优先（100% 零造轮子）**：
   - 所有交互原语必须基于 `src/components/ui/*`（Radix UI）、`src/components/biz/*`（8 类 Getfa 业务原语）、`src/components/data-table/*`（TanStack Table v9 `useTable({ features: dataTableFeatures, ... })`）、`@tanstack/react-router`、`react-hook-form` + `zod v4`、`sonner`、`cmdk`、`input-otp`、`react-day-picker` + `date-fns`、`lucide-react`、`recharts`、`react-top-loading-bar` 与 `zustand` 实现。
   - 严禁新建 `#portal-root`、`#overlay-root`、`#messages`、`#toasts`、`#global-tip` 等原生 DOM 挂载容器；严禁手写 `getBoundingClientRect` 定位、手写线性 SVG 图标字典或手搓 28 格静态数组假日历。
2. **双档克制字重（400 / 500）**：
   - 全站字体栈锁定 `Inter` + `Noto Sans SC` + `Geist Mono`，字重仅允许 `font-normal`（400）与 `font-medium`（500），全局静态扫描 `font-semibold` / `font-bold` 必须为 `0`。
   - 所有金额、算力、单号、Token、百分比、时间戳一律追加 `tabular-nums`。
3. **冷灰画布 + 独立双卡流（图五升级标准）+ 零废话自解释 UI**：
   - 浅色画布固定 `#f2f4f8`（暗色 `#090b10`），卡片表面 `#ffffff`（暗色 `#131620`），品牌主色默认 `#377DFF`（支持 7 预设切换、9 级 `color-mix` 灰阶自动翻转与 `.theme-switching` 双 `requestAnimationFrame` 无闪切主题）。
   - 单行 `56px` `TopBar` 面包屑为全站唯一当前页标题锚点；`TopBar` 下方 `16px` 直接进入首排纯白卡片（列表页采用 `DataTableFilterCard` + `DataTablePanel` 独立双卡，间距 `14px`），严禁在冷灰画布悬空堆叠裸标题与说明书式灰字副标题。
4. **Draft 3.8 图标层级纪律与 Semi 图二纯白反馈体系**：
   - 导航、工具栏与常规动作按钮使用 `lucide-react` 线性图标（`15px / 1.65` 或 `16px / 1.75`）；语义反馈（`Message` / `Notification` / `SystemBanner` / `Alert` / `Popconfirm`）统一使用高对比实心几何负形 `<StatusIcon />`（圆勾/圆 i/三角 !/圆 ! 色觉无障碍区分）。
   - 全局 `appMessage` 与 `appNotify` 默认唯一采用纯白浮层（亮 `#ffffff` / 暗 `#232734` + 空气微环柔影），严禁将彩底多色样式设为全局默认；`appNotify.error` 强制附带一键复制 `trackId`。多彩浅底仅用于持久化页顶 `<SystemBanner />`（sticky `top: 56px`）与页内 `<Alert />`。
5. **内边距驱动表格密度与列防撞**：
   - 表格严禁锁死行 `height`，统一由 `--th-height`、`--cell-py`、`--cell-px` 三档密度令牌驱动；右对齐数字列后紧邻左对齐列时强制留出 `pl-5` / `pl-6`（`20–24px`）防撞缓冲；最右操作列 `sticky right-0` 三态保持不透明背景，行内菜单走 Radix Portal 防裁切。
6. **星辰发真实后端契约与安全红线**：
   - 提示词插槽编辑器内置并以琥珀色守护徽标保留 `{地址}` 占位符（关联 `company-profile` 业务边界保护，严禁移除）；标题指令必含 `{C}` 或 `{C1}`，客户自建 `source === 'user'` 模板后台仅只读。
   - 产生过算力流水的客户（`credit_ledger` 有记录）严禁物理删除，禁用按钮外包 `<span tabIndex={0}>` + Radix `Tooltip` 显式告知账本保护原因；算力调账强制校验非负余额并追加 24 字段不可变流水。
   - 平台全局存储 `accessKeySecret` 与大模型独立 `apiKey` 后端 `select: false` 永不回传明文，编辑态采用留空不改的 `<PasswordInput />`；客户一键代登签发 `30s` 一次性票据（禁用客户禁代登）；后台登录页为封闭式 `username + password` RBAC 认证（含 15m/5 次 `429` 限流，零公开注册、零虚构 TOTP/手绘验证码）。
   - 主仓数据库环境严格锁死 **`MySQL 5.7.26`（`InnoDB / utf8mb4_unicode_ci`）**，全仓注释与契约严禁引入任何 MySQL 8 专有语法。
7. **终审 8 项架构与体验铁律（Override Rules）**：
   - **13 项纯一级扁平 `40px` 胶囊侧栏**：4 大业务分组共 13 个纯一级菜单（`/cms-adapters` 独立一级菜单，`/iam` 保持 4-Tab，`/products` 默认首屏 `?tab=plans`）；侧栏 `/authentications` 动态绑定待审 `pending` 红色计数徽标（`0` 条或无 `system:authentication:list` 权限时隐藏）。
   - **严禁“三层白条叠罗汉”**：全站 7 个多 Tab 路由严禁将 `<TabsList variant="underline">` 单独包成一张单行白卡；列表型多 Tab 页必须将 `<TabsList>` 内聚融合于首张检索白卡顶栏（`px-4 pt-1 border-b border-[var(--row-border)]`），看板型多 Tab 页将 `<TabsList>` 与右侧周期/口径控件同行融合于紧凑顶卡。
   - **控制台总览首屏密度**：首层 4 项预警采用 `py-2.5 px-3.5` 紧凑横条（`0` 值降为柔和中性态）；第 2 层 5 张 KPI 卡底部单行 `whitespace-nowrap` 最多展示 2 项核心副指标，完整细分指标通过 `<HoverCard>` / `<Tooltip>` 悬停展开，确保首屏直见第 3 层双联 Recharts 趋势图。
   - **单字段乐观锁权益微调与三层同构隔离**：`PATCH /api/system/users/:id/membership` 严格对齐 `{ updatedAt, reason, field, [field]: value }` 单字段乐观锁契约（多字段变更按序串行链式传递新 `updatedAt`）；所有 `src/features/**` 严禁 `import` `src/mocks/*`，统一走 `src/services/admin/*.service.ts`。
   - **强类型 URL 深链与 `Ctrl+K` 子 Tab 直达**：所有含查询参数的路由必须用 `zod` 定义 `validateSearch`；`CommandMenu` 同时索引 13 个一级菜单及全部页内子 Tab。
   - **Shadcn / Radix 无头原语按需引入与“入库三刀视觉同化”**：禁止覆盖已定稿的既有 `ui/*` 原语；新增原语（`ToggleGroup`、`HoverCard`、`Progress`、`Accordion` 等）统一从单包 `'radix-ui'` 导入（禁装散装 `@radix-ui/react-*` 或异构重型 UI 库），彻底清除 `font-semibold / font-bold`，全量绑定 `theme.css` 语义令牌并同步登记入 `/design-system` 规范画廊。
