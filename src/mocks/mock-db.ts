import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { TrackerSlot } from '@/components/telemetry'
import {
  type AdminAccountItem,
  type BodyInstructionItem,
  buildInitialAdmins,
  buildInitialBodyInstructions,
  buildInitialCmsAdapters,
  buildInitialCommercialPlans,
  buildInitialComputeLedger,
  buildInitialDrilldownArticles,
  buildInitialGlobalStorage,
  buildInitialHotspotLogs,
  buildInitialHotspotSources,
  buildInitialIndustryTemplates,
  buildInitialInstructionCategories,
  buildInitialMenuTree,
  buildInitialModelCallLogs,
  buildInitialOperationLogs,
  buildInitialPlatformAccounts,
  buildInitialPluginCategories,
  buildInitialPluginGrants,
  buildInitialPlugins,
  buildInitialProducts,
  buildInitialRoles,
  buildInitialRoutingPools,
  buildInitialSelfMediaTasks,
  buildInitialSharedCredentials,
  buildInitialTitleInstructions,
  buildInitialWebsiteBatches,
  CLIENT_WORKBENCH_MENUS,
  type CmsVendorAdapterItem,
  type CommercialPlanItem,
  type GlobalComputeLedgerItem,
  type GlobalStorageDetailState,
  type HotspotCrawlLog,
  type HotspotGlobalConfig,
  type HotspotSourceItem,
  type IndustryLexiconTemplate,
  type InstructionCategoryItem,
  type ModelBillingRateConfig,
  type ModelCallLogItem,
  type ModelRoutingPool,
  type OperationLogItem,
  type PlatformBoundAccountItem,
  type PluginCategoryItem,
  type PluginSkillItem,
  type ProductItem,
  type RoleItem,
  type SelfMediaTaskItem,
  type SharedModelCredential,
  type SystemMenuNode,
  type TaskRunStatus,
  type TenantPluginGrant,
  type TitleInstructionItem,
  type WebsiteBatchItem,
  type DrilldownArticleItem,
} from './mock-entities'

export * from './mock-entities'

export type ClientState = 'active' | 'expiring' | 'trial' | 'disabled'
export type PlanCode = 'flagship' | 'pro' | 'basic' | 'trial'
export type PlanBadgeTone = 'primary' | 'info' | 'neutral' | 'warning'

export interface PlanDefinition {
  code: PlanCode
  name: string
  tone: PlanBadgeTone
  priceRmb: number
  durationLabel: string
  siteLimit: number
  mediaLimit: number
  dailyPublishQuota: number | null
  includedCredits: number
}

export const PLAN_CATALOG: PlanDefinition[] = [
  {
    code: 'flagship',
    name: '旗舰版',
    tone: 'primary',
    priceRmb: 6980,
    durationLabel: '12个月',
    siteLimit: 20,
    mediaLimit: 50,
    dailyPublishQuota: null,
    includedCredits: 500000,
  },
  {
    code: 'pro',
    name: '专业版',
    tone: 'info',
    priceRmb: 2980,
    durationLabel: '12个月',
    siteLimit: 8,
    mediaLimit: 20,
    dailyPublishQuota: 500,
    includedCredits: 180000,
  },
  {
    code: 'basic',
    name: '基础版',
    tone: 'neutral',
    priceRmb: 1280,
    durationLabel: '12个月',
    siteLimit: 3,
    mediaLimit: 8,
    dailyPublishQuota: 150,
    includedCredits: 60000,
  },
  {
    code: 'trial',
    name: '试用版',
    tone: 'warning',
    priceRmb: 0,
    durationLabel: '7天',
    siteLimit: 1,
    mediaLimit: 3,
    dailyPublishQuota: 30,
    includedCredits: 2000,
  },
]

export const CUSTOMER_INDUSTRIES = [
  '智能制造',
  '美妆个护',
  '餐饮连锁',
  '企业财税',
  '跨境电商',
  '医疗健康',
  '职业教育',
  '文旅酒店',
] as const

export interface CustomerLedgerEntry {
  id: string
  time: string
  scene: string
  delta: number
  balanceAfter: number
  idemKey?: string
}

export interface CustomerAuditItem {
  id: string
  tone: 'primary' | 'success' | 'danger' | 'neutral'
  icon: 'edit' | 'coins' | 'lock' | 'ban'
  title: string
  detail: string
  time: string
}

export interface BoundMediaAccount {
  platform: string
  account: string
  valid: boolean
}

export interface CustomerEntitlementOverride {
  siteLimitOverride: number | null
  dailyPublishOverride: number | null
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  allowCustomModel: boolean
  allowCustomStorage: boolean
  enabledModules: string[]
}

export interface MockCustomer {
  id: string
  name: string
  username: string
  industry: string
  address: string
  planCode: PlanCode
  planName: string
  planTone: PlanBadgeTone
  state: ClientState
  siteUsed: number
  siteLimit: number
  mediaUsed: number
  mediaLimit: number
  kbUsedGb: number
  kbLimitGb: number
  credits: number
  frozenCredits: number
  creditsConsumed: number
  kycStatus: 'verified' | 'pending' | 'rejected' | 'unverified'
  paid: boolean
  expire: string
  active: string
  entitlements: CustomerEntitlementOverride
  platformLimits: Record<string, number>
  boundAccounts: BoundMediaAccount[]
  ledger: CustomerLedgerEntry[]
  logs: CustomerAuditItem[]
}

export interface ModelChannelItem {
  id: string
  name: string
  provider: string
  model: string
  enabled: boolean
  cooling: boolean
  rpm: number
  calls: number
  rate: number
  latency: string
  quota: number
  used: number
  apiKeyMasked: string
  apiKeyRaw: string
  slots24h: TrackerSlot[]
}

export type KycRiskLevel = 'ok' | 'warn' | 'bad'

export interface KycApprovalItem {
  id: string
  name: string
  type: '企业' | '个人'
  industry?: string
  person: string
  tenantId: string
  maskedDocNo: string
  wait: string
  status: 'pending' | 'approved' | 'rejected' | 'returned'
  doneAt?: string
  rejectReasons?: string[]
  rejectNote?: string
  risk: Array<{ level: KycRiskLevel; text: string }>
}

export interface DashTaskItem {
  id: string
  title: string
  client: string
  channel: string
  credits: string
  statusLabel: string
  statusTone: 'success' | 'info' | 'warning'
  time: string
}

export interface CurrentSessionUser {
  name: string
  account: string
  role: string
  realm: 'admin' | 'client'
}

export interface PromptInstructionConfig {
  industry: string
  titleTemplate: string
  bodyPrompt: string
  targetLength: string
  forbidAbsoluteClaims: boolean
  forbidContactInfo: boolean
  forbidListicle: boolean
}

export interface StorageConfigState {
  provider: 'aliyun_oss' | 'tencent_cos' | 's3_compatible'
  region: string
  bucket: string
  cdnDomain: string
  pathPrefix: string
  maxFileMb: number
  forceHttps: boolean
}

// Deterministic PRNG matching Draft 3.6 pages.js seed so data is crisp and stable
function createSeededRand(seed = 42) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const NAMES = [
  '杭州云帆科技',
  '深圳星河传媒',
  '成都锦城食品',
  '上海序列网络',
  '广州南方美业',
  '北京知行教育',
  '苏州园林文旅',
  '武汉光谷医疗',
  '厦门海峡物流',
  '长沙湘味餐饮',
  '青岛海风商贸',
  '南京紫金企服',
]

function buildInitialCustomers(): MockCustomer[] {
  const rand = createSeededRand(202701)
  return Array.from({ length: 57 }, (_, i) => {
    const plan = PLAN_CATALOG[i % 9 === 3 ? 3 : i % 3]!
    const state: ClientState =
      plan.code === 'trial'
        ? 'trial'
        : i % 11 === 4
          ? 'disabled'
          : i % 8 === 2
            ? 'expiring'
            : 'active'
    const siteUsed = Math.min(
      plan.siteLimit,
      Math.max(1, Math.round(plan.siteLimit * (0.35 + rand() * 0.65)))
    )
    const mediaUsed = Math.min(
      plan.mediaLimit,
      Math.max(1, Math.round(plan.mediaLimit * (0.3 + rand() * 0.68)))
    )
    const paid = plan.code !== 'trial' && i % 6 !== 5
    const credits = paid ? Math.round(1800 + rand() * 420000) : 2000
    const creditsConsumed = paid ? Math.round(8400 + rand() * 195000) : 0
    const frozenCredits = state === 'active' && paid ? (i % 3) * 160 : 0
    const kycStatus: MockCustomer['kycStatus'] =
      i === 0 || i === 1 || i === 2 || i === 3
        ? 'pending'
        : paid
          ? 'verified'
          : 'unverified'
    const allModules = CLIENT_WORKBENCH_MENUS.flatMap((g) => [...g.items])
    const baseName = NAMES[i % NAMES.length]!
    const fullName =
      baseName +
      (i >= NAMES.length ? `（${Math.floor(i / NAMES.length) + 1}分部）` : '')
    const id = `C${20240 + i * 7}`

    return {
      id,
      name: fullName,
      username: `u${138000 + i * 37}`,
      industry: CUSTOMER_INDUSTRIES[i % CUSTOMER_INDUSTRIES.length]!,
      address: `${baseName.slice(0, 2)}市高新区星辰科创园 ${16 + i} 号`,
      planCode: plan.code,
      planName: plan.name,
      planTone: plan.tone,
      state,
      siteUsed,
      siteLimit: plan.siteLimit,
      mediaUsed,
      mediaLimit: plan.mediaLimit,
      kbUsedGb: 6.4,
      kbLimitGb: 10,
      credits,
      frozenCredits,
      creditsConsumed,
      kycStatus,
      paid,
      expire: `2027-${String(1 + (i % 12)).padStart(2, '0')}-${String(
        3 + (i % 25)
      ).padStart(2, '0')}`,
      active: ['刚刚', '5 分钟前', '28 分钟前', '今天 09:15', '昨天', '3 天前'][
        i % 6
      ]!,
      entitlements: {
        siteLimitOverride: null,
        dailyPublishOverride: null,
        allowWebPublish: true,
        allowDesktopPublish: plan.code !== 'basic' && plan.code !== 'trial',
        allowCustomModel: plan.code === 'flagship',
        allowCustomStorage: plan.code === 'flagship',
        enabledModules:
          plan.code === 'trial' ? allModules.slice(0, 6) : allModules,
      },
      platformLimits: {
        baijiahao: Math.min(15, plan.mediaLimit),
        wechat_mp: Math.min(8, plan.mediaLimit),
        toutiao: Math.min(10, plan.mediaLimit),
        sohu: Math.min(6, plan.mediaLimit),
        netease: Math.min(6, plan.mediaLimit),
        meipian: Math.min(4, plan.mediaLimit),
        xiaohongshu: Math.min(6, plan.mediaLimit),
        zhihu: Math.min(5, plan.mediaLimit),
        bilibili: Math.min(3, plan.mediaLimit),
        douyin: Math.min(6, plan.mediaLimit),
        channels: Math.min(3, plan.mediaLimit),
        kuaishou: Math.min(4, plan.mediaLimit),
        eastmoney: Math.min(2, plan.mediaLimit),
        ctrip: Math.min(2, plan.mediaLimit),
      },
      boundAccounts: [
        { platform: '抖音企业号', account: 'dy_cloud_01', valid: true },
        { platform: '小红书专业号', account: 'xhs_brand_02', valid: false },
        { platform: '微信公众号', account: 'mp_official', valid: true },
        { platform: '百家号', account: 'bjh_matrix_1', valid: true },
        { platform: '知乎机构号', account: 'zh_enterprise', valid: true },
      ],
      ledger: [
        {
          id: `${id}-l1`,
          time: '12-31 18:20',
          scene: 'SEO 深度文章生成',
          delta: -320,
          balanceAfter: credits,
        },
        {
          id: `${id}-l2`,
          time: '12-31 09:02',
          scene: '管理员手工调增',
          delta: 50000,
          balanceAfter: credits + 320,
          idemKey: 'idem_7f3a9c',
        },
        {
          id: `${id}-l3`,
          time: '12-30 21:47',
          scene: '多平台差异化改写',
          delta: -840,
          balanceAfter: Math.max(0, credits - 49680),
        },
        {
          id: `${id}-l4`,
          time: '12-30 10:15',
          scene: '知识库文档蒸馏',
          delta: -280,
          balanceAfter: Math.max(0, credits - 48840),
        },
      ],
      logs: [
        {
          id: `${id}-a1`,
          tone: 'primary',
          icon: 'edit',
          title: '林管理员 升级订阅套餐',
          detail: `基础版 → ${plan.name}`,
          time: '12-28 14:02',
        },
        {
          id: `${id}-a2`,
          tone: 'success',
          icon: 'coins',
          title: '林管理员 调增算力 +50,000 点',
          detail: '原因：年度签约赠送 · idem_7f3a9c',
          time: '12-31 09:02',
        },
        {
          id: `${id}-a3`,
          tone: 'neutral',
          icon: 'lock',
          title: '客户自助重置登录密码',
          detail: 'IP 115.236.•••.42',
          time: '12-20 11:40',
        },
      ],
    }
  })
}

export function makeChannelSlots(
  rowIdx: number,
  enabled: boolean,
  rate: number,
  calls: number
): TrackerSlot[] {
  return Array.from({ length: 24 }, (_, i) => {
    const h0 = `${String(i).padStart(2, '0')}:00`
    const h1 = `${String((i + 1) % 24).padStart(2, '0')}:00`
    if (!enabled && i > 18) {
      return {
        key: `${rowIdx}-${i}`,
        status: 'idle',
        label: `${h0}–${h1} · 通道已切出`,
      }
    }
    if (rowIdx === 0 && i > 20) {
      return {
        key: `${rowIdx}-${i}`,
        status: 'down',
        label: `${h0}–${h1} · 预算触警`,
        detail: '已自动限流切备路 11 次',
      }
    }
    if (rowIdx === 1 && (i === 9 || i === 15)) {
      return {
        key: `${rowIdx}-${i}`,
        status: 'degraded',
        label: `${h0}–${h1} · 成功率 96.8%`,
        detail: '上游网关瞬时抖动 · 首字 2.4s',
      }
    }
    return {
      key: `${rowIdx}-${i}`,
      status: 'operational',
      label: `${h0}–${h1} · 成功率 ${rate}%`,
      detail: `调度 ${Math.max(8, Math.round(calls / 24))} 次`,
    }
  })
}

function buildInitialChannels(): ModelChannelItem[] {
  const raw = [
    {
      id: 'ch-ds',
      name: 'DeepSeek-V3 官方主力池',
      provider: 'DeepSeek API · 华东直连',
      model: 'deepseek-chat',
      enabled: true,
      cooling: false,
      rpm: 600,
      calls: 8420,
      rate: 99.64,
      latency: '1.1s',
      quota: 1200,
      used: 984,
      apiKeyMasked: 'sk-ds-••••••••••••9a2f',
      apiKeyRaw: 'sk-ds-8f2a9c41d7e0b3159a2f',
    },
    {
      id: 'ch-qw',
      name: '通义千问 Qwen-Max 企业池',
      provider: '阿里云百炼 · 主备双活',
      model: 'qwen-max-latest',
      enabled: true,
      cooling: false,
      rpm: 480,
      calls: 4190,
      rate: 99.41,
      latency: '1.3s',
      quota: 1000,
      used: 640,
      apiKeyMasked: 'sk-qw-••••••••••••4c1e',
      apiKeyRaw: 'sk-qw-53b91a82e6c0d4124c1e',
    },
    {
      id: 'ch-db',
      name: '豆包 Doubao-Pro 高并发池',
      provider: '火山方舟 · 高速节点',
      model: 'doubao-1.5-pro-32k',
      enabled: true,
      cooling: false,
      rpm: 800,
      calls: 1840,
      rate: 99.88,
      latency: '0.8s',
      quota: 800,
      used: 328,
      apiKeyMasked: 'sk-db-••••••••••••7b0d',
      apiKeyRaw: 'sk-db-19e47c20a8f5b3117b0d',
    },
    {
      id: 'ch-4o',
      name: 'GPT-4o 海外高阶备路',
      provider: 'Azure OpenAI · 冷却待命',
      model: 'gpt-4o-2024-11',
      enabled: true,
      cooling: true,
      rpm: 120,
      calls: 184,
      rate: 98.92,
      latency: '2.1s',
      quota: 600,
      used: 138,
      apiKeyMasked: 'sk-az-••••••••••••3e8a',
      apiKeyRaw: 'sk-az-64d02f91c7b8e5043e8a',
    },
  ]

  return raw.map((item, idx) => ({
    ...item,
    slots24h: makeChannelSlots(idx, item.enabled, item.rate, item.calls),
  }))
}

function buildInitialApprovals(): KycApprovalItem[] {
  return [
    {
      id: 'KYC-20270101-031',
      name: '杭州云帆科技有限公司',
      type: '企业',
      person: '陈一帆',
      tenantId: 'C20240',
      maskedDocNo: '91330106MA2H••••3X',
      wait: '26 小时',
      status: 'pending',
      risk: [
        { level: 'ok', text: '企业名称与营业执照 OCR 一致' },
        { level: 'ok', text: '法定代表人证件在有效期内' },
        {
          level: 'bad',
          text: '统一社会信用代码已被另一租户（C20401）认证绑定',
        },
      ],
    },
    {
      id: 'KYC-20270101-030',
      name: '王晓雨',
      type: '个人',
      person: '王晓雨',
      tenantId: 'C20247',
      maskedDocNo: '3301**********1024',
      wait: '9 小时',
      status: 'pending',
      risk: [
        { level: 'ok', text: '身份证姓名号码一致' },
        { level: 'ok', text: '活体人脸比对相似度 96.2%' },
      ],
    },
    {
      id: 'KYC-20261231-028',
      name: '成都锦城食品有限公司',
      type: '企业',
      person: '李锦城',
      tenantId: 'C20254',
      maskedDocNo: '91510104MA6C••••8K',
      wait: '5 小时',
      status: 'pending',
      risk: [
        { level: 'ok', text: '企业名称与执照 OCR 一致' },
        { level: 'warn', text: '执照副本边角存在轻微反光' },
      ],
    },
    {
      id: 'KYC-20261231-027',
      name: '深圳星河传媒工作室',
      type: '企业',
      person: '赵星河',
      tenantId: 'C20261',
      maskedDocNo: '91440300MA5F••••2P',
      wait: '3 小时',
      status: 'pending',
      risk: [{ level: 'ok', text: '企业名称与执照 OCR 一致' }],
    },
    {
      id: 'KYC-20261231-025',
      name: '刘明',
      type: '个人',
      person: '刘明',
      tenantId: 'C20268',
      maskedDocNo: '4403**********2819',
      wait: '2 小时',
      status: 'pending',
      risk: [
        { level: 'warn', text: '人脸比对相似度 81.4%（人工复核阈值 80%）' },
      ],
    },
    {
      id: 'KYC-20261231-024',
      name: '厦门海峡物流有限公司',
      type: '企业',
      industry: '跨境电商',
      person: '林海峡',
      tenantId: 'C20296',
      maskedDocNo: '91350200MA34••••9M',
      wait: '40 分钟',
      status: 'pending',
      risk: [{ level: 'ok', text: '企业名称与执照 OCR 一致' }],
    },
    {
      id: 'KYC-20261230-021',
      name: '上海序列网络科技有限公司',
      type: '企业',
      industry: '智能制造',
      person: '顾序列',
      tenantId: 'C20261',
      maskedDocNo: '91310115MA1K••••5Q',
      wait: '已完结',
      status: 'approved',
      doneAt: '2026-12-30 16:40',
      risk: [{ level: 'ok', text: '企业三要素核验一致，电子公章验真通过' }],
    },
    {
      id: 'KYC-20261229-018',
      name: '广州南方美业生物有限公司',
      type: '企业',
      industry: '美妆个护',
      person: '周南',
      tenantId: 'C20268',
      maskedDocNo: '91440111MA59••••7W',
      wait: '已退回',
      status: 'returned',
      doneAt: '2026-12-29 11:15',
      rejectNote: '营业执照副本未加盖最新年度鲜章，已退回请补充原件扫描件',
      risk: [{ level: 'warn', text: '复印件无鲜章，已退回客户重提' }],
    },
  ]
}

function buildInitialDashTasks(): DashTaskItem[] {
  return [
    {
      id: 'T-9081',
      title: '冬季精密设备维保指南',
      client: '恒泰精密',
      channel: '企业官网 · PBootCMS',
      credits: '120',
      statusLabel: '已发布',
      statusTone: 'success',
      time: '08:28',
    },
    {
      id: 'T-9080',
      title: '敏感肌屏障修护成分解析',
      client: '北岸美妆',
      channel: '微信公众号',
      credits: '86',
      statusLabel: '已发布',
      statusTone: 'success',
      time: '08:26',
    },
    {
      id: 'T-9079',
      title: '全屋定制板材环保等级对照',
      client: '森和家居',
      channel: '百家号',
      credits: '—',
      statusLabel: '生成中',
      statusTone: 'info',
      time: '08:24',
    },
    {
      id: 'T-9078',
      title: '企业股权激励税务合规实务',
      client: '瑞德财税',
      channel: '小红书',
      credits: '95',
      statusLabel: '重试中',
      statusTone: 'warning',
      time: '08:19',
    },
    {
      id: 'T-9077',
      title: '工商业分布式储能并网流程',
      client: '中科储能',
      channel: '知乎专栏',
      credits: '110',
      statusLabel: '已发布',
      statusTone: 'success',
      time: '08:14',
    },
  ]
}

export interface PreviewMockState {
  currentUser: CurrentSessionUser
  isLoggedIn: boolean
  customers: MockCustomer[]
  channels: ModelChannelItem[]
  approvals: KycApprovalItem[]
  dashTasks: DashTaskItem[]
  promptConfig: PromptInstructionConfig
  storageConfig: StorageConfigState

  // Draft 3.8 全量 26 路由新增业务状态
  products: ProductItem[]
  commercialPlans: CommercialPlanItem[]
  plugins: PluginSkillItem[]
  pluginCategories: PluginCategoryItem[]
  pluginGrants: TenantPluginGrant[]
  hotspotSources: HotspotSourceItem[]
  hotspotConfig: HotspotGlobalConfig
  hotspotLogs: HotspotCrawlLog[]
  selfMediaTasks: SelfMediaTaskItem[]
  websiteBatches: WebsiteBatchItem[]
  platformAccounts: PlatformBoundAccountItem[]
  drilldownArticles: DrilldownArticleItem[]
  routingPools: ModelRoutingPool[]
  sharedCredentials: SharedModelCredential[]
  billingRateConfig: ModelBillingRateConfig
  modelCallLogs: ModelCallLogItem[]
  industryTemplates: IndustryLexiconTemplate[]
  instructionCategories: InstructionCategoryItem[]
  titleInstructions: TitleInstructionItem[]
  bodyInstructions: BodyInstructionItem[]
  globalStorage: GlobalStorageDetailState
  computeLedger: GlobalComputeLedgerItem[]
  admins: AdminAccountItem[]
  roles: RoleItem[]
  menuTree: SystemMenuNode[]
  cmsAdapters: CmsVendorAdapterItem[]
  operationLogs: OperationLogItem[]

  setCurrentUser: (user: Partial<CurrentSessionUser>) => void
  logout: () => void
  appendOperationLog: (entry: Omit<OperationLogItem, 'id' | 'time' | 'operator' | 'role'>) => void

  createCustomer: (payload: {
    name: string
    username: string
    industry: string
    planCode: PlanCode
    address?: string
  }) => void
  updateCustomerProfile: (
    id: string,
    patch: Partial<Pick<MockCustomer, 'name' | 'industry' | 'address'>>
  ) => void
  updateCustomerEntitlements: (
    id: string,
    patch: Partial<CustomerEntitlementOverride>
  ) => void
  applyCustomerPlan: (id: string, planCode: PlanCode) => void
  renewCustomerYear: (id: string) => string
  adjustCustomerCredits: (
    id: string,
    delta: number,
    reason: string,
    remark: string,
    idemKey: string
  ) => void
  disableCustomers: (ids: string[], reason: string) => void
  enableCustomers: (ids: string[]) => void
  deleteZeroLedgerCustomers: (ids: string[]) => {
    guardedCount: number
    removedCount: number
  }
  updateCustomerPlatformLimits: (
    id: string,
    limits: Record<string, number>
  ) => void

  // 产品与套餐
  upsertProduct: (item: Partial<ProductItem> & { name: string; code: string }) => void
  toggleProduct: (id: string) => void
  deleteProduct: (id: string) => boolean
  upsertCommercialPlan: (plan: CommercialPlanItem) => void
  toggleCommercialPlan: (id: string) => void

  // 实名认证
  approveKyc: (id: string) => void
  rejectKyc: (id: string, reasons: string[], note: string) => void
  returnKycForResubmit: (id: string, note: string) => void

  // 插件与热点雷达
  upsertPlugin: (item: PluginSkillItem) => void
  togglePlugin: (id: string) => void
  upsertPluginCategory: (cat: Partial<PluginCategoryItem> & { name: string; code: string }) => void
  grantTenantPlugin: (payload: {
    customerId: string
    pluginCode: string
    days: number
  }) => void
  revokeTenantPlugin: (grantId: string) => void
  upsertHotspotSource: (src: HotspotSourceItem) => void
  toggleHotspotSource: (id: string) => void
  updateHotspotConfig: (patch: Partial<HotspotGlobalConfig>) => void
  triggerHotspotCrawlBatch: (sourceName?: string) => void

  // 文章任务与运营统计
  setSelfMediaTaskStatus: (id: string, status: TaskRunStatus) => void
  setWebsiteBatchStatus: (id: string, status: TaskRunStatus) => void
  updatePlatformAccountLimit: (id: string, dailyLimit: number) => void
  togglePlatformAccount: (id: string) => void
  replayFailedArticles: (articleIds: string[]) => number

  // 大模型 4 维治理
  toggleChannel: (id: string) => void
  updateChannelConfig: (
    id: string,
    patch: { quota: number; rpm: number; cooling: boolean }
  ) => void
  addChannel: (payload: {
    name: string
    provider: string
    model: string
    quota: number
    rpm: number
    apiKeyRaw: string
  }) => void
  updateRoutingPool: (pool: ModelRoutingPool) => void
  updateBillingRateConfig: (cfg: ModelBillingRateConfig) => void

  // 系统内容与资源配置
  upsertIndustryTemplate: (tpl: IndustryLexiconTemplate) => void
  upsertInstructionCategory: (cat: Partial<InstructionCategoryItem> & { name: string }) => void
  deleteInstructionCategory: (id: string) => void
  upsertTitleInstruction: (item: Partial<TitleInstructionItem> & { name: string; promptTemplate: string }) => void
  upsertBodyInstruction: (item: BodyInstructionItem) => void
  saveGlobalStorage: (patch: Partial<GlobalStorageDetailState>) => void

  // 超管与 IAM 治理
  upsertAdminAccount: (adm: Partial<AdminAccountItem> & { username: string; displayName: string }) => void
  toggleAdminStatus: (id: string) => void
  saveAdminPermissions: (
    id: string,
    permMode: 'follow_role' | 'custom_override',
    overridePerms: string[]
  ) => void
  upsertRole: (role: Partial<RoleItem> & { name: string; code: string }) => void
  upsertMenuNode: (node: {
    id?: string
    parentId: string | null
    title: string
    type: 1 | 2 | 3
    routePath?: string
    permission?: string
    sort: number
  }) => void
  updateCmsVendorSort: (id: string, sort: number) => void
  toggleCmsVersionPublish: (vendorId: string, versionId: string) => void
  addCmsPackageVersion: (
    vendorId: string,
    pkg: { version: string; compatRange: string; sha256: string; sizeLabel: string }
  ) => void

  retryDashTask: (id: string) => void
  savePromptConfig: (cfg: PromptInstructionConfig) => void
  saveStorageConfig: (cfg: StorageConfigState) => void
  resetAllMockData: () => void
}

function nowStamp(): string {
  const d = new Date()
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `2027-01-02 ${hh}:${mm}:${ss}`
}

function makeOpLog(
  user: CurrentSessionUser,
  entry: Omit<OperationLogItem, 'id' | 'time' | 'operator' | 'role'>
): OperationLogItem {
  return {
    id: `opl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    time: nowStamp(),
    operator: user.name,
    role: user.role,
    ...entry,
  }
}

export const useMockStore = create<PreviewMockState>()(
  persist(
    (set, get) => ({
      currentUser: {
        name: '林管理员',
        account: 'admin@getfa.cn',
        role: '超级管理员',
        realm: 'admin',
      },
      isLoggedIn: true,
      customers: buildInitialCustomers(),
      channels: buildInitialChannels(),
      approvals: buildInitialApprovals(),
      dashTasks: buildInitialDashTasks(),
      products: buildInitialProducts(),
      commercialPlans: buildInitialCommercialPlans(),
      plugins: buildInitialPlugins(),
      pluginCategories: buildInitialPluginCategories(),
      pluginGrants: buildInitialPluginGrants(),
      hotspotSources: buildInitialHotspotSources(),
      hotspotConfig: {
        blacklistWords: ['博彩', '虚拟币代投', '刷单兼职', '医疗包治'],
        cooldownSec: 1800,
        summaryPoolId: 'pool_hotspot',
        autoDedupe: true,
      },
      hotspotLogs: buildInitialHotspotLogs(),
      selfMediaTasks: buildInitialSelfMediaTasks(),
      websiteBatches: buildInitialWebsiteBatches(),
      platformAccounts: buildInitialPlatformAccounts(),
      drilldownArticles: buildInitialDrilldownArticles(),
      routingPools: buildInitialRoutingPools(),
      sharedCredentials: buildInitialSharedCredentials(),
      billingRateConfig: {
        creditsPerRmb: 1000,
        multiplier: 1.25,
        preFreezeCredits: 40,
        minFloorCredits: 5,
      },
      modelCallLogs: buildInitialModelCallLogs(),
      industryTemplates: buildInitialIndustryTemplates(),
      instructionCategories: buildInitialInstructionCategories(),
      titleInstructions: buildInitialTitleInstructions(),
      bodyInstructions: buildInitialBodyInstructions(),
      globalStorage: buildInitialGlobalStorage(),
      computeLedger: buildInitialComputeLedger(),
      admins: buildInitialAdmins(),
      roles: buildInitialRoles(),
      menuTree: buildInitialMenuTree(),
      cmsAdapters: buildInitialCmsAdapters(),
      operationLogs: buildInitialOperationLogs(),
      promptConfig: {
        industry: '智能制造',
        titleTemplate: '{年份}{地区}{核心词}{疑问后缀}',
        bodyPrompt:
          '请围绕《{文章标题}》为「{企业简称}」撰写一篇客观、专业的深度技术选型解析。结合{地区}本地产业配套现状，自然融入核心业务词「{核心词}」，文末可提及服务网点地址：{地址}。严禁出现虚构排名、手机号与硬广导流语。',
        targetLength: '1500 - 2200 字',
        forbidAbsoluteClaims: true,
        forbidContactInfo: true,
        forbidListicle: false,
      },
      storageConfig: {
        provider: 'aliyun_oss',
        region: 'oss-cn-hangzhou',
        bucket: 'getfa-prod-assets',
        cdnDomain: 'https://cdn-static.getfa.cn',
        pathPrefix: 'materials/2027/',
        maxFileMb: 15,
        forceHttps: true,
      },

      setCurrentUser: (patch) =>
        set((s) => ({
          isLoggedIn: true,
          currentUser: { ...s.currentUser, ...patch },
        })),
      logout: () => set({ isLoggedIn: false }),

      appendOperationLog: (entry) =>
        set((s) => ({
          operationLogs: [makeOpLog(s.currentUser, entry), ...s.operationLogs],
        })),

      createCustomer: (payload) =>
        set((s) => {
          const plan =
            PLAN_CATALOG.find((p) => p.code === payload.planCode) ??
            PLAN_CATALOG[1]!
          const nextNum = 20640 + s.customers.length * 7
          const id = `C${nextNum}`
          const cleanAcc = payload.username
            .trim()
            .replace(/^@/, '')
            .split('@')[0]!
          const newItem: MockCustomer = {
            id,
            name: payload.name.trim(),
            username: cleanAcc || `u${nextNum}`,
            industry: payload.industry,
            address:
              payload.address?.trim() ||
              `${payload.name.trim().slice(0, 2)}市高新区创业大道 88 号`,
            planCode: plan.code,
            planName: plan.name,
            planTone: plan.tone,
            state: plan.code === 'trial' ? 'trial' : 'active',
            siteUsed: 0,
            siteLimit: plan.siteLimit,
            mediaUsed: 0,
            mediaLimit: plan.mediaLimit,
            kbUsedGb: 0,
            kbLimitGb: 10,
            credits: plan.includedCredits,
            frozenCredits: 0,
            creditsConsumed: 0,
            kycStatus: 'unverified',
            paid: plan.code !== 'trial',
            expire: plan.code === 'trial' ? '2027-01-09' : '2028-01-02',
            active: '刚刚',
            entitlements: {
              siteLimitOverride: null,
              dailyPublishOverride: null,
              allowWebPublish: true,
              allowDesktopPublish: plan.code !== 'basic' && plan.code !== 'trial',
              allowCustomModel: plan.code === 'flagship',
              allowCustomStorage: plan.code === 'flagship',
              enabledModules: CLIENT_WORKBENCH_MENUS.flatMap((g) => [...g.items]),
            },
            platformLimits: {
              baijiahao: Math.min(10, plan.mediaLimit),
              wechat_mp: Math.min(5, plan.mediaLimit),
              toutiao: Math.min(8, plan.mediaLimit),
              sohu: Math.min(5, plan.mediaLimit),
              netease: Math.min(5, plan.mediaLimit),
              meipian: Math.min(3, plan.mediaLimit),
            },
            boundAccounts: [],
            ledger: [
              {
                id: `${id}-init`,
                time: '刚刚',
                scene: '新客户开户初始配额',
                delta: plan.includedCredits,
                balanceAfter: plan.includedCredits,
              },
            ],
            logs: [
              {
                id: `${id}-log0`,
                tone: 'primary',
                icon: 'edit',
                title: `${s.currentUser.name} 新建开户`,
                detail: `初始套餐：${plan.name}`,
                time: '刚刚',
              },
            ],
          }
          return {
            customers: [newItem, ...s.customers],
            computeLedger:
              plan.includedCredits > 0
                ? [
                    {
                      id: `cl_init_${Date.now()}`,
                      ledgerNo: `LDG-20270102-${Math.floor(1000 + Math.random() * 9000)}`,
                      customerId: id,
                      customerName: newItem.name,
                      type: '套餐赠送',
                      scene: `新开户「${plan.name}」初始配额`,
                      delta: plan.includedCredits,
                      balanceAfter: plan.includedCredits,
                      idempotencyKey: `idem_init_${id.toLowerCase()}`,
                      remark: `${s.currentUser.name} 开户自动发放`,
                      time: '刚刚',
                    },
                    ...s.computeLedger,
                  ]
                : s.computeLedger,
            operationLogs: [
              makeOpLog(s.currentUser, {
                module: '客户管理',
                action: `新建企业客户「${newItem.name}」（套餐：${plan.name}）`,
                method: 'POST',
                path: '/api/system/users',
                httpStatus: 201,
                durationMs: 34,
                result: 'success',
                trackId: `trk_usr_${id.toLowerCase()}`,
                payloadJson: JSON.stringify(
                  { id, name: newItem.name, planCode: plan.code, industry: newItem.industry },
                  null,
                  2
                ),
              }),
              ...s.operationLogs,
            ],
          }
        }),

      updateCustomerProfile: (id, patch) =>
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === id ? { ...c, ...patch } : c
          ),
        })),

      updateCustomerEntitlements: (id, patch) =>
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === id
              ? {
                  ...c,
                  siteLimit:
                    typeof patch.siteLimitOverride === 'number'
                      ? patch.siteLimitOverride
                      : c.siteLimit,
                  entitlements: { ...c.entitlements, ...patch },
                  logs: [
                    {
                      id: `${id}-ent-${Date.now()}`,
                      tone: 'primary',
                      icon: 'edit',
                      title: `${s.currentUser.name} 保存独立权益微调`,
                      detail: '单租户特批配额与模块开关已实时下发',
                      time: '刚刚',
                    },
                    ...c.logs,
                  ],
                }
              : c
          ),
        })),

      applyCustomerPlan: (id, planCode) =>
        set((s) => {
          const plan = PLAN_CATALOG.find((p) => p.code === planCode)
          if (!plan) return s
          return {
            customers: s.customers.map((c) => {
              if (c.id !== id) return c
              const log: CustomerAuditItem = {
                id: `${id}-pl-${Date.now()}`,
                tone: 'primary',
                icon: 'edit',
                title: `${s.currentUser.name} 变更订阅套餐`,
                detail: `${c.planName} → ${plan.name}`,
                time: '刚刚',
              }
              return {
                ...c,
                planCode: plan.code,
                planName: plan.name,
                planTone: plan.tone,
                siteLimit: plan.siteLimit,
                mediaLimit: plan.mediaLimit,
                state:
                  c.state === 'disabled'
                    ? 'disabled'
                    : plan.code === 'trial'
                      ? 'trial'
                      : 'active',
                paid: c.paid || plan.code !== 'trial',
                logs: [log, ...c.logs],
              }
            }),
          }
        }),

      renewCustomerYear: (id) => {
        let nextExpire = '2028-01-02'
        set((s) => ({
          customers: s.customers.map((c) => {
            if (c.id !== id) return c
            const yr = (parseInt(c.expire.slice(0, 4), 10) || 2027) + 1
            nextExpire = `${yr}${c.expire.slice(4)}`
            return {
              ...c,
              expire: nextExpire,
              state: c.state === 'expiring' ? 'active' : c.state,
              paid: true,
              logs: [
                {
                  id: `${id}-rn-${Date.now()}`,
                  tone: 'primary',
                  icon: 'edit',
                  title: `${s.currentUser.name} 顺延服务周期 +1 年`,
                  detail: `新到期日：${nextExpire}`,
                  time: '刚刚',
                },
                ...c.logs,
              ],
            }
          }),
        }))
        return nextExpire
      },

      adjustCustomerCredits: (id, delta, reason, remark, idemKey) =>
        set((s) => {
          const target = s.customers.find((c) => c.id === id)
          if (!target) return s
          const nextCredits = Math.max(0, target.credits + delta)
          const globalEntry: GlobalComputeLedgerItem = {
            id: `cl_${Date.now()}`,
            ledgerNo: `LDG-20270102-${Math.floor(1000 + Math.random() * 9000)}`,
            customerId: target.id,
            customerName: target.name,
            type: delta >= 0 ? '手工调增' : '手工扣减',
            scene: `手工${delta >= 0 ? '调增' : '扣减'}（${reason}）`,
            delta,
            balanceAfter: nextCredits,
            idempotencyKey: idemKey,
            remark: `${s.currentUser.name}：${remark || reason}`,
            time: '刚刚',
          }
          return {
            customers: s.customers.map((c) => {
              if (c.id !== id) return c
              return {
                ...c,
                credits: nextCredits,
                paid: true,
                ledger: [
                  {
                    id: `${id}-ld-${Date.now()}`,
                    time: '刚刚',
                    scene: `手工${delta > 0 ? '调增' : '调减'}（${reason}）`,
                    delta,
                    balanceAfter: nextCredits,
                    idemKey,
                  },
                  ...c.ledger,
                ],
                logs: [
                  {
                    id: `${id}-cr-${Date.now()}`,
                    tone: 'success',
                    icon: 'coins',
                    title: `${s.currentUser.name} ${delta > 0 ? '调增' : '调减'}算力 ${
                      delta > 0 ? '+' : ''
                    }${delta.toLocaleString('zh-CN')} 点`,
                    detail: `原因：${reason} · ${remark} · ${idemKey}`,
                    time: '刚刚',
                  },
                  ...c.logs,
                ],
              }
            }),
            computeLedger: [globalEntry, ...s.computeLedger],
            operationLogs: [
              makeOpLog(s.currentUser, {
                module: '算力账本',
                action: `手工${delta >= 0 ? '调增' : '扣减'}「${target.name}」算力 ${
                  delta >= 0 ? '+' : ''
                }${delta.toLocaleString('zh-CN')} 点`,
                method: 'POST',
                path: `/api/system/users/${id}/credits/adjust`,
                httpStatus: 200,
                durationMs: 32,
                result: 'success',
                trackId: `trk_cr_${idemKey.slice(-6)}`,
                payloadJson: JSON.stringify(
                  { customerId: id, delta, balanceAfter: nextCredits, reason, remark, idempotencyKey: idemKey },
                  null,
                  2
                ),
              }),
              ...s.operationLogs,
            ],
          }
        }),

      disableCustomers: (ids, reason) =>
        set((s) => ({
          customers: s.customers.map((c) =>
            ids.includes(c.id)
              ? {
                  ...c,
                  state: 'disabled',
                  logs: [
                    {
                      id: `${c.id}-dis-${Date.now()}`,
                      tone: 'danger',
                      icon: 'ban',
                      title: `${s.currentUser.name} 停用客户账号`,
                      detail: `停用原因：${reason}`,
                      time: '刚刚',
                    },
                    ...c.logs,
                  ],
                }
              : c
          ),
        })),

      enableCustomers: (ids) =>
        set((s) => ({
          customers: s.customers.map((c) =>
            ids.includes(c.id) && c.state === 'disabled'
              ? {
                  ...c,
                  state: c.planCode === 'trial' ? 'trial' : 'active',
                }
              : c
          ),
        })),

      deleteZeroLedgerCustomers: (ids) => {
        const picked = get().customers.filter((c) => ids.includes(c.id))
        const guarded = picked.filter((c) => c.paid || c.creditsConsumed > 0)
        const removableIds = new Set(
          picked
            .filter((c) => !c.paid && c.creditsConsumed <= 0)
            .map((c) => c.id)
        )
        if (removableIds.size > 0) {
          set((s) => ({
            customers: s.customers.filter((c) => !removableIds.has(c.id)),
          }))
        }
        return {
          guardedCount: guarded.length,
          removedCount: removableIds.size,
        }
      },

      updateCustomerPlatformLimits: (id, limits) =>
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === id ? { ...c, platformLimits: limits } : c
          ),
        })),

      toggleChannel: (id) =>
        set((s) => ({
          channels: s.channels.map((ch, idx) => {
            if (ch.id !== id) return ch
            const nextEnabled = !ch.enabled
            return {
              ...ch,
              enabled: nextEnabled,
              slots24h: makeChannelSlots(idx, nextEnabled, ch.rate, ch.calls),
            }
          }),
        })),

      updateChannelConfig: (id, patch) =>
        set((s) => ({
          channels: s.channels.map((ch) =>
            ch.id === id ? { ...ch, ...patch } : ch
          ),
        })),

      addChannel: (payload) =>
        set((s) => {
          const id = `ch-${Date.now()}`
          const rawKey = payload.apiKeyRaw.trim() || 'sk-getfa-9d2a7f41e8c03b15'
          const masked =
            rawKey.length > 10
              ? `${rawKey.slice(0, 6)}••••••••••••${rawKey.slice(-4)}`
              : 'sk-••••••••9a2f'
          const nextCh: ModelChannelItem = {
            id,
            name: payload.name.trim(),
            provider: payload.provider.trim(),
            model: payload.model.trim(),
            enabled: true,
            cooling: false,
            rpm: payload.rpm,
            calls: 0,
            rate: 100,
            latency: '0.9s',
            quota: payload.quota,
            used: 0,
            apiKeyMasked: masked,
            apiKeyRaw: rawKey,
            slots24h: makeChannelSlots(s.channels.length, true, 100, 192),
          }
          return { channels: [nextCh, ...s.channels] }
        }),

      approveKyc: (id) =>
        set((s) => {
          const target = s.approvals.find((a) => a.id === id)
          return {
            approvals: s.approvals.map((a) =>
              a.id === id ? { ...a, status: 'approved', doneAt: '刚刚' } : a
            ),
            customers: target
              ? s.customers.map((c) =>
                  c.id === target.tenantId
                    ? { ...c, kycStatus: 'verified' }
                    : c
                )
              : s.customers,
            operationLogs: target
              ? [
                  makeOpLog(s.currentUser, {
                    module: '实名认证',
                    action: `审核通过「${target.name}」实名认证申请（${id}）`,
                    method: 'POST',
                    path: `/api/system/authentications/${id}/approve`,
                    httpStatus: 200,
                    durationMs: 28,
                    result: 'success',
                    trackId: `trk_kyc_${id.slice(-4)}`,
                    payloadJson: JSON.stringify(
                      { kycId: id, tenantId: target.tenantId, status: 'approved' },
                      null,
                      2
                    ),
                  }),
                  ...s.operationLogs,
                ]
              : s.operationLogs,
          }
        }),

      rejectKyc: (id, reasons, note) =>
        set((s) => {
          const target = s.approvals.find((a) => a.id === id)
          return {
            approvals: s.approvals.map((a) =>
              a.id === id
                ? {
                    ...a,
                    status: 'rejected',
                    doneAt: '刚刚',
                    rejectReasons: reasons,
                    rejectNote: note,
                  }
                : a
            ),
            customers: target
              ? s.customers.map((c) =>
                  c.id === target.tenantId
                    ? { ...c, kycStatus: 'rejected' }
                    : c
                )
              : s.customers,
            operationLogs: target
              ? [
                  makeOpLog(s.currentUser, {
                    module: '实名认证',
                    action: `驳回「${target.name}」实名申请（理由：${reasons.join('、')}）`,
                    method: 'POST',
                    path: `/api/system/authentications/${id}/reject`,
                    httpStatus: 200,
                    durationMs: 31,
                    result: 'success',
                    trackId: `trk_kyc_rj_${id.slice(-3)}`,
                    payloadJson: JSON.stringify(
                      { kycId: id, reasons, note },
                      null,
                      2
                    ),
                  }),
                  ...s.operationLogs,
                ]
              : s.operationLogs,
          }
        }),

      returnKycForResubmit: (id, note) =>
        set((s) => ({
          approvals: s.approvals.map((a) =>
            a.id === id
              ? { ...a, status: 'returned', doneAt: '刚刚', rejectNote: note }
              : a
          ),
        })),

      upsertProduct: (item) =>
        set((s) => {
          if (item.id) {
            return {
              products: s.products.map((p) =>
                p.id === item.id ? { ...p, ...item, updatedAt: '刚刚' } : p
              ),
            }
          }
          const created: ProductItem = {
            id: `prod_${Date.now()}`,
            code: item.code,
            name: item.name,
            groupName: item.groupName || '增值产品线',
            description: item.description || '',
            totalPlans: 0,
            enabledPlans: 0,
            activeCustomers: 0,
            sort: item.sort ?? (s.products.length + 1) * 10,
            enabled: item.enabled ?? true,
            updatedAt: '刚刚',
          }
          return { products: [...s.products, created] }
        }),

      toggleProduct: (id) =>
        set((s) => ({
          products: s.products.map((p) =>
            p.id === id ? { ...p, enabled: !p.enabled, updatedAt: '刚刚' } : p
          ),
        })),

      deleteProduct: (id) => {
        const target = get().products.find((p) => p.id === id)
        if (!target || target.activeCustomers > 0 || target.totalPlans > 0) {
          return false
        }
        set((s) => ({ products: s.products.filter((p) => p.id !== id) }))
        return true
      },

      upsertCommercialPlan: (plan) =>
        set((s) => {
          const exists = s.commercialPlans.some((p) => p.id === plan.id)
          const nextPlans = exists
            ? s.commercialPlans.map((p) => (p.id === plan.id ? plan : p))
            : [...s.commercialPlans, plan]
          return {
            commercialPlans: nextPlans,
            products: s.products.map((prod) => {
              const children = nextPlans.filter((pl) => pl.productId === prod.id)
              return {
                ...prod,
                totalPlans: children.length,
                enabledPlans: children.filter((pl) => pl.enabled).length,
              }
            }),
          }
        }),

      toggleCommercialPlan: (id) =>
        set((s) => {
          const nextPlans = s.commercialPlans.map((p) =>
            p.id === id ? { ...p, enabled: !p.enabled } : p
          )
          return {
            commercialPlans: nextPlans,
            products: s.products.map((prod) => {
              const children = nextPlans.filter((pl) => pl.productId === prod.id)
              return {
                ...prod,
                enabledPlans: children.filter((pl) => pl.enabled).length,
              }
            }),
          }
        }),

      upsertPlugin: (item) =>
        set((s) => {
          const exists = s.plugins.some((p) => p.id === item.id)
          return {
            plugins: exists
              ? s.plugins.map((p) => (p.id === item.id ? item : p))
              : [item, ...s.plugins],
          }
        }),

      togglePlugin: (id) =>
        set((s) => ({
          plugins: s.plugins.map((p) =>
            p.id === id ? { ...p, enabled: !p.enabled } : p
          ),
        })),

      upsertPluginCategory: (cat) =>
        set((s) => {
          if (cat.id) {
            return {
              pluginCategories: s.pluginCategories.map((c) =>
                c.id === cat.id ? { ...c, ...cat } : c
              ),
            }
          }
          return {
            pluginCategories: [
              ...s.pluginCategories,
              {
                id: `pcat_${Date.now()}`,
                code: cat.code,
                name: cat.name,
                sort: cat.sort ?? (s.pluginCategories.length + 1) * 10,
                pluginCount: 0,
                enabled: true,
              },
            ],
          }
        }),

      grantTenantPlugin: ({ customerId, pluginCode, days }) =>
        set((s) => {
          const cust = s.customers.find((c) => c.id === customerId)
          const plg = s.plugins.find((p) => p.code === pluginCode)
          if (!cust || !plg) return s
          const exp = new Date(2027, 0, 2 + days)
          const expStr = `${exp.getFullYear()}-${String(exp.getMonth() + 1).padStart(2, '0')}-${String(exp.getDate()).padStart(2, '0')}`
          const newGrant: TenantPluginGrant = {
            id: `gr_${Date.now()}`,
            customerId: cust.id,
            customerName: cust.name,
            pluginCode: plg.code,
            pluginName: plg.name,
            source: '管理员特批',
            status: 'active',
            grantedAt: '2027-01-02',
            expireAt: expStr,
            operator: s.currentUser.name,
          }
          return {
            pluginGrants: [newGrant, ...s.pluginGrants],
            operationLogs: [
              makeOpLog(s.currentUser, {
                module: '插件中心',
                action: `手工授权客户「${cust.name}」使用插件「${plg.name}」（${days} 天）`,
                method: 'POST',
                path: '/api/system/plugins/grants',
                httpStatus: 201,
                durationMs: 26,
                result: 'success',
                trackId: `trk_plg_${Date.now().toString(36).slice(-5)}`,
                payloadJson: JSON.stringify({ customerId, pluginCode, days }, null, 2),
              }),
              ...s.operationLogs,
            ],
          }
        }),

      revokeTenantPlugin: (grantId) =>
        set((s) => ({
          pluginGrants: s.pluginGrants.map((g) =>
            g.id === grantId ? { ...g, status: 'revoked' } : g
          ),
        })),

      upsertHotspotSource: (src) =>
        set((s) => {
          const exists = s.hotspotSources.some((h) => h.id === src.id)
          return {
            hotspotSources: exists
              ? s.hotspotSources.map((h) => (h.id === src.id ? src : h))
              : [...s.hotspotSources, src],
          }
        }),

      toggleHotspotSource: (id) =>
        set((s) => ({
          hotspotSources: s.hotspotSources.map((h) =>
            h.id === id ? { ...h, enabled: !h.enabled } : h
          ),
        })),

      updateHotspotConfig: (patch) =>
        set((s) => ({ hotspotConfig: { ...s.hotspotConfig, ...patch } })),

      triggerHotspotCrawlBatch: (sourceName) =>
        set((s) => {
          const log: HotspotCrawlLog = {
            id: `hl_${Date.now()}`,
            batchNo: `HB-20270102-${Math.floor(1701 + Math.random() * 290)}`,
            sourceName: sourceName || '全量启用热榜源',
            fetchedCount: sourceName ? 35 : 196,
            filteredCount: sourceName ? 3 : 16,
            durationMs: sourceName ? 218 : 645,
            status: 'success',
            time: '刚刚',
          }
          return {
            hotspotLogs: [log, ...s.hotspotLogs],
            hotspotSources: s.hotspotSources.map((h) =>
              !sourceName || h.name === sourceName
                ? { ...h, lastCrawlAt: '刚刚', consecutiveFailures: 0, cooling: false }
                : h
            ),
          }
        }),

      setSelfMediaTaskStatus: (id, status) =>
        set((s) => ({
          selfMediaTasks: s.selfMediaTasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  nextRunAt:
                    status === 'paused'
                      ? '已暂停'
                      : status === 'terminated'
                        ? '已强制终止'
                        : '今天 19:30',
                }
              : t
          ),
        })),

      setWebsiteBatchStatus: (id, status) =>
        set((s) => ({
          websiteBatches: s.websiteBatches.map((b) =>
            b.id === id
              ? {
                  ...b,
                  status,
                  nextRunAt:
                    status === 'paused'
                      ? '已暂停'
                      : status === 'terminated'
                        ? '已强制终止'
                        : '今天 18:30',
                }
              : b
          ),
        })),

      updatePlatformAccountLimit: (id, dailyLimit) =>
        set((s) => ({
          platformAccounts: s.platformAccounts.map((a) =>
            a.id === id ? { ...a, dailyLimit } : a
          ),
        })),

      togglePlatformAccount: (id) =>
        set((s) => ({
          platformAccounts: s.platformAccounts.map((a) =>
            a.id === id ? { ...a, enabled: !a.enabled } : a
          ),
        })),

      replayFailedArticles: (articleIds) => {
        const idSet = new Set(articleIds)
        let count = 0
        set((s) => ({
          drilldownArticles: s.drilldownArticles.map((art) => {
            if (idSet.has(art.id) && art.status === 'failed') {
              count += 1
              return {
                ...art,
                status: 'queued',
                failReason: '管理员已重置回待执行队列',
              }
            }
            return art
          }),
        }))
        return count
      },

      updateRoutingPool: (pool) =>
        set((s) => ({
          routingPools: s.routingPools.map((p) =>
            p.id === pool.id ? pool : p
          ),
        })),

      updateBillingRateConfig: (cfg) => set({ billingRateConfig: cfg }),

      upsertIndustryTemplate: (tpl) =>
        set((s) => {
          const exists = s.industryTemplates.some((t) => t.id === tpl.id)
          return {
            industryTemplates: exists
              ? s.industryTemplates.map((t) => (t.id === tpl.id ? tpl : t))
              : [...s.industryTemplates, tpl],
          }
        }),

      upsertInstructionCategory: (cat) =>
        set((s) => {
          if (cat.id) {
            return {
              instructionCategories: s.instructionCategories.map((c) =>
                c.id === cat.id ? { ...c, ...cat, updatedAt: '刚刚' } : c
              ),
            }
          }
          return {
            instructionCategories: [
              ...s.instructionCategories,
              {
                id: `icat_${Date.now()}`,
                name: cat.name,
                scene: cat.scene || '标题与正文通用',
                templateCount: 0,
                sort: cat.sort ?? (s.instructionCategories.length + 1) * 10,
                enabled: cat.enabled ?? true,
                updatedAt: '刚刚',
              },
            ],
          }
        }),

      deleteInstructionCategory: (id) =>
        set((s) => ({
          instructionCategories: s.instructionCategories.filter((c) => c.id !== id),
        })),

      upsertTitleInstruction: (item) =>
        set((s) => {
          if (item.id) {
            return {
              titleInstructions: s.titleInstructions.map((t) =>
                t.id === item.id ? { ...t, ...item, updatedAt: '刚刚' } : t
              ),
            }
          }
          return {
            titleInstructions: [
              {
                id: `ti_${Date.now()}`,
                name: item.name,
                industries: item.industries || ['智能制造'],
                promptTemplate: item.promptTemplate,
                usageCount: 0,
                enabled: item.enabled ?? true,
                updatedAt: '刚刚',
              },
              ...s.titleInstructions,
            ],
          }
        }),

      upsertBodyInstruction: (item) =>
        set((s) => {
          const exists = s.bodyInstructions.some((b) => b.id === item.id)
          return {
            bodyInstructions: exists
              ? s.bodyInstructions.map((b) =>
                  b.id === item.id ? { ...item, updatedAt: '刚刚' } : b
                )
              : [{ ...item, updatedAt: '刚刚' }, ...s.bodyInstructions],
          }
        }),

      saveGlobalStorage: (patch) =>
        set((s) => ({
          globalStorage: {
            ...s.globalStorage,
            ...patch,
            revision: s.globalStorage.revision + 1,
            updatedAt: '刚刚',
          },
        })),

      upsertAdminAccount: (adm) =>
        set((s) => {
          const matchedRoles = s.roles.filter((r) =>
            (adm.roleCodes || ['ops_director']).includes(r.code)
          )
          const roleNames = matchedRoles.map((r) => r.name)
          const basePerms = Array.from(
            new Set(matchedRoles.flatMap((r) => r.permIds))
          )
          if (adm.id) {
            return {
              admins: s.admins.map((a) =>
                a.id === adm.id
                  ? {
                      ...a,
                      ...adm,
                      roleNames: roleNames.length ? roleNames : a.roleNames,
                    }
                  : a
              ),
            }
          }
          const created: AdminAccountItem = {
            id: `adm_${Date.now()}`,
            username: adm.username,
            displayName: adm.displayName,
            phone: adm.phone || '13800001234',
            roleCodes: adm.roleCodes || ['ops_director'],
            roleNames: roleNames.length ? roleNames : ['运营主管'],
            isSuperAdmin: false,
            permMode: 'follow_role',
            overridePerms: basePerms,
            loginCount: 0,
            lastLoginAt: '尚未登录',
            lastLoginIp: '—',
            enabled: true,
          }
          return { admins: [...s.admins, created] }
        }),

      toggleAdminStatus: (id) =>
        set((s) => ({
          admins: s.admins.map((a) =>
            a.id === id && !a.isSuperAdmin ? { ...a, enabled: !a.enabled } : a
          ),
        })),

      saveAdminPermissions: (id, permMode, overridePerms) =>
        set((s) => ({
          admins: s.admins.map((a) =>
            a.id === id && !a.isSuperAdmin
              ? { ...a, permMode, overridePerms }
              : a
          ),
        })),

      upsertRole: (role) =>
        set((s) => {
          if (role.id) {
            return {
              roles: s.roles.map((r) =>
                r.id === role.id && !r.isSuperAdmin
                  ? { ...r, ...role, updatedAt: '刚刚' }
                  : r
              ),
            }
          }
          const created: RoleItem = {
            id: `role_${Date.now()}`,
            code: role.code,
            name: role.name,
            adminCount: 0,
            permIds: role.permIds || ['system:user:list'],
            enabled: role.enabled ?? true,
            remark: role.remark || '',
            updatedAt: '刚刚',
          }
          return { roles: [...s.roles, created] }
        }),

      upsertMenuNode: (payload) =>
        set((s) => {
          const newNode: SystemMenuNode = {
            id: payload.id || `m_${Date.now()}`,
            parentId: payload.parentId,
            title: payload.title,
            type: payload.type,
            routePath: payload.routePath,
            permission: payload.permission,
            sort: payload.sort,
            enabled: true,
          }
          if (!payload.parentId) {
            return { menuTree: [...s.menuTree, newNode] }
          }
          const attach = (list: SystemMenuNode[]): SystemMenuNode[] =>
            list.map((n) => {
              if (n.id === payload.parentId) {
                return { ...n, children: [...(n.children || []), newNode] }
              }
              if (n.children) {
                return { ...n, children: attach(n.children) }
              }
              return n
            })
          return { menuTree: attach(s.menuTree) }
        }),

      updateCmsVendorSort: (id, sort) =>
        set((s) => ({
          cmsAdapters: [...s.cmsAdapters]
            .map((v) => (v.id === id ? { ...v, sort } : v))
            .sort((a, b) => a.sort - b.sort),
        })),

      toggleCmsVersionPublish: (vendorId, versionId) =>
        set((s) => ({
          cmsAdapters: s.cmsAdapters.map((v) =>
            v.id !== vendorId
              ? v
              : {
                  ...v,
                  versions: v.versions.map((ver) =>
                    ver.id === versionId
                      ? { ...ver, published: !ver.published }
                      : ver
                  ),
                }
          ),
        })),

      addCmsPackageVersion: (vendorId, pkg) =>
        set((s) => ({
          cmsAdapters: s.cmsAdapters.map((v) =>
            v.id !== vendorId
              ? v
              : {
                  ...v,
                  versions: [
                    {
                      id: `ver_${Date.now()}`,
                      version: pkg.version,
                      compatRange: pkg.compatRange,
                      signMethod: 'HMAC-SHA256',
                      webhookSecretRaw: 'whsec_new_9d2f81a4e0c73b19',
                      webhookSecretMasked: 'whsec_new_••••••••3b19',
                      packageSha256: pkg.sha256,
                      packageSize: pkg.sizeLabel,
                      published: true,
                      fieldMappingJson: JSON.stringify(
                        { title: 'title', body: 'content', category: 'scode' },
                        null,
                        2
                      ),
                      releasedAt: '2027-01-02',
                    },
                    ...v.versions,
                  ],
                }
          ),
        })),

      retryDashTask: (id) =>
        set((s) => ({
          dashTasks: s.dashTasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  statusLabel: '生成中',
                  statusTone: 'info',
                  time: '刚刚',
                }
              : t
          ),
        })),

      savePromptConfig: (cfg) => set({ promptConfig: cfg }),
      saveStorageConfig: (cfg) => set({ storageConfig: cfg }),

      resetAllMockData: () =>
        set({
          customers: buildInitialCustomers(),
          channels: buildInitialChannels(),
          approvals: buildInitialApprovals(),
          dashTasks: buildInitialDashTasks(),
          products: buildInitialProducts(),
          commercialPlans: buildInitialCommercialPlans(),
          plugins: buildInitialPlugins(),
          pluginCategories: buildInitialPluginCategories(),
          pluginGrants: buildInitialPluginGrants(),
          hotspotSources: buildInitialHotspotSources(),
          hotspotConfig: {
            blacklistWords: ['博彩', '虚拟币代投', '刷单兼职', '医疗包治'],
            cooldownSec: 1800,
            summaryPoolId: 'pool_hotspot',
            autoDedupe: true,
          },
          hotspotLogs: buildInitialHotspotLogs(),
          selfMediaTasks: buildInitialSelfMediaTasks(),
          websiteBatches: buildInitialWebsiteBatches(),
          platformAccounts: buildInitialPlatformAccounts(),
          drilldownArticles: buildInitialDrilldownArticles(),
          routingPools: buildInitialRoutingPools(),
          sharedCredentials: buildInitialSharedCredentials(),
          billingRateConfig: {
            creditsPerRmb: 1000,
            multiplier: 1.25,
            preFreezeCredits: 40,
            minFloorCredits: 5,
          },
          modelCallLogs: buildInitialModelCallLogs(),
          industryTemplates: buildInitialIndustryTemplates(),
          instructionCategories: buildInitialInstructionCategories(),
          titleInstructions: buildInitialTitleInstructions(),
          bodyInstructions: buildInitialBodyInstructions(),
          globalStorage: buildInitialGlobalStorage(),
          computeLedger: buildInitialComputeLedger(),
          admins: buildInitialAdmins(),
          roles: buildInitialRoles(),
          menuTree: buildInitialMenuTree(),
          cmsAdapters: buildInitialCmsAdapters(),
          operationLogs: buildInitialOperationLogs(),
        }),
    }),
    {
      name: 'gf_admin_v2_mock_db_v38',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
)
