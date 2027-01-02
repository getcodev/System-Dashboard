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
6. **星辰发业务与安全红线**：
   - 提示词插槽编辑器内置并以琥珀色守护徽标保留 `{地址}` 占位符（关联 `company-profile` 业务边界保护，严禁移除）。
   - 产生过付费或算力流水的客户（`paid === true || creditsConsumed > 0`）严禁物理删除，禁用按钮外包 `<span tabIndex={0}>` + Radix `Tooltip` 显式告知账本保护原因；算力手工调账强制生成 `idem_*` 幂等键、禁负余额，且单笔 `>= 100,000` 点弹出 `AlertDialog` 大额二次确认（D-12）。
   - API Key、OSS `AccessKeySecret`、CMS Webhook 密钥默认通过 `<SecretCopy />` 掩码回显（D-02）。
   - 客户一键代登模拟签发 `30s` 一次性票据并显式提示 `sessionStorage` 会话隔离（D-03）；实名驳回强制勾选 `>= 1` 项结构化理由（D-09）；后台登录页属封闭式 RBAC + TOTP 双因素体系，严禁出现公开注册入口。
