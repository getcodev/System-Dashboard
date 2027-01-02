# System-Dashboard UI 架构与 Draft 3.6 视觉铁律

1. **技术栈原生优先（零造轮子）**：
   - 所有交互原语必须基于 `src/components/ui/*`（Radix UI）、`src/components/data-table/*`（TanStack Table v9）、`@tanstack/react-router`、`react-hook-form` + `zod`、`sonner`、`cmdk`、`lucide-react`、`recharts` 与 `zustand` 实现。
   - 严禁手写 Portal 定位逻辑、手写 Modal/Drawer/Toast 容器、手写 SVG 图标字典或脱离 TanStack Table 的手工分页/筛选状态。
2. **双档克制字重（400 / 500）**：
   - 全站字体栈锁定 `Inter` + `Noto Sans SC` + `Geist Mono`，字重仅允许 `font-normal`（400）与 `font-medium`（500），拒绝使用 `font-semibold`（600）或 `font-bold`（700）造成中文粗黑压迫感。
   - 数字指标、金额、算力、单号、时间戳一律追加 `tabular-nums`（等宽数字对齐）。
3. **冷灰画布 + 独立白卡流（图五升级标准）+ 零废话自解释 UI**：
   - 浅色画布固定 `#f2f4f8`（暗色 `#090b10`），卡片表面 `#ffffff`（暗色 `#131620`），品牌主色默认 `#377DFF`（支持 7 预设切换与 `color-mix` 9 级灰阶自动翻转）。
   - 单行 `56px` `TopBar` 面包屑即为全站唯一当前页标题锚点；主画布 TopBar 下方 `16px` 直接进入首排纯白卡片（仪表盘直入 KPI 卡；表格页采用 `DataTableFilterCard` + `DataTablePanel` 独立双卡片流，间距 `14px`），严禁在冷灰画布上悬空堆叠无背景裸标题与静态解释性废话副标题。
4. **双级控件高度与内边距驱动表格密度**：
   - 行内紧凑按钮/批量栏/Popconfirm 为 `28px`（`size="xs"`）；DataTable 工具栏搜索框、虚线筛选胶囊、分段器、分页按钮统一 `32px`（`size="sm"`）；表单输入框、选择器与常规主操作按钮统一 `36px`（`size="default"`）；登录页大输入框与主提交按钮为 `40px`（`size="lg"`）。
   - 表格严禁锁死行 `height`，统一由 `--th-height`、`--cell-py`、`--cell-px` 三档密度变量驱动；右对齐数字列后紧邻左对齐列时必须添加 `pl-5`（`20px`）防撞缓冲。
5. **星辰发业务安全红线**：
   - 产生过算力或付费流水的客户（`creditsConsumed > 0` 或 `paid === true`）严禁物理删除，仅允许停用，禁用按钮外层必须包裹 Radix `Tooltip` 显式告知财务账本保护原因（D-12）。
   - API Key / Webhook 密钥默认脱敏展示并提供显隐切换与一键复制，严禁在表格或日志明文落盘（D-02）。
   - 客户免密代登必须模拟签发 `30s` 一次性票据并以 `sessionStorage` 隔离说明提示（D-03）；实名认证驳回强制勾选不少于 1 项结构化驳回理由（D-09）；算力手工调账必须附带幂等键 `idem_*`，且单笔 `>= 100,000` 点强制触发二次确认（D-12）。
