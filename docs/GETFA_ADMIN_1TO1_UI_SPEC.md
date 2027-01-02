# 星辰发（Getfa）总管理后台 1:1 真实后端对齐菜单规划与逐页 UI 布局规格书

- **文档状态**：阶段二（终审拍板执行版 · 已合并 8 项终审强制修正 Override Rules）
- **权威后端基线**：`D:\www\getfa\apps\server\src`（`main` 分支 `@f745401`，数据库基线 **`MySQL 5.7.26` `InnoDB / utf8mb4_unicode_ci`**）+ `D:\www\getfa\apps\shared\src`
- **存量功能对照基线**：`D:\www\getfa\apps\admin\src`（仅对齐接口调用与业务交互分支，剥离旧版 Element Plus DOM 排版）
- **UI 令牌与组件基线**：`D:\www\getfa\temp\System-Dashboard`（`@2b5c018`，Draft 3.8 纯白反馈 + `400/500` 双档字重 + `#f2f4f8` 冷灰画布承托 `#ffffff` 独立白卡流）

> **核心前置审计结论（关于本地真实视图总数 `24` vs 旧基线 `19` 的源码级说明）**
> 经全量扫描 `D:\www\getfa\apps\server\src` 全部 `@Controller`、`entities.ts`、`seed-data/menus.json` 与 `apps/admin/src/router/modules/system.ts`：
> 1. 主仓在早期商业化基线（`7e0f43c`）为 **19 个可见菜单页**；随后主仓 `main` 分支通过提交 `7b0ea2f` 与 `d681819`（当前 `HEAD @ f745401`）**已在后端真实落地**了 `AuthenticationAdminController`（`/api/system/authentications` 实名认证管理）、`PluginsAdminController`（`/api/system/plugins` 技能与插件中心）、`HotTopicsAdminController`（`/api/system/hot-topics` 热点雷达配置）、`AdminDashboardController`（`/api/system/dashboard/overview` 驾驶舱总览）与 `ModelStatsController`（`/api/system/operations/model-stats` 模型统计），当前存量后台共 **24 个真实业务视图**（22 个可见菜单项 + 2 个 `hideInMenu` 子视图：`套餐管理`、`热点雷达运行配置`）及独立登录页 `/login`。
> 2. 即便在上述已落地的模块中，当前 `System-Dashboard (@2b5c018)` 仍存在大量**脱离 `apps/server` 真实 DTO 的虚构“自嗨”设计**（例如：登录页虚构 TOTP 6 位动态码与 SVG 图形验证码、只读菜单页虚构“新增权限节点”弹窗、实名页虚构身份证正反面矢量灯箱与 OCR 冲突阻断、对象存储页虚构目录前缀与右侧上传框、CMS 适配器虚构 HMAC 密钥与字段映射 JSON、算力账本将 20+ 列审计字段阉割为 11 列、客户个体权益将 `null | true | false` 三态阉割为布尔开关等）。
> 3. 本规格书严格遵循 **「一切以 `D:\www\getfa\apps\server\src` 真实源码为准」**：彻底物理清退全部无后端支撑的路由、字段、按钮与 8 个零引用遗留组件；同时完整覆盖全部 **24 个真实后端业务视图 + `/sign-in`**，并将 v3 新增的「实名认证审核」「技能与插件中心（含热点雷达）」显式标记为 `[v3 真实后端模块 · 支持按发布范围开关]`，方便拍板时决定全量保留 24 视图或裁剪为 19 视图子集。

---

## 第 1 章：`System-Dashboard` 现状清算表（去伪存真清单）

### 1.1 明确物理删除项（零后端支撑路由、模板遗留页与零引用死文件）

| 类别 | 当前 `System-Dashboard` 路径 | 判定结论 | 物理删除依据（对照 `D:\www\getfa\apps\server\src`） |
| :--- | :--- | :--- | :--- |
| **模板遗留路由 (4 个)** | `src/routes/_authenticated/settings/{route,index,appearance,storage}.tsx` 及 `src/features/settings/**` | **物理删除** | 源自 `shadcn-admin` 个人设置样板，后端无管理员个人偏好接口；外观调校已由顶栏 `ConfigDrawer` 承接，对象存储与 `/global-storage` 重复。 |
| **占位跳转路由 (1 个)** | `src/routes/_authenticated/module/$slug.tsx` | **物理删除** | 早期原型占位重定向路由，真实业务无任何模块使用 `/module/:slug`。 |
| **冗余错误演示路由 (4 个)** | `src/routes/_authenticated/errors/$error.tsx`、`src/routes/(errors)/{401,500,503}.tsx` 及 `src/features/errors/{unauthorized-error,general-error,maintenance-error}.tsx` | **物理删除** | 样板工程错误预览路由；真实后台仅保留 `/403`（`forbidden.tsx`）与 `/404`（`not-found-error.tsx`）及全局异常边界。 |
| **左侧主菜单伪入口 (2 项)** | `sidebar-data.ts` 第 4 组「认证与设计规范」下的 `/sign-in`、`/design-system` | **从左侧导航移除** | 登录页为未认证公共路由；`/design-system` 规范画廊仅保留在右上角 `ProfileDropdown` / `ConfigDrawer` 开发辅助入口，严禁混入左侧业务主菜单。 |
| **零引用遗留组件 #1** | `src/components/telemetry/svg-telemetry-chart.tsx` | **物理删除** | 全仓业务 `0` 引用（图表已统一收敛至 `ui/chart.tsx` Recharts `ChartContainer`），同步清理 `telemetry/index.ts` 导出。 |
| **零引用遗留组件 #2** | `src/components/telemetry/bar-list.tsx` | **物理删除** | 全仓业务 `0` 引用，同步清理 `telemetry/index.ts` 导出。 |
| **零引用遗留组件 #3** | `src/components/telemetry/sparkline.tsx` | **物理删除** | 全仓业务 `0` 引用，同步清理 `telemetry/index.ts` 导出。 |
| **零引用遗留组件 #4** | `src/components/confirm-dialog.tsx` | **物理删除** | 全仓 `0` 引用（破坏性确认已统一使用 `ui/alert-dialog.tsx` 与 `ui/popconfirm.tsx`）。 |
| **零引用遗留组件 #5** | `src/components/date-picker.tsx` | **物理删除** | 全仓 `0` 引用（日期区间已统一使用 `biz/date-range-picker.tsx`）。 |
| **零引用遗留组件 #6** | `src/components/long-text.tsx` | **物理删除** | 全仓 `0` 引用。 |
| **零引用遗留组件 #7** | `src/components/select-dropdown.tsx` | **物理删除** | 全仓 `0` 引用（下拉选择已统一使用 `ui/select.tsx`）。 |
| **零引用遗留组件 #8** | `src/components/layout/header.tsx` | **物理删除** | 全仓 `0` 引用（顶栏已统一收敛为 `56px` 单行 `layout/top-bar.tsx`）。 |
| **虚构证照矢量绘制器** | `src/components/biz/image-lightbox.tsx` 内置的 `id_front / id_back / license` SVG 假身份证与假营业执照绘制分支 + `ui/input-otp.tsx` | **清理自嗨逻辑** | 真实实名接口 `GET /api/system/authentications/:id/documents/:docUid` 返回真实图片 `Blob`（营业执照 / 律师医生执业证，**无身份证正反面**）；灯箱改为纯图片 `Blob/URL` 缩放旋转预览器；移除 TOTP 后 `input-otp.tsx` 若 `0` 引用一并清理。 |

---

### 1.2 明确重构对齐项（存量 23 个路由/组件与真实后端的脱节症状清算）

| 序号 | 当前 `System-Dashboard` 路由与文件 | 对应真实后端 Controller | 当前 `2b5c018` 存在的自嗨/阉割症状（重构必改清单） |
| :--- | :--- | :--- | :--- |
| 1 | `/sign-in` (`features/auth/sign-in/index.tsx`) | `AdminAuthController` (`/api/admin/auth/*`) | ① 虚构「双因素动态码（6 位 TOTP + 30s 轮换）」Tab 与前端 SVG 图形验证码；② 使用手写裸 `<input>` 绕过 `<Input />` 与 `<PasswordInput />`；③ 默认账号写成邮箱 `admin@getfa.cn`（真实为 `username`，如 `admin`，且含 15 分钟 5 次失败 `429` 限流提示）。 |
| 2 | `/` (`features/dashboard/index.tsx`) | `AdminDashboardController` (`GET /api/system/dashboard/overview`) | ① 使用前端正弦函数 `Math.sin` 伪造趋势数据；② 虚构 `retryDashTask` 控制台直接重试任务动作（真实驾驶舱为纯只读聚合：`alerts` 4 项预警、`kpis` 5 组核心指标、`publishTrend`、`costCreditTrend`、`planDistribution`、受 `canViewAuthDetail` 权限门控的 `pendingAuthPreview` Top 5 与 `runtimeSnapshot`）。 |
| 3 | `/users` (`features/users/index.tsx` + `client-governance-sheet.tsx` + `credits-adjust-dialog.tsx`) | `SystemUsersController` + `MembershipController` + `CreditsAdminController` | ① **严重阉割**：个体权益微调把 `allowWebPublish / allowDesktopPublish / allowCustomModel / allowCustomStorage` 的 `null（跟随套餐）| true | false` 三态阉割成二态 `Switch`，缺失 `storageQuotaMb` 个体覆盖、乐观锁 `updatedAt` 与必填 `reason`；② **虚构功能**：前端伪造“导出 CSV”、客户级“独立菜单勾选”（真实 `client_menu_keys` 挂在 `membership_plans` 套餐层而非单个 `users` 层）、“批量停用弹窗”；③ **缺失核心功能**：缺失 `POST /api/system/users/:id/impersonate` 30 秒一次性代登票据签发、新建客户初始密码设置、切套餐 5 维前后对比审计历史表（`membership_logs`）。 |
| 4 | `/approvals` (`features/approvals/index.tsx`) | `AuthenticationAdminController` (`/api/system/authentications/*`) | **[v3 真实后端模块，但内部严重自嗨]** ① 虚构法人/个人身份证正反面、备案照、OCR 冲突 `risk` 阻断及 `D-09` 勾选框；② 真实企业认证为 **11 项工商字段 + 1 张营业执照 + `basicCompanyName` 主体不一致预警 (`subjectMismatch`)**；个人认证仅限 **`lawyer`（律师）/ `doctor`（医生）+ 姓名/执业证号/执业机构 + 1~5 页执业证**；③ 缺失 `authVersion` 乐观锁与 `user_authentication_logs` 前后快照对比历史分页表。 |
| 5 | `/business/products` (`features/products/index.tsx`) | `SystemProductsController` (`/api/system/products`) | ① 字段名脱节（`totalPlans/enabledPlans/activeCustomers` 真实为 `planCount/enabledPlanCount/clientCount`）；② 删除拦截条件需严格对齐 `planCount > 0` 时 `409` 禁删（引导停用或先删套餐）。 |
| 6 | `/business/plans` (`features/products/plans.tsx`) | `SystemProductsController` (`/api/system/products/plans` + `platforms` + `client-menus`) | ① **严重自嗨**：`CLIENT_WORKBENCH_MENUS` 编造了“GEO 引用监测”“定时排期日历”等假菜单（真实为 `client-codes.ts` 5 组 **16 个可配置页面键** + `all / website_only / self_media_only` 3 套预设）；② 缺失 `allowCustomModel`、`allowCustomStorage` 套餐级开关、`dailyPublishQuota = null`（不限额度）三态支持、`isDefaultTrial` 默认试用套餐**禁止停用与禁止删除**护栏，以及 14 平台 `supported: boolean`（6 个已打通直连 + 8 个规划中）标识。 |
| 7 | `/business/plugins` (`features/plugins/index.tsx`) | `PluginsAdminController` (`/api/system/plugins/*`) | **[v3 真实后端模块，内部契约脱节]** ① 编造 `geo_citation_tracker`、`cms_seo_auditor` 等不存在的插件与错误枚举 `native_app / plan_builtin / credits_redeem`；② 真实契约为 `itemType: 'plugin' | 'agent' | 'skill'`、`runtimeType: 'code_plugin' | 'prompt_agent'`、`skillRole`、`unlockMode: 'free' | 'plan_included' | 'credits_unlock' | 'admin_grant'`、多周期 `skus`、`trialUses`、`runCreditsCost` 与完整 `PromptAgentRuntimeConfig`（`inputFields` 动态表单、`systemPrompt`、`userPromptTemplate`、`outputFormat`、`handoffTargets`）；且内置 `code_plugin` 禁止物理删除。 |
| 8 | `/business/plugins/hotspot-radar` (`features/plugins/hotspot-config.tsx`) | `HotTopicsAdminController` (`/api/system/hot-topics/*`) | **[v3 真实后端模块，内部字段脱节]** ① 虚构 `intervalMin` 单源抓取周期与 `autoDedupe` 开关；② 缺失自定义 JSON API 数据源的新增/删除（8 大内置源仅可停用禁删）、自定义加密请求头 `customHeaders` / `clearCustomHeaders`、`dailyMatchLimit` 每日匹配上限，以及 `POST /sources/:source/test` 实时返回前 5 条热点预览。 |
| 9 | `/article-tasks/self-media` (`features/article-tasks/self-media.tsx`) | `SystemArticleTasksController` (`/api/system/article-tasks/self-media*`) | ① 虚构“恢复运行 Play”按钮（后台仅有紧急 `pause` 与永久 `stop`，无后台恢复运行接口）及虚构 5 步 `PipelineSteps`；② 缺失顶部 `summary` 状态汇总、`modelPool` 调度池筛选项（含 `__custom__` 自定义模型）、`releaseMode / distributionMode` 真实枚举，以及抽屉内 `articles`（9 态流转）→ `records`（各平台回执外链/错误码）→ `logs` 三层真实明细。 |
| 10 | `/article-tasks/website` (`features/article-tasks/website.tsx`) | `SystemArticleTasksController` (`/api/system/article-tasks/website*`) | ① 虚构 HTTP 状态码与 `lastPayloadJson` 报文、虚构恢复按钮；② 缺失 `channel: 'server' | 'desktop'`（云端直连 vs 桌面端执行器）筛选与列标识、缺失 `modelPool` 筛选、缺失桌面端崩溃/断联导致的 `unknown` 异常态展示及批次 `targets / articles / records / logs` 真实结构。 |
| 11 | `/article-tasks/accounts` (`features/article-tasks/accounts.tsx`) | `SystemArticleTasksController` (`/api/system/article-tasks/accounts*`) | ① 虚构 `lastCheckLatencyMs` 探针毫秒数与 `todayPublished` 今日已发列及“催促重绑通知”按钮；② 真实字段为 `authStatus`（`authorized / expired / unauthorized` 等）、`authorizedAt`、`expiresAt`、`lastCheckedAt`、`lastCheckError`、`dailyLimit`（`1..200` 整数调节）与 `adminEnabled`（管理员全局封禁/放行开关）。 |
| 12 | `/operations/article-stats` (`features/operations/article-stats.tsx`) | `OperationsStatsController` (`/api/system/operations/article-stats/*`) | ① 缺失 `queueSuggestions`（网站与自媒体排队积压/超时未发/近 1h 吞吐与并发倍增建议卡）、双环形失败分布图 `failureReasonCharts`、`generateFailureReasons` 与 `publishFailureReasons` 独立双表（含自动匹配 `suggestion`）及 `modelCostRows`；② 下钻弹窗需严格对接 `GET /drilldown`（全状态点击数字即下钻）、`POST /reset-failures`（区分 `mode: 'selected' | 'all'`，无正文回待生成、有正文回待发布）与 `GET /article-preview` 正文消毒预览。 |
| 13 | `/operations/model-stats` (`features/operations/model-stats.tsx`) | `ModelStatsController` (`GET /api/system/operations/model-stats/overview`) | ① `scope` 参数值写错成 `pool | all | byok`（真实为 `platform | all | custom`）；② 顶部汇总应为 8 指标（含上期等长周期环比 `callChangePct / tokenChangePct / costChangePct`）+ `scopeNotice` 口径横幅 + `channelHealth` 通道与共享凭证实时冷却/日配额 `>=80%` 预警卡 + `byBusiness` 11 列 + `byModel` 11 列 + `topFailures` Top 10。 |
| 14 | `/ai-models` (`features/ai-models/index.tsx`) | `PlatformModelsController` (`/api/system/platform-models/*`) | ① 虚构通道“人民币日预算进度条/备路冷却预留金额”与通道 `Temperature` 滑块；② 缺失 **模型厂商 CRUD（`providers`）** Tab、缺失通道双场景入池开关（`articleEnabled` 文章生成池 / `agentEnabled` AI 智能体池，与 `pools` 双向实时同步）、缺失 `inputPrice / outputPrice`（元/百万 Tokens，启用入池为 0 时后端报错拦截）、缺失 `POST /test-connection` 连通测试、`POST /:id/clear-cooldown` 解除冷却，以及 `GET /:id/work-detail` 15 项纵向体检抽屉（在途槽位 + 近 60s RPM/TPM + 近 24h 调用明细）。 |
| 15 | `/system-config/industry-templates` (`features/system-config/industry-templates.tsx`) | `IndustryTemplatesController` (`/api/industry-templates*`) | ① **数据结构完全脑补**：虚构了 `coreWords / regionWords / painModifiers / conversionSuffixes` 四维词槽（真实行业模板存储的是该行业的 **D 词列表 `words: string[]`** + `hidden: boolean` 显隐开关）；② 缺失 `GET / PUT /api/industry-templates/defaults` 全局默认 **B 前缀词** 与 **E 后缀词** 配置区。 |
| 16 | `/system-config/instruction-categories` (`features/system-config/instruction-categories.tsx`) | `ArticleTemplatesController` (`/api/system/article-templates/categories*`) | ① 虚构 `scene: '标题与正文通用'` 字段；② **严重遗漏**：缺失 `categoryType: 'system' | 'custom'`（23 个系统预置分类禁删）、缺失 **行业关注重点 `focusPoints`**、**行业合规禁区 `complianceProhibitions`**、**热点适配方向 `hotTopicsOk`**、**热点规避方向 `hotTopicsAvoid`** 四组核心 AI 治理词条配置，以及 `titleCount / bodyCount` 关联指令非空 `409` 禁删规则。 |
| 17 | `/system-config/title-instructions` (`features/system-config/title-instructions.tsx`) | `ArticleTemplatesController` (`/api/system/article-templates/title*`) + `IndustryTemplatesController` (`defaults`) | ① 虚构 `usageCount` 累计调用列与多选行业 `industries[]`（真实为单行业 `industryId` + 顶部行业统计胶囊 `GET /stats?kind=title`）；② 编造错误变量 `{地区}{主词}{品牌名}`（真实合法变量见 `ALLOWED_TITLE_PLACEHOLDERS`：`{A}{B}{C}{C1}{C2}{D}{E}{F}{当前年份}{当前年份月份}{关键词}{客户简称}{客户全称}{前缀修饰词}{后缀修饰词}{地址}`，且**必须包含 `{C}` 或 `{C1}`**）；③ 缺失 `titleMode: 'formula' | 'formula_ai'`、`modifiers: { prefix, suffix }`、全局默认 `titlePrefix / titleSuffix` 修饰词弹窗、`titleDefault` 行业默认标记，以及 `source: 'system' | 'user'`（客户私有模板仅允许只读查看详情）。 |
| 18 | `/system-config/body-instructions` (`features/system-config/body-instructions.tsx`) | `ArticleTemplatesController` (`/api/system/article-templates/body*`) | ① 虚构 `sectionCount` 节数、`includeCta`、`temperature` 参数；② 真实结构为 `industryId`、`bodyStyle / bodyStyleCode`（写作风格字典）、`scenes`、`bodyPrompt`（合法变量 `ALLOWED_BODY_PLACEHOLDERS` 含 `{地址}`、`{行业关注重点}`、`{合规禁区}`、`{知识库}`、`{文章标题}` 等）与结构化 `bodyConstraints`（`targetLengthChars`、`forbidFabricatedFacts`、`forbidAbsoluteRanking`、`forbidListicleFormat`、`forbidContactInBody`、`formatNote`）+ `bodyDefault` + `source: 'system' | 'user'` 只读保护。 |
| 19 | `/system-config/global-storage` (`features/system-config/global-storage.tsx`) | `PlatformStorageController` (`/api/system/platform-storage*`) | ① 虚构 `pathPrefix`、`forceHttps`、`maxFileMb` 与右侧文件拖拽上传框；② `provider` 枚举写错（真实为 `'aliyun' | 'tencent' | 'qiniu' | 's3' | 'minio'` 5 家）；③ `accessKeySecret` 后端永不回传明文（仅回传 `accessKeySecretMasked: '****'`，严禁用 `SecretCopy` 展示假明文；应为留空不改、首次 `revision=0` 必填的 `<PasswordInput />`），并补齐 `enabled` 开关、`POST /test` 读写探针测试与 `DELETE /api/system/platform-storage` 清除配置能力。 |
| 20 | `/system-config/compute-ledger` (`features/system-config/compute-ledger.tsx`) | `CreditsAdminController` (`GET /api/system/credits/ledger` + `POST /adjust`) | ① 将后端 20+ 列不可变审计视图阉割成 7 列，且编造中文类型；② 必须 1:1 还原真实枚举 `CREDIT_BIZ_SCENE`、`CREDIT_CHANGE_TYPE` 及预扣/结算/释放全链路列（`delta`、`frozenDelta`、`netDelta`、`balanceAfter`、`frozenAfter`、`settledCredits`、`taskStatus`、`inputTokens`、`outputTokens`、`callCount`、`multiplier`、`inputPrice`/`outputPrice`、`priceSource`、`channelId`/`modelCode`、`refType`/`refUid`、`operatorType`/`operatorId`、`remark`），支持按 `userId`、`bizScene`、`changeType`、`startDate/endDate`、`keyword` 检索及直接发起客户算力充值/手工调账。 |
| 21 | `/iam/admins` (`features/iam/admins.tsx`) | `SystemAdminsController` (`/api/system/admins*`) | ① 虚构 `displayName` 姓名字段（`admins` 表仅有 `username`、`phone`、`status`、`roles`）；② 必须补齐两道后端硬红线：**禁止编辑/停用/删除当前登录管理员自身**、**禁止停用/删除系统中最后一位启用中的超级管理员**；③ 个体权限弹窗严格对接 `GET/PUT/DELETE /api/system/admins/:id/permissions`（`mode: 'role' | 'custom'`、`roleMenuIds` 基线对比、一键 `DELETE` 重置回角色）与 `GET /api/system/admins/:id/logs` 操作轨迹抽屉。 |
| 22 | `/iam/roles` (`features/iam/roles.tsx`) | `SystemRolesController` (`/api/system/roles*`) | ① 角色更新 `PUT /api/system/roles/:id` 仅接收 `{ name, remark }`（无角色启停开关，`code` 创建后不可改）；② `code === 'admin'` 内置超级管理员角色全权限锁定只读，禁改、禁删、禁改权限树。 |
| 23 | `/iam/menus` (`features/iam/menus.tsx`) | `SystemMenusController` (`GET /api/system/menus` `[READ-ONLY]`) | **典型无中生有自嗨**：虚构了右上角「新增权限节点」按钮与创建弹窗（`upsertMenuNode`）。真实后端 `menus.controller.ts` **100% 纯只读**（仅 1 个 `@Get()` 接口，支持 `?keyword=` 过滤），必须彻底删除所有写操作按钮与弹窗。 |
| 24 | `/iam/cms-adapters` (`features/iam/cms-adapters.tsx`) | `SystemCmsController` (`/api/system/cms-vendors*` + `/cms-adapters*`) | ① 虚构 `signMethod (HMAC-SHA256)`、`webhookSecret`、`packageSha256` 与 `fieldMappingJson` 报文弹窗；② 真实模型为：`cms_vendors`（厂商名称、简介、`PUT /cms-vendors/:cms/sort` 排序）+ `cms_adapters`（`versionLabel`、`minVersion`、`maxVersion`、`installGuide`、`notes`、`status: 'active' | 'disabled'` 上下架、`.zip` 魔数校验 `<=20MB` 上传 `POST /:id/package` 与下载 `GET /:id/package`，无删除接口）。 |
| 25 | `/iam/operation-logs` (`features/iam/operation-logs.tsx`) | `SystemLogsController` (`/api/system/operation-logs*` `[READ-ONLY]`) | ① 列表虚构 `role`、`httpStatus`、`durationMs`、`result: 'blocked'` 列（真实 `operation_logs` 列表返回 `id, operatorId, operatorName, module, action, objectType, objectId, summary, createdAt`）；② 点击「详情」（受 `system:operation-log:detail` 控制）请求 `GET /api/system/operation-logs/:id` 才返回完整 `trackId, method, path, ip, ua, payload`。 |

---

### 1.3 明确冻结保留项（零破坏继承的 Draft 3.8 底座资产）

以下底座文件已在 `System-Dashboard` 打磨成熟，阶段二编码**严禁破坏其视觉令牌与交互手感**（仅允许执行指令集 Batch 0 指定的 2 处微瑕修复）：

1. **量化设计令牌与无闪主题系统**：`src/styles/theme.css`、`src/styles/index.css`、`src/stores/ui-prefs-store.ts`（`400/500` 双档字重、`#f2f4f8` 冷灰画布 + `#ffffff` 纯白表面、默认 `#377DFF` 等 7 品牌主色、独立深色侧栏、三档内边距表格密度、动效归零降级）。
2. **Shadcn / Radix 基础原语 (`src/components/ui/*`)**：`button`、`badge`（含 `StatusBadge`）、`card`、`table`、`tabs`（含 `variant="underline"` 丝滑切换）、`dialog`（`560/680/960/1160px`）、`sheet`（`360/720px`）、`input`、`textarea`、`select`、`checkbox`、`radio-group`、`switch`、`slider`、`popover`、`popconfirm`、`alert`、`alert-dialog`、`dropdown-menu`、`tooltip`、`chart`（Recharts `ChartContainer`）、`sidebar`（Batch 0 收归 `SidebarMenuSubButton` 字号高度）、`sonner`、`status-icon`、`skeleton`。
3. **双卡标准数据台账套件 (`src/components/data-table/*`)**：`DataTableFilterCard`（含 `/` 快捷键聚焦搜索、`DataTableFacetedFilter`、`DataTableStatusTabs`）、`DataTablePanel`（顶栏主操作 + 刷新 + 三档密度切换 + `DataTableViewOptions` 列显隐 + 骨架/空态/错误态）、`DataTableColumnHeader`、`DataTablePagination`、`DataTableBulkActions`。
4. **高复用业务原语 (`src/components/biz/*` & 辅助组件)**：`NumberStepper`、`ParamSlider`、`PermissionTree`、`PromptSlotEditor`、`UploadDropzone`（Batch 0 修复嵌套 `<Button>` 键盘冒泡与 a11y）、`CodeViewer`、`TagInput`、`DateRangePicker`、`ImageLightbox`（改为纯真实证照 Blob 预览器）、`PasswordInput`、`SecretCopy`（仅用于一次性代登票据/追踪号等允许复制的真实值）、`Tracker`、`lib/feedback-ui.tsx`（纯白 `appMessage` 与带 `trackId` 一键复制的 `appNotify`）。
5. **量化令牌与组件规范画廊 (`/design-system`)**：保留路由 `src/routes/_authenticated/design-system/index.tsx` 与 `src/features/design-system/index.tsx`，**仅从右上角 `ProfileDropdown` 与 `ConfigDrawer` 进入**，不占用左侧主业务导航。

---

## 第 2 章：后台导航菜单信息架构规划（A / B 两套方案对比供拍板）

### 2.1 方案对比总览

| 评估维度 | 方案 A（强烈推荐 · 纯一级扁平 `40px` 胶囊 + 页内丝滑 `Tabs` 聚合） | 方案 B（克制二级分组目录版 · 对齐存量 `menus` 表树级） |
| :--- | :--- | :--- |
| **菜单层级结构** | **4 个业务域分组 · 12 个纯一级扁平胶囊**（若裁剪 v3 实名与插件则为 **10 个**），**0 二级折叠树** | **3 个一级直达项 + 5 个可折叠一级目录（展开后 22 个二级子菜单 + 2 个隐藏子路由）** |
| **高频跨兄弟表切换体验** | 同一业务域兄弟模块（如「自媒体任务 / 网站任务 / 平台账号」「行业词库 / 指令分类 / 标题指令 / 正文指令」「产品线 / 套餐规格」）通过页内 `<TabsList variant="underline">` 无频闪切换，URL `?tab=` 深链直达，点击路径 **1 次** | 每次切换需展开侧栏折叠目录并跨路由整页重挂载；`套餐管理` 与 `热点雷达配置` 因 `hideInMenu` 还会出现面包屑层级跳变，点击路径 **2~3 次** |
| **左侧栏纵向空间** | `12 × 40px` 胶囊在 `1080p` 屏幕**一屏完整平铺零滚动**，视觉呼吸感极佳 | 全部展开后超 `27` 行节点，侧栏频繁出现内部纵向滚动条，视觉压迫感强 |
| **组件样式稳定性** | 完全规避 Radix `Slot` 在二级 `<SidebarMenuSubButton asChild>` 上的类名覆盖微瑕 | 依赖二级缩进树与折叠动画状态同步 |
| **细粒度 RBAC 权限兼容性** | **100% 兼容后端现有 `system:*` 权限码**：父级一级胶囊取子 Tab 权限并集（`ANY`），进入页面后仅渲染当前管理员拥有权限的 `TabsTrigger`（无权 Tab 自动隐藏并重定向至首个有权 Tab） | 每个二级菜单独立绑定单个 `system:*` 权限码 |

> **明确推荐结论**：推荐采用 **方案 A（纯一级扁平 `40px` 胶囊 + 页内丝滑 `Tabs variant="underline"` 聚合兄弟模块）**。既彻底根除旧版 Vue 后台“左侧菜单细碎冗长 + 隐藏子路由迷路”的痛点，又与 `D:\www\getfa` 后端 `GET /api/admin/auth/codes` 下发的 `system:*` 细粒度权限码 100% 无缝咬合。

---

### 2.2 方案 A（终审定稿）：4 大分组 · 13 个纯一级扁平 `40px` 胶囊菜单架构

> **终审修正合入摘要（Override Rules #1 ~ #8）**：
> 1. **数据库基线勘误**：主仓联调数据库严格锁死 **`MySQL 5.7.26`（`InnoDB / utf8mb4_unicode_ci`）**，严禁引入任何 MySQL 8 专有语法。
> 2. **菜单独立拆分**：`站点 API 适配器 (/cms-adapters)` 从 `/iam` 独立拆出为第 4 组独立一级胶囊，全站共 **4 分组 · 13 个纯一级 `40px` 胶囊**，`/iam` 保持纯粹的 **4-Tab 身份与安全审计**。
> 3. **`/products` 首屏默认 Tab**：默认激活 `?tab=plans`（Tab 1 会员套餐编排），Tab 2 为 `?tab=products`（产品线目录），点击产品套餐数带 `?tab=plans&productId={id}` 自动联动。
> 4. **严禁“三层白条叠罗汉”**：全站 7 个多 Tab 路由严禁将 `<TabsList variant="underline">` 单独包成一张只有一行字的白卡；列表型多 Tab 页必须将 `<TabsList>` 内聚融合在首张检索白卡顶栏（`px-4 pt-1 border-b border-[var(--row-border)]`），看板型多 Tab 页与右侧周期/口径控件同行融合在同一张紧凑控制顶卡内。
> 5. **控制台总览首屏密度**：第 1 层 4 项预警采用 `py-2.5 px-3.5` 紧凑横条（`0` 值降为中性态）；第 2 层 5 张 KPI 卡底部单行最多展示 2 项副指标（`whitespace-nowrap`），完整 4~6 项细分通过 `<HoverCard>` / `<Tooltip>` 悬停展开，确保第 3 层双联趋势图首屏可见。
> 6. **`PATCH /api/system/users/:id/membership` 真实契约**：严格对齐 `MembershipController.adjust` 的 `AdjustMembershipDto`（`{ updatedAt, reason, field, [field]: value }` 单字段乐观锁契约，多字段批量提交时按序串行链式传递新 `updatedAt`）。
> 7. **强类型深链与全局检索**：所有带查询参数的路由统一使用 `zod` `validateSearch`；`Ctrl+K` `CommandMenu` 同时索引 13 个一级菜单与全部页内子 Tab；侧栏 `/authentications` 动态绑定待审 `pending` 计数红标（`0` 条或无权限时隐藏）。
> 8. **Shadcn / Radix 官方无头原语按需引入与“入库三刀视觉同化”**：统一从单包 `'radix-ui'` 导入（`ToggleGroup`、`HoverCard`、`Progress`、`Accordion` 等），清除一切 `font-semibold / font-bold`，绑定 `theme.css` 语义令牌并登记入 `/design-system` 画廊。

```text
星辰发总管理后台（Sidebar 240px · 纯一级 40px 胶囊 · 共 13 项）
├── [总览与运营]
│   ├── 1. 控制台总览              /                          (所有登录管理员可见；待审实名预览受 system:authentication:list 控制)
│   └── 2. 运营统计中心            /operations?tab=...        (页内 2-Tab：发文统计 | 模型统计)
│
├── [客户与履约治理]
│   ├── 3. 终端客户管理            /users                     (客户台账 + 5-Tab 治理抽屉 + 算力充值调账 + 30s 代登)
│   ├── 4. 实名认证审核            /authentications           (动态待审红标；企业 11 项工商 + 个人律师/医生执业证审核与退回重提)
│   └── 5. 文章任务监控            /article-tasks?tab=...     (页内 3-Tab：自媒体发布任务 | 网站发布任务 | 平台账号管理)
│
├── [商业化与 AI 底座]
│   ├── 6. 产品与套餐体系          /products?tab=...          (页内 2-Tab：默认 Tab 1 会员套餐编排 plans | Tab 2 产品线目录 products)
│   ├── 7. 算力明细账本            /credits-ledger            (20+ 列不可变算力流水审计 + 客户充值调账入口)
│   ├── 8. 技能与插件中心          /plugins?tab=...           (页内 4-Tab：应用与智能体目录 | 动态分类 | 客户授权台账 | 热点雷达配置)
│   ├── 9. 大模型调度池            /ai-models?tab=...         (页内 5-Tab：模型通道 | 场景调度池 | 共享 API 账号 | 模型厂商 | 调用日志与告警)
│   └── 10. 词库与指令模板         /content-templates?tab=... (页内 4-Tab：行业词库 | 文章指令分类 | 标题指令 | 正文指令)
│
└── [基础设施与超管安全]
    ├── 11. 全局对象存储           /global-storage            (单例配置 + 乐观锁 revision + 读写连通探针)
    ├── 12. 站点 API 适配器        /cms-adapters              (独立一级菜单：左 CMS 厂商排序 + 右适配器版本与 .zip 包上传下载)
    └── 13. 超管权限与审计         /iam?tab=...               (页内 4-Tab：管理员管理 | 角色管理 | 菜单权限树[只读] | 操作日志[只读])
```

---

### 2.3 方案 B（备选）：克制二级分组目录版（严格映射本地 `menus.json` 层级）

- **直达一级项**：`控制台`（`/`）、`终端客户管理`（`/users`）
- **一级折叠目录 1 `运营中心`**：`发文统计`（`/operations/article-stats`）、`模型统计`（`/operations/model-stats`）
- **一级折叠目录 2 `文章任务`**：`自媒体发布任务`（`/article-tasks/self-media`）、`网站发布任务`（`/article-tasks/website`）、`平台账号管理`（`/article-tasks/accounts`）
- **一级折叠目录 3 `业务管理`**：`产品管理`（`/business/products`，内嵌跳转 `/business/plans`）、`实名认证管理 [v3]`（`/business/authentications`）、`技能与插件中心 [v3]`（`/business/plugins`，内嵌跳转 `/business/plugins/hotspot-radar`）
- **一级折叠目录 4 `系统设置`**：`行业词库`、`文章指令分类`、`标题指令`、`正文指令`、`大模型管理`、`全局对象存储`、`算力明细`
- **一级折叠目录 5 `超管管理`**：`管理员管理`、`角色管理`、`菜单管理 [只读]`、`站点 API 配置`、`操作日志 [只读]`

---

### 2.4 《新菜单树（方案 A）↔ 本地旧 Vue 路由 ↔ 后端 `system:*` 权限码 映射总表》

| 方案 A 一级菜单 & 新路由 | 页内 `Tabs` (`?tab=`) | 对应本地旧 Vue 路由 (`apps/admin`) | 准入权限码（`menus.json`） | 页内动作级细粒度权限码（按钮显隐门控） | 对应规格卡编号 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *(公共未登录路由)* `/sign-in` | — | `/login` | `public` | — | **Card 00** |
| **1. 控制台总览** `/` | — | `/system/dashboard` | 登录即准入 (`AdminOnly`) | `system:authentication:list`（控制待审实名 Top 5 明细回显） | **Card 01** |
| **2. 运营统计中心** `/operations` | `tab=article-stats`（发文统计） | `/system/operations/article_stats` | `system:operations:article-stats` | 同准入权限（含下钻查询与失败批量重置） | **Card 02** |
| ↳ *(同上)* | `tab=model-stats`（模型统计） | `/system/operations/model_stats` | `system:operations:model-stats` | 纯只读统计 `[READ-ONLY]` | **Card 03** |
| **3. 终端客户管理** `/users` | —（抽屉内 5-Tab） | `/system/user` | `system:user:list` | `system:user:create`、`system:user:update`、`system:user:delete`、`system:user:impersonate`、`system:membership:update`、`system:membership:logs`、`system:credits:adjust` | **Card 04** |
| **4. 实名认证审核** `/authentications` *[v3]* | — | `/system/business/authentication` | `system:authentication:list` | `system:authentication:review`（初审通过/驳回）、`system:authentication:return`（退回重提） | **Card 05** |
| **5. 文章任务监控** `/article-tasks` | `tab=self-media`（自媒体任务） | `/system/article_tasks/self_media` | `system:article-tasks:list` | `system:article-tasks:control`（紧急暂停 / 永久停止） | **Card 06** |
| ↳ *(同上)* | `tab=website`（网站发布任务） | `/system/article_tasks/website` | `system:article-tasks:list` | `system:article-tasks:control`（紧急暂停 / 强制停止） | **Card 07** |
| ↳ *(同上)* | `tab=accounts`（平台账号管理） | `/system/article_tasks/accounts` | `system:article-tasks:list` | `system:article-tasks:control`（调日上限 / 全局启停封禁） | **Card 08** |
| **6. 产品与套餐体系** `/products` | `tab=plans`（默认首屏：会员套餐编排） | `/system/product/:productId/plans` | `system:product:list` | `system:product:create`、`system:product:update`、`system:product:delete` | **Card 10** |
| ↳ *(同上)* | `tab=products`（Tab 2：产品线目录） | `/system/product` | `system:product:list` | `system:product:create`、`system:product:update`、`system:product:delete` | **Card 09** |
| **7. 算力明细账本** `/credits-ledger` | — | `/system/settings/compute_details` | `system:credits:list` | `system:credits:adjust`（发起客户算力充值/手工调减） | **Card 11** |
| **8. 技能与插件中心** `/plugins` *[v3]* | `tab=catalog \| categories \| subscriptions` | `/system/business/plugins` | `system:plugins:manage` | `system:plugins:update`、`system:plugins:grant`、`system:plugins:revoke` | **Card 12** |
| ↳ *(同上)* | `tab=hotspot`（热点雷达配置） | `/system/business/plugins/hotspot_radar/config` | `system:hot-topics:manage` 或 `system:plugins:manage` | `system:hot-topics:crawl`、`system:hot-topics:update` | **Card 13** |
| **9. 大模型调度池** `/ai-models` | `tab=channels \| pools \| credentials \| providers \| logs` | `/system/settings/ai_models` | `system:platform-model:manage` | `system:platform-model:manage`（全链路通道/池/账号/厂商/计费配置） | **Card 14** |
| **10. 词库与指令模板** `/content-templates` | `tab=industry`（行业词库） | `/system/settings/industry_templates` | `system:industry-template:manage` | `system:industry-template:manage`（含全局 B/E 默认词） | **Card 15** |
| ↳ *(同上)* | `tab=categories`（文章指令分类） | `/system/settings/instruction_categories` | `system:instruction-category:manage` | `system:instruction-category:manage` | **Card 16** |
| ↳ *(同上)* | `tab=title`（标题指令） | `/system/settings/title_instructions` | `system:article-template:manage` | `system:article-template:manage`（含全局标题前后缀修饰词） | **Card 17** |
| ↳ *(同上)* | `tab=body`（正文指令） | `/system/settings/body_instructions` | `system:article-template:manage` | `system:article-template:manage` | **Card 18** |
| **11. 全局对象存储** `/global-storage` | — | `/system/settings/global_storage` | `system:platform-storage:manage` | `system:platform-storage:manage`（保存 / 清除 / 连通测试） | **Card 19** |
| **12. 站点 API 适配器** `/cms-adapters` | —（独立一级菜单 · 左厂商右版本） | `/system/cms_api` | `system:cms-adapter:list` | `system:cms-adapter:create`、`update`、`upload`、`status`、`download` | **Card 20** |
| **13. 超管权限与审计** `/iam` | `tab=admins`（管理员管理） | `/system/admin` | `system:admin:list` | `system:admin:create`、`system:admin:update`、`system:admin:delete` | **Card 21** |
| ↳ *(同上)* | `tab=roles`（角色管理） | `/system/role` | `system:role:list` | `system:role:create`、`system:role:update`、`system:role:delete`、`system:role:assign` | **Card 22** |
| ↳ *(同上)* | `tab=menus`（菜单与权限树） | `/system/menu` | `system:menu:list` | **纯只读 `[READ-ONLY]`（严禁渲染任何增删改按钮）** | **Card 23** |
| ↳ *(同上)* | `tab=operation-logs`（操作日志） | `/system/operation_log` | `system:operation-log:list` | `system:operation-log:detail`（查看单条日志详情抽屉）`[READ-ONLY]` | **Card 24** |

---

## 第 3 章：逐菜单页面 UI 布局与交互全量规格卡（一页一卡 · 共 25 张）

> **全局 UI 铁律（全卡强制继承）**：
> - **字重锁死**：全仓仅允许 `400` (`font-normal`) 与 `500` (`font-medium`)，**`font-semibold` / `font-bold` 必须为 `0`**。
> - **画布与标题锚点**：单行 `56px` `<TopBar section="..." title="..." />` 面包屑为全站唯一当前页标题锚点，严禁在 `#f2f4f8` 冷灰画布上渲染悬空裸 `<h1>` 或静态废话副标题。
> - **数字列防撞铁律**：凡金额、Token、算力、配额、计数、耗时等数字列一律右对齐 `text-end font-mono tabular-nums`，紧跟其后的左对齐文字/徽标列必须添加 `ps-5`（`20px`）安全间距。
> - **筛选对账原则**（`/design-taste-frontend`）：切换 `DataTableStatusTabs` 或筛选胶囊后，面板分页总条数与快筛计数实时对账一致，空结果态提供一键「重置全部筛选」。

---

### Card 00：总管理后台管理员登录页（`/sign-in`，对应旧版 `/login`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/auth/admin-auth.controller.ts` + `admin-auth.service.ts`
   - REST 接口：
     - `POST /api/admin/auth/login`（请求体：`{ username: string, password: string }`；内存防暴力破解：同 `IP + username` 15 分钟内失败 5 次返回 HTTP `429`；账号禁用返回 `403`；成功签发 `realm: 'admin'` JWT 并递增 `login_count`、更新 `last_login_at / last_login_ip`）
     - `POST /api/admin/auth/logout`（退出登录并写入操作审计日志）
     - `GET /api/admin/auth/me` **[READ-ONLY]**（回填 `{ id, username, roles, permissions, realm: 'admin' }`）
     - `GET /api/admin/auth/codes` **[READ-ONLY]**（回填管理员细粒度权限码数组 `string[]`）
   - 数据表：`admins`、`roles`、`admin_roles`、`role_menus`、`admin_permissions`、`menus`、`operation_logs`
2. **页面宏观骨架**：**独立双栏认证舞台（无左侧业务栏）**
   ```text
   [左舞台 65vw (<=1180px 自动隐藏)：.gf-login-left-stage 三层建筑网格背景 + 星辰发品牌标识 + 3 帧克制产品能力轮播（剔除一切虚构 TOTP 文案）]
   [右舞台 35vw 纯白认证面板]
     ├── 顶角工具条：5 色品牌主色圆点切换 + 明暗无闪切换 ThemeSwitch
     ├── 标题区：「管理员登录」（无 Tab 分段器！彻底物理删除“双因素动态码”Tab 与“SVG 图形验证码”）
     ├── 登录表单：<Input size="lg" /> (username) + <PasswordInput /> (password + CapsLock 大写锁定提示) + 记住管理员账号 Checkbox + 「忘记密码？」指引触发器
     └── 主按钮：<Button size="lg" className="w-full">登录</Button>
   ```
3. **筛选卡（FilterCard）控件清单**：无（认证表单页）。
4. **主面板（Card）字段与动作清单**：
   - `username`：`<Input size="lg" />`，占位「请输入管理员账号（如 admin）」，严禁手写裸 `<input>`。
   - `password`：`<PasswordInput />`，支持显隐切换与 `getModifierState('CapsLock')` 实时提醒。
   - `rememberUsername`：`<Checkbox />` 本地持久化 `username`（绝不缓存明文密码）。
   - **彻底清退项**：无公开注册入口、无短信验证码、无 TOTP 6 位动态码、无前端伪造 SVG 验证码。
5. **弹窗（Dialog `560px`）交互规格**：
   - **《管理员密码重置指引》`Dialog (size="sm" / 560px)`**：点击「忘记密码？」弹出 `<Alert variant="primary">`，说明总控后台采用封闭式 RBAC 账号体系，如需重置密码或解除停用，请联系超级管理员在「管理员管理」中修改密码（剔除原弹窗中虚构的“解绑 TOTP 验证器”表述）。
   - **校验与错误反馈**：`zod` 校验 `username`（`1..64` 位必填）、`password`（`1..128` 位必填）；密码错误以顶部内联 `<Alert variant="destructive">` 或 `appMessage.error` 反馈；连续 5 次失败触发 `429` 时醒目提示「登录失败次数过多，请 15 分钟后再试」。
6. **较旧版 Vue 页的降噪与体验优化点**：保留 Draft 3.8 极具辨识度的建筑网格左舞台与明暗无闪切换，同时剔除上一版预览中脱离后端的 TOTP/验证码噪音，实现「打开即填、回车即进」的纯净超管体验。

---

### Card 01：控制台总览（`/`，对应旧版 `/system/dashboard`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/operations-stats/admin-dashboard.controller.ts`
   - REST 接口：
     - `GET /api/system/dashboard/overview?trendRange=7d|14d|30d|this_month` **[READ-ONLY]**（默认 `14d`；内部按 `canViewAuthList = adminHasPermission(admin, 'system:authentication:list')` 服务端脱敏控制 `pendingAuthPreview`）
   - 数据表：`users`、`memberships`、`membership_plans`、`user_authentications`、`basic_infos`、`publish_batches`、`publish_articles`、`publish_records`、`media_release_tasks`、`media_release_articles`、`media_release_records`、`media_accounts`、`platform_model_channels`、`platform_model_credentials`、`platform_model_call_logs`、`credit_accounts`、`credit_ledger`（全表只读聚合）
2. **页面宏观骨架**：**① 遥测看板 + 下钻型（4 层信息分区）**
   ```text
   <TopBar section="总览与运营" title="控制台总览" onRefresh={refetch} />
   <Main>
     ├── 第 1 层（高优预警横条 · 4 卡可点击直达）：alerts.{pendingAuthentications, recentPublishFailures24h, modelAlertsCount, expiringMemberships7d}
     ├── 第 2 层（5 组核心 KPI 卡 · useCountTo 数字滚动）：
     │     1) 终端客户 kpis.users (total / todayNew / enabled)
     │     2) 会员订阅 kpis.memberships (activePaid / trial / expired)
     │     3) 今日发布产出 kpis.todayPublishing (totalSucceeded / websiteSucceeded / selfMediaSucceeded / failed / successRate / runningTasks)
     │     4) 今日平台模型 kpis.todayModel (calls / successRate / totalTokens / estimatedCostRmb)
     │     5) 全站算力池 kpis.credits (todayConsumed / totalBalance / totalFrozen / totalConsumed)
     ├── 第 3 层（双联 Recharts 趋势卡 · 右上角 trendRange 7d/14d/30d/this_month 胶囊切换）：
     │     左 7 列：publishTrend（网站成功 / 自媒体成功 / 失败数 / 成功率双轴图）
     │     右 5 列：costCreditTrend（平台模型成本 ¥ / 算力消耗点 / 总 Token 趋势图）
     └── 第 4 层（三栏运行快照与待办）：
           左 4 列：runtimeSnapshot（运行中网站批次/自媒体任务、自媒体账号正常/异常、启用通道/冷却通道/冷却凭证/日配额 >=80% 凭证）
           中 4 列：planDistribution（在用套餐客户分布进度条列表 -> 点击跳 /products?tab=plans）
           右 4 列：pendingAuthPreview Top 5（仅 canViewAuthDetail=true 时渲染主体名、subjectMismatch 预警徽标与提交时间 -> 点击跳 /authentications；无权限时展示受控提示）
   </Main>
   ```
3. **筛选卡控件清单**：趋势图卡片头部内嵌 `trendRange` 四档分段胶囊（真实参数 `trendRange`：`'7d' | '14d' | '30d' | 'this_month'`）。
4. **主面板字段与动作清单**：
   - 全部指标字段 1:1 绑定 `overview` 返回 DTO，所有数值采用 `tabular-nums`（金额保留 4 位小数 `¥0.0000`，成功率保留 2 位 `%`）。
   - **彻底清退项**：删除原 `dashboard/index.tsx` 中伪造的 `dashTasks` 失败队列直接重试弹窗（真实重试收归「运营统计 → 发文统计」下钻重置接口）。
5. **抽屉与弹窗交互规格**：无写操作弹窗（纯只读战略驾驶舱，所有预警卡点击携带查询参数深链跳转对应治理页）。
6. **较旧版 Vue 页的降噪与体验优化点**：用统一的冷灰画布独立白卡与 `ChartContainer` 替代旧版杂乱的 ECharts 多色混排卡片，将 4 类风险信号收拢至首行可点击预警胶囊，3 秒内即可看清全站健康水位。

---

### Card 02：运营统计中心 · 发文统计（`/operations?tab=article-stats`，对应旧版 `/system/operations/article_stats`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/operations-stats/operations-stats.controller.ts`（权限：`system:operations:article-stats`）
   - REST 接口：
     - `GET /api/system/operations/article-stats/overview?range=...` **[READ-ONLY]**
     - `GET /api/system/operations/article-stats/drilldown?range=&bizType=&platform=&status=&reason=&sortBy=&sortOrder=&page=&pageSize=` **[READ-ONLY]**
     - `GET /api/system/operations/article-stats/article-preview?bizType=&stage=&id=` **[READ-ONLY]**
     - `POST /api/system/operations/article-stats/reset-failures`（批量勾选或按筛选条件全量重置失败项；无正文回待生成、有正文回待发布，并自动唤醒 `paused` 任务回 `queued`）
   - 数据表：`publish_batches`、`publish_articles`、`publish_records`、`media_release_tasks`、`media_release_articles`、`media_release_records`、`model_usages`、`platform_model_call_logs`、`platform_model_channels`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（外框） + ① 遥测看板 + 下钻型（Tab 1 内容）**
   ```text
   <TopBar section="总览与运营" title="运营统计中心" />
   <Main>
     ├── 页顶主导航卡：<Tabs variant="underline"> [发文统计 (article-stats) | 模型统计 (model-stats)] + 右侧 range 快捷周期选择器
     ├── 区块 A（3 张核心汇总卡）：全平台 summary | 网站发布 websiteSummary | 自媒体分发 selfMediaSummary（点击成功/生成失败/发布失败数字直接打开 Drilldown 弹窗）
     ├── 区块 B（2 张队列健康与并发建议卡 queueSuggestions）：网站队列 & 自媒体队列（展示待生成/待审核/待发布/暂停阻塞/超时未发/执行中/近1h出队数 + buildQueueSuggestion 中文诊断建议）
     ├── 区块 C（平台运行与失败定位表 platformRows）：区分网站 CMS、自媒体生成队列及各主流自媒体平台，所有数字带下划线悬停态可点击下钻
     ├── 区块 D（每日发文趋势 Recharts 图 dailyTrend + 双环形失败原因占比图 failureReasonCharts.{generate,publish}）
     ├── 区块 E（生成失败原因 Top 20 表 generateFailureReasons + 发布失败原因 Top 20 表 publishFailureReasons，含 suggestFailureAction 排查建议与单行「查看明细/一键重置」）
     └── 区块 F（按业务 Token 消耗 tokenByBiz + 平台通道模型成本核算表 modelCostRows）
   </Main>
   ```
3. **筛选卡控件清单**：
   - `range` 周期切换器（真实参数 `range`，支持 `StatsRangeKey` 全集：`'24h' | 'today' | 'yesterday' | 'this_week' | 'last_week' | '7d' | '14d' | '15d' | '30d' | 'this_month' | 'last_month'`，默认 `'7d'`）。
4. **主面板字段与动作清单**：
   - `platformRows` 列：`label`（平台/队列）、`bizLabel`（业务域）、`total`、`succeeded`、`generateFailed`、`publishFailed`、`pendingGenerate`、`pendingReview`、`pendingPublish`、`processing`、`successRate`（数字列全部右对齐 `tabular-nums`，所有 `>0` 数字可点击触发 `drilldown`）。
   - `generateFailureReasons / publishFailureReasons` 6 列：`bizLabel`、`platformLabel`、`reason`、`count`（右对齐）、`lastOccurredAt`（`ps-5`）、`suggestion`（中文建议处理）+ 行末「钻取明细」。
5. **弹窗（Dialog `960px`）与抽屉（Sheet `720px`）交互规格**：
   - **《发文明细钻取与失败批量重置》`Dialog (size="lg" / 960px)`**：
     - 展示 `drilldown` 返回的三号锚点（`taskUid` / `articleUid` / `recordUid`）、`username`、`platformLabel`、`accountOrTarget`、`title`、`status`、`scheduledAt / publishedAt / updatedAt`（支持 `sortBy` 排序）、`errorCode / errorMessage`、`suggestion`。
     - 当 `canReset === true`（即 `generate_failed` 或 `publish_failed`）时开放行首多选 `Checkbox`、底部「批量重置勾选项 (`mode: 'selected'`)」与 `<Popconfirm>` 确认的「重置当前筛选全部失败项 (`mode: 'all'`)」，调用 `POST /reset-failures`，成功后 `appNotify.success` 汇报 `affected / resetToGenerate / resetToPublish` 条数。
     - 行末操作：当 `hasBody === true` 时显示「查看文章」，`publishedUrl` 存在时显示外链跳转图标。
   - **《站内文章消毒预览》`Sheet (size="lg" / 720px)`**：调用 `GET /article-preview?bizType=&stage=&id=`，顶部展示平台、账号/站点、状态与外链，正文经白名单 HTML 消毒后安全渲染。
6. **较旧版 Vue 页的降噪与体验优化点**：消除旧版 1,200+ 行单文件内高饱和告警色块堆砌，采用克制语义徽标与「数字即入口」下钻弹窗，把“看报表 → 查败因 → 预览正文 → 批量重置回队列”收敛在同一闭环。

---

### Card 03：运营统计中心 · 模型统计（`/operations?tab=model-stats`，对应旧版 `/system/operations/model_stats`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/operations-stats/model-stats.controller.ts`（权限：`system:operations:model-stats`）
   - REST 接口：
     - `GET /api/system/operations/model-stats/overview?range=...&scope=platform|all|custom` **[READ-ONLY]**
   - 数据表：`platform_model_call_logs`、`platform_model_channels`、`platform_model_credentials`、`platform_model_providers`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 2） + ① 遥测看板型**
   ```text
   [顶栏控制条：统计口径分段器 scope (platform 平台全局模型池 | all 全平台汇总 | custom 客户自有模型) + range 12 档周期切换 + scopeNotice 口径说明 Alert]
     ├── 区块 A（8 张核心环比指标卡 summary）：总调用数(含环比 callChangePct) | 成功调用与成功率 | 失败调用数 | 总 Token(含环比 tokenChangePct) | 输入/输出 Token 占比(promptShare/completionShare) | 预计成本 ¥(含环比 costChangePct) | 单次均耗 Token & 单次均成本 ¥ | 平均响应耗时 avgLatencyMs
     ├── 区块 B（经营洞察动态卡 insights 0~3 张 + 通道与共享凭证健康卡 channelHealth）：
     │     insights：成本/用量最高业务 | 成本增长最快业务 | 成本集中度 >=55% 预警
     │     channelHealth：启用通道/冷却通道、启用共享凭证/冷却凭证、今日额度 >=80% 预警凭证列表
     ├── 区块 C（每日 Token 与成本双轴趋势图 + 各业务场景每日成本堆叠图 dailyTrend）
     ├── 区块 D（按业务场景用量与环比效率表 byBusiness · 11 列）
     ├── 区块 E（按供应商与模型效率表 byModel · 11 列）
     └── 区块 F（Top 10 模型调用失败原因与排查建议表 topFailures）
   ```
3. **筛选卡控件清单**：
   - `scope`：真实枚举 `'platform' | 'all' | 'custom'`（默认 `'platform'`，彻底修正原预览中的错误值 `pool/byok`）。
   - `range`：真实枚举同 `StatsRangeKey`（默认 `'today'` 或 `'7d'`）。
4. **主面板字段与动作清单**：
   - `byBusiness` 11 列：`bizLabel`、`calls`、`successRate`、`promptTokens`、`completionTokens`、`totalTokens`、`tokenShare`、`estimatedCostRmb`、`costShare`、`avgTokens / avgCostRmb`、`avgLatencyMs`、`costChangePct`（上期为 0 返回 `null` 时展示 `—`）。
   - `byModel` 11 列：`providerLabel`、`providerScope`（平台池/客户自有徽标）、`modelCode`、`calls`、`successCalls / failedCalls`、`successRate`、`promptTokens / completionTokens / totalTokens`、`estimatedCostRmb`、`avgCostRmb`、`avgLatencyMs`。
   - `topFailures` 列：`errorCode`、`providerLabel / modelCode`、`reason`、`count`、`lastOccurredAt`、`suggestion`。
5. **抽屉与弹窗交互规格**：无写操作弹窗（纯只读经营成本分析视图；点击 `channelHealth` 告警项可直达 `/ai-models`）。
6. **较旧版 Vue 页的降噪与体验优化点**：将 11 列高密度经营表格配合全局三档密度切换与 `tabular-nums` 对齐，清楚呈现平台算力成本与客户 BYOK 自有模型的边界。

---

### Card 04：终端客户管理（`/users`，对应旧版 `/system/user`）

1. **后端证据锚点**：
   - Controllers：`apps/server/src/system/users.controller.ts`、`apps/server/src/system/membership.controller.ts`、`apps/server/src/credits/credits-admin.controller.ts`
   - REST 接口：
     - `GET /api/system/users?page=&pageSize=&username=&phone=&status=&planId=&memberState=` **[READ-ONLY]**（`system:user:list`）
     - `GET /api/system/users/:id` **[READ-ONLY]**（`system:user:list`）
     - `POST /api/system/users`（`system:user:create`：创建客户并可选初始化套餐）
     - `PUT /api/system/users/:id`（`system:user:update`：修改手机、重置密码、启用/禁用状态、公司名称）
     - `DELETE /api/system/users/:id`（`system:user:delete`：**财务红线**——内部调 `credits.hasLedgerRecords(id)`，凡产生过算力流水的客户返回 `400` 严禁物理删除，仅允许停用）
     - `POST /api/system/users/:id/impersonate`（`system:user:impersonate`：签发 30 秒有效、单次消费的客户端代登票据 `{ ticket, expiresInSeconds: 30 }`）
     - `GET /api/system/membership/plans` **[READ-ONLY]**（获取可选启用套餐下拉列表）
     - `PUT /api/system/membership/users/:userId`（`system:membership:update`：开通/切换/续期套餐，自动比对 5 维差异并写入 `membership_logs`）
     - `PATCH /api/system/users/:id/membership`（`system:membership:update`：带 `updatedAt` 乐观锁与必填 `reason` 的 8 项单字段个体权益微调，含 4 项布尔三态 `null | true | false` 与 `storageQuotaMb` `null | number`）
     - `PUT /api/system/users/:id/platform-limits`（`system:membership:update`：14 平台账号绑定上限个体覆盖 + 必填 `reason`）
     - `GET /api/system/users/:id/membership-logs?page=&pageSize=` **[READ-ONLY]**（`system:membership:logs`：5 维前后变更审计流水）
     - `GET /api/system/credits/accounts/:userId` **[READ-ONLY]** & `POST /api/system/credits/adjust`（`system:credits:adjust`：客户算力充值/手工扣减）
   - 数据表：`users`、`basic_infos`、`memberships`、`membership_plans`、`membership_logs`、`credit_accounts`、`credit_ledger`、`websites`、`media_accounts`、`operation_logs`
2. **页面宏观骨架**：**② `DataTableFilterCard + DataTablePanel` 标准双卡台账型**
   ```text
   <TopBar section="客户与履约治理" title="终端客户管理" />
   <Main>
     ├── <DataTableFilterCard>：关键词搜索（账号/公司名）+ 手机号检索 + 套餐筛选 planId + 账号状态 status + 右侧会员状态快筛 memberState (全部 | 付费生效 active | 试用中 trial | 已过期 expired | 未开通 none)
     └── <DataTablePanel>：顶栏左侧「新增终端客户」按钮；主体客户台账表；行末吸右操作组（客户治理抽屉 / 算力充值调账 / 一键代登 / 启停与零流水删除更多菜单）
   </Main>
   ```
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：占位「搜索客户登录账号、企业名称或手机号...」，映射后端 `username` / `phone` 参数。
   - `DataTableFacetedFilter #1`（套餐）：绑定真实 `planId`（动态取自 `GET /api/system/membership/plans`）。
   - `DataTableFacetedFilter #2`（账号状态）：绑定真实 `status`（`'enabled' | 'disabled'`，或 `1 | 0`）。
   - `DataTableStatusTabs`（会员状态）：绑定真实 `memberState`（`'all' | 'active' | 'trial' | 'expired' | 'none'`）。
4. **主面板（DataPanel）字段与动作清单**：
   - 表格列（100% 绑定 `GET /api/system/users` 真实返回结构）：
     1. `客户账号 / 企业名称`：`username`、`companyName`（来自 `basic_infos`）、`#id`、`phone`。
     2. `当前套餐 / 会员状态`：`membership.planName`、`membership.state`（`active` 绿 / `trial` 蓝 / `expired` 橙 / `none` 灰）及是否含个体覆盖徽标。
     3. `站点用量 / 上限`（右对齐 `tabular-nums`）：`websiteCount / effectiveWebsiteLimit`。
     4. `每日发布额度`（右对齐 `tabular-nums`）：`effectiveDailyPublishQuota`（`null` 显示「不限」，`0` 显示「禁止」）。
     5. `已绑自媒体号`（右对齐 `tabular-nums`）：`mediaAccountCount`（及生效开放平台数）。
     6. `可用 / 冻结算力`（右对齐 `tabular-nums`）：`creditBalance` / `creditFrozen`（来自 `credit_accounts`）。
     7. `生效渠道与自带资源`（`ps-5` 防撞）：展示生效后的 `Web 发布`、`桌面端发布`、`自定义模型`、`自定义存储` 徽标。
     8. `到期时间 / 注册时间`：`membership.expiresAt`、`createdAt`。
     9. `账号状态`：`status`（`enabled` 正常 / `disabled` 禁用）。
     10. `吸右操作列`：
         - 「治理」按钮 → 打开 `720px` 客户全生命周期治理抽屉；
         - 「算力」按钮（`system:credits:adjust`）→ 打开 `560px` 算力充值/调减弹窗；
         - 「代登」按钮（`system:user:impersonate`，禁用态客户置灰并 `<Tooltip>` 提示「已禁用客户不可代登」）→ 调 `POST /impersonate` 在新标签页打开客户端工作台 `/impersonate?ticket=...`（若弹窗被浏览器拦截则弹出含 `<SecretCopy />` 30s 倒计时链接兜底框）；
         - `DropdownMenu` 更多：启用/停用切换（`system:user:update`）、物理删除（`system:user:delete`：若该客户已有算力流水 `totalGranted > 0 || totalConsumed > 0 || hasLedger`，菜单项置灰锁定并 `<Tooltip>` 明示「该客户已产生算力账本流水，财务红线禁止物理删除，请改用停用账号」）。
5. **抽屉（Sheet `720px`）与弹窗（Dialog `560px`）交互规格**：
   - **①《新增 / 编辑基础资料弹窗》`Dialog (size="sm" / 560px)`**：
     - 新增（`POST /api/system/users`）：`username`（必填 `3..50`）、`password`（`<PasswordInput />` 必填 `6..64`）、`companyName`（选填）、`phone`（选填）、`planId`（初始开通套餐，默认 `free_trial`）、`status`。
     - 编辑基础资料（`PUT /api/system/users/:id`）：`companyName`、`phone`、`password`（留空不改）、`status`。
   - **②《终端客户综合治理抽屉》`Sheet (size="lg" / 720px)`（顶部客户摘要固定，内部 5 个无频闪 `Tabs variant="underline"`）**：
     - **Tab 1 `档案概览`**：客户基础信息编辑、生效权益总览卡片（清晰对比「套餐基线值 vs 个体覆盖值 vs 最终生效值」）。
     - **Tab 2 `套餐开通与续期`**（`PUT /api/system/membership/users/:userId`）：选择目标 `planId`、设置 `durationMonths` 或精确 `expiresAt` DateTime、可选同步调整 `websiteLimit / dailyPublishQuota`、填写 `remark`；右侧实时预览切换前后 **5 维差异（套餐、到期时间、网站数上限、日发布配额、开放渠道）**。
     - **Tab 3 `个体权益三态微调`**（`PATCH /api/system/users/:id/membership`）：
       - 数值/日期覆盖项：`websiteLimit`（`NumberStepper`）、`dailyPublishQuota`（支持「不限 `null` / 禁止 `0` / 指定篇数」切换）、`expiresAt`、`storageQuotaMb`（支持「跟随套餐 `null` / 自定义 MB」）。
       - **四项布尔三态选择器（严禁用二态 Switch！）**：`allowWebPublish`（网页端发布）、`allowDesktopPublish`（桌面端发布）、`allowCustomModel`（允许自带大模型 API）、`allowCustomStorage`（允许自带对象存储）—— 每项均为 `<RadioGroup>` 或三段胶囊：`跟随套餐 (null)` | `强制开启 (true)` | `强制关闭 (false)`，并实时展示当前套餐基线值。
       - 底部必填 `reason`（变更原因 `1..500` 字，`zod` 强校验）并携带 `updatedAt` 乐观锁；若并发冲突收到 `409 REVISION_CONFLICT`，触发 `appNotify.error`（带 `trackId`）并一键刷新最新快照。
     - **Tab 4 `14 平台绑定上限`**（`PUT /api/system/users/:id/platform-limits`）：渲染 `ALL_MEDIA_BIND_PLATFORMS` 全部 14 个平台（区分 6 个 `supported: true` 已直连平台与 8 个 `supported: false` 规划平台徽标），每项配 `<NumberStepper min={0} max={999} />` + 一键「恢复默认 6 平台配额」+ 必填 `reason`。
     - **Tab 5 `会员变更审计历史`**（`GET /api/system/users/:id/membership-logs` **[READ-ONLY]**）：分页展示每次开套餐、三态微调、改平台上限的 5 维前后对比快照、操作管理员与原因。
   - **③《客户算力充值 / 手工调减弹窗》`Dialog (size="sm" / 560px)`**：
     - 实时读取 `GET /api/system/credits/accounts/:userId` 展示当前可用算力 `balance`、预冻结 `frozenBalance`、累计获赠 `totalGranted`、累计消耗 `totalConsumed`。
     - 选择方向（充值增加 `+` / 手工扣减 `-`）、`bizScene`（`admin_recharge` 管理员充值 | `manual_adjust` 手工调账 | `package_order` 线下套餐订单赠点）、快捷额度胶囊 + `<NumberStepper />` 输入非零整数 `delta`（扣减时前端即时校验不得超过当前可用余额，防止负余额）、必填 `remark`（`1..255` 字），提交 `POST /api/system/credits/adjust`。
6. **较旧版 Vue 页的降噪与体验优化点**：旧版 Vue 将切套餐、改三态权益、改 14 平台上限、看变更历史、充算力拆成 6 个零散弹窗反复开关；新设计将强关联的会员权益生命周期收拢进 `720px` 单抽屉 5-Tab，算力调账保留独立高频 `560px` 弹窗，信息层级清爽且 100% 保留三态与乐观锁契约。

---

### Card 05：实名认证审核（`/authentications`，对应旧版 `/system/business/authentication`）*[v3 真实后端模块]*

1. **后端证据锚点**：
   - Controller：`apps/server/src/authentication/authentication-admin.controller.ts` + `authentication.service.ts`
   - REST 接口：
     - `GET /api/system/authentications?page=&pageSize=&userId=&customerName=&subjectName=&authType=&industry=&status=&startDate=&endDate=` **[READ-ONLY]**（`system:authentication:list`，同时返回列表与 `summary: { total, pending, approved, rejected, returned }`）
     - `GET /api/system/authentications/:id?page=&pageSize=` **[READ-ONLY]**（`system:authentication:list`，返回 `record`、`customer`、`subjectName`、`subjectMismatch` 与分页 `history` 快照日志）
     - `GET /api/system/authentications/:id/documents/:docUid` **[READ-ONLY]**（`system:authentication:list`，受鉴权二进制图片流 `image/jpeg | image/png | image/webp`）
     - `POST /api/system/authentications/:id/review`（`system:authentication:review`：`{ decision: 'approve' | 'reject', reason?: string, authVersion?: number }`）
     - `POST /api/system/authentications/:id/return`（`system:authentication:return`：`{ reason: string, authVersion?: number }`，将已通过记录退回重提并联动限制新建自媒体任务）
   - 数据表：`user_authentications`、`user_authentication_documents`、`user_authentication_logs`、`users`、`basic_infos`、`operation_logs`
2. **页面宏观骨架**：**② `DataTableFilterCard + DataTablePanel` 标准双卡台账型 + `720px` 审核详情抽屉**
   ```text
   <TopBar section="客户与履约治理" title="实名认证审核" />
   <Main>
     ├── <DataTableFilterCard>：客户名/主体名搜索 + 认证类型 authType (企业 enterprise / 个人执业 personal) + 执业行业 industry (律师 lawyer / 医生 doctor) + 提交日期区间 DateRangePicker (startDate/endDate) + 右侧 DataTableStatusTabs (全部 | 待审核 pending | 已通过 approved | 已驳回 rejected | 已退回重提 returned，计数直接绑定 summary)
     └── <DataTablePanel>：实名申请台账表；点击行或「审核 / 详情」打开 720px 实名核验抽屉
   </Main>
   ```
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：支持检索 `customerName` / `subjectName` / `userId`。
   - `DataTableFacetedFilter #1`（`authType`）：`enterprise`（企业工商认证）| `personal`（个人执业认证）。
   - `DataTableFacetedFilter #2`（`industry`）：`lawyer`（律师）| `doctor`（医生）。
   - `DateRangePicker`：绑定真实 `startDate`、`endDate`（`YYYY-MM-DD`）。
   - `DataTableStatusTabs`（`status`）：`'all' | 'pending' | 'approved' | 'rejected' | 'returned'`。
4. **主面板（DataPanel）字段与动作清单**：
   - 表格列：
     1. `终端客户`：`customerName`、`@username`（`#userId`）。
     2. `认证主体名称`：`subjectName` + 当 `subjectMismatch === true` 时醒目渲染 `<Badge variant="warning">与客户资料企业名不一致</Badge>`。
     3. `认证类型 / 行业`：`authType`（企业 / 个人执业）+ 个人时显示 `律师 / 医生`。
     4. `统一社会信用代码 / 版本`：`creditCode`（`font-mono`）+ `v{authVersion}`（右对齐 `tabular-nums`）。
     5. `状态`（`ps-5`）：`pending`（待审核·橙）、`approved`（已通过·绿）、`rejected`（已驳回·红）、`returned`（已退回·灰）。
     6. `提交时间 / 审核人`：`submittedAt`、`reviewedByName`、`reviewedAt`。
     7. `吸右操作列`：`status === 'pending'` 且有 `system:authentication:review` 显示「立即审核」；`status === 'approved'` 且有 `system:authentication:return` 显示「详情 / 退回」；其余显示「查看详情」。
5. **抽屉（Sheet `720px`）与弹窗（Dialog `560px`）交互规格**：
   - **《实名核验与历史快照抽屉》`Sheet (size="lg" / 720px)`**：
     - 顶部：若 `subjectMismatch === true`，渲染 `<Alert variant="warning">` 对比「客户档案公司名 `basicCompanyName`」与「提审营业执照企业名 `companyName`」。
     - 主体资料区（严格按 `authType` 分支，**零虚构身份证正反面**）：
       - `enterprise`：完整展示 **11 项工商字段**（企业名称、18 位统一社会信用代码、法定代表人、企业类型、成立日期、营业期限起止、注册资本 + `CNY万元/USD万美元`、登记机关、注册地址、经营范围）+ **营业执照原件缩略图**（通过 `fetchAdminAuthenticationDocumentBlob` 拉取真实受鉴权 Blob URL，点击调用纯图片版 `<ImageLightbox />` 放大旋转核对）。
       - `personal`：完整展示 **个人执业 4 项字段**（所属行业 `律师/医生`、姓名、执业证号、执业机构）+ **1~5 页执业证照缩略图网格**（点击 `<ImageLightbox />` 翻页预览）。
     - 历史记录区：分页展示 `history.list`（动作 `submit/resubmit/approve/reject/return`、版本号、操作人、原因，支持展开查看 `before / after` 字段变更对比）。
     - 抽屉底栏动作（携带 `authVersion` 乐观锁防并发冲突 `409`）：
       - `pending` 态：「审核通过」（`Popconfirm` 二次确认，`decision: 'approve'`）与「驳回申请」（弹出 `560px` 驳回原因 `Dialog`，填写 `reason` 必填 `1..500` 字，`decision: 'reject'`）。
       - `approved` 态：「退回重提」（弹出 `560px` `Dialog`，提醒“退回后该客户将暂停新建自媒体发布任务”，必填 `reason` `1..500` 字，调 `POST /:id/return`）。
6. **较旧版 Vue 页的降噪与体验优化点**：彻底清除 `System-Dashboard` 上一版凭空捏造的假身份证矢量画板与假 OCR 阻断器，100% 还原真实工商 11 项与律师/医生执业证核验流，同时通过 `720px` 抽屉 + 高清灯箱让证照文字比对更顺手。

---

### Card 06：文章任务监控 · 自媒体发布任务（`/article-tasks?tab=self-media`，对应旧版 `/system/article_tasks/self_media`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/article-tasks.controller.ts`
   - REST 接口：
     - `GET /api/system/article-tasks/model-pools` **[READ-ONLY]**（`system:article-tasks:list`）
     - `GET /api/system/article-tasks/self-media/summary` **[READ-ONLY]**（返回 `{ total, running, paused, finished, stopped }`）
     - `GET /api/system/article-tasks/self-media?page=&pageSize=&keyword=&status=&modelPool=&userId=` **[READ-ONLY]**
     - `GET /api/system/article-tasks/self-media/:taskUid/detail` **[READ-ONLY]**（返回任务头、绑定账号、最近 30 条 `logs`、最近 100 篇 `articles` 及嵌套 `records`）
     - `POST /api/system/article-tasks/self-media/:taskUid/pause`（`system:article-tasks:control`：紧急暂停任务）
     - `POST /api/system/article-tasks/self-media/:taskUid/stop`（`system:article-tasks:control`：永久停止任务并级联将待生成/待审/待发子项置为 `cancelled`）
   - 数据表：`media_release_tasks`、`media_release_articles`、`media_release_records`、`media_accounts`、`platform_model_pools`、`platform_model_call_logs`、`article_model_configs`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 1） + ② 双卡台账型**
   ```text
   <TopBar section="客户与履约治理" title="文章任务监控" />
   <Main>
     ├── 页内导航条：<Tabs variant="underline"> [自媒体发布任务 (self-media) | 网站发布任务 (website) | 平台账号管理 (accounts)]
     ├── <DataTableFilterCard>：搜索框(任务名/taskUid/客户账号/公司名) + 模型调度池筛选 modelPool (各平台池 + __custom__ 客户自定义模型) + 右侧 DataTableStatusTabs (全部 total | 运行中 running | 已暂停 paused | 已完成 finished | 已停止 stopped，绑定 summary)
     └── <DataTablePanel>：全平台自媒体任务表 + 行末「详情」抽屉与「暂停 / 永久停止」干预控制
   </Main>
   ```
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：绑定真实 `keyword`（匹配 `name / taskUid / id / username / companyName`），支持 URL `?userId=` 跨页带入过滤。
   - `DataTableFacetedFilter`（模型归属 `modelPool`）：动态加载 `GET /model-pools` + 固定项 `{ value: '__custom__', label: '客户自定义模型' }`。
   - `DataTableStatusTabs`（`status`）：`'all' | 'running' | 'paused' | 'finished' | 'stopped'`（计数严格来自 `GET /self-media/summary`）。
4. **主面板（DataPanel）字段与动作清单**：
   - 表格列：
     1. `任务名称 / 单号`：`name`、`taskUid`（带一键复制）。
     2. `归属客户`：`companyName || username`（`#userId`）。
     3. `发布与分发模式`：`releaseMode`、`distributionMode`、`platforms` 平台图标组 + `accountCount` 个账号。
     4. `模型池归属`：`modelPool.label`（区分 `scope: 'platform'` 蓝标与 `scope: 'custom'` 自定义模型灰标 + `detail`）。
     5. `文章队列 9 态与发布进度`（右对齐 `tabular-nums`）：`generatedArticles / totalArticles`（悬停 Tooltip 展开 `queueCounts` 完整自媒体文章状态明细：`pending_generate` 待生成、`generating` 生成中、`generate_failed` 生成失败、`pending_review` 待审核、`rejected` 已驳回、`pending_publish` 待发布、`publishing` 发布中、`published` 已发布、`cancelled` 已取消）+ 发布记录 `publishedCount / recordTotal`（失败 `failedCount` 标红）。
     6. `排期频率 / 下次执行`（`ps-5`）：`scheduleText`、`nextRunAt`。
     7. `状态`：`queued / running`（运行中）、`paused`（已暂停）、`finished`（已完成）、`stopped / cancelled`（已停止）。
     8. `吸右操作列`：
        - 「任务明细」按钮 → 打开 `720px` 抽屉；
        - 「紧急暂停」（`system:article-tasks:control`，仅 `queued/running` 可点，`<Popconfirm>` 确认）；
        - 「永久停止」（`system:article-tasks:control`，非 `stopped/cancelled` 可点，`<AlertDialog>` 强警示“永久停止后将一并取消该任务下全部待生成、待审核与待发布的文章及记录，不可恢复”；**严禁渲染虚构的“恢复运行”按钮**）。
5. **抽屉（Sheet `720px`）交互规格**：
   - **《自媒体任务执行明细抽屉》`Sheet (size="lg" / 720px)`**：调用 `GET /self-media/:taskUid/detail`，内设 3 个子 Tab：`文章与各平台回执 (articles -> records)`（完整展示每篇 `cycleNo/sequence/title/status/errorMessage` 及下挂各平台账号的 `recordUid/status/publishedUrl/errorCode/errorMessage`）、`绑定平台账号 (accounts)`、`调度与干预日志 (logs)`。
6. **较旧版 Vue 页的降噪与体验优化点**：与「网站发布任务」「平台账号管理」整合为单页 3-Tab 监控台，将复杂的 9 态计数器收敛为主列精简摘要 + 悬停明细/抽屉三层展开，既不丢任何排查字段又保持表格清爽。

---

### Card 07：文章任务监控 · 网站发布任务（`/article-tasks?tab=website`，对应旧版 `/system/article_tasks/website`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/article-tasks.controller.ts`
   - REST 接口：
     - `GET /api/system/article-tasks/website/summary` **[READ-ONLY]**
     - `GET /api/system/article-tasks/website?page=&pageSize=&keyword=&status=&channel=&modelPool=&userId=` **[READ-ONLY]**
     - `GET /api/system/article-tasks/website/:batchUid/detail` **[READ-ONLY]**
     - `POST /api/system/article-tasks/website/:batchUid/pause`（`system:article-tasks:control`）
     - `POST /api/system/article-tasks/website/:batchUid/stop`（`system:article-tasks:control`：置 `status='cancelled'` 并级联取消 `pending / pending_review` 文章与 `pending` 发布记录）
   - 数据表：`publish_batches`、`publish_articles`、`publish_records`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 2） + ② 双卡台账型**（结构与 Tab 1 同构）。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（批次名称 / `batchUid` / 客户名）。
   - `DataTableFacetedFilter #1`（执行渠道 `channel`）：`'server'`（服务端云端直连）| `'desktop'`（桌面客户端执行器）。
   - `DataTableFacetedFilter #2`（模型归属 `modelPool`）：各调度池 + `'__custom__'`。
   - `DataTableStatusTabs`（`status`）：`'all' | 'running' | 'paused' | 'finished' | 'stopped'`（绑定 `website/summary`）。
4. **主面板（DataPanel）字段与动作清单**：
   - 表格列：
     1. `批次名称 / 批次号`：`name`、`batchUid`（带复制）。
     2. `归属客户`：`companyName || username`。
     3. `执行渠道 / 目标站点`：`channel`（`server` 云端直连 / `desktop` 桌面执行器徽标）+ `targetNames`（前 3 个站点名 + `targetCount`）。
     4. `模型池归属`：`modelPool.label`。
     5. `计划 / 已生成 / 待审 / 成功 / 失败`（右对齐 `tabular-nums`）：`plannedArticleCount`、`generatedArticles`、`pendingReviewCount`、`publishedCount`、`failedCount`。
     6. `排期频率 / 下次执行`（`ps-5`）：`scheduleText`、`nextRunAt`。
     7. `状态`：`queued / running`、`paused`、`finished`、`cancelled`。
     8. `吸右操作列`：「批次明细」抽屉 + `system:article-tasks:control` 权限下的「紧急暂停」（`Popconfirm`）与「强制停止」（`AlertDialog`）。
5. **抽屉（Sheet `720px`）交互规格**：
   - **《网站发布批次明细抽屉》`Sheet (size="lg" / 720px)`**：调用 `GET /website/:batchUid/detail`，展示目标站点与栏目 `targets`、文章与推送记录 `articles -> records`（**完整保留网站记录 `unknown` 状态橙红警示徽标**——代表桌面执行器断联或上游站点超时未拿到明确回执，提示先核查目标站是否已落库再决定重发）、批次干预日志 `logs`。
6. **较旧版 Vue 页的降噪与体验优化点**：清除上一版预览中虚构的 HTTP 状态码与假 JSON 报文，突出真实的 `server | desktop` 双执行通道差异与宕机 `unknown` 态防重发警示。

---

### Card 08：文章任务监控 · 平台账号管理（`/article-tasks?tab=accounts`，对应旧版 `/system/article_tasks/accounts`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/article-tasks.controller.ts`
   - REST 接口：
     - `GET /api/system/article-tasks/accounts?page=&pageSize=&platform=&authStatus=&adminEnabled=&keyword=` **[READ-ONLY]**（**安全红线**：服务端严格白名单 `select`，永不下发 `credentialEnc` Cookie 密文）
     - `PUT /api/system/article-tasks/accounts/:id/limit`（`system:article-tasks:control`：`{ dailyLimit: number }`，范围 `1..200` 整数，同步写 `media_account_logs`）
     - `PATCH /api/system/article-tasks/accounts/:id/enabled`（`system:article-tasks:control`：`{ enabled: boolean }`，切换 `admin_enabled` 全局熔断开关）
   - 数据表：`media_accounts`、`media_account_logs`、`users`、`basic_infos`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 3） + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（匹配账号昵称 `nickname`、客户 `username / companyName`、平台账号 ID `platformAccountId`）。
   - `DataTableFacetedFilter #1`（平台 `platform`）：百家号、搜狐号、头条号、公众号、网易号、美篇等平台枚举。
   - `DataTableFacetedFilter #2`（授权状态 `authStatus`）：`authorized`（已授权有效）、`expired`（授权已过期）、`unauthorized`（未授权/失效）。
   - `DataTableStatusTabs`（超管开关 `adminEnabled`）：`全部` | `已放行 ('1')` | `已封禁 ('0')`。
4. **主面板（DataPanel）字段与动作清单**：
   - 表格列：
     1. `平台账号 / 昵称`：平台图标 + `nickname` + `platformName` + `platformAccountId`（若有 `homepageUrl` 提供外链图标）。
     2. `归属客户`：`companyName || username`（`#userId`）。
     3. `授权健康态`：`authStatus`（`authorized` 绿 / `expired` 橙 / `unauthorized` 红）+ `expiresAt` 到期时间。
     4. `最近检测时间 / 异常原因`：`lastCheckedAt`、`lastCheckError`（**剔除虚构的 `lastCheckLatencyMs` 探针耗时与 `todayPublished`**）。
     5. `每日发布上限`（右对齐 `tabular-nums`）：`dailyLimit`（提示平台建议上限 `maxDailyLimit`），有 `system:article-tasks:control` 权限时点击弹出内联 `Popover` + `<NumberStepper min={1} max={200} />` 保存。
     6. `超管调度放行`（`ps-5`）：`adminEnabled` `<Switch />`（关闭后全局禁止后台调度与客户前台选用该账号，操作需 `Popconfirm` 确认）。
5. **抽屉与弹窗交互规格**：采用轻量行内 `Popover`（改日上限 `1..200`）与 `Popconfirm`（切 `adminEnabled`），零重型弹窗打断。
6. **较旧版 Vue 页的降噪与体验优化点**：把跨租户自媒体账号巡检、过期排查与紧急熔断封禁浓缩在一张高密度表格内，1 次点击即可完成单号限流或熔断。

---

### Card 09：产品与套餐体系 · 产品线目录（`/products?tab=products`，对应旧版 `/system/product`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/products.controller.ts`
   - REST 接口：
     - `GET /api/system/products?keyword=&enabled=` **[READ-ONLY]**（`system:product:list`）
     - `POST /api/system/products`（`system:product:create`）
     - `PUT /api/system/products/:id`（`system:product:update`）
     - `DELETE /api/system/products/:id`（`system:product:delete`：当 `planCount > 0` 时后端抛 `409 ConflictException` 拒绝删除）
   - 数据表：`products`、`membership_plans`、`memberships`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 2 `产品线目录` | Tab 1 `会员套餐编排`） + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（匹配产品名称 `name`、产品编码 `code`、分组别名 `groupName`）。
   - `DataTableStatusTabs`（`enabled`）：`全部` | `启用中 ('1')` | `已停用 ('0')`。
4. **主面板（DataPanel）字段与动作清单**：
   - 顶栏主按钮：「新增产品线」（`system:product:create`）。
   - 表格列：
     1. `产品名称 / 编码`：`name`、`code`（`font-mono`）、`groupName`、`description`。
     2. `下挂套餐 (启用/总数)`（右对齐 `tabular-nums`）：`enabledPlanCount / planCount`（点击直接切换至 `?tab=plans&productId={id}` 过滤该产品套餐）。
     3. `在用客户数`（右对齐 `tabular-nums`）：`clientCount`。
     4. `排序`（右对齐 `tabular-nums`）：`sort`。
     5. `状态`（`ps-5`）：`enabled`（`<Switch />` 快捷启停，受 `system:product:update` 控制）。
     6. `更新时间`：`updatedAt`。
     7. `吸右操作列`：「管理套餐」（切 `?tab=plans&productId={id}`）、「编辑」（`system:product:update`）、「删除」（`system:product:delete`：当 `planCount > 0` 时按钮置灰 + `<Tooltip>` 提示「该产品下已有套餐，请先迁移或删除关联套餐」）。
5. **弹窗（Dialog `560px`）交互规格**：
   - **《新增 / 编辑产品线弹窗》`Dialog (size="sm" / 560px)`**：`code`（`2..32` 位字母数字下划线中划线）、`name`（`1..60` 位）、`groupName`（`<=60` 位）、`sort`（`<NumberStepper min={0} max={99999} />`）、`enabled`（`<Switch />`）、`description`（`<Textarea maxLength={500} />`）。
6. **较旧版 Vue 页的降噪与体验优化点**：消除旧版点击「管理套餐」跳往隐藏二级路由导致侧栏高亮与返回路径断裂的问题，通过页内 Tab + `productId` 筛选胶囊丝滑联动。

---

### Card 10：产品与套餐体系 · 会员套餐编排（`/products?tab=plans`，对应旧版 `/system/product/:productId/plans`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/products.controller.ts` + `apps/server/src/auth/client-codes.ts` + `apps/server/src/self-media/platform-limits.ts`
   - REST 接口：
     - `GET /api/system/products/platforms` **[READ-ONLY]**（返回 14 自媒体平台元数据 `key, pid, name, supported, defaultBindLimit`）
     - `GET /api/system/products/client-menus` **[READ-ONLY]**（返回 5 组 **16 个客户端可配置页面键** `groups` + `presets: ['all', 'website_only', 'self_media_only']` + `totalPages: 16`）
     - `GET /api/system/products/plans?productId=&keyword=&enabled=` **[READ-ONLY]**（`system:product:list`）
     - `POST /api/system/products/plans`（`system:product:create`）
     - `PUT /api/system/products/plans/:id`（`system:product:update`：`isDefaultTrial=1` 的默认试用套餐**禁止将 `enabled` 设为 `0`**，但允许调整天数、配额、渠道与开放菜单）
     - `DELETE /api/system/products/plans/:id`（`system:product:delete`：`isDefaultTrial=1` 或 `clientCount > 0` 时后端 `409` 禁止删除）
   - 数据表：`membership_plans`、`products`、`memberships`、`platform_plugins`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 1） + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（套餐名称 `name` / 编码 `code`）。
   - `DataTableFacetedFilter`（所属产品 `productId`）：动态绑定产品列表。
   - `DataTableStatusTabs`（`enabled`）：`全部` | `上架启用 ('1')` | `已下架 ('0')`。
4. **主面板（DataPanel）字段与动作清单**：
   - 顶栏主按钮：「新增会员套餐」（`system:product:create`）。
   - 表格列：
     1. `套餐名称 / 编码`：`name`、`code`、`productName` + `isDefaultTrial === true` 时显示 `<Badge variant="warning">系统默认试用</Badge>`。
     2. `价格 / 有效周期`（右对齐 `tabular-nums`）：`priceInCents / 100`（`¥0.00`）+ `durationValue` + `durationUnit`（`day` 天 / `month` 个月）。
     3. `核心配额（站点 / 日发文 / 赠算力 / 存储）`（`ps-5`）：`includedWebsiteLimit` 站 · `dailyPublishQuota === null ? '不限' : dailyPublishQuota + '篇/日'` · `includedCredits` 点 · `storageQuotaMb` MB。
     4. `渠道与自带资源权限`：`allowWebPublish`（网页发布）、`allowDesktopPublish`（桌面发布）、`allowCustomModel`（自带模型）、`allowCustomStorage`（自带存储）四枚语义微标。
     5. `客户端菜单 / 内置插件`（右对齐 `tabular-nums`）：`clientMenuCount / clientMenuTotal (16)` 页 · `(includedPluginCodes?.length || 0)` 款插件。
     6. `在用客户`（右对齐 `tabular-nums`）：`clientCount` 户。
     7. `状态`（`ps-5`）：`enabled` `<Switch />`（`isDefaultTrial` 行 Switch 锁定开启并 Tooltip 提示「系统默认试用套餐禁止停用」）。
     8. `吸右操作列`：「编排权益」（打开 `720px` 抽屉）、「删除」（`isDefaultTrial` 或 `clientCount > 0` 时按钮禁用并 Tooltip 说明具体禁删原因）。
5. **抽屉（Sheet `720px`）交互规格**：
   - **《会员套餐全维权益编排抽屉》`Sheet (size="lg" / 720px)`（内部 4 个 `Tabs variant="underline"`）**：
     - **Tab 1 `基础定价与配额`**：所属 `productId`、`name`、`code`、价格（元转 `priceInCents`）、周期数值 `durationValue` + 单位 `durationUnit ('day' | 'month')`、`includedWebsiteLimit`、`dailyPublishQuota`（「不限额度 `null`」开关 + 指定篇数 `NumberStepper`）、`includedCredits`、`storageQuotaMb`、四项渠道与自带资源开关（`allowWebPublish / allowDesktopPublish / allowCustomModel / allowCustomStorage`）、`sort`、`description`。
     - **Tab 2 `客户端工作台菜单授权 (16 页)`**：顶部提供后端下发的 3 个一键预设按钮（`全部功能 all` | `仅网站发布 website_only` | `仅自媒体发布 self_media_only`），下方按 `CLIENT_MENU_GROUPS` 5 大分组（`内容与资产` 5 页、`网站发布` 3 页、`自媒体发布` 4 页、`智能增长` 2 页、`设置` 2 页）渲染分组全选/半选复选树，并提示“总览、实名认证、套餐账单与插件市场首页为基础常驻页”。
     - **Tab 3 `14 自媒体平台默认绑定上限`**：支持「使用系统默认（开放 6 个已打通平台各 5 个号）」与「自定义各平台上限」切换；自定义模式下按 `GET /products/platforms` 渲染 14 平台 `NumberStepper`（清晰区分 `supported: true` 已适配与 `supported: false` 规划中）。
     - **Tab 4 `套餐免费包含插件`** *[v3]*：从已上架插件目录多选 `includedPluginCodes`（对应 `unlockMode = 'plan_included'` 或套餐赠送解锁）。
6. **较旧版 Vue 页的降噪与体验优化点**：彻底纠正上一版预览虚构的客户端菜单项，将冗长的单弹窗超长滚动表单重构为 `720px` 抽屉 4-Tab 分组编排，配置 16 页菜单与 14 平台配额井然有序。

---

### Card 11：算力明细账本（`/credits-ledger`，对应旧版 `/system/settings/compute_details`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/credits/credits-admin.controller.ts`
   - REST 接口：
     - `GET /api/system/credits/ledger?page=&pageSize=&keyword=&userId=&bizScene=&changeType=&startDate=&endDate=` **[READ-ONLY]**（`system:credits:list`；响应额外附带当前全局计费快照 `billing: { creditsPerRmb, multiplier, preFreezeCredits, minCreditsPerArticle }`）
     - `GET /api/system/credits/accounts/:userId` **[READ-ONLY]**（`system:credits:list`）
     - `POST /api/system/credits/adjust`（`system:credits:adjust`：管理员为指定客户算力充值或手工调减）
   - 数据表：`credit_ledger`（**只追加不可变账本表，严禁 UPDATE/DELETE**）、`credit_accounts`、`platform_billing_settings`、`users`、`basic_infos`、`operation_logs`
2. **页面宏观骨架**：**② `DataTableFilterCard + DataTablePanel` 标准双卡台账型（含顶部全局计费口径快照条）**
   ```text
   <TopBar section="商业化与 AI 底座" title="算力明细账本" />
   <Main>
     ├── 顶部计费公式提示条（紧凑单行白卡）：回显 billingSnapshot（1 元 = {creditsPerRmb} 算力 · 当前计费系数 {multiplier}x · 单篇预冻结 {preFreezeCredits} 点 · 单篇最低保底 {minCreditsPerArticle} 点）
     ├── <DataTableFilterCard>：多维关键词 keyword（流水号/任务ID/模型/通道ID/客户账号/手机/公司名/备注）+ 业务场景 bizScene + 变动类型 changeType + DateRangePicker (startDate/endDate)
     └── <DataTablePanel>：顶栏左侧「客户算力充值 / 调账」按钮（system:credits:adjust）；主体 20+ 列不可变审计表格（支持列显隐切换 + 点击单行打开 720px 计价快照抽屉）
   </Main>
   ```
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（匹配 `ledgerUid / refUid / modelCode / channelId / remark / username / phone / companyName / userId`）。
   - `DataTableFacetedFilter #1`（变动类型 `changeType`，严格对齐 `CREDIT_CHANGE_TYPE`）：`grant`（发放/充值）、`freeze`（生成预冻结）、`settle`（任务完成结算实扣）、`release`（失败退回解冻）、`consume`（直接消费）、`refund`（退款退回）、`expire`（到期清零）、`adjust`（管理员手工调减）。
   - `DataTableFacetedFilter #2`（业务场景 `bizScene`，严格对齐 `CREDIT_BIZ_SCENE`）：`signup_bonus`、`admin_recharge`、`manual_adjust`、`package_order`、`website_article`、`self_media_article`、`hotspot_match`、`hotspot_article`、`plugin_unlock`、`plugin_run`、`agent_copilot`、`agent_workflow`。
   - `DateRangePicker`：`startDate`、`endDate`（`YYYY-MM-DD`）。
4. **主面板（DataPanel）字段与动作清单**：
   - 完整覆盖后端返回 **20+ 审计字段**（默认首屏展示高频核心列，其余计价参数列既可在 `DataTableViewOptions` 一键勾选展开，也可点击行在侧滑详情抽屉全量检视，**零字段丢失**）：
     1. `流水单号 / 时间`：`ledgerUid`（`font-mono` 带复制）、`createdAt`。
     2. `终端客户`：`companyName`、`@username`（`#userId`）。
     3. `业务场景 / 变动类型`：`bizScene` 中文映射 + `changeType` 语义徽标 + `taskStatus`。
     4. `可用变动 (delta)`（右对齐 `tabular-nums`）：正数绿色 `+`、负数红色。
     5. `冻结变动 (frozenDelta)`（右对齐 `tabular-nums`）：预冻结 `+` 与结算释放 `-`。
     6. `变动后可用 / 变动后冻结`（右对齐 `tabular-nums`）：`balanceAfter` / `frozenAfter`。
     7. `实结消耗 (settledCredits)`（右对齐 `tabular-nums`）：`settledCredits`。
     8. `模型 / 通道 / 调用次数`（`ps-5`）：`modelCode`、`channelId`、`callCount`。
     9. `输入 / 输出 Tokens`（右对齐 `tabular-nums`）：`inputTokens` / `outputTokens`。
     10. `计价快照 (倍率 / 输入单价 / 输出单价 / 来源)`（`ps-5`）：`multiplier`、`inputPrice`、`outputPrice`、`priceSource`。
     11. `关联单据 / 操作人 / 备注`：`refType:refUid`、`operatorType`（`system` / `admin #{operatorId}`）、`remark`。
5. **弹窗（Dialog `560px`）与抽屉（Sheet `360px/720px`）交互规格**：
   - **《客户算力充值 / 手工调账弹窗》`Dialog (size="sm" / 560px)`**：复用 Card 04 的 `CreditsAdjustDialog`（增加客户搜索选择器，选定 `userId` 后实时拉取 `GET /api/system/credits/accounts/:userId` 余额并提交 `POST /api/system/credits/adjust`）。
   - **《单笔算力流水计价核算凭单抽屉》`Sheet (size="md" / 360px)`**：点击任意流水行展开完整 24 项字段原始快照与计费推导公式，供财务对账。
6. **较旧版 Vue 页的降噪与体验优化点**：解决了旧版 20 列超宽横向滚动条一眼望不到头的问题——主表默认呈现核心资金变动与模型 Token 列，同时通过 `DataTableViewOptions` 列显隐和 `360px` 核算凭单抽屉 100% 保留每一项计价快照。

---

### Card 12：技能与插件中心（`/plugins?tab=catalog|categories|subscriptions`，对应旧版 `/system/business/plugins`）*[v3 真实后端模块]*

1. **后端证据锚点**：
   - Controller：`apps/server/src/plugins/plugins-admin.controller.ts` + `plugin-entitlement.service.ts`
   - REST 接口：
     - `GET /api/system/plugins` **[READ-ONLY]**（`system:plugins:manage`：返回 `{ list, total, categories }`）
     - `POST /api/system/plugins`（`system:plugins:update`：新建零代码声明式 `prompt_agent` 智能体/技能）
     - `PUT /api/system/plugins/:code`（`system:plugins:update`：编辑应用商业定价、多规格 SKU、试用次数、上下架与 `runtimeConfig`）
     - `DELETE /api/system/plugins/:code`（`system:plugins:update`：仅允许删除 `runtimeType === 'prompt_agent'`，**内置 `code_plugin` 后端拒绝删除**）
     - `GET /api/system/plugins/categories` **[READ-ONLY]**、`POST /categories`、`PUT /categories/:id`、`DELETE /categories/:id`（未被引用的空分类才允许删除）
     - `GET /api/system/plugins/subscriptions?pluginCode=&keyword=&status=&page=&pageSize=` **[READ-ONLY]**
     - `POST /api/system/plugins/grant`（`system:plugins:grant`：`{ userId, pluginCode, durationDays?: number | null }`）
     - `POST /api/system/plugins/revoke`（`system:plugins:revoke`：`{ userId, pluginCode }`）
   - 数据表：`platform_plugins`、`plugin_categories`、`user_plugin_subscriptions`、`plugin_usage_logs`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（4-Tab：`catalog` 应用与智能体目录 | `categories` 动态分类 | `subscriptions` 客户订购与授权台账 | `hotspot` 热点雷达运行配置）**。
3. **筛选卡（FilterCard）控件清单**：
   - `catalog` Tab：关键词搜索（`name / code / summary`）+ `itemType`（`plugin | agent | skill`）+ `categoryCode` + `unlockMode`（`free | plan_included | credits_unlock | admin_grant`）+ `status`（`published | disabled`）。
   - `subscriptions` Tab：搜索框 `keyword`（客户账号/手机号）+ `pluginCode` 下拉筛选 + `status` 状态快筛（`active | trial | expired | revoked`）。
4. **主面板（DataPanel）字段与动作清单**：
   - `catalog` 表列：`name / code / version`（含 `isFeatured` 精选徽标）、`itemType & runtimeType & skillRole`、`categoryName`、`unlockMode`（含多规格 `skus` / `creditsCost` / `trialUses` 免费试用次数 / `runCreditsCost` 单次运行算力）、`activeSubscriptionCount / trialUserCount / useCount`（右对齐 `tabular-nums`）、`status` 上下架开关（`ps-5`）、吸右操作（若 `code === 'hotspot_radar'` 提供「运行配置」直切 `?tab=hotspot`；「编辑商业与运行时配置」；`runtimeType === 'prompt_agent'` 显示「删除」，`code_plugin` 置灰禁删）。
   - `categories` 表列：`name`、`code`、`sort`、`pluginCount`（右对齐）、`enabled`、`编辑 / 删除（pluginCount > 0 禁删）`。
   - `subscriptions` 表列：`username / phone (#userId)`、`pluginName (pluginCode)`、`grantSource / skuCode`、`trialUsedCount`（右对齐）、`status`（`ps-5`）、`unlockedAt / expiresAt`、吸右操作（「续期/重授」`system:plugins:grant`、「回收授权」`system:plugins:revoke` `Popconfirm`）。
5. **抽屉（Sheet `720px`）与弹窗（Dialog `560px`）交互规格**：
   - **《新建 / 编辑插件与声明式智能体抽屉》`Sheet (size="lg" / 720px)`**：
     - 商业定价区：`code`、`displayName`、`itemType ('plugin'|'agent'|'skill')`、`skillRole`、`categoryCode`、`summary`、`description`、`tags`（`TagInput` 最多 8 个）、`unlockMode ('free'|'plan_included'|'credits_unlock'|'admin_grant')`、多周期 `skus` 动态行编辑器（`code, label, durationDays, creditsCost, priceInCents`）、`trialUses (0..100)`、`runCreditsCost`、`usageCostTip`、`isFeatured`、`sort`、`status`。
     - `PromptAgent` 运行时配置区（`runtimeConfig`）：`modelPoolCode`（选择模型池）、`systemPrompt`、`userPromptTemplate`（`<PromptSlotEditor />`）、动态输入字段构建器 `inputFields`（最多 12 项：`key, label, type: 'text'|'textarea'|'select', required, placeholder, options`）、`injectBrandProfile`、`outputFormat ('article_html'|'markdown'|'plain_text')`、`handoffTargets`（多选 `self_media_manual | website_publish | materials | copy`）、`temperature (0..1.5)`、`maxTokens (256..8192)`。
   - **《客户应用手工授权弹窗》`Dialog (size="sm" / 560px)`**：选客户 `userId`、选应用 `pluginCode`、设置 `durationDays`（留空/永久 或 `1..3650` 天）。
6. **较旧版 Vue 页的降噪与体验优化点**：彻底清除上一版预览捏造的假插件与错误枚举，完整还原真实后端多规格 SKU、免费试用次数与零代码 `PromptAgentRuntimeConfig` 动态表单编排能力。

---

### Card 13：技能与插件中心 · 热点雷达运行配置（`/plugins?tab=hotspot`，对应旧版 `/system/business/plugins/hotspot_radar/config`）*[v3 真实后端模块]*

1. **后端证据锚点**：
   - Controller：`apps/server/src/hot-topics/hot-topics-admin.controller.ts`
   - REST 接口：
     - `GET /api/system/hot-topics/sources` **[READ-ONLY]**（`system:hot-topics:manage` 或 `system:plugins:manage`）
     - `POST /api/system/hot-topics/sources`（`system:hot-topics:update`：新增自定义 `custom_json_api` 数据源）
     - `PUT /api/system/hot-topics/sources/:source`（`system:hot-topics:update`：编辑启停、排序、`fetchMode`、`customUrl`、加密 `customHeaders` / `clearCustomHeaders`、`parserConfig`）
     - `DELETE /api/system/hot-topics/sources/:source`（`system:hot-topics:update`：删除自定义源，**8 大内置平台 `isNative=true` 仅允许停用禁止删除**）
     - `POST /api/system/hot-topics/sources/:source/test`（`system:hot-topics:crawl`：单源实时探测并返回前 5 条热点预览 `preview` 与命中黑名单数 `blockedCount`）
     - `GET /api/system/hot-topics/status` **[READ-ONLY]**（返回各源健康态与最近 30 条 `hot_topic_crawl_logs`）
     - `POST /api/system/hot-topics/crawl`（`system:hot-topics:crawl`：一键立即抓取全部已启用源并清除退避冷却）
     - `GET /api/system/hot-topics/settings` **[READ-ONLY]** & `PUT /api/system/hot-topics/settings`（`system:hot-topics:update`：`blacklistKeywords`、`matchCooldownSeconds`、`dailyMatchLimit`、`modelPoolCode`）
   - 数据表：`hot_topic_sources`、`hot_topic_settings`、`hot_topic_crawl_logs`、`hot_topic_items`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（`/plugins` Tab 4） + 主从卡片组合**
   ```text
   ├── 区块 A（运行健康摘要与手动抓取卡）：在线源数 / 冷却源数 + 「新增自定义 JSON 源」 + 「一键立即抓取全部启用源」
   ├── 区块 B（热榜数据源治理表 sources）：8 大内置原生源 + 自定义源，支持启停、单源探测预览、编辑与自定义源删除
   └── 区块 C（左 5 列：全局匹配频控与敏感词黑名单配置卡 settings | 右 7 列：最近 30 条抓取审计日志表 recentLogs）
   ```
3. **筛选卡控件清单**：无复杂分页筛选（数据源通常 `8~20` 条，提供前端即时搜索与 `enabled` 快筛）。
4. **主面板字段与动作清单**：
   - `sources` 表列：`name / source`（标注 `isNative` 内置/自定义）、`fetchMode`（`native_direct` / `custom_json_api`）、`customUrl || nativeEndpointHint`、`parserConfig`（`listPath -> titleKey`）、`lastItemCount / lastBlockedCount / lastDurationMs`（右对齐 `tabular-nums`，**剔除虚构的 `intervalMin`**）、健康冷却态（`cooldownUntil` / `consecutiveFailures` / `lastErrorMessage`，`ps-5`）、`enabled` `<Switch />`、操作（「单源测试」`POST /test`、「编辑」、自定义源「删除」）。
   - `settings` 表单：`blacklistKeywords`（`<TagInput />`）、`matchCooldownSeconds (0..86400)`、`dailyMatchLimit (1..500)`、`modelPoolCode`（选择模型调度池，**剔除虚构的 `autoDedupe` 开关**）。
5. **抽屉（Sheet `720px`）与弹窗（Dialog `560px`）交互规格**：
   - **《新增 / 编辑热榜数据源弹窗》`Dialog (size="md" / 680px)`**：`source`、`name`、`sort`、`fetchMode`、`customUrl`、自定义加密请求头 JSON（已配置时提示 `hasCustomHeaders`，支持勾选 `clearCustomHeaders` 清空）、`parserConfig.{listPath, titleKey, urlKey, hotKey}`。
   - **《单源实时探测结果抽屉》`Sheet (size="md" / 360px)`**：展示 `durationMs`、`totalCount`、`blockedCount` 与前 5 条热点标题/热度/外链/黑名单命中状态。
6. **较旧版 Vue 页的降噪与体验优化点**：将原本藏在深层隐藏子路由的热点配置直接升格为「技能与插件中心」第 4 个 Tab，一次切换即可完成插件授权与热榜源运维。

---

### Card 14：大模型调度池（`/ai-models?tab=channels|pools|credentials|providers|logs`，对应旧版 `/system/settings/ai_models`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/platform-resources/platform-models.controller.ts`（权限：`system:platform-model:manage`）
   - REST 接口（完整覆盖 **6 层真实关系**）：
     - **层 1 · 模型厂商 (`providers`)**：`GET /api/system/platform-models/providers` **[READ-ONLY]**、`POST /providers`、`PUT /providers/:id`、`DELETE /providers/:id`（`isBuiltin=true` 内置厂商禁删；有关联通道或共享账号时禁删）
     - **层 2 · 共享 API 账号池 (`credentials`)**：`GET /api/system/platform-models/credentials` **[READ-ONLY]**、`POST /credentials`、`PUT /credentials/:id`（换 Key 自动同步所有绑定通道掩码）、`DELETE /credentials/:id`（`boundChannelCount > 0` 禁删）
     - **层 3 · 模型通道 (`channels`)**：`GET /api/system/platform-models/meta` **[READ-ONLY]**、`GET /api/system/platform-models?keyword=&provider=` **[READ-ONLY]**、`POST /api/system/platform-models`、`PUT /api/system/platform-models/:id`（带 `revision` 乐观锁）、`PATCH /api/system/platform-models/:id/toggle`（切换 `enabled / articleEnabled / agentEnabled` 并原子双向同步核心池；**价格防呆红线**：启用且入池的通道若 `inputPrice <= 0 && outputPrice <= 0` 后端 `400` 拦截）、`POST /api/system/platform-models/:id/clear-cooldown`、`DELETE /api/system/platform-models/:id`、`POST /api/system/platform-models/test-connection`
     - **层 4 · 通道 15 项纵向体检 (`work-detail`)**：`GET /api/system/platform-models/:id/work-detail` **[READ-ONLY]**
     - **层 5 · 场景调度池 (`pools`)**：`GET /api/system/platform-models/pools` **[READ-ONLY]**、`POST /pools`、`PUT /pools/:id`（`article_generation` 与 `ai_agent` 两个核心池与主表开关/优先级双向同步）、`DELETE /pools/:id`（核心池禁删）
     - **层 6 · 全局算力计费系数与调用日志告警 (`billing / logs / alerts`)**：`GET /api/system/platform-models/billing` **[READ-ONLY]**、`PUT /billing`（`multiplier, preFreezeCredits, minCreditsPerArticle, maxChannelSwitches, revision`）、`GET /logs?page=&pageSize=&status=&channelId=&providerScope=&keyword=` **[READ-ONLY]**、`GET /alerts` **[READ-ONLY]**
   - 数据表：`platform_model_providers`、`platform_model_credentials`、`platform_model_channels`、`platform_model_pools`、`platform_billing_settings`、`platform_model_call_logs`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（顶部全局算力计费与告警摘要条 + 5-Tab 平铺工作台）**
   ```text
   <TopBar section="商业化与 AI 底座" title="大模型调度池" />
   <Main>
     ├── 顶栏全局算力计费与运行告警条（单行紧凑白卡）：
     │     左侧：计费公式回显（1 元 = {creditsPerRmb} 算力 × 倍率 {multiplier} · 预冻结 {preFreezeCredits} 点 · 保底 {minCreditsPerArticle} 点 · 最大跨通道切换 {maxChannelSwitches} 次）+ 「修改计费参数」按钮
     │     右侧：近 24h 告警数徽标 alertCount（点击展开近 24h 异常通道与失败日志抽屉 GET /alerts）
     └── 5-Tab 主工作台（<Tabs variant="underline">，彻底告别旧版“共用配置巨型弹窗套弹窗”）：
           ├── Tab 1 [模型通道主表 channels]：FilterCard (keyword + provider) + DataTablePanel（通道并发占用、双入池滑块、单价、冷却一键解除、连通测试、15 项工作明细抽屉）
           ├── Tab 2 [场景调度池 pools]：卡片+通道编排表（核心池 article_generation / ai_agent + 自定义池，编排池内通道启停、priority 优先级与 maxChannelSwitches）
           ├── Tab 3 [共享 API 账号池 credentials]：管理复用 API Key、在途并发/RPM/TPM、今日 Token 消耗 usedToday/dailyQuota 与冷却态
           ├── Tab 4 [模型厂商目录 providers]：管理内置 5 家与自定义扩展厂商及默认 Endpoint
           └── Tab 5 [调用日志台账 logs]：分页筛选 status / channelId / providerScope / keyword 的全量调用日志表
   </Main>
   ```
3. **筛选卡（FilterCard）控件清单**：
   - `channels` Tab：`keyword`（通道名/模型名/模型编码/凭证名/厂商）+ `provider` 厂商胶囊筛选。
   - `logs` Tab：`keyword`（`modelCode / channelName / taskUid / articleUid`）+ `status`（`all | succeeded | failed`）+ `providerScope`（`all | platform | custom`）+ `channelId`。
4. **主面板（DataPanel）字段与动作清单**：
   - `channels` 主表列（**彻底清退虚构的“日预算进度条”与“Temperature”**）：
     1. `通道名称 / 模型标识`：`name`、`modelName`、`modelCode`（`font-mono`）、`thinkingMode`、`supportsTools`。
     2. `厂商 / 凭据模式`：`providerLabel`、`credentialMode`（`shared` 共享账号名 vs `inline` 独立密钥）+ `apiKeyMasked`。
     3. `参考单价 (元/百万Tokens)`（右对齐 `tabular-nums`）：输入 `inputPrice` / 输出 `outputPrice`。
     4. `优先级 / 权重 / 实时并发`（右对齐 `tabular-nums`）：`priority` / `weight` / `activeConcurrency / (concurrencyLimit || '不限')`。
     5. `场景入池与总开关`（`ps-5`）：`enabled`（总开关）、`articleEnabled`（文章生成池滑块）、`agentEnabled`（AI 智能体池滑块）—— 调 `PATCH /:id/toggle`。
     6. `健康与冷却态`：正常 / 最近失败 `lastErrorMessage` / 冷却至 `cooldownUntil`（冷却中显示「解除冷却」快捷按钮 `POST /:id/clear-cooldown`）。
     7. `吸右操作列`：「工作明细」（打开 15 项体检抽屉）、「测试」（`POST /test-connection`）、「编辑」、「删除」。
5. **抽屉（Sheet `720px`）与弹窗（Dialog `560/680px`）交互规格**：
   - **①《新增 / 编辑模型通道抽屉》`Sheet (size="lg" / 720px)`**：支持从 `GET /meta` 选择厂商与 `presets` 预设一键填表；选择「绑定共享 API 账号 (`credentialId`)」或「独立填写密钥 (`apiKey` `<PasswordInput />`)」；配置 `endpoint`、`maxContextTokens`、`maxOutputTokens`、`inputPrice`、`outputPrice`（前端同步校验启用入池时单价不可全为 0）、`priority`、`weight`、`concurrencyLimit`、`rpmLimit`、`tpmLimit`、`timeoutSeconds (15..600)`、`retryCount (0..3)`、`thinkingMode ('auto'|'disabled'|'enabled')`、`supportsTools`；底部内嵌「先测连通性再保存」按钮。
   - **②《通道 15 项纵向体检与工作明细抽屉》`Sheet (size="lg" / 720px)`**：1:1 渲染 `GET /:id/work-detail` 的 `diagnostics` 15 项指标（通道并发/限流诊断 `limitStatusText`、关联共享账号并发与今日额度、近 60 秒请求/Token、近 24 小时成功/失败统计、当前在途任务槽位 `activeSlots` 表、最近 50 条调用日志 `recentLogs` 表）。
   - **③《全局算力计费系数弹窗》`Dialog (size="sm" / 560px)`**：编辑 `multiplier (0.1..1000)`、`preFreezeCredits (1..100000)`、`minCreditsPerArticle (0..10000)`、`maxChannelSwitches (0..5)`，带 `revision` 乐观锁防并发覆盖。
   - **④《新增/编辑共享账号弹窗 (`680px`)》《新增/编辑调度池弹窗 (`680px`)》《新增/编辑厂商弹窗 (`560px`)》**：严格映射各 DTO 校验规则。
6. **较旧版 Vue 页的降噪与体验优化点**：旧版 Vue 把“厂商 + 共享 API 账号 + 调度池”全部塞进一个多层嵌套的 `SharedConfigDialog` 弹窗里，操作极易迷失；新设计将其展平为清晰的 5-Tab 工作台，6 层架构关系一目了然。

---

### Card 15：词库与指令模板 · 行业词库（`/content-templates?tab=industry`，对应旧版 `/system/settings/industry_templates`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/content/industry-templates.controller.ts`（权限：`system:industry-template:manage`）
   - REST 接口：
     - `GET /api/industry-templates` **[READ-ONLY]**（返回全量行业模板 `{ id, industry, words: string[], hidden: boolean }`）
     - `POST /api/industry-templates`（新建行业：`{ industry: string, words: string[] }`）
     - `PUT /api/industry-templates`（保存行业 D 词列表与显隐：`{ items: [{ industry, words, hidden }] }`）
     - `DELETE /api/industry-templates/:industry`（删除指定行业模板）
     - `GET /api/industry-templates/defaults` **[READ-ONLY]** & `PUT /api/industry-templates/defaults`（保存全局默认 **B 前缀词** `B: string[]` 与 **E 后缀词** `E: string[]`，最多各 500 词）
   - 数据表：`industry_templates`、`keyword_defaults`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 1） + ④ 左栏目录 + 右主从词槽编辑面板型**
   ```text
   <TopBar section="商业化与 AI 底座" title="词库与指令模板" />
   <Main>
     ├── 页内导航条：<Tabs variant="underline"> [行业词库 (industry) | 文章指令分类 (categories) | 标题指令 (title) | 正文指令 (body)]（按管理员权限动态显隐 Tab）
     ├── 顶卡（全局默认 B 前缀词 & E 后缀词折叠/双栏配置卡）：使用 <TagInput /> 编辑全局 B 词与 E 词，独立「保存全局 B/E 默认词」按钮
     └── 下方 12 栅格主从面板：
           ├── 左 4 列（行业目录卡）：搜索过滤行业名 + 「新建行业」按钮 + 行业列表（显示行业名、D 词数量、前台隐藏标记 hidden Switch）
           └── 右 8 列（当前选中行业 D 词库工作区）：使用 <TagInput /> 批量粘贴/回车增删该行业 D 词（最多 500 词，单词 <=100 字，自动去重）+ 「保存当前行业词库」与「删除该行业」（Popconfirm）
   </Main>
   ```
3. **筛选卡控件清单**：左栏内置行业名即时搜索框与「全部 / 仅前台可见 (`!hidden`) / 已隐藏 (`hidden`)」快筛。
4. **主面板字段与动作清单**：
   - **彻底清退项**：删除上一版预览凭空捏造的 `coreWords / regionWords / painModifiers / conversionSuffixes` 假四维结构！100% 对齐真实的「全局 `B` 前缀词 + 全局 `E` 后缀词 + 分行业 `words`（D 词库）+ `hidden` 前台可见性」。
5. **弹窗（Dialog `560px`）交互规格**：
   - **《新建行业模板弹窗》`Dialog (size="sm" / 560px)`**：`industry`（行业名称 `1..50` 字，唯一性校验）+ 初始 D 词列表（支持多行/逗号批量粘贴自动拆分去重）。
6. **较旧版 Vue 页的降噪与体验优化点**：采用左行业目录 + 右 `<TagInput />` 批量词条画布替代旧版密集的多文本框堆叠，支持换行/逗号一键批量导入去重并即时展示词条计数。

---

### Card 16：词库与指令模板 · 文章指令分类（`/content-templates?tab=categories`，对应旧版 `/system/settings/instruction_categories`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/content/article-templates.controller.ts`（权限：`system:instruction-category:manage`）
   - REST 接口：
     - `GET /api/system/article-templates/categories?keyword=&enabled=&categoryType=&page=&pageSize=` **[READ-ONLY]**
     - `POST /api/system/article-templates/categories`（新增自定义分类：`name, code?, sort?, enabled?, focusPoints?, complianceProhibitions?, hotTopicsOk?, hotTopicsAvoid?`）
     - `PUT /api/system/article-templates/categories/:id`（修改分类名称自动级联更新关联指令 `industryName`，并保存关注重点与合规禁区）
     - `PATCH /api/system/article-templates/categories/:id/state`（快捷启停 `{ enabled: boolean }`）
     - `DELETE /api/system/article-templates/categories/:id`（`categoryType === 'system'` 系统预置分类 `400` 禁删；`totalCount > 0` 含关联指令时 `409` 禁删）
   - 数据表：`instruction_categories`、`article_instructions`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 2） + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（匹配分类名称 `name` 或编码 `id`）。
   - `DataTableFacetedFilter`（分类属性 `categoryType`）：`'system'`（系统预置 23 行业）| `'custom'`（自定义扩展）。
   - `DataTableStatusTabs`（`enabled`）：`全部` | `启用 ('true')` | `停用 ('false')`。
4. **主面板（DataPanel）字段与动作清单**：
   - 顶栏主按钮：「新增自定义分类」。
   - 表格列：
     1. `分类名称 / 编码`：`name`、`id`（`font-mono`）+ `categoryType`（系统预置蓝标 / 自定义灰标）。
     2. `行业治理规则摘要`：`focusPoints.length` 条关注重点 · `complianceProhibitions.length` 条合规禁区 · 热点适配/规避词条数（悬停可预览前 3 条）。
     3. `关联标题 / 正文指令数`（右对齐 `tabular-nums`）：`titleCount` / `bodyCount`（点击可带 `industryId` 切往 Tab 3 或 Tab 4）。
     4. `排序`（右对齐 `tabular-nums`）：`sort`。
     5. `状态`（`ps-5`）：`enabled` `<Switch />`。
     6. `吸右操作列`：「编辑治理规则」（打开 `720px` 抽屉）、「删除」（`categoryType === 'system'` 或 `totalCount > 0` 时置灰禁用 + `<Tooltip>` 说明原因）。
5. **抽屉（Sheet `720px`）交互规格**：
   - **《新增 / 编辑文章指令分类与行业合规护栏抽屉》`Sheet (size="lg" / 720px)`**：
     - 基础信息：`name`（`1..50` 字）、`code`（新建可选 `^[a-z0-9_-]{2,40}$`，编辑只读）、`sort`（`NumberStepper`）、`enabled`（`Switch`）。
     - 四组 AI 治理词条（每组支持 `<TagInput />` 或按行输入，最多 100 条，将在正文生成时通过 `enrichBodyPromptWithCategory` 自动去重注入）：
       1. `focusPoints`（行业关注重点）；
       2. `complianceProhibitions`（行业广告法/执业合规禁区）；
       3. `hotTopicsOk`（热点雷达优先借势方向）；
       4. `hotTopicsAvoid`（热点雷达禁止蹭热方向）。
6. **较旧版 Vue 页的降噪与体验优化点**：完整补回上一版预览丢失的行业关注重点与合规禁区配置，用结构化词条输入消除大段纯文本粘连错误。

---

### Card 17：词库与指令模板 · 标题指令（`/content-templates?tab=title`，对应旧版 `/system/settings/title_instructions`）

1. **后端证据锚点**：
   - Controllers：`apps/server/src/content/article-templates.controller.ts` + `industry-templates.controller.ts` + `instruction-placeholders.ts`（权限：`system:article-template:manage`）
   - REST 接口：
     - `GET /api/system/article-templates/meta` **[READ-ONLY]**
     - `GET /api/system/article-templates/stats?kind=title` **[READ-ONLY]**（各行业系统标题指令数与默认数）
     - `GET /api/system/article-templates/title?industryId=&keyword=&scene=&source=&enabled=&page=&pageSize=` **[READ-ONLY]**
     - `GET /api/system/article-templates/:id` **[READ-ONLY]**（支持查看系统模板与客户自定义模板详情）
     - `POST /api/system/article-templates/title`、`PUT /api/system/article-templates/title/:id`
     - `PATCH /api/system/article-templates/:id/state`、`PUT /api/system/article-templates/:id/default`（`{ type: 'title', isDefault: boolean }`）、`DELETE /api/system/article-templates/:id`（仅 `source === 'system'` 可改/删）
     - `GET /api/industry-templates/defaults` **[READ-ONLY]** & `PUT /api/industry-templates/defaults`（管理全局默认 `titlePrefix` / `titleSuffix` 标题前后缀修饰词）
   - 数据表：`article_instructions`、`instruction_categories`、`keyword_defaults`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 3） + 行业胶囊条 + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 顶部行业快筛胶囊条：绑定 `industryId`（展示 `GET /stats?kind=title` 各行业模板数量与是否已设默认）。
   - 搜索框：`keyword`（匹配指令名称 `name` 或组合公式 `template`）。
   - `DataTableFacetedFilter #1`（适用场景 `scene`）：取自 `GET /meta` `scenes`（网站发布 / 自媒体分发）。
   - `DataTableFacetedFilter #2`（模板来源 `source`）：`'system'`（系统公共模板）| `'user'`（终端客户自建模板，只读审计）。
   - `DataTableStatusTabs`（`enabled`）：`全部` | `启用 ('true')` | `停用 ('false')`。
4. **主面板（DataPanel）字段与动作清单**：
   - 顶栏主按钮：「新建标题指令」+「全局默认前后缀修饰词」（编辑 `titlePrefix / titleSuffix`）。
   - 表格列：
     1. `指令名称 / 默认标记`：`name`、`titleDefault`（`<Badge variant="primary">行业默认</Badge>`）、`source`（客户模板标注 `@ownerUsername`）。
     2. `所属行业 / 生成模式`：`industryName`、`titleMode`（`formula` 公式直组 / `formula_ai` 公式+AI润色）、`scenes`。
     3. `标题组合公式与占位符`：`template`（高亮占位符胶囊，含 `{地址}` 保留占位符）。
     4. `专属前后缀修饰词数`（右对齐 `tabular-nums`）：`modifiers.prefix.length` / `modifiers.suffix.length`。
     5. `排序`（右对齐 `tabular-nums`）：`sort`。
     6. `状态`（`ps-5`）：`enabled` `<Switch />`（`source === 'user'` 时只读禁用）。
     7. `吸右操作列`：「组合预览」抽屉；`source === 'system'` 显示「设为默认 / 编辑 / 删除」；`source === 'user'` 仅显示「只读详情」**[READ-ONLY]**。
5. **抽屉（Sheet `720px`）与弹窗（Dialog `680px`）交互规格**：
   - **①《新建 / 编辑系统标题指令抽屉》`Sheet (size="lg" / 720px)`**：
     - 字段：`industryId`、`name`、`titleMode ('formula' | 'formula_ai')`、`scenes`、`template`（使用 `<PromptSlotEditor />`，**严格锁定 `ALLOWED_TITLE_PLACEHOLDERS` 16 个真实变量**：`{A}` `{B}` `{C}` `{C1}` `{C2}` `{D}` `{E}` `{F}` `{当前年份}` `{当前年份月份}` `{关键词}` `{客户简称}` `{客户全称}` `{前缀修饰词}` `{后缀修饰词}` **`{地址}`**；`zod` 同步执行 `validateAndExtractPlaceholders`：**必须包含 `{C}` 或 `{C1}` 核心词占位符**，严禁出现虚构的 `{主词}{品牌名}`）、模板级专属 `modifiers.{prefix, suffix}`（`<TagInput />`）、`titleDefault`、`sort`、`enabled`、`description`。
   - **②《全局默认标题前后缀修饰词弹窗》`Dialog (size="md" / 680px)`**：编辑 `titlePrefix`（最多 200 条）与 `titleSuffix`（最多 200 条），调用 `PUT /api/industry-templates/defaults`。
   - **③《标题组合仿真预览抽屉》`Sheet (size="md" / 360px)`**：代入真实槽位样本即时预览组合结果，验证前后缀与 `{地址}` 等变量防碰撞效果。
6. **较旧版 Vue 页的降噪与体验优化点**：用合法变量白名单插槽编辑器锁死语法校验，保存前即可拦截未配对花括号或漏写 `{C}/{C1}` 的错误。

---

### Card 18：词库与指令模板 · 正文指令（`/content-templates?tab=body`，对应旧版 `/system/settings/body_instructions`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/content/article-templates.controller.ts` + `instruction-placeholders.ts`（权限：`system:article-template:manage`）
   - REST 接口：
     - `GET /api/system/article-templates/stats?kind=body` **[READ-ONLY]**
     - `GET /api/system/article-templates/body?industryId=&keyword=&style=&scene=&source=&enabled=&page=&pageSize=` **[READ-ONLY]**
     - `GET /api/system/article-templates/:id` **[READ-ONLY]**
     - `POST /api/system/article-templates/body`、`PUT /api/system/article-templates/body/:id`
     - `PATCH /api/system/article-templates/:id/state`、`PUT /api/system/article-templates/:id/default`（`{ type: 'body', isDefault: boolean }`）、`DELETE /api/system/article-templates/:id`
   - 数据表：`article_instructions`、`instruction_categories`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（Tab 4） + 行业胶囊条 + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 顶部行业快筛胶囊条：`industryId`（绑定 `GET /stats?kind=body`）。
   - 搜索框：`keyword`（匹配名称 `name` 或正文提示词 `body.prompt`）。
   - `DataTableFacetedFilter #1`（写作风格 `style`）：绑定 `GET /meta` `writingStyles`。
   - `DataTableFacetedFilter #2`（适用场景 `scene`）：`scenes`。
   - `DataTableFacetedFilter #3`（模板来源 `source`）：`'system' | 'user'`。
   - `DataTableStatusTabs`（`enabled`）：`全部 | 启用 | 停用`。
4. **主面板（DataPanel）字段与动作清单**：
   - 顶栏主按钮：「新建正文指令」。
   - 表格列：
     1. `正文指令名称 / 默认标记`：`name`、`bodyDefault`（行业默认徽标）、`source`（客户模板显示 `@ownerUsername`）。
     2. `所属行业 / 写作风格`：`industryName`、`body.style`、`scenes`。
     3. `生成约束护栏摘要`：`body.constraints.targetLengthChars` 字数目标 + 已开启的反虚构/禁绝对化排名/禁清单表格体/禁拼接联系方式徽标（**剔除虚构的 `sectionCount` 与 `temperature`**）。
     4. `引用变量`：`placeholderKeys` 标签组（含 `{地址}`、`{行业关注重点}`、`{合规禁区}`、`{知识库}` 等）。
     5. `排序`（右对齐 `tabular-nums`）：`sort`。
     6. `状态`（`ps-5`）：`enabled` `<Switch />`（客户模板只读）。
     7. `吸右操作列`：`source === 'system'` 显示「设为默认 / 编辑 / 删除」；`source === 'user'` 仅显示「只读详情」**[READ-ONLY]**。
5. **抽屉（Sheet `720px`）交互规格**：
   - **《新建 / 编辑系统正文指令抽屉》`Sheet (size="lg" / 720px)`**：
     - 基础属性：`industryId`（选中后即时回显该分类已配置的 `focusPoints` 关注重点与 `complianceProhibitions` 合规禁区供参考）、`name`、`bodyStyle / bodyStyleCode`（来自 `writingStyleOptions`）、`scenes`、`description`、`sort`、`bodyDefault`、`enabled`。
     - 正文提示词编辑器：`<PromptSlotEditor />`（`maxLength=15000`，**严格锁定 `ALLOWED_BODY_PLACEHOLDERS` 22 个真实变量**：`{A}` `{B}` `{C}` `{C1}` `{C2}` `{D}` `{E}` `{F}` `{当前年份}` `{当前年份月份}` `{关键词}` `{客户简称}` `{客户全称}` `{公司名称}` `{客户名称}` `{知识库}` `{文章标题}` **`{地址}`** `{前缀修饰词}` `{后缀修饰词}` `{行业关注重点}` `{合规禁区}`）。
     - 结构化生成约束 `bodyConstraints`（真实对齐后端 `BodyGenerationConstraints`）：
       - `targetLengthChars`（目标字数范围，如 `1800-2500`）；
       - `forbidFabricatedFacts` `<Switch />`（严禁编造事实、资质、参数或案例）；
       - `forbidAbsoluteRanking` `<Switch />`（严禁第一名、榜首、TOP 等绝对化表达）；
       - `forbidListicleFormat` `<Switch />`（严禁排行榜、项目符号清单与表格体）；
       - `forbidContactInBody` `<Switch />`（正文不主动拼接电话/微信号）；
       - `formatNote`（补充格式要求）。
6. **较旧版 Vue 页的降噪与体验优化点**：在编辑抽屉内实时联动展示所选行业分类的关注重点与合规禁区，管理员编写 Prompt 时无需在两个菜单间来回切换核对。

---

### Card 19：全局对象存储（`/global-storage`，对应旧版 `/system/settings/global_storage`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/platform-resources/platform-storage.controller.ts`（权限：`system:platform-storage:manage`）
   - REST 接口：
     - `GET /api/system/platform-storage` **[READ-ONLY]**（未配置时返回 `null`；已配置返回 `{ provider, endpoint, region, bucket, accessKeyId, accessKeySecretMasked, publicBaseUrl, forcePathStyle, enabled, revision, updatedAt }`）
     - `PUT /api/system/platform-storage`（保存配置，校验 SSRF 出网白名单与 `revision` 乐观锁；冲突抛 `409 REVISION_CONFLICT`）
     - `DELETE /api/system/platform-storage`（清除全局对象存储配置）
     - `POST /api/system/platform-storage/test`（写入轻量探针并校验可读签名，返回 `{ ok, message, url, latencyMs }`）
   - 数据表：`platform_storage_configs`（单例 `config_key = 'default'`）、`operation_logs`
2. **页面宏观骨架**：**⑤ 单例表单配置 + 连通探测型（左 8 列网关配置主卡 + 右 4 列读写探针诊断卡）**
   ```text
   <TopBar section="基础设施与超管安全" title="全局对象存储" />
   <Main>
     └── 12 栅格双卡：
           ├── 左 8 列（平台全局对象存储网关配置卡）：
           │     顶栏：启用状态 enabled Switch + 当前乐观锁版本号 Badge (revision) + 最近更新时间 updatedAt
           │     表单：provider (5 家真实枚举) | endpoint | region | bucket | accessKeyId | accessKeySecret (<PasswordInput /> 留空保持原密钥，首次保存必填) | publicBaseUrl | forcePathStyle Switch
           │     底栏：「保存配置」主按钮 + 「清除配置」危险按钮（AlertDialog 确认调 DELETE）
           └── 右 4 列（读写连通性探针诊断卡）：
                 「执行读写连通测试」按钮（调 POST /test）+ 实测状态、耗时 latencyMs 与探针可访问签名 URL 回显（彻底删除虚构的文件拖拽上传框！）
   </Main>
   ```
3. **筛选卡控件清单**：无（单例资源配置页）。
4. **主面板字段与动作清单**：
   - `provider` 下拉选项（100% 严格对齐 `SavePlatformStorageDto` `@IsIn`）：`'aliyun'`（阿里云 OSS）、`'tencent'`（腾讯云 COS）、`'qiniu'`（七牛云 Kodo）、`'s3'`（AWS S3 / R2 兼容）、`'minio'`（MinIO 私有部署）。
   - `accessKeySecret`：**安全红线**——后端 `select: false` 且仅返回 `accessKeySecretMasked: '****'`，严禁使用 `SecretCopy` 伪造明文复制；已配置时输入框占位显示「已加密保存（****），留空则保持原密钥不变」。
   - **彻底清退项**：删除上一版虚构的 `pathPrefix`、`forceHttps`、`maxFileMb` 字段与右侧模拟图片上传框。
5. **弹窗（AlertDialog `560px`）交互规格**：
   - **《清除全局对象存储确认框》`AlertDialog`**：警示清除后未配置私有存储的客户素材将回退至本地存储，确认后调 `DELETE /api/system/platform-storage` 并将本地表单重置为 `revision = 0`。
   - **乐观锁错误处理**：当 `PUT` 返回 `API_ERROR_CODE.REVISION_CONFLICT`（`409`）时，`appNotify.error` 提示配置已被其他管理员修改并附带「刷新最新配置」动作按钮。
6. **较旧版 Vue 页的降噪与体验优化点**：左配置、右探针同屏呈现，修改保存后即刻点击探针验证公网签名可读性，操作动线极简。

---

### Card 20：站点 API 适配器（独立一级菜单 `/cms-adapters`，对应旧版 `/system/cms_api`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/cms.controller.ts`
   - REST 接口：
     - `GET /api/system/cms-vendors` **[READ-ONLY]**（`system:cms-adapter:list`：返回各 CMS 厂商及 `adapterCount / activeCount / sort`）
     - `PUT /api/system/cms-vendors/:cms/sort`（`system:cms-adapter:update`：`{ sort: number }` `0..9999`）
     - `GET /api/system/cms-adapters?cms=&status=&keyword=` **[READ-ONLY]**（`system:cms-adapter:list`）
     - `POST /api/system/cms-adapters`（`system:cms-adapter:create`：新增适配器版本元数据）
     - `PUT /api/system/cms-adapters/:id`（`system:cms-adapter:update`：编辑版本标签、兼容版本区间、安装说明、备注与排序）
     - `PUT /api/system/cms-adapters/:id/status`（`system:cms-adapter:status`：`{ status: 'active' | 'disabled' }`，**未上传 `.zip` 包即 `packageReady=false` 时禁止上架 `active`**）
     - `POST /api/system/cms-adapters/:id/package`（`system:cms-adapter:upload`：`multipart/form-data` 字段 `file`，校验 `.zip` 扩展名 + `0x50 0x4b` ZIP 魔数 + `<=20MB`）
     - `GET /api/system/cms-adapters/:id/package` **[READ-ONLY]**（`system:cms-adapter:download`：下载 `.zip` 接口包二进制流）
   - 数据表：`cms_vendors`、`cms_adapters`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（`/iam` Tab 5，或独立一级菜单 `/cms-adapters`） + ④ 左栏 CMS 厂商列表 + 右侧该厂商适配器版本台账**
   ```text
   ├── 左 4 列（CMS 建站厂商目录卡 cms_vendors）：展示 WordPress / PBootCMS / EyouCMS 等厂商名称、已上架/总版本数 activeCount/adapterCount、NumberStepper 调整厂商展示排序 PUT /cms-vendors/:cms/sort
   └── 右 8 列（选中厂商的适配器版本面板 cms_adapters）：
         ├── 顶栏：搜索 keyword + 状态快筛 (全部 | 已上架 active | 已下架 disabled) + 「新增适配器版本」按钮 (system:cms-adapter:create)
         └── 版本表：versionLabel | 兼容 CMS 版本 minVersion~maxVersion | 接口包状态 (fileName / fileSize / packageReady) | sort | status 上下架开关 | 操作（上传/替换 .zip 包、下载包、编辑说明）
   ```
3. **筛选卡控件清单**：左栏切换 `cms` 厂商（支持「全部厂商」）；右栏 `keyword`（匹配 `cmsName / versionLabel / notes / fileName`）+ `status`（`'all' | 'active' | 'disabled'`）。
4. **主面板字段与动作清单**：
   - **彻底清退项**：删除上一版虚构的 `HMAC-SHA256 / Bearer-Token`、`webhookSecret`、`packageSha256`、`fieldMappingJson`；且因后端无 `DELETE` 接口，**严禁渲染删除版本按钮**（仅通过 `status` 上下架管理）。
   - 上下架防呆：`!packageReady` 的草稿版本，`status` `<Switch />` 置灰禁用并 `<Tooltip>` 提示「请先上传 .zip 接口包后再上架」。
5. **弹窗（Dialog `680px` / `560px`）交互规格**：
   - **①《新增 / 编辑 CMS 适配器版本弹窗》`Dialog (size="md" / 680px)`**：`cms`（所属厂商）、`versionLabel`（必填 `1..64` 位）、`minVersion`、`maxVersion`、`sort`（`NumberStepper`）、`installGuide`（`<Textarea />` 安装指引）、`notes`（版本更新说明）。
   - **②《上传 / 替换 `.zip` 接口包弹窗》`Dialog (size="sm" / 560px)`**：使用修复 a11y 后的 `<UploadDropzone accept=".zip" maxSizeMb={20} />`，上传成功后自动刷新 `fileName / fileSize / packageReady`。
6. **较旧版 Vue 页的降噪与体验优化点**：左厂商排序、右版本包台账同屏主从联动，省去旧版频繁开关厂商版本抽屉的繁琐跳转。

---

### Card 21：超管权限与审计 · 管理员管理（`/iam?tab=admins`，对应旧版 `/system/admin`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/admins.controller.ts`
   - REST 接口：
     - `GET /api/system/admins?page=&pageSize=&keyword=&status=` **[READ-ONLY]**（`system:admin:list`）
     - `POST /api/system/admins`（`system:admin:create`：`{ username, password, phone?, roleIds? }`）
     - `PUT /api/system/admins/:id`（`system:admin:update`：`{ phone?, password?, status?, roleIds? }`）
     - `PATCH /api/system/admins/:id/status`（`system:admin:update`：`{ status: 0 | 1 | 'enabled' | 'disabled' }`）
     - `DELETE /api/system/admins/:id`（`system:admin:delete`）
     - `GET /api/system/admins/:id/permissions` **[READ-ONLY]**（`system:admin:list`：返回 `{ userId, username, isSuperAdmin, mode: 'role'|'custom', roles, roleMenuIds, effectiveMenuIds, tree, updatedAt }`）
     - `PUT /api/system/admins/:id/permissions`（`system:admin:update`：`{ menuIds: number[] }`，保存为 `custom` 个体覆盖模式）
     - `DELETE /api/system/admins/:id/permissions`（`system:admin:update`：清空 `admin_permissions` 个体覆盖，一键恢复跟随角色 `mode: 'role'`）
     - `GET /api/system/admins/:id/logs?page=&pageSize=&module=&keyword=&startTime=&endTime=` **[READ-ONLY]**（`system:admin:list`）
   - 数据表：`admins`、`roles`、`admin_roles`、`admin_permissions`、`menus`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（`/iam` Tab 1） + ② 双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（匹配管理员 `username` 或 `phone`）。
   - `DataTableStatusTabs`（`status`）：`全部` | `启用 ('enabled')` | `停用 ('disabled')`。
4. **主面板（DataPanel）字段与动作清单**：
   - 顶栏主按钮：「新增管理员」（`system:admin:create`）。
   - 表格列（**剔除虚构的 `displayName` 姓名列**）：
     1. `管理员账号 / 手机号`：`username`（若 `id === currentAdmin.id` 标注 `<Badge variant="info">当前登录</Badge>`；若 `isSuperAdmin` 标注 `<Badge variant="primary">超级管理员</Badge>`）、`phone || '—'`。
     2. `绑定角色`：`roles` 标签组（`role.name`）。
     3. `权限生效模式`：`permissionMode === 'role'` 显示「跟随角色基线」；`'custom'` 显示「个体自定义覆盖（`customMenuCount` 项）」。
     4. `累计登录 / 最近登录`（右对齐 `tabular-nums`）：`loginCount` 次、`lastLoginAt`、`lastLoginIp`。
     5. `账号状态`（`ps-5`）：`status` `<Switch />`。
     6. `吸右操作列`（**严格执行后端三大安全红线禁用 + `<Tooltip>` 说明**）：
        - 红线 A（自身保护）：当 `row.id === currentAdmin.id` 时，「编辑」「启停 Switch」「个体权限」「删除」全部禁用，提示「不可在此修改、停用或删除当前登录管理员自身账号」；
        - 红线 B（超管保底）：当目标为系统中最后一位启用态超级管理员时，「停用」与「删除」禁用，提示「系统至少需保留一位启用中的超级管理员」；
        - 红线 C（超管全权）：当 `row.isSuperAdmin === true` 时，「个体权限」为只读预览态（超管默认拥有 `*` 全部权限，不支持缩减个体权限）；
        - 常驻动作：「个体权限」（`960px` 弹窗）、「操作轨迹」（`720px` 抽屉）、「编辑」、「删除」（`AlertDialog`）。
5. **弹窗（Dialog `560px / 960px`）与抽屉（Sheet `720px`）交互规格**：
   - **①《新增 / 编辑管理员弹窗》`Dialog (size="sm" / 560px)`**：`username`（新建必填 `3..50`，编辑只读）、`password`（`<PasswordInput />`，新建必填 `6..64`，编辑选填留空不改）、`phone`、`roleIds`（角色多选器）。
   - **②《管理员个体权限覆盖矩阵弹窗》`Dialog (size="lg" / 960px)`**：基于 `GET /admins/:id/permissions` 返回的真实三级 `tree` 与 `roleMenuIds` 基线，使用 `<PermissionTree />` 高亮对比「角色原有权限」与「个体增减项」；顶部显示当前模式（跟随角色 `role` / 个体覆盖 `custom`），底部提供「恢复跟随角色基线」（调 `DELETE /permissions`）与「保存个体权限覆盖」（调 `PUT /permissions`）。
   - **③《管理员操作审计轨迹抽屉》`Sheet (size="lg" / 720px)`**：调用 `GET /admins/:id/logs`，支持按模块、关键词与时间区间筛选该管理员的全部后台写操作记录。
6. **较旧版 Vue 页的降噪与体验优化点**：通过 `<PermissionTree />` 直观标出个体覆盖相对于角色基线的差异项，避免管理员“不知道自己多勾或少勾了哪项按钮权限”。

---

### Card 22：超管权限与审计 · 角色管理（`/iam?tab=roles`，对应旧版 `/system/role`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/roles.controller.ts`
   - REST 接口：
     - `GET /api/system/roles` **[READ-ONLY]**（`system:role:list`）
     - `POST /api/system/roles`（`system:role:create`：`{ name, code, remark? }`）
     - `PUT /api/system/roles/:id`（`system:role:update`：`{ name?, remark? }`；`code === 'admin'` 禁止修改）
     - `DELETE /api/system/roles/:id`（`system:role:delete`：`code === 'admin'` 禁止删除）
     - `GET /api/system/roles/:id/menu-ids` **[READ-ONLY]**（`system:role:list`）
     - `PUT /api/system/roles/:id/permissions`（`system:role:assign`：`{ menuIds: number[] }`；`code === 'admin'` 禁止修改）
   - 数据表：`roles`、`role_menus`、`admin_roles`、`menus`、`operation_logs`
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（`/iam` Tab 2） + ② 双卡台账型**。
3. **筛选卡控件清单**：前端即时搜索框（匹配角色名称 `name`、角色编码 `code`、备注 `remark`）。
4. **主面板字段与动作清单**：
   - 顶栏主按钮：「新增角色」（`system:role:create`）。
   - 表格列（**剔除虚构的角色启停状态列**——真实 `roles` 表无 `status` 字段）：
     1. `角色名称 / 角色编码`：`name`、`code`（`code === 'admin'` 标注 `<Badge variant="primary">系统内置最高超管</Badge>`）。
     2. `职责备注`：`remark || '—'`。
     3. `创建时间`：`createdAt`。
     4. `吸右操作列`：「分配菜单权限」（`system:role:assign`，`code === 'admin'` 为「查看全量权限」只读态）、「编辑」（`system:role:update`，`admin` 禁用）、「删除」（`system:role:delete`，`admin` 禁用 + `Popconfirm`）。
5. **弹窗（Dialog `560px`）与抽屉（Sheet `720px`）交互规格**：
   - **①《新增 / 编辑角色弹窗》`Dialog (size="sm" / 560px)`**：`name`（必填 `1..50`）、`code`（新建必填 `2..50` 唯一标识，编辑态锁定只读）、`remark`（`<=200` 字）。
   - **②《角色菜单与按钮权限树抽屉》`Sheet (size="lg" / 720px)`**：组合 `GET /api/system/menus` 真实树与 `GET /api/system/roles/:id/menu-ids` 已勾选节点 ID，通过 `<PermissionTree />` 支持搜索、全选/反选、父子级联勾选并调 `PUT /roles/:id/permissions` 保存。
6. **较旧版 Vue 页的降噪与体验优化点**：用 `720px` 宽幅权限矩阵抽屉替代旧版局促的小弹窗树，三级按钮权限码一眼排开不折叠拥挤。

---

### Card 23：超管权限与审计 · 菜单与权限树 `**[READ-ONLY]**`（`/iam?tab=menus`，对应旧版 `/system/menu`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/menus.controller.ts`（权限：`system:menu:list`）
   - REST 接口：
     - `GET /api/system/menus?keyword=` **[READ-ONLY]**（**全控制器唯一接口，100% 纯只读！无任何 POST / PUT / PATCH / DELETE 写路由**）
   - 数据表：`menus`（由 `apps/server/seed-data/menus.json` 与迁移脚本权威维护）
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（`/iam` Tab 3） + 纯只读树形台账卡**
   ```text
   ├── 顶栏检索与树控卡：搜索框 keyword（菜单标题 / 路由 path / 权限码 permission）+ 类型筛选 (全部 | 目录 type=1 | 页面菜单 type=2 | 按钮权限 type=3) + 「全部展开」「全部折叠」按钮 + 只读治理说明徽标（权限字典由服务端种子权威纳管）
   └── 主体三级树形只读表：菜单层级名称 | 节点类型 (1/2/3) | 前端路由 path / 组件路径 component | RBAC 权限标识 permission (点击一键复制) | 排序 sort | 状态 status
   ```
3. **筛选卡控件清单**：`keyword`（对接 `GET /api/system/menus?keyword=` 或树节点父子保留过滤）+ 节点类型 `type` 快筛胶囊。
4. **主面板字段与动作清单**：
   - **反自嗨硬铁律**：**彻底物理删除**当前 `System-Dashboard/src/features/iam/menus.tsx` 中的「新增权限节点」按钮、`Dialog` 创建弹窗与 `mock-db` 中的 `upsertMenuNode` 方法！本视图不渲染任何新增、编辑、启停开关或删除操作列。
   - 权限码列：当 `permission` 非空（如 `system:credits:adjust`）时渲染等宽代码胶囊，点击可调用 `copyToClipboard` 复制权限码方便开发/运维核对。
5. **抽屉与弹窗交互规格**：**零弹窗、零抽屉**（纯只读权限字典检视台）。
6. **较旧版 Vue 页的降噪与体验优化点**：明确传达“代码即权限契约真相源”的只读属性，提供流畅的一键展开折叠与权限码复制检索。

---

### Card 24：超管权限与审计 · 操作日志 `**[READ-ONLY]**`（`/iam?tab=operation-logs`，对应旧版 `/system/operation_log`）

1. **后端证据锚点**：
   - Controller：`apps/server/src/system/logs.controller.ts`
   - REST 接口：
     - `GET /api/system/operation-logs?page=&pageSize=&keyword=&module=&operatorName=&startTime=&endTime=` **[READ-ONLY]**（`system:operation-log:list`：返回列表字段 `{ id, operatorId, operatorName, module, action, objectType, objectId, summary, createdAt }`）
     - `GET /api/system/operation-logs/:id` **[READ-ONLY]**（`system:operation-log:detail`：返回单条完整 `OperationLog` 实体，额外包含 `{ trackId, method, path, payload, ip, ua }`）
   - 数据表：`operation_logs`（只读审计表）
2. **页面宏观骨架**：**③ 页内丝滑多 Tab 工作台型（`/iam` Tab 4） + ② `DataTableFilterCard + DataTablePanel` 标准双卡台账型**。
3. **筛选卡（FilterCard）控件清单**：
   - 搜索框：`keyword`（匹配操作摘要 `summary`、模块 `module`、动作 `action`、操作人 `operatorName`）。
   - 操作人输入框 / 筛选：`operatorName`。
   - `DataTableFacetedFilter`（业务模块 `module`）：如 `终端客户管理`、`会员管理`、`产品管理`、`算力明细`、`大模型管理`、`全局对象存储`、`文章任务监控`、`发文统计`、`管理员管理`、`角色管理`、`站点API配置` 等真实写入模块名。
   - `DateRangePicker`：绑定真实查询参数 `startTime`、`endTime`。
4. **主面板（DataPanel）字段与动作清单**：
   - 表格列（**彻底清退上一版列表虚构的 `role`、`httpStatus`、`durationMs`、`result: 'blocked'` 4 个不存在列**）：
     1. `日志 ID / 操作时间`：`#id`（`font-mono`）、`createdAt`。
     2. `操作管理员`：`operatorName`（`#operatorId`）。
     3. `业务模块 / 动作`：`module` 徽标 + `action`。
     4. `作用对象`：`objectType` + `objectId`（`font-mono`）。
     5. `审计摘要`：`summary`。
     6. `吸右操作列`：「审计详情」按钮（受 `system:operation-log:detail` 权限控制）→ 请求 `GET /api/system/operation-logs/:id` 打开 `720px` 详情抽屉。
5. **抽屉（Sheet `720px`）交互规格**：
   - **《操作日志完整报文详情抽屉》`Sheet (size="lg" / 720px)`**：展示列表基础信息 + 详情接口独有的 `trackId`（一键复制）、`method` + `path`、来源 `ip`、浏览器 `ua`，以及使用 `<CodeViewer />` 格式化高亮渲染的请求载荷 `payload` JSON。
6. **较旧版 Vue 页的降噪与体验优化点**：消除列表页伪造字段，严格遵循后端“列表轻量化摘要 + 详情按需拉取大字段 `payload`”的两级查询架构，配合 `<CodeViewer />` 让审计回溯清晰易读。

---

## 第 4 章：同构数据契约与零重写回迁架构设计

为确保在 `System-Dashboard` 云端（GitHub Pages 纯静态环境）微调定稿后，迁回本地主仓 `D:\www\getfa` 对接 NestJS `:3002/api` 时 **所有页面与业务组件 JSX 100% 零重写**，阶段二编码强制实施 **「三层同构解耦架构」**：

### 4.1 目录结构规划

```text
src/
├── contracts/
│   └── admin-dto.ts              # [契约层] 1:1 镜像 apps/shared/src/contracts.ts 与 apps/server 各后台 Controller 的真实出入参 TS 接口、枚举与统一响应信封
├── services/
│   └── admin/
│       ├── client.ts             # [传输门面] 统一定义 ApiEnvelope<T> = { code, message, data, trackId } 与 BizError(status, errorCode, message, trackId)
│       ├── auth.service.ts       # 对应 AdminAuthController (/api/admin/auth/*)
│       ├── dashboard.service.ts  # 对应 AdminDashboardController (/api/system/dashboard/overview)
│       ├── operations.service.ts # 对应 OperationsStatsController & ModelStatsController
│       ├── users.service.ts      # 对应 SystemUsersController & MembershipController
│       ├── auth-kyc.service.ts   # 对应 AuthenticationAdminController (/api/system/authentications/*)
│       ├── tasks.service.ts      # 对应 SystemArticleTasksController (/api/system/article-tasks/*)
│       ├── products.service.ts   # 对应 SystemProductsController (/api/system/products/*)
│       ├── credits.service.ts    # 对应 CreditsAdminController (/api/system/credits/*)
│       ├── plugins.service.ts    # 对应 PluginsAdminController & HotTopicsAdminController
│       ├── ai-models.service.ts  # 对应 PlatformModelsController (/api/system/platform-models/*)
│       ├── storage.service.ts    # 对应 PlatformStorageController (/api/system/platform-storage*)
│       ├── templates.service.ts  # 对应 IndustryTemplatesController & ArticleTemplatesController
│       └── iam.service.ts        # 对应 SystemAdmins/Roles/Menus/Cms/LogsController
└── mocks/
    └── getfa-admin-store.ts      # [云端仿真内核] 仅被 src/services/admin/*.service.ts 内部调用！任何 src/features/**/*.tsx 严禁 import mocks/*
```

### 4.2 页面调用红线与 Service 接口同构签名示例

1. **硬隔离铁律**：`src/features/**` 与 `src/routes/**` 下的所有 UI 组件**严禁直接 `import` 任何 `src/mocks/*` 文件**，只能调用 `src/services/admin/*.service.ts` 暴露的异步函数（配合 `@tanstack/react-query` `useQuery` / `useMutation` 管理缓存与失效刷新）。
2. **统一错误与 `trackId` 契约**：所有写操作失败统一抛出同构 `AdminApiError { httpStatus: number; code: ApiErrorCode | string; message: string; trackId: string }`，UI 层统一交由 `appNotify.error(err.message, undefined, { trackId: err.trackId })` 渲染可复制追踪号的纯白错误通知卡。
3. **签名 1:1 对齐示例（以 `users.service.ts` 为例）**：
   ```ts
   // 云端预览期内部调 getfaAdminMockEngine；回迁本地时仅将函数体一行替换为 http.get/post/put/patch/delete('/system/users...')
   export const adminUsersService = {
     listUsers: (query: ListUsersQuery): Promise<PageResult<AdminUserListItem>> => ...,
     getUserDetail: (id: number): Promise<AdminUserDetail> => ...,
     createUser: (dto: CreateUserDto): Promise<AdminUserListItem> => ...,
     updateUser: (id: number, dto: UpdateUserDto): Promise<AdminUserListItem> => ...,
     deleteUser: (id: number): Promise<null> => ..., // 有算力流水时抛 400 + trackId
     impersonateUser: (id: number): Promise<{ ticket: string; expiresInSeconds: 30 }> => ...,
     assignPlan: (userId: number, dto: AssignMembershipDto): Promise<AdminMembershipDetail> => ...,
     patchEntitlement: (userId: number, dto: PatchMembershipFieldDto): Promise<AdminMembershipDetail> => ..., // 校验 updatedAt 乐观锁，不匹配抛 409 REVISION_CONFLICT
     updatePlatformLimits: (userId: number, dto: UpdatePlatformLimitsDto): Promise<Record<string, number>> => ...,
     listMembershipLogs: (userId: number, page?: number, pageSize?: number): Promise<PageResult<MembershipLogItem>> => ...,
   }
   ```

### 4.3 `getfa-admin-store.ts` 必须 1:1 模拟的 10 项真实后端事务与业务副作用

在云端静态预览阶段，内存状态机绝不能只是“改数组字段”，必须忠实执行 `apps/server` 的真实校验与级联副作用：

1. **有算力流水客户禁删红线**：调用 `deleteUser(id)` 时，先检索 `credit_ledger` 是否存在 `userId === id` 的流水记录；若存在，立即拒绝删除并抛出 `400 BadRequest ("该客户已产生算力账本流水，禁止物理删除，请改用停用账号")` + 随机 `trk_xxxxxxxx`。
2. **算力调账行锁非负校验与不可变流水追加**：调用 `creditsService.adjust({ userId, delta, remark, bizScene })` 时，校验 `delta !== 0`、`remark` 非空，若 `delta < 0` 且 `balance + delta < 0` 抛 `400 INSUFFICIENT_CREDITS`；成功时原子更新 `credit_accounts` 余额、追加一条完整 24 字段的不可变 `credit_ledger` 记录，并同步写入 `operation_logs`。
3. **切套餐 5 维差异自动落账**：调用 `assignPlan(userId, dto)` 时，自动对比变更前后的「套餐名、到期时间、网站上限、日发布配额、开放渠道」5 个维度，向 `membership_logs` 追加 `before / after` 快照记录。
4. **8 项个体权益三态实时重算与乐观锁**：`patchEntitlement` 严格校验传入的 `updatedAt` 与当前内存记录一致（不一致抛 `409 REVISION_CONFLICT`），支持将 4 项布尔权益与 `storageQuotaMb` 设为 `null`（自动回退继承当前绑定 `membership_plan` 的基线值）或显式覆盖值，并立即重算生效权益与写入 `membership_logs` + `operation_logs`。
5. **一次性 30 秒代登票据签发**：`impersonateUser(id)` 对禁用态客户抛 `400`，对正常客户生成 64 位随机 hex `ticket` 与 `expiresInSeconds: 30` 并记录 `operation_logs`。
6. **默认试用套餐 `free_trial` 与在用产品/套餐保护锁**：对 `isDefaultTrial === true` 的套餐执行停用（`enabled = 0`）或删除时直接抛 `400 / 409`；对 `planCount > 0` 的产品或 `clientCount > 0` 的套餐执行删除时抛 `409`。
7. **大模型通道价格防呆与核心调度池双向同步**：启用且勾选 `articleEnabled` 或 `agentEnabled` 的通道，若 `inputPrice <= 0 && outputPrice <= 0` 抛 `400`；切换通道开关或修改 `article_generation / ai_agent` 调度池成员时，双向实时同步主表开关与池成员列表。
8. **文章指令占位符白名单与 `{地址}` 保护校验**：保存标题/正文指令时运行与后端完全一致的 `validateAndExtractPlaceholders` 纯函数（校验花括号配对、合法占位符集合、标题必含 `{C}` 或 `{C1}`，合法放行 `{地址}`）；`source === 'user'` 模板拒绝一切修改与删除。
9. **管理员自身保护、超管保底与 `role | custom` 权限覆盖**：拦截对当前登录管理员自身的改/停/删，拦截对最后一位启用超管的停/删；`PUT /admins/:id/permissions` 切换为 `custom` 模式，`DELETE /admins/:id/permissions` 清空覆盖立即回退至绑定角色的 `roleMenuIds` 并集。
10. **纯只读接口物理封锁**：`menus.service.ts` 与 `operation-logs` 仅暴露 `list / detail` 查询方法，在类型层与状态机层彻底杜绝任何增删改入口。

### 4.4 本地回迁切换清单（云端定稿后迁回 `D:\www\getfa`）

当云端预览视觉与交互 100% 验收通过后，回迁本地主仓仅需 3 步，**业务页面 JSX 0 行改动**：
1. 将 `src/contracts/admin-dto.ts` 中与跨端共用的契约直接对齐/合并至 `@getfa/combo-engine`（`apps/shared`）；
2. 将 `src/services/admin/client.ts` 切换为指向 `:3002/api` 的真实 `fetch / axios` 实例（自动注入 `Admin` Bearer Token、解析 `{ code, message, data, trackId }` 信封、处理 `401` 跳转 `/sign-in`），并将 `12` 个 `*.service.ts` 方法体替换为真实 REST 路径调用；
3. 移除 `src/mocks/getfa-admin-store.ts`，执行 `vite build && tsc -b` 即可直接对接本地 `MySQL 5.7.26`（`InnoDB / utf8mb4_unicode_ci`，全仓严禁引入 MySQL 8 专有语法）真实数据运行。
