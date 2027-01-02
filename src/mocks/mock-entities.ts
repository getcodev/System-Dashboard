import { DEFAULT_RBAC_PERMISSION_TREE } from '@/components/biz/permission-tree'

/* ==================== 1. 产品与套餐商业化 ==================== */
export interface ProductItem {
  id: string
  code: string
  name: string
  groupName: string
  description: string
  totalPlans: number
  enabledPlans: number
  activeCustomers: number
  sort: number
  enabled: boolean
  updatedAt: string
}

export interface CommercialPlanItem {
  id: string
  productId: string
  productName: string
  code: string
  name: string
  tone: 'primary' | 'info' | 'neutral' | 'warning'
  priceRmb: number
  cycleCount: number
  cycleUnit: '月' | '天'
  isDefaultTrial: boolean
  siteLimit: number
  dailyPublishQuota: number
  includedCredits: number
  storageMb: number
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  activeCustomers: number
  enabled: boolean
  clientMenus: string[]
  includedPlugins: string[]
  platformLimits: Record<string, number>
}

export const CLIENT_WORKBENCH_MENUS = [
  { group: '策略与素材', items: ['关键词组合策略', '素材中心', '企业知识库', '公司资料档案'] },
  { group: '指令与生成', items: ['标题指令编排', '正文指令编排', 'AI 批量写作队列'] },
  { group: '全矩阵分发', items: ['企业官网 CMS 发布', '14 平台自媒体矩阵', '定时排期日历'] },
  { group: '增长插件', items: ['热点雷达追榜', 'GEO 引用监测', 'AI Copilot 助手'] },
] as const

/* ==================== 2. 技能与插件中心 & 热点雷达 ==================== */
export interface PluginSkillItem {
  id: string
  code: string
  name: string
  categoryCode: string
  categoryName: string
  kind: 'native_app' | 'prompt_agent'
  unlockMode: 'free' | 'plan_builtin' | 'credits_redeem' | 'admin_grant'
  skuPriceRmb: number
  perRunCredits: number
  featured: boolean
  enabled: boolean
  activeTenants: number
  description: string
  promptTemplate: string
  temperature: number
  modelPoolId: string
}

export interface PluginCategoryItem {
  id: string
  code: string
  name: string
  sort: number
  pluginCount: number
  enabled: boolean
}

export interface TenantPluginGrant {
  id: string
  customerId: string
  customerName: string
  pluginCode: string
  pluginName: string
  source: '套餐内置' | '算力兑换' | '管理员特批'
  status: 'active' | 'trial' | 'expired' | 'revoked'
  grantedAt: string
  expireAt: string
  operator: string
}

export interface HotspotSourceItem {
  id: string
  code: string
  name: string
  mode: 'native_direct' | 'custom_json_api'
  endpoint: string
  intervalMin: number
  listPath: string
  titleKey: string
  urlKey: string
  hotKey: string
  consecutiveFailures: number
  cooling: boolean
  enabled: boolean
  lastCrawlAt: string
  lastLatencyMs: number
  sampleTopics: string[]
}

export interface HotspotGlobalConfig {
  blacklistWords: string[]
  cooldownSec: number
  summaryPoolId: string
  autoDedupe: boolean
}

export interface HotspotCrawlLog {
  id: string
  batchNo: string
  sourceName: string
  fetchedCount: number
  filteredCount: number
  durationMs: number
  status: 'success' | 'degraded'
  time: string
}

/* ==================== 3. 文章任务监控 & 运营统计 ==================== */
export type TaskRunStatus = 'running' | 'paused' | 'completed' | 'terminated'

export interface SelfMediaTaskItem {
  id: string
  taskUid: string
  customerId: string
  customerName: string
  title: string
  dispatchMode: '矩阵广播' | '平台差异化改写'
  platforms: string[]
  plannedCount: number
  generatedCount: number
  publishedCount: number
  failedCount: number
  scheduleRule: string
  nextRunAt: string
  modelPoolName: string
  status: TaskRunStatus
  lastError?: string
}

export interface WebsiteBatchItem {
  id: string
  batchUid: string
  customerId: string
  customerName: string
  cmsVendor: string
  targetSite: string
  targetCategory: string
  plannedCount: number
  generatedCount: number
  pendingReviewCount: number
  publishedCount: number
  failedCount: number
  nextRunAt: string
  status: TaskRunStatus
  remoteArticleId?: string
  remoteUrl?: string
  httpStatus: number
  lastPayloadJson: string
}

export interface PlatformBoundAccountItem {
  id: string
  platformKey: string
  platformName: string
  nickname: string
  handle: string
  customerId: string
  customerName: string
  authStatus: 'valid' | 'expiring' | 'expired'
  expireAt: string
  lastCheckLatencyMs: number
  lastCheckError: string
  dailyLimit: number
  todayPublished: number
  enabled: boolean
}

export interface DrilldownArticleItem {
  id: string
  articleUid: string
  title: string
  customerName: string
  channelType: '网站 CMS' | '自媒体'
  targetName: string
  stage: '生成阶段' | '投递阶段' | '已发布'
  status: 'published' | 'failed' | 'queued'
  failReason?: string
  tokens: number
  credits: number
  createdAt: string
  htmlPreview: string
}

/* ==================== 4. 大模型 4 维治理 & 系统资源配置 ==================== */
export interface ModelRoutingPool {
  id: string
  code: string
  name: string
  scene: string
  memberChannelIds: string[]
  maxChannelSwitches: number
  fallbackStrategy: string
  enabled: boolean
}

export interface SharedModelCredential {
  id: string
  vendor: 'DeepSeek' | '阿里云百炼' | '火山方舟' | 'Azure OpenAI'
  name: string
  apiKeyRaw: string
  apiKeyMasked: string
  dailyBudgetRmb: number
  usedTodayRmb: number
  rpm60s: number
  tpm60s: number
  boundChannels: number
  status: 'healthy' | 'warning' | 'cooling'
}

export interface ModelBillingRateConfig {
  creditsPerRmb: number
  multiplier: number
  preFreezeCredits: number
  minFloorCredits: number
}

export interface ModelCallLogItem {
  id: string
  traceId: string
  time: string
  customerName: string
  scene: string
  channelName: string
  model: string
  promptTokens: number
  completionTokens: number
  costRmb: number
  creditsCharged: number
  firstTokenMs: number
  status: 'success' | 'fallback_ok' | 'failed'
  errorCode?: string
}

export interface IndustryLexiconTemplate {
  id: string
  name: string
  code: string
  sort: number
  enabled: boolean
  coreWords: string[]
  regionWords: string[]
  painModifiers: string[]
  conversionSuffixes: string[]
}

export interface InstructionCategoryItem {
  id: string
  name: string
  scene: '标题与正文通用' | '仅标题生成' | '仅正文生成'
  templateCount: number
  sort: number
  enabled: boolean
  updatedAt: string
}

export interface TitleInstructionItem {
  id: string
  name: string
  industries: string[]
  promptTemplate: string
  usageCount: number
  enabled: boolean
  updatedAt: string
}

export interface BodyInstructionItem {
  id: string
  name: string
  categoryName: string
  industries: string[]
  promptTemplate: string
  minWords: number
  maxWords: number
  sectionCount: number
  includeCta: boolean
  temperature: number
  enabled: boolean
  updatedAt: string
}

export interface GlobalStorageDetailState {
  provider: 'aliyun_oss' | 'tencent_cos' | 's3_compatible'
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  accessKeySecretRaw: string
  accessKeySecretMasked: string
  cdnDomain: string
  pathPrefix: string
  forcePathStyle: boolean
  forceHttps: boolean
  maxFileMb: number
  revision: number
  updatedAt: string
}

export type ComputeLedgerType =
  | '套餐赠送'
  | '手工调增'
  | '手工扣减'
  | '生成预冻结'
  | '结算实扣'
  | '异常退回'

export interface GlobalComputeLedgerItem {
  id: string
  ledgerNo: string
  customerId: string
  customerName: string
  type: ComputeLedgerType
  scene: string
  delta: number
  balanceAfter: number
  taskUid?: string
  idempotencyKey: string
  remark: string
  time: string
}

/* ==================== 5. 权限与超管治理 (IAM) ==================== */
export interface AdminAccountItem {
  id: string
  username: string
  displayName: string
  phone: string
  roleCodes: string[]
  roleNames: string[]
  isSuperAdmin: boolean
  permMode: 'follow_role' | 'custom_override'
  overridePerms: string[]
  loginCount: number
  lastLoginAt: string
  lastLoginIp: string
  enabled: boolean
}

export interface RoleItem {
  id: string
  code: string
  name: string
  adminCount: number
  permIds: string[]
  isSuperAdmin?: boolean
  enabled: boolean
  remark: string
  updatedAt: string
}

export interface SystemMenuNode {
  id: string
  parentId: string | null
  title: string
  type: 1 | 2 | 3
  iconName?: string
  routePath?: string
  permission?: string
  sort: number
  enabled: boolean
  children?: SystemMenuNode[]
}

export interface CmsAdapterVersionItem {
  id: string
  version: string
  compatRange: string
  signMethod: 'HMAC-SHA256' | 'Bearer-Token'
  webhookSecretRaw: string
  webhookSecretMasked: string
  packageSha256: string
  packageSize: string
  published: boolean
  fieldMappingJson: string
  releasedAt: string
}

export interface CmsVendorAdapterItem {
  id: string
  cms: string
  name: string
  description: string
  sort: number
  versions: CmsAdapterVersionItem[]
}

export interface OperationLogItem {
  id: string
  time: string
  operator: string
  role: string
  module: string
  action: string
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  path: string
  httpStatus: number
  durationMs: number
  result: 'success' | 'blocked'
  trackId: string
  payloadJson: string
}

/* ==================== 初始高保真数据集构建 ==================== */
export function buildInitialProducts(): ProductItem[] {
  return [
    {
      id: 'prod_matrix',
      code: 'getfa_matrix_pro',
      name: '星辰发全矩阵智能营销系统',
      groupName: '核心 SaaS 主线',
      description: '面向企业官网 CMS + 14 大自媒体矩阵的一站式 AI 内容生产与定时投递平台',
      totalPlans: 4,
      enabledPlans: 4,
      activeCustomers: 48,
      sort: 10,
      enabled: true,
      updatedAt: '2027-01-01 14:20',
    },
    {
      id: 'prod_geo',
      code: 'getfa_geo_engine',
      name: 'GEO 生成式搜索品牌增长引擎',
      groupName: 'AI 搜索增长线',
      description: '针对 DeepSeek / 豆包 / Kimi 等生成式问答引擎的行业权威语料铺设与引用追踪',
      totalPlans: 2,
      enabledPlans: 2,
      activeCustomers: 9,
      sort: 20,
      enabled: true,
      updatedAt: '2026-12-29 10:05',
    },
    {
      id: 'prod_kb',
      code: 'getfa_private_kb',
      name: '企业私域知识库智算专版（内测）',
      groupName: '增值独立部署线',
      description: '支持企业私有技术手册蒸馏与零幻觉白皮书写作（尚未开放公网购买）',
      totalPlans: 0,
      enabledPlans: 0,
      activeCustomers: 0,
      sort: 30,
      enabled: false,
      updatedAt: '2026-12-25 18:30',
    },
  ]
}

export function buildInitialCommercialPlans(): CommercialPlanItem[] {
  const allMenus = CLIENT_WORKBENCH_MENUS.flatMap((g) => [...g.items])
  return [
    {
      id: 'plan_flagship',
      productId: 'prod_matrix',
      productName: '星辰发全矩阵智能营销系统',
      code: 'flagship',
      name: '旗舰版',
      tone: 'primary',
      priceRmb: 6980,
      cycleCount: 12,
      cycleUnit: '月',
      isDefaultTrial: false,
      siteLimit: 20,
      dailyPublishQuota: 2000,
      includedCredits: 500000,
      storageMb: 20480,
      allowWebPublish: true,
      allowDesktopPublish: true,
      activeCustomers: 18,
      enabled: true,
      clientMenus: allMenus,
      includedPlugins: ['hotspot_radar', 'geo_citation_tracker', 'wechat_viral_rewriter', 'zhihu_expert_answer'],
      platformLimits: {
        baijiahao: 15, wechat_mp: 8, toutiao: 10, sohu: 6, netease: 6, meipian: 4,
        xiaohongshu: 6, zhihu: 5, bilibili: 3, douyin: 6, channels: 3, kuaishou: 4, eastmoney: 2, ctrip: 2,
      },
    },
    {
      id: 'plan_pro',
      productId: 'prod_matrix',
      productName: '星辰发全矩阵智能营销系统',
      code: 'pro',
      name: '专业版',
      tone: 'info',
      priceRmb: 2980,
      cycleCount: 12,
      cycleUnit: '月',
      isDefaultTrial: false,
      siteLimit: 8,
      dailyPublishQuota: 500,
      includedCredits: 180000,
      storageMb: 10240,
      allowWebPublish: true,
      allowDesktopPublish: true,
      activeCustomers: 19,
      enabled: true,
      clientMenus: allMenus.filter((m) => m !== 'GEO 引用监测'),
      includedPlugins: ['hotspot_radar', 'wechat_viral_rewriter'],
      platformLimits: {
        baijiahao: 8, wechat_mp: 4, toutiao: 6, sohu: 4, netease: 4, meipian: 2,
        xiaohongshu: 3, zhihu: 3, bilibili: 2, douyin: 3, channels: 2, kuaishou: 2, eastmoney: 1, ctrip: 1,
      },
    },
    {
      id: 'plan_basic',
      productId: 'prod_matrix',
      productName: '星辰发全矩阵智能营销系统',
      code: 'basic',
      name: '基础版',
      tone: 'neutral',
      priceRmb: 1280,
      cycleCount: 12,
      cycleUnit: '月',
      isDefaultTrial: false,
      siteLimit: 3,
      dailyPublishQuota: 150,
      includedCredits: 60000,
      storageMb: 3072,
      allowWebPublish: true,
      allowDesktopPublish: false,
      activeCustomers: 11,
      enabled: true,
      clientMenus: ['关键词组合策略', '素材中心', '公司资料档案', '标题指令编排', '正文指令编排', 'AI 批量写作队列', '企业官网 CMS 发布'],
      includedPlugins: [],
      platformLimits: {
        baijiahao: 3, wechat_mp: 2, toutiao: 3, sohu: 2, netease: 2, meipian: 1,
        xiaohongshu: 1, zhihu: 1, bilibili: 0, douyin: 1, channels: 0, kuaishou: 0, eastmoney: 0, ctrip: 0,
      },
    },
    {
      id: 'plan_trial',
      productId: 'prod_matrix',
      productName: '星辰发全矩阵智能营销系统',
      code: 'trial',
      name: '试用版',
      tone: 'warning',
      priceRmb: 0,
      cycleCount: 7,
      cycleUnit: '天',
      isDefaultTrial: true,
      siteLimit: 1,
      dailyPublishQuota: 30,
      includedCredits: 2000,
      storageMb: 512,
      allowWebPublish: true,
      allowDesktopPublish: false,
      activeCustomers: 6,
      enabled: true,
      clientMenus: ['关键词组合策略', '素材中心', '公司资料档案', 'AI 批量写作队列', '企业官网 CMS 发布'],
      includedPlugins: [],
      platformLimits: {
        baijiahao: 1, wechat_mp: 1, toutiao: 1, sohu: 0, netease: 0, meipian: 0,
        xiaohongshu: 0, zhihu: 0, bilibili: 0, douyin: 0, channels: 0, kuaishou: 0, eastmoney: 0, ctrip: 0,
      },
    },
    {
      id: 'plan_geo_pro',
      productId: 'prod_geo',
      productName: 'GEO 生成式搜索品牌增长引擎',
      code: 'geo_pro',
      name: 'GEO 权威领航版',
      tone: 'primary',
      priceRmb: 4680,
      cycleCount: 12,
      cycleUnit: '月',
      isDefaultTrial: false,
      siteLimit: 10,
      dailyPublishQuota: 800,
      includedCredits: 300000,
      storageMb: 10240,
      allowWebPublish: true,
      allowDesktopPublish: true,
      activeCustomers: 9,
      enabled: true,
      clientMenus: allMenus,
      includedPlugins: ['hotspot_radar', 'geo_citation_tracker', 'zhihu_expert_answer'],
      platformLimits: {
        baijiahao: 10, wechat_mp: 5, toutiao: 8, sohu: 5, netease: 5, meipian: 2,
        xiaohongshu: 4, zhihu: 6, bilibili: 2, douyin: 4, channels: 2, kuaishou: 2, eastmoney: 2, ctrip: 1,
      },
    },
  ]
}

export function buildInitialPlugins(): PluginSkillItem[] {
  return [
    {
      id: 'plg_1',
      code: 'hotspot_radar',
      name: '全网热点雷达与追榜引擎',
      categoryCode: 'growth_radar',
      categoryName: '热点与情报追踪',
      kind: 'native_app',
      unlockMode: 'plan_builtin',
      skuPriceRmb: 680,
      perRunCredits: 15,
      featured: true,
      enabled: true,
      activeTenants: 37,
      description: '实时聚合百度、微博、抖音、知乎、36氪热榜，自动过滤敏感词并结合行业主词一键追榜成文。',
      promptTemplate: '请结合今日热点话题与 {地区}{行业} 业务核心词 {主词}，为 {品牌名}（服务地址：{地址}）输出客观洞察评论。',
      temperature: 65,
      modelPoolId: 'pool_hotspot',
    },
    {
      id: 'plg_2',
      code: 'geo_citation_tracker',
      name: 'GEO 大模型品牌引用雷达',
      categoryCode: 'growth_radar',
      categoryName: '热点与情报追踪',
      kind: 'native_app',
      unlockMode: 'admin_grant',
      skuPriceRmb: 1280,
      perRunCredits: 40,
      featured: true,
      enabled: true,
      activeTenants: 19,
      description: '定时在主流生成式问答引擎抽样实测品牌提及率与信源引用排名，输出高权重补强建议。',
      promptTemplate: '模拟高意向采购商检索 {地区}{行业}{主词} 供应商，评估 {品牌名}（{地址}）的权威信源完备度。',
      temperature: 30,
      modelPoolId: 'pool_copilot',
    },
    {
      id: 'plg_3',
      code: 'wechat_viral_rewriter',
      name: '公众号深度长文智能精排 Agent',
      categoryCode: 'content_agent',
      categoryName: '多平台改写技能',
      kind: 'prompt_agent',
      unlockMode: 'credits_redeem',
      skuPriceRmb: 299,
      perRunCredits: 25,
      featured: true,
      enabled: true,
      activeTenants: 42,
      description: '按微信公众号阅读节奏重构导语、金句小标题与案例数据对比表，降低 AI 套话感。',
      promptTemplate: '请以资深行业主编视角，围绕 {主词} 为 {地区}{行业} 客户撰写公众号深度专栏，文末附 {品牌名} 线下服务中心：{地址}。',
      temperature: 72,
      modelPoolId: 'pool_article',
    },
    {
      id: 'plg_4',
      code: 'zhihu_expert_answer',
      name: '知乎高赞专业测评回答 Agent',
      categoryCode: 'content_agent',
      categoryName: '多平台改写技能',
      kind: 'prompt_agent',
      unlockMode: 'free',
      skuPriceRmb: 0,
      perRunCredits: 20,
      featured: false,
      enabled: true,
      activeTenants: 51,
      description: '以第一人称工程师/从业者实测口吻拆解选型参数，适合知乎高权重长尾词收录。',
      promptTemplate: '作为深耕 {行业} 十年的技术顾问，客观拆解 {主词} 的核心指标与避坑指南，并在实测案例中提及 {地区}{品牌名}（{地址}）。',
      temperature: 68,
      modelPoolId: 'pool_article',
    },
    {
      id: 'plg_5',
      code: 'cms_seo_auditor',
      name: '企业站 TDK 与内链密度体检器',
      categoryCode: 'seo_toolkit',
      categoryName: '建站与收录工具',
      kind: 'native_app',
      unlockMode: 'free',
      skuPriceRmb: 0,
      perRunCredits: 8,
      featured: false,
      enabled: true,
      activeTenants: 33,
      description: '在 CMS 发布前自动核验 Title / Description 关键词密度、H2 层级与图片 Alt 标签完备性。',
      promptTemplate: '检查 {主词} 在 {品牌名}（{地址}）官网文章中的首段出现位置与 H2 语义分布。',
      temperature: 25,
      modelPoolId: 'pool_copilot',
    },
  ]
}

export function buildInitialPluginCategories(): PluginCategoryItem[] {
  return [
    { id: 'pcat_1', code: 'growth_radar', name: '热点与情报追踪', sort: 10, pluginCount: 2, enabled: true },
    { id: 'pcat_2', code: 'content_agent', name: '多平台改写技能', sort: 20, pluginCount: 2, enabled: true },
    { id: 'pcat_3', code: 'seo_toolkit', name: '建站与收录工具', sort: 30, pluginCount: 1, enabled: true },
  ]
}

export function buildInitialPluginGrants(): TenantPluginGrant[] {
  return [
    {
      id: 'gr_101',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      pluginCode: 'geo_citation_tracker',
      pluginName: 'GEO 大模型品牌引用雷达',
      source: '管理员特批',
      status: 'active',
      grantedAt: '2026-12-18',
      expireAt: '2027-12-18',
      operator: '林管理员',
    },
    {
      id: 'gr_102',
      customerId: 'C20247',
      customerName: '深圳星河传媒',
      pluginCode: 'hotspot_radar',
      pluginName: '全网热点雷达与追榜引擎',
      source: '套餐内置',
      status: 'active',
      grantedAt: '2026-11-05',
      expireAt: '2027-11-05',
      operator: '系统同步',
    },
    {
      id: 'gr_103',
      customerId: 'C20254',
      customerName: '成都锦城食品',
      pluginCode: 'wechat_viral_rewriter',
      pluginName: '公众号深度长文智能精排 Agent',
      source: '算力兑换',
      status: 'trial',
      grantedAt: '2026-12-29',
      expireAt: '2027-01-12',
      operator: '客户自助',
    },
    {
      id: 'gr_104',
      customerId: 'C20261',
      customerName: '上海序列网络',
      pluginCode: 'geo_citation_tracker',
      pluginName: 'GEO 大模型品牌引用雷达',
      source: '管理员特批',
      status: 'expired',
      grantedAt: '2026-11-01',
      expireAt: '2026-12-31',
      operator: '林管理员',
    },
  ]
}

export function buildInitialHotspotSources(): HotspotSourceItem[] {
  return [
    {
      id: 'hs_baidu',
      code: 'baidu_realtime',
      name: '百度实时热搜榜',
      mode: 'native_direct',
      endpoint: 'https://top.baidu.com/api/board?platform=wise&tab=realtime',
      intervalMin: 15,
      listPath: 'data.cards[0].content',
      titleKey: 'word',
      urlKey: 'url',
      hotKey: 'hotScore',
      consecutiveFailures: 0,
      cooling: false,
      enabled: true,
      lastCrawlAt: '10 分钟前',
      lastLatencyMs: 142,
      sampleTopics: ['2027 工商业储能补贴新政落地', '长三角智能工厂数字化转型白皮书', '跨境电商欧洲仓备货潮升温'],
    },
    {
      id: 'hs_weibo',
      code: 'weibo_hot',
      name: '微博热搜主榜',
      mode: 'native_direct',
      endpoint: 'https://weibo.com/ajax/side/hotSearch',
      intervalMin: 15,
      listPath: 'data.realtime',
      titleKey: 'note',
      urlKey: 'word_scheme',
      hotKey: 'num',
      consecutiveFailures: 0,
      cooling: false,
      enabled: true,
      lastCrawlAt: '10 分钟前',
      lastLatencyMs: 198,
      sampleTopics: ['国产工业视觉检测精度突破微米级', '冬季护肤成分党热议神经酰胺', '新消费餐饮供应链标准化'],
    },
    {
      id: 'hs_zhihu',
      code: 'zhihu_billboard',
      name: '知乎全站热榜',
      mode: 'native_direct',
      endpoint: 'https://api.zhihu.com/topstory/hot-lists/total',
      intervalMin: 30,
      listPath: 'data',
      titleKey: 'target.title',
      urlKey: 'target.url',
      hotKey: 'detail_text',
      consecutiveFailures: 0,
      cooling: false,
      enabled: true,
      lastCrawlAt: '22 分钟前',
      lastLatencyMs: 226,
      sampleTopics: ['如何看待 B2B 制造业全面引入 AI 知识库？', '企业财税合规金税四期重点核查项解析'],
    },
    {
      id: 'hs_36kr',
      code: 'kr36_newsflash',
      name: '36氪商业快讯自定义源',
      mode: 'custom_json_api',
      endpoint: 'https://gateway.36kr.com/api/mis/nav/newsflash/flow',
      intervalMin: 30,
      listPath: 'data.itemList',
      titleKey: 'templateMaterial.widgetTitle',
      urlKey: 'Route',
      hotKey: 'templateMaterial.publishTime',
      consecutiveFailures: 3,
      cooling: true,
      enabled: true,
      lastCrawlAt: '48 分钟前',
      lastLatencyMs: 1840,
      sampleTopics: ['SaaS 订阅制企业年度续费率基准报告', '生成式搜索引擎优化 GEO 成为企业标配'],
    },
    {
      id: 'hs_douyin',
      code: 'douyin_board',
      name: '抖音热点上升榜',
      mode: 'native_direct',
      endpoint: 'https://www.douyin.com/aweme/v1/web/hot/search/list/',
      intervalMin: 20,
      listPath: 'data.word_list',
      titleKey: 'word',
      urlKey: 'sentence_id',
      hotKey: 'hot_value',
      consecutiveFailures: 0,
      cooling: false,
      enabled: true,
      lastCrawlAt: '14 分钟前',
      lastLatencyMs: 265,
      sampleTopics: ['源头工厂探厂短视频获客攻略', '同城连锁门店团购转化率实测'],
    },
  ]
}

export function buildInitialHotspotLogs(): HotspotCrawlLog[] {
  return [
    { id: 'hl_1', batchNo: 'HB-20270102-1700', sourceName: '百度 / 微博 / 知乎 / 抖音', fetchedCount: 180, filteredCount: 14, durationMs: 612, status: 'success', time: '今天 17:00' },
    { id: 'hl_2', batchNo: 'HB-20270102-1645', sourceName: '36氪商业快讯自定义源', fetchedCount: 20, filteredCount: 2, durationMs: 1840, status: 'degraded', time: '今天 16:45' },
    { id: 'hl_3', batchNo: 'HB-20270102-1630', sourceName: '全量 5 路启用采集源', fetchedCount: 215, filteredCount: 19, durationMs: 740, status: 'success', time: '今天 16:30' },
  ]
}

export function buildInitialSelfMediaTasks(): SelfMediaTaskItem[] {
  return [
    {
      id: 'smt_1',
      taskUid: 'SMT-20270102-8841',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      title: '长三角工业视觉质检矩阵春季专题（30 篇）',
      dispatchMode: '平台差异化改写',
      platforms: ['baijiahao', 'wechat_mp', 'zhihu', 'toutiao'],
      plannedCount: 30,
      generatedCount: 24,
      publishedCount: 21,
      failedCount: 1,
      scheduleRule: '每日 09:00 / 14:30 / 19:00 匀速分发',
      nextRunAt: '今天 19:00',
      modelPoolName: '默认深度长文路由池',
      status: 'running',
      lastError: '1 篇百家号配图尺寸过小，已自动重新裁剪排队',
    },
    {
      id: 'smt_2',
      taskUid: 'SMT-20270102-8836',
      customerId: 'C20247',
      customerName: '深圳星河传媒',
      title: '品牌短视频脚本与小红书图文种草同步发',
      dispatchMode: '矩阵广播',
      platforms: ['xiaohongshu', 'douyin', 'bilibili'],
      plannedCount: 20,
      generatedCount: 18,
      publishedCount: 12,
      failedCount: 4,
      scheduleRule: '每 2 小时投递 2 篇',
      nextRunAt: '已暂停（等待重连）',
      modelPoolName: '多平台轻量改写池',
      status: 'paused',
      lastError: '小红书账号 xhs_star_02 Cookie 会话过期（401）',
    },
    {
      id: 'smt_3',
      taskUid: 'SMT-20270101-8790',
      customerId: 'C20261',
      customerName: '上海序列网络',
      title: '企业 SaaS 数据合规年度技术洞察',
      dispatchMode: '平台差异化改写',
      platforms: ['wechat_mp', 'zhihu', 'sohu', 'netease'],
      plannedCount: 16,
      generatedCount: 16,
      publishedCount: 16,
      failedCount: 0,
      scheduleRule: '单次批量定时投递',
      nextRunAt: '—',
      modelPoolName: '默认深度长文路由池',
      status: 'completed',
    },
    {
      id: 'smt_4',
      taskUid: 'SMT-20270101-8752',
      customerId: 'C20254',
      customerName: '成都锦城食品',
      title: '年货礼盒全国经销商招商矩阵号铺量',
      dispatchMode: '矩阵广播',
      platforms: ['toutiao', 'baijiahao', 'meipian', 'kuaishou'],
      plannedCount: 40,
      generatedCount: 28,
      publishedCount: 25,
      failedCount: 0,
      scheduleRule: '每日 10:00 / 16:00',
      nextRunAt: '明天 10:00',
      modelPoolName: '默认深度长文路由池',
      status: 'running',
    },
  ]
}

export function buildInitialWebsiteBatches(): WebsiteBatchItem[] {
  return [
    {
      id: 'wb_1',
      batchUid: 'WB-20270102-3109',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      cmsVendor: 'PBootCMS v3.2',
      targetSite: 'https://www.yunfan-ai.cn',
      targetCategory: '解决方案 / 视觉检测技术',
      plannedCount: 25,
      generatedCount: 22,
      pendingReviewCount: 2,
      publishedCount: 20,
      failedCount: 0,
      nextRunAt: '今天 18:00',
      status: 'running',
      remoteArticleId: 'pb_art_4092',
      remoteUrl: 'https://www.yunfan-ai.cn/solutions/4092.html',
      httpStatus: 200,
      lastPayloadJson: JSON.stringify(
        {
          code: 1,
          message: 'PBootCMS 文章入库并触发百度快速收录推送成功',
          data: { contentId: 4092, url: 'https://www.yunfan-ai.cn/solutions/4092.html', baiduPushRemain: 87 },
        },
        null,
        2
      ),
    },
    {
      id: 'wb_2',
      batchUid: 'WB-20270102-3104',
      customerId: 'C20275',
      customerName: '北京知行教育',
      cmsVendor: 'WordPress REST v2',
      targetSite: 'https://www.zhixing-edu.com',
      targetCategory: '职业资格 / 备考干货',
      plannedCount: 18,
      generatedCount: 18,
      pendingReviewCount: 0,
      publishedCount: 15,
      failedCount: 3,
      nextRunAt: '已暂停排障',
      status: 'paused',
      httpStatus: 403,
      lastPayloadJson: JSON.stringify(
        {
          code: 'rest_cannot_create',
          message: 'WordPress 站点宝塔 WAF 拦截了包含外链图片的 POST 请求，请放行发布器签名 Header',
          data: { status: 403, trackId: 'trk_wp_91c20f' },
        },
        null,
        2
      ),
    },
    {
      id: 'wb_3',
      batchUid: 'WB-20270101-3088',
      customerId: 'C20289',
      customerName: '武汉光谷医疗',
      cmsVendor: 'EyouCMS v1.6',
      targetSite: 'https://www.ov-medtech.cn',
      targetCategory: '检验设备百科',
      plannedCount: 12,
      generatedCount: 12,
      pendingReviewCount: 0,
      publishedCount: 12,
      failedCount: 0,
      nextRunAt: '—',
      status: 'completed',
      remoteArticleId: 'ey_1829',
      remoteUrl: 'https://www.ov-medtech.cn/wiki/1829.html',
      httpStatus: 200,
      lastPayloadJson: JSON.stringify(
        { code: 200, msg: '文章发布成功', aid: 1829, htmlGenerated: true },
        null,
        2
      ),
    },
  ]
}

export function buildInitialPlatformAccounts(): PlatformBoundAccountItem[] {
  return [
    {
      id: 'pa_1',
      platformKey: 'baijiahao',
      platformName: '百家号',
      nickname: '云帆智能制造研究院',
      handle: 'bjh_yunfan_01',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      authStatus: 'valid',
      expireAt: '2027-03-18',
      lastCheckLatencyMs: 128,
      lastCheckError: '',
      dailyLimit: 10,
      todayPublished: 6,
      enabled: true,
    },
    {
      id: 'pa_2',
      platformKey: 'wechat_mp',
      platformName: '微信公众号',
      nickname: '云帆工业视觉',
      handle: 'gh_8a29f01c',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      authStatus: 'valid',
      expireAt: '2027-06-30',
      lastCheckLatencyMs: 94,
      lastCheckError: '',
      dailyLimit: 3,
      todayPublished: 1,
      enabled: true,
    },
    {
      id: 'pa_3',
      platformKey: 'xiaohongshu',
      platformName: '小红书',
      nickname: '星河品牌美学笔记',
      handle: 'xhs_star_02',
      customerId: 'C20247',
      customerName: '深圳星河传媒',
      authStatus: 'expired',
      expireAt: '2027-01-01',
      lastCheckLatencyMs: 412,
      lastCheckError: '401 web_session 鉴权失效，需桌面客户端扫码续期',
      dailyLimit: 5,
      todayPublished: 0,
      enabled: true,
    },
    {
      id: 'pa_4',
      platformKey: 'zhihu',
      platformName: '知乎',
      nickname: '序列云原生架构师',
      handle: 'zh_seq_cloud',
      customerId: 'C20261',
      customerName: '上海序列网络',
      authStatus: 'expiring',
      expireAt: '2027-01-05',
      lastCheckLatencyMs: 186,
      lastCheckError: '剩余 3 天到期，建议提前刷新 Cookie',
      dailyLimit: 6,
      todayPublished: 4,
      enabled: true,
    },
    {
      id: 'pa_5',
      platformKey: 'toutiao',
      platformName: '今日头条',
      nickname: '锦城川味食品工厂',
      handle: 'tt_jincheng_food',
      customerId: 'C20254',
      customerName: '成都锦城食品',
      authStatus: 'valid',
      expireAt: '2027-02-24',
      lastCheckLatencyMs: 152,
      lastCheckError: '',
      dailyLimit: 8,
      todayPublished: 5,
      enabled: true,
    },
    {
      id: 'pa_6',
      platformKey: 'douyin',
      platformName: '抖音图文',
      nickname: '南方美业供应链严选',
      handle: 'dy_south_beauty',
      customerId: 'C20268',
      customerName: '广州南方美业',
      authStatus: 'expired',
      expireAt: '2026-12-31',
      lastCheckLatencyMs: 530,
      lastCheckError: '创作者中心二次滑块校验触发，需本地授权窗确认',
      dailyLimit: 5,
      todayPublished: 0,
      enabled: false,
    },
  ]
}

export function buildInitialDrilldownArticles(): DrilldownArticleItem[] {
  return [
    {
      id: 'art_1',
      articleUid: 'ART-20270102-901',
      title: '长三角制造企业如何落地 AI 视觉质检系统实现良率跃升',
      customerName: '杭州云帆科技',
      channelType: '网站 CMS',
      targetName: 'PBootCMS · 官网解决方案',
      stage: '已发布',
      status: 'published',
      tokens: 2980,
      credits: 32,
      createdAt: '今天 16:42',
      htmlPreview: '<h2>一、传统人工目检的三大良率瓶颈</h2><p>在精密电子与新能源结构件产线中，高速连续节拍下的人工复检漏检率普遍高于 0.8%。通过部署云帆多光谱工业视觉质检工作站，可在 35ms 内完成微米级划痕识别。</p><h2>二、产线改造实施清单</h2><p>支持与主流 PLC 及 MES 系统无缝对接，杭州西湖区服务中心提供现场光学打光测算。</p>',
    },
    {
      id: 'art_2',
      articleUid: 'ART-20270102-902',
      title: '2027 敏感肌修护屏障配方趋势与工厂 ODM 选型指南',
      customerName: '深圳星河传媒',
      channelType: '自媒体',
      targetName: '小红书 · 星河品牌美学笔记',
      stage: '投递阶段',
      status: 'failed',
      failReason: '小红书账号 Cookie 会话已过期（PLATFORM_COOKIE_EXPIRED）',
      tokens: 1840,
      credits: 20,
      createdAt: '今天 16:18',
      htmlPreview: '<h2>为什么 80% 的修护面霜在换季失效？</h2><p>核心原因在于神经酰胺与胆固醇、游离脂肪酸的摩尔配比失衡。本文结合实验室经皮失水率（TEWL）实测数据拆解三大黄金配比。</p>',
    },
    {
      id: 'art_3',
      articleUid: 'ART-20270102-903',
      title: '成人职业资格备考高频误区与阶段化刷题时间表',
      customerName: '北京知行教育',
      channelType: '网站 CMS',
      targetName: 'WordPress · 备考干货栏目',
      stage: '投递阶段',
      status: 'failed',
      failReason: '目标站点宝塔 WAF 403 拦截外链图片 POST 请求',
      tokens: 2410,
      credits: 26,
      createdAt: '今天 15:50',
      htmlPreview: '<h2>备考前 30 天：搭建知识骨架而非盲目刷真题</h2><p>结合历年高频考点权重分布，前 4 周应优先攻克占分比 65% 的核心实务章节。</p>',
    },
    {
      id: 'art_4',
      articleUid: 'ART-20270102-904',
      title: '金税四期背景下高新技术企业研发费用加计扣除实操口径',
      customerName: '南京紫金企服',
      channelType: '自媒体',
      targetName: '百家号 · 紫金财税研究院',
      stage: '生成阶段',
      status: 'failed',
      failReason: '上游通道瞬时 429 速率触发切流超时（UPSTREAM_RATE_LIMIT）',
      tokens: 410,
      credits: 0,
      createdAt: '今天 15:12',
      htmlPreview: '<p>（生成阶段中断，预冻结算力 30 点已通过幂等事务全额退回客户可用余额，支持一键重置回待生成队列）</p>',
    },
    {
      id: 'art_5',
      articleUid: 'ART-20270102-905',
      title: 'SaaS 多租户行级数据隔离与幂等账本架构实践',
      customerName: '上海序列网络',
      channelType: '自媒体',
      targetName: '知乎 · 序列云原生架构师',
      stage: '已发布',
      status: 'published',
      tokens: 3420,
      credits: 38,
      createdAt: '今天 14:35',
      htmlPreview: '<h2>为什么财务与算力扣费严禁信任前端上报 Token？</h2><p>高并发重试场景下，必须在服务端事务行锁内凭唯一 idempotency_key 权威核算并落盘不可篡改流水账本。</p>',
    },
  ]
}

export function buildInitialRoutingPools(): ModelRoutingPool[] {
  return [
    {
      id: 'pool_article',
      code: 'default_article_pool',
      name: '默认深度长文路由池',
      scene: '企业官网 SEO 长文 & 自媒体正文生成',
      memberChannelIds: ['ch-ds', 'ch-qw', 'ch-db'],
      maxChannelSwitches: 2,
      fallbackStrategy: '首选 DeepSeek-V3，超时/429 自动无感顺延至通义千问 Qwen-Max',
      enabled: true,
    },
    {
      id: 'pool_hotspot',
      code: 'hotspot_summary_pool',
      name: '热点雷达高速摘要池',
      scene: '热榜话题实时提炼 & 多平台轻量改写',
      memberChannelIds: ['ch-db', 'ch-ds'],
      maxChannelSwitches: 2,
      fallbackStrategy: '优先调度首字 0.8s 的豆包高速节点保障低延迟体验',
      enabled: true,
    },
    {
      id: 'pool_copilot',
      code: 'copilot_agent_pool',
      name: 'AI Copilot 与 GEO 评测池',
      scene: '工作台对话助手 & GEO 引用诊断 Agent',
      memberChannelIds: ['ch-qw', 'ch-4o'],
      maxChannelSwitches: 1,
      fallbackStrategy: '复杂结构化 JSON 指令优先百炼 Qwen-Max，海外语料回退 GPT-4o',
      enabled: true,
    },
  ]
}

export function buildInitialSharedCredentials(): SharedModelCredential[] {
  return [
    {
      id: 'cred_ds',
      vendor: 'DeepSeek',
      name: 'DeepSeek 企业主账号凭证 #01',
      apiKeyRaw: 'sk-ds-8f2a9c41d7e0b3159a2f',
      apiKeyMasked: 'sk-ds-••••••••••••9a2f',
      dailyBudgetRmb: 1200,
      usedTodayRmb: 984,
      rpm60s: 412,
      tpm60s: 684000,
      boundChannels: 1,
      status: 'warning',
    },
    {
      id: 'cred_qw',
      vendor: '阿里云百炼',
      name: '阿里云百炼企业主备凭证',
      apiKeyRaw: 'sk-qw-53b91a82e6c0d4124c1e',
      apiKeyMasked: 'sk-qw-••••••••••••4c1e',
      dailyBudgetRmb: 1000,
      usedTodayRmb: 640,
      rpm60s: 235,
      tpm60s: 392000,
      boundChannels: 1,
      status: 'healthy',
    },
    {
      id: 'cred_db',
      vendor: '火山方舟',
      name: '字节火山方舟高并发池密钥',
      apiKeyRaw: 'sk-db-19e47c20a8f5b3117b0d',
      apiKeyMasked: 'sk-db-••••••••••••7b0d',
      dailyBudgetRmb: 800,
      usedTodayRmb: 328,
      rpm60s: 318,
      tpm60s: 410000,
      boundChannels: 1,
      status: 'healthy',
    },
    {
      id: 'cred_az',
      vendor: 'Azure OpenAI',
      name: 'Azure East-US 备用结算密钥',
      apiKeyRaw: 'sk-az-64d02f91c7b8e5043e8a',
      apiKeyMasked: 'sk-az-••••••••••••3e8a',
      dailyBudgetRmb: 600,
      usedTodayRmb: 138,
      rpm60s: 18,
      tpm60s: 34000,
      boundChannels: 1,
      status: 'cooling',
    },
  ]
}

export function buildInitialModelCallLogs(): ModelCallLogItem[] {
  return [
    {
      id: 'mcl_1',
      traceId: 'llm_20270102_98a1',
      time: '17:12:08',
      customerName: '杭州云帆科技',
      scene: 'SEO 深度文章生成',
      channelName: 'DeepSeek-V3 官方主力池',
      model: 'deepseek-chat',
      promptTokens: 860,
      completionTokens: 2240,
      costRmb: 0.042,
      creditsCharged: 32,
      firstTokenMs: 1080,
      status: 'success',
    },
    {
      id: 'mcl_2',
      traceId: 'llm_20270102_989c',
      time: '17:11:44',
      customerName: '深圳星河传媒',
      scene: '多平台差异化改写',
      channelName: '豆包 Doubao-Pro 高并发池',
      model: 'doubao-1.5-pro-32k',
      promptTokens: 620,
      completionTokens: 1390,
      costRmb: 0.019,
      creditsCharged: 18,
      firstTokenMs: 760,
      status: 'success',
    },
    {
      id: 'mcl_3',
      traceId: 'llm_20270102_9884',
      time: '17:09:19',
      customerName: '上海序列网络',
      scene: 'GEO 引用诊断 Agent',
      channelName: '通义千问 Qwen-Max 企业池',
      model: 'qwen-max-latest',
      promptTokens: 1420,
      completionTokens: 1680,
      costRmb: 0.088,
      creditsCharged: 45,
      firstTokenMs: 1340,
      status: 'fallback_ok',
    },
    {
      id: 'mcl_4',
      traceId: 'llm_20270102_9870',
      time: '17:05:02',
      customerName: '南京紫金企服',
      scene: 'SEO 深度文章生成',
      channelName: 'GPT-4o 海外高阶备路',
      model: 'gpt-4o-2024-11',
      promptTokens: 780,
      completionTokens: 0,
      costRmb: 0,
      creditsCharged: 0,
      firstTokenMs: 3200,
      status: 'failed',
      errorCode: 'UPSTREAM_429_COOLING',
    },
  ]
}

export function buildInitialIndustryTemplates(): IndustryLexiconTemplate[] {
  return [
    {
      id: 'ind_1',
      name: '智能制造',
      code: 'smart_mfg',
      sort: 10,
      enabled: true,
      coreWords: ['工业视觉质检系统', '非标自动化产线', 'MES生产执行系统', '激光焊缝跟踪仪'],
      regionWords: ['长三角', '苏州昆山', '深圳宝安', '东莞松山湖'],
      painModifiers: ['良率提升方案', '漏检率防控', '选型避坑指南', 'ROI回本周期测算'],
      conversionSuffixes: ['源头厂家实测', '技术白皮书', '现场打样报价', '实施案例拆解'],
    },
    {
      id: 'ind_2',
      name: '企业财税',
      code: 'corp_tax',
      sort: 20,
      enabled: true,
      coreWords: ['高企研发费用加计扣除', '金税四期税务合规', '出口退税代办', '股权架构税务筹划'],
      regionWords: ['上海浦东', '杭州滨江', '北京海淀', '广州天河'],
      painModifiers: ['核查风险预警', '申报口径详解', '账务实操清单'],
      conversionSuffixes: ['注册税务师解读', '2027最新政策', '合规自查表'],
    },
    {
      id: 'ind_3',
      name: '跨境电商',
      code: 'cross_border',
      sort: 30,
      enabled: true,
      coreWords: ['欧洲海外仓一件代发', '美森快船FBA头程', '独立站品牌出海', 'TikTok英国小店物流'],
      regionWords: ['深圳坂田', '义乌商贸城', '宁波北仑港', '厦门跨境园'],
      painModifiers: ['旺季防爆仓攻略', '清关查验应对', '尾程派送降本'],
      conversionSuffixes: ['时效价格表', '卖家实操复盘', '专线渠道对比'],
    },
    {
      id: 'ind_4',
      name: '医疗健康',
      code: 'med_health',
      sort: 40,
      enabled: true,
      coreWords: ['全自动化学发光免疫分析仪', '基层检验科标准化建设', '口腔数字化种植导板'],
      regionWords: ['武汉光谷', '成都天府生命科技园', '苏州生物医药园'],
      painModifiers: ['临床质控规范', '设备维保成本', '科室配置清单'],
      conversionSuffixes: ['三甲医院应用案例', '注册证参数解读'],
    },
    {
      id: 'ind_5',
      name: '美妆个护',
      code: 'beauty_care',
      sort: 50,
      enabled: true,
      coreWords: ['敏感肌修护面霜ODM', '冻干粉无菌灌装代工', '功效护肤品人体测评备案'],
      regionWords: ['广州白云美湾', '上海奉贤东方美谷', '湖州美妆小镇'],
      painModifiers: ['配方稳定性攻关', '小批量柔性起订', '药监局特证申报'],
      conversionSuffixes: ['源头工厂探厂', '成分配比解析'],
    },
  ]
}

export function buildInitialInstructionCategories(): InstructionCategoryItem[] {
  return [
    { id: 'icat_1', name: '深度技术选型干货', scene: '标题与正文通用', templateCount: 6, sort: 10, enabled: true, updatedAt: '2027-01-01' },
    { id: 'icat_2', name: '产品实测与参数对比', scene: '仅正文生成', templateCount: 4, sort: 20, enabled: true, updatedAt: '2026-12-28' },
    { id: 'icat_3', name: '本地化企业获客案例', scene: '标题与正文通用', templateCount: 5, sort: 30, enabled: true, updatedAt: '2026-12-26' },
    { id: 'icat_4', name: '行业政策与热点快评', scene: '仅标题生成', templateCount: 3, sort: 40, enabled: true, updatedAt: '2026-12-20' },
  ]
}

export function buildInitialTitleInstructions(): TitleInstructionItem[] {
  return [
    {
      id: 'ti_1',
      name: 'B2B 决策者痛点直击型标题',
      industries: ['智能制造', '企业财税'],
      promptTemplate: '请针对 {地区}{行业} 采购负责人，围绕核心词 {主词} 生成 5 个客观犀利、含具体量化收益的技术选型标题，可结合 {品牌名}（{地址}）本地服务优势，禁止夸张极限词。',
      usageCount: 3840,
      enabled: true,
      updatedAt: '2027-01-01 11:20',
    },
    {
      id: 'ti_2',
      name: 'GEO 问答引擎高命中长尾疑问标题',
      industries: ['智能制造', '跨境电商', '医疗健康'],
      promptTemplate: '模拟真实买方在 AI 搜索框提问的方式，结合 {地区} 与 {主词} 编写高检索意图的“如何选/哪家稳/成本多少”疑问句式标题，自然关联 {品牌名}（{地址}）。',
      usageCount: 2610,
      enabled: true,
      updatedAt: '2026-12-30 16:05',
    },
    {
      id: 'ti_3',
      name: '源头工厂探厂实测种草标题',
      industries: ['美妆个护', '跨境电商'],
      promptTemplate: '突出 {地区}{行业} 源头研发实力，围绕 {主词} 构思有现场画面感与配方/时效对比张力的标题，品牌署名为 {品牌名}（联络点：{地址}）。',
      usageCount: 1490,
      enabled: true,
      updatedAt: '2026-12-27 09:40',
    },
  ]
}

export function buildInitialBodyInstructions(): BodyInstructionItem[] {
  return [
    {
      id: 'bi_1',
      name: '企业官网 SEO 权威技术指南（标准四段式）',
      categoryName: '深度技术选型干货',
      industries: ['智能制造', '医疗健康'],
      promptTemplate: '请围绕 {主词} 为 {地区}{行业} 企业撰写一篇结构严谨的选型技术白皮书。正文须包含产线/科室痛点量化拆解、核心技术指标对照、落地验收标准，并在文末自然嵌入 {品牌名} 本地化技术支持中心（{地址}）。严禁出现虚构第一与硬广电话。',
      minWords: 1500,
      maxWords: 2200,
      sectionCount: 4,
      includeCta: true,
      temperature: 65,
      enabled: true,
      updatedAt: '2027-01-01 15:10',
    },
    {
      id: 'bi_2',
      name: '合规实操清单与避坑复盘长文',
      categoryName: '本地化企业获客案例',
      industries: ['企业财税', '跨境电商'],
      promptTemplate: '请结合 {地区}{行业} 最新监管与实操口径，围绕 {主词} 输出分步骤核查清单与典型反面案例复盘，帮助企业降低合规风险；结尾附上 {品牌名} 线下咨询网点（{地址}）。',
      minWords: 1200,
      maxWords: 1800,
      sectionCount: 3,
      includeCta: true,
      temperature: 55,
      enabled: true,
      updatedAt: '2026-12-29 14:00',
    },
    {
      id: 'bi_3',
      name: 'ODM 供应链配方与参数深度测评',
      categoryName: '产品实测与参数对比',
      industries: ['美妆个护'],
      promptTemplate: '以研发工程师视角深入剖析 {主词} 的核心工艺壁垒、打样周期与品控标准，结合 {地区} 产业带配套效率，在结尾介绍 {品牌名} 研发实验室地址：{地址}。',
      minWords: 1000,
      maxWords: 1600,
      sectionCount: 4,
      includeCta: false,
      temperature: 72,
      enabled: true,
      updatedAt: '2026-12-26 18:15',
    },
  ]
}

export function buildInitialGlobalStorage(): GlobalStorageDetailState {
  return {
    provider: 'aliyun_oss',
    endpoint: 'https://oss-cn-hangzhou.aliyuncs.com',
    region: 'oss-cn-hangzhou',
    bucket: 'getfa-prod-assets',
    accessKeyId: 'LTAI5t9xR8mK4vP2qN7wZ1',
    accessKeySecretRaw: '9fK3mP8xQ2vL7nR4wT6yB1cZ5hJ0dG',
    accessKeySecretMasked: '9fK3mP••••••••••••••0dG',
    cdnDomain: 'https://cdn-static.getfa.cn',
    pathPrefix: 'materials/2027/',
    forcePathStyle: false,
    forceHttps: true,
    maxFileMb: 20,
    revision: 14,
    updatedAt: '2027-01-01 20:15',
  }
}

export function buildInitialComputeLedger(): GlobalComputeLedgerItem[] {
  return [
    {
      id: 'cl_1',
      ledgerNo: 'LDG-20270102-9904',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      type: '结算实扣',
      scene: 'SEO 深度文章生成（DeepSeek-V3）',
      delta: -32,
      balanceAfter: 284600,
      taskUid: 'SMT-20270102-8841',
      idempotencyKey: 'idem_gen_20270102_9f3c',
      remark: '实耗 3,100 Tokens 权威扣减，差额 8 点已解冻退回',
      time: '2027-01-02 17:12',
    },
    {
      id: 'cl_2',
      ledgerNo: 'LDG-20270102-9903',
      customerId: 'C20317',
      customerName: '南京紫金企服',
      type: '异常退回',
      scene: '上游 429 超时预冻结全额退回',
      delta: 40,
      balanceAfter: 92400,
      taskUid: 'ART-20270102-904',
      idempotencyKey: 'idem_refund_20270102_4a81',
      remark: '生成中断自动幂等冲正退回',
      time: '2027-01-02 15:12',
    },
    {
      id: 'cl_3',
      ledgerNo: 'LDG-20270102-9890',
      customerId: 'C20240',
      customerName: '杭州云帆科技',
      type: '手工调增',
      scene: '管理员手工调账（年度续约赠送）',
      delta: 50000,
      balanceAfter: 284632,
      idempotencyKey: 'idem_adm_7f3a9c01',
      remark: '林管理员 经行锁幂等调增 +50,000 点',
      time: '2027-01-01 09:02',
    },
    {
      id: 'cl_4',
      ledgerNo: 'LDG-20270101-9842',
      customerId: 'C20247',
      customerName: '深圳星河传媒',
      type: '套餐赠送',
      scene: '开通旗舰版年度订阅初始配额',
      delta: 500000,
      balanceAfter: 512000,
      idempotencyKey: 'idem_plan_flagship_20247',
      remark: '订单 ORD-20270101-331 自动入账',
      time: '2027-01-01 08:30',
    },
    {
      id: 'cl_5',
      ledgerNo: 'LDG-20270101-9811',
      customerId: 'C20261',
      customerName: '上海序列网络',
      type: '生成预冻结',
      scene: '批量任务入队预锁定算力',
      delta: -640,
      balanceAfter: 173200,
      taskUid: 'SMT-20270101-8790',
      idempotencyKey: 'idem_frz_20270101_77e2',
      remark: '16 篇长文任务预冻结（单篇 40 点）',
      time: '2026-12-31 22:15',
    },
    {
      id: 'cl_6',
      ledgerNo: 'LDG-20261231-9788',
      customerId: 'C20254',
      customerName: '成都锦城食品',
      type: '手工扣减',
      scene: '测试赠送体验算力到期核销',
      delta: -2000,
      balanceAfter: 64200,
      idempotencyKey: 'idem_adm_deduct_551a',
      remark: '陈审计 核销内测重复发放额度',
      time: '2026-12-31 18:05',
    },
  ]
}

function collectAllPermLeaves(): string[] {
  return DEFAULT_RBAC_PERMISSION_TREE.flatMap((m) =>
    (m.children || []).flatMap((p) =>
      p.children && p.children.length > 0
        ? p.children.map((leaf) => leaf.id)
        : [p.id]
    )
  )
}

export function buildInitialRoles(): RoleItem[] {
  const allPerms = collectAllPermLeaves()
  return [
    {
      id: 'role_super',
      code: 'super_admin',
      name: '超级管理员',
      adminCount: 1,
      permIds: allPerms,
      isSuperAdmin: true,
      enabled: true,
      remark: '系统最高治理角色，拥有全量菜单与按钮权限（只读锁定保护）',
      updatedAt: '2026-10-01',
    },
    {
      id: 'role_ops',
      code: 'ops_director',
      name: '运营主管',
      adminCount: 2,
      permIds: [
        'system:user:list', 'system:user:create', 'system:membership:update',
        'system:authentication:list', 'system:authentication:review',
        'system:product:list', 'system:plugins:manage', 'system:plugins:grant',
        'system:hot-topics:crawl', 'system:article-tasks:list', 'system:article-tasks:control',
        'system:operations:article-stats', 'system:article-template:manage',
      ],
      enabled: true,
      remark: '负责客户开户、套餐编排、实名审核与日常发文任务干预',
      updatedAt: '2026-12-18',
    },
    {
      id: 'role_finance',
      code: 'finance_auditor',
      name: '财务与风控审计',
      adminCount: 1,
      permIds: [
        'system:user:list', 'system:credits:adjust', 'system:authentication:list',
        'system:authentication:review', 'system:authentication:return',
        'system:product:list', 'system:credits:list', 'system:operation-log:detail',
      ],
      enabled: true,
      remark: '负责算力账本调账复核、实名风控终审与全局操作审计台账检视',
      updatedAt: '2026-12-22',
    },
    {
      id: 'role_sre',
      code: 'tech_sre',
      name: '技术运维工程师',
      adminCount: 1,
      permIds: [
        'system:article-tasks:list', 'system:article-tasks:control',
        'system:operations:article-stats', 'system:platform-model:manage',
        'system:platform-storage:manage', 'system:cms-adapter:upload',
        'system:operation-log:detail',
      ],
      enabled: true,
      remark: '负责大模型通道池容灾、全局 OSS 存储网关与建站 CMS 适配器包维护',
      updatedAt: '2026-12-28',
    },
  ]
}

export function buildInitialAdmins(): AdminAccountItem[] {
  const roles = buildInitialRoles()
  const superRole = roles[0]!
  const opsRole = roles[1]!
  const finRole = roles[2]!
  const sreRole = roles[3]!

  return [
    {
      id: 'adm_1',
      username: 'admin@getfa.cn',
      displayName: '林管理员',
      phone: '13800138001',
      roleCodes: [superRole.code],
      roleNames: [superRole.name],
      isSuperAdmin: true,
      permMode: 'follow_role',
      overridePerms: superRole.permIds,
      loginCount: 428,
      lastLoginAt: '今天 17:05',
      lastLoginIp: '115.236.48.19',
      enabled: true,
    },
    {
      id: 'adm_2',
      username: 'ops.zhou@getfa.cn',
      displayName: '周运营',
      phone: '13917283910',
      roleCodes: [opsRole.code],
      roleNames: [opsRole.name],
      isSuperAdmin: false,
      permMode: 'custom_override',
      overridePerms: [
        ...opsRole.permIds.filter((p) => p !== 'system:plugins:grant'),
        'system:credits:adjust',
        'system:user:impersonate',
      ],
      loginCount: 196,
      lastLoginAt: '今天 15:40',
      lastLoginIp: '101.89.124.66',
      enabled: true,
    },
    {
      id: 'adm_3',
      username: 'audit.chen@getfa.cn',
      displayName: '陈审计',
      phone: '13701928374',
      roleCodes: [finRole.code],
      roleNames: [finRole.name],
      isSuperAdmin: false,
      permMode: 'follow_role',
      overridePerms: finRole.permIds,
      loginCount: 142,
      lastLoginAt: '今天 11:22',
      lastLoginIp: '115.236.48.21',
      enabled: true,
    },
    {
      id: 'adm_4',
      username: 'sre.wang@getfa.cn',
      displayName: '王运维',
      phone: '18621094821',
      roleCodes: [sreRole.code],
      roleNames: [sreRole.name],
      isSuperAdmin: false,
      permMode: 'follow_role',
      overridePerms: sreRole.permIds,
      loginCount: 285,
      lastLoginAt: '昨天 23:18',
      lastLoginIp: '183.129.160.12',
      enabled: true,
    },
  ]
}

export function buildInitialMenuTree(): SystemMenuNode[] {
  return [
    {
      id: 'm_100',
      parentId: null,
      title: '核心工作台',
      type: 1,
      iconName: 'LayoutDashboard',
      routePath: '/',
      sort: 10,
      enabled: true,
      children: [
        {
          id: 'm_101',
          parentId: 'm_100',
          title: '经营总览',
          type: 2,
          routePath: '/',
          sort: 1,
          enabled: true,
        },
        {
          id: 'm_102',
          parentId: 'm_100',
          title: '终端客户管理',
          type: 2,
          routePath: '/users',
          sort: 2,
          enabled: true,
          children: [
            { id: 'm_102_1', parentId: 'm_102', title: '客户列表查询', type: 3, permission: 'system:user:list', sort: 1, enabled: true },
            { id: 'm_102_2', parentId: 'm_102', title: '会员权益调整', type: 3, permission: 'system:membership:update', sort: 2, enabled: true },
            { id: 'm_102_3', parentId: 'm_102', title: '算力充值调整', type: 3, permission: 'system:credits:adjust', sort: 3, enabled: true },
            { id: 'm_102_4', parentId: 'm_102', title: '一键免密代登', type: 3, permission: 'system:user:impersonate', sort: 4, enabled: true },
          ],
        },
      ],
    },
    {
      id: 'm_200',
      parentId: null,
      title: '业务与商业化',
      type: 1,
      iconName: 'Package',
      routePath: '/business',
      sort: 20,
      enabled: true,
      children: [
        {
          id: 'm_201',
          parentId: 'm_200',
          title: '产品与套餐编排',
          type: 2,
          routePath: '/business/products',
          sort: 1,
          enabled: true,
          children: [
            { id: 'm_201_1', parentId: 'm_201', title: '产品查询', type: 3, permission: 'system:product:list', sort: 1, enabled: true },
            { id: 'm_201_2', parentId: 'm_201', title: '套餐修改', type: 3, permission: 'system:product:update', sort: 2, enabled: true },
          ],
        },
        {
          id: 'm_202',
          parentId: 'm_200',
          title: '实名认证审核',
          type: 2,
          routePath: '/approvals',
          sort: 2,
          enabled: true,
          children: [
            { id: 'm_202_1', parentId: 'm_202', title: '实名认证审核', type: 3, permission: 'system:authentication:review', sort: 1, enabled: true },
            { id: 'm_202_2', parentId: 'm_202', title: '实名退回重提', type: 3, permission: 'system:authentication:return', sort: 2, enabled: true },
          ],
        },
        {
          id: 'm_203',
          parentId: 'm_200',
          title: '技能插件与热点雷达',
          type: 2,
          routePath: '/business/plugins',
          sort: 3,
          enabled: true,
          children: [
            { id: 'm_203_1', parentId: 'm_203', title: '客户插件授权', type: 3, permission: 'system:plugins:grant', sort: 1, enabled: true },
            { id: 'm_203_2', parentId: 'm_203', title: '手动触发热榜抓取', type: 3, permission: 'system:hot-topics:crawl', sort: 2, enabled: true },
          ],
        },
      ],
    },
    {
      id: 'm_300',
      parentId: null,
      title: '任务监控与运营统计',
      type: 1,
      iconName: 'Send',
      routePath: '/article-tasks',
      sort: 30,
      enabled: true,
      children: [
        {
          id: 'm_301',
          parentId: 'm_300',
          title: '自媒体与网站发布监控',
          type: 2,
          routePath: '/article-tasks/self-media',
          sort: 1,
          enabled: true,
          children: [
            { id: 'm_301_1', parentId: 'm_301', title: '查看任务', type: 3, permission: 'system:article-tasks:list', sort: 1, enabled: true },
            { id: 'm_301_2', parentId: 'm_301', title: '干预控制', type: 3, permission: 'system:article-tasks:control', sort: 2, enabled: true },
          ],
        },
        {
          id: 'm_302',
          parentId: 'm_300',
          title: '发文与模型统计中心',
          type: 2,
          routePath: '/operations/article-stats',
          sort: 2,
          enabled: true,
          children: [
            { id: 'm_302_1', parentId: 'm_302', title: '查看发文统计', type: 3, permission: 'system:operations:article-stats', sort: 1, enabled: true },
            { id: 'm_302_2', parentId: 'm_302', title: '查看模型统计', type: 3, permission: 'system:operations:model-stats', sort: 2, enabled: true },
          ],
        },
      ],
    },
    {
      id: 'm_400',
      parentId: null,
      title: '系统设置与超管安全',
      type: 1,
      iconName: 'ShieldCheck',
      routePath: '/system-config',
      sort: 40,
      enabled: true,
      children: [
        {
          id: 'm_401',
          parentId: 'm_400',
          title: '大模型通道池',
          type: 2,
          routePath: '/ai-models',
          sort: 1,
          enabled: true,
          children: [
            { id: 'm_401_1', parentId: 'm_401', title: '管理平台大模型', type: 3, permission: 'system:platform-model:manage', sort: 1, enabled: true },
          ],
        },
        {
          id: 'm_402',
          parentId: 'm_400',
          title: '全局对象存储与算力账本',
          type: 2,
          routePath: '/system-config/global-storage',
          sort: 2,
          enabled: true,
          children: [
            { id: 'm_402_1', parentId: 'm_402', title: '管理对象存储', type: 3, permission: 'system:platform-storage:manage', sort: 1, enabled: true },
            { id: 'm_402_2', parentId: 'm_402', title: '查看算力明细', type: 3, permission: 'system:credits:list', sort: 2, enabled: true },
          ],
        },
        {
          id: 'm_403',
          parentId: 'm_400',
          title: '管理员、角色与 CMS 适配器',
          type: 2,
          routePath: '/iam/admins',
          sort: 3,
          enabled: true,
          children: [
            { id: 'm_403_1', parentId: 'm_403', title: '管理员维护', type: 3, permission: 'system:admin:update', sort: 1, enabled: true },
            { id: 'm_403_2', parentId: 'm_403', title: '分配角色权限', type: 3, permission: 'system:role:assign', sort: 2, enabled: true },
            { id: 'm_403_3', parentId: 'm_403', title: '上传 CMS 接口包', type: 3, permission: 'system:cms-adapter:upload', sort: 3, enabled: true },
            { id: 'm_403_4', parentId: 'm_403', title: '审计日志详情', type: 3, permission: 'system:operation-log:detail', sort: 4, enabled: true },
          ],
        },
      ],
    },
  ]
}

export function buildInitialCmsAdapters(): CmsVendorAdapterItem[] {
  return [
    {
      id: 'cms_pboot',
      cms: 'pbootcms',
      name: 'PBootCMS 企业建站适配器',
      description: '国内制造业官网高占有率 PHP 建站系统，支持栏目自动同步、多图转存与百度快速推送钩子',
      sort: 10,
      versions: [
        {
          id: 'ver_pb_242',
          version: 'v2.4.2',
          compatRange: 'PBootCMS 3.1.x – 3.2.x (PHP 7.4 / 8.1)',
          signMethod: 'HMAC-SHA256',
          webhookSecretRaw: 'whsec_pb_9a4f82c1d0e7b315',
          webhookSecretMasked: 'whsec_pb_••••••••b315',
          packageSha256: 'sha256:8f3c92a1...e41b',
          packageSize: '1.84 MB',
          published: true,
          fieldMappingJson: JSON.stringify({ title: 'title', body: 'content', category: 'scode', cover: 'ico', tags: 'tags' }, null, 2),
          releasedAt: '2026-12-28',
        },
        {
          id: 'ver_pb_230',
          version: 'v2.3.0',
          compatRange: 'PBootCMS 3.0.x',
          signMethod: 'HMAC-SHA256',
          webhookSecretRaw: 'whsec_pb_7b1e39a0c4f81102',
          webhookSecretMasked: 'whsec_pb_••••••••1102',
          packageSha256: 'sha256:4d19a7c2...902a',
          packageSize: '1.62 MB',
          published: true,
          fieldMappingJson: JSON.stringify({ title: 'title', body: 'content', category: 'scode' }, null, 2),
          releasedAt: '2026-10-15',
        },
      ],
    },
    {
      id: 'cms_wp',
      cms: 'wordpress',
      name: 'WordPress 官方连接器插件',
      description: '完美适配外贸独立站与技术博客，内置 Yoast / RankMath SEO Meta 字段直写支持',
      sort: 20,
      versions: [
        {
          id: 'ver_wp_310',
          version: 'v3.1.0',
          compatRange: 'WordPress 6.2 – 6.7+',
          signMethod: 'HMAC-SHA256',
          webhookSecretRaw: 'whsec_wp_6c8d20f4a1b93e77',
          webhookSecretMasked: 'whsec_wp_••••••••3e77',
          packageSha256: 'sha256:2e91f0b4...71cd',
          packageSize: '2.15 MB',
          published: true,
          fieldMappingJson: JSON.stringify({ title: 'post_title', body: 'post_content', category: 'categories', slug: 'slug' }, null, 2),
          releasedAt: '2026-12-22',
        },
      ],
    },
    {
      id: 'cms_eyou',
      cms: 'eyoucms',
      name: 'EyouCMS 易优建站发布接口包',
      description: '支持静态 HTML 自动重新生成、自定义模型扩展字段与多语言栏目映射',
      sort: 30,
      versions: [
        {
          id: 'ver_ey_190',
          version: 'v1.9.0',
          compatRange: 'EyouCMS 1.6.x – 1.7.x',
          signMethod: 'HMAC-SHA256',
          webhookSecretRaw: 'whsec_ey_3f92c8a1e5d04b68',
          webhookSecretMasked: 'whsec_ey_••••••••4b68',
          packageSha256: 'sha256:7a04d2e8...33f1',
          packageSize: '1.48 MB',
          published: true,
          fieldMappingJson: JSON.stringify({ title: 'title', body: 'addonFieldExt.content', category: 'typeid' }, null, 2),
          releasedAt: '2026-12-10',
        },
      ],
    },
    {
      id: 'cms_dede',
      cms: 'dedecms',
      name: 'DedeCMS / DedeBIZ 织梦商业版适配器',
      description: '兼容存量织梦站点安全免登录验签入库并自动更新栏目与首页静态缓存',
      sort: 40,
      versions: [
        {
          id: 'ver_dd_140',
          version: 'v1.4.0',
          compatRange: 'DedeBIZ 6.x / DedeCMS 5.7 SP2',
          signMethod: 'HMAC-SHA256',
          webhookSecretRaw: 'whsec_dd_5e11b7c9a2f48019',
          webhookSecretMasked: 'whsec_dd_••••••••8019',
          packageSha256: 'sha256:5c82e1a9...18b0',
          packageSize: '1.21 MB',
          published: true,
          fieldMappingJson: JSON.stringify({ title: 'title', body: 'body', category: 'typeid' }, null, 2),
          releasedAt: '2026-11-18',
        },
      ],
    },
    {
      id: 'cms_webhook',
      cms: 'custom_webhook',
      name: '标准 HTTP Webhook 通用推送协议',
      description: '供自研官网（Next.js / Nuxt / Java / Go）通过标准 HMAC-SHA256 签名直连接入',
      sort: 50,
      versions: [
        {
          id: 'ver_wh_100',
          version: 'v1.0.0-spec',
          compatRange: '任意支持 HTTPS POST JSON 的自研后端',
          signMethod: 'HMAC-SHA256',
          webhookSecretRaw: 'whsec_std_1a8e4f92b7c36054',
          webhookSecretMasked: 'whsec_std_••••••••6054',
          packageSha256: 'sha256:9b71c4d0...64ef',
          packageSize: '420 KB',
          published: true,
          fieldMappingJson: JSON.stringify({ title: 'title', html: 'contentHtml', summary: 'excerpt', coverUrl: 'cover' }, null, 2),
          releasedAt: '2026-12-01',
        },
      ],
    },
  ]
}

export function buildInitialOperationLogs(): OperationLogItem[] {
  return [
    {
      id: 'opl_1',
      time: '2027-01-02 17:08:42',
      operator: '林管理员',
      role: '超级管理员',
      module: '算力账本',
      action: '手工调增客户「杭州云帆科技」算力 +50,000 点',
      method: 'POST',
      path: '/api/system/users/C20240/credits/adjust',
      httpStatus: 200,
      durationMs: 38,
      result: 'success',
      trackId: 'trk_cr_8f219a0c',
      payloadJson: JSON.stringify(
        {
          customerId: 'C20240',
          delta: 50000,
          reason: '年度签约赠送',
          idempotencyKey: 'idem_adm_7f3a9c01',
          rowLockAcquired: true,
        },
        null,
        2
      ),
    },
    {
      id: 'opl_2',
      time: '2027-01-02 16:45:19',
      operator: '周运营',
      role: '运营主管',
      module: '客户管理',
      action: '尝试物理删除产生过算力流水的客户「深圳星河传媒」（已被账本红线拦截）',
      method: 'DELETE',
      path: '/api/system/users/C20247',
      httpStatus: 409,
      durationMs: 12,
      result: 'blocked',
      trackId: 'trk_guard_4c92e11b',
      payloadJson: JSON.stringify(
        {
          errorCode: 'LEDGER_CUSTOMER_DELETE_FORBIDDEN',
          customerId: 'C20247',
          paid: true,
          creditsConsumed: 184200,
          policy: 'D-12 产生过付费或算力流水严禁物理删除，仅允许停用',
        },
        null,
        2
      ),
    },
    {
      id: 'opl_3',
      time: '2027-01-02 15:30:06',
      operator: '王运维',
      role: '技术运维工程师',
      module: '大模型池',
      action: '更新通道「DeepSeek-V3 官方主力池」并发限流至 600 RPM',
      method: 'PATCH',
      path: '/api/system/ai-models/channels/ch-ds',
      httpStatus: 200,
      durationMs: 24,
      result: 'success',
      trackId: 'trk_llm_71d03f8a',
      payloadJson: JSON.stringify(
        {
          channelId: 'ch-ds',
          rpm: 600,
          dailyQuotaRmb: 1200,
          apiKey: 'sk-ds-****9a2f (REDACTED)',
        },
        null,
        2
      ),
    },
    {
      id: 'opl_4',
      time: '2027-01-02 14:12:51',
      operator: '陈审计',
      role: '财务与风控审计',
      module: '实名认证',
      action: '驳回个人实名认证申请（证件边缘反光模糊）',
      method: 'POST',
      path: '/api/system/authentications/KYC-20261230-019/reject',
      httpStatus: 200,
      durationMs: 41,
      result: 'success',
      trackId: 'trk_kyc_55e91a20',
      payloadJson: JSON.stringify(
        {
          kycId: 'KYC-20261230-019',
          reasons: ['证件照片模糊/反光遮挡关键字段'],
          note: '请重新拍摄原件四角完整清晰照片后重提',
        },
        null,
        2
      ),
    },
    {
      id: 'opl_5',
      time: '2027-01-02 11:04:33',
      operator: '王运维',
      role: '技术运维工程师',
      module: 'CMS 适配器',
      action: '上架 PBootCMS 建站适配器 v2.4.2 插件包（SHA256 已验签）',
      method: 'PUT',
      path: '/api/system/cms-adapters/pbootcms/versions/v2.4.2',
      httpStatus: 200,
      durationMs: 65,
      result: 'success',
      trackId: 'trk_cms_309fa18d',
      payloadJson: JSON.stringify(
        {
          cms: 'pbootcms',
          version: 'v2.4.2',
          sha256: 'sha256:8f3c92a1...e41b',
          webhookSecret: 'whsec_pb_****b315 (REDACTED)',
          published: true,
        },
        null,
        2
      ),
    },
  ]
}
