import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { TrackerSlot } from '@/components/telemetry'

export type ClientState = 'active' | 'trial' | 'expiring' | 'expired' | 'disabled'
export type PlanCode = 'flagship' | 'pro' | 'standard' | 'trial'

export interface PlanDefinition {
  code: PlanCode
  name: string
  productName: string
  priceRmb: number
  durationLabel: string
  websiteLimit: number
  dailyPublishQuota: number | null
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  includedCredits: number
}

export const PLAN_CATALOG: PlanDefinition[] = [
  {
    code: 'flagship',
    name: '旗舰矩阵版',
    productName: '星辰发全渠道云',
    priceRmb: 6980,
    durationLabel: '12个月',
    websiteLimit: 30,
    dailyPublishQuota: null,
    allowWebPublish: true,
    allowDesktopPublish: true,
    includedCredits: 500000,
  },
  {
    code: 'pro',
    name: '专业增长版',
    productName: '星辰发全渠道云',
    priceRmb: 2980,
    durationLabel: '12个月',
    websiteLimit: 10,
    dailyPublishQuota: 500,
    allowWebPublish: true,
    allowDesktopPublish: true,
    includedCredits: 180000,
  },
  {
    code: 'standard',
    name: '标准企宣版',
    productName: '星辰发官网引擎',
    priceRmb: 1280,
    durationLabel: '12个月',
    websiteLimit: 3,
    dailyPublishQuota: 150,
    allowWebPublish: true,
    allowDesktopPublish: true,
    includedCredits: 60000,
  },
  {
    code: 'trial',
    name: '体验试用版',
    productName: '星辰发体验计划',
    priceRmb: 0,
    durationLabel: '7天',
    websiteLimit: 1,
    dailyPublishQuota: 30,
    allowWebPublish: false,
    allowDesktopPublish: true,
    includedCredits: 3000,
  },
]

export interface ClientAuditLog {
  id: string
  action: string
  operator: string
  beforePlan: string
  afterPlan: string
  reason: string
  createdAt: string
}

export interface MockClient {
  id: number
  username: string
  companyName: string
  companyShortName: string
  contactName: string
  phone: string
  industry: string
  website: string
  address: string
  planCode: PlanCode
  planName: string
  state: ClientState
  websiteUsed: number
  websiteLimit: number
  mediaAccountCount: number
  dailyPublishQuota: number | null
  todayPublished: number
  totalPublished: number
  creditsBalance: number
  creditsFrozen: number
  creditsConsumed: number
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  allowCustomModel: boolean
  allowCustomStorage: boolean
  startedAt: string
  expiresAt: string
  lastLoginAt: string
  platformLimits: Record<string, number>
  logs: ClientAuditLog[]
}

export interface ModelChannelItem {
  id: string
  name: string
  provider: string
  modelCode: string
  roleLabel: string
  enabled: boolean
  cooling: boolean
  inputPriceRmb: number
  outputPriceRmb: number
  dailyQuotaRmb: number
  usedTodayRmb: number
  todayCalls: number
  successRate: number
  avgLatencyMs: number
  slots24h: TrackerSlot[]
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

const SAMPLE_COMPANIES: Array<{
  username: string
  company: string
  short: string
  contact: string
  phone: string
  industry: string
  plan: PlanCode
  state: ClientState
  credits: number
  frozen: number
  todayPub: number
  totalPub: number
  sites: number
  media: number
  expires: string
}> = [
  { username: 'hengtai_mfg', company: '苏州恒泰精密机械有限公司', short: '恒泰精密', contact: '周建明', phone: '13812648820', industry: '工业制造', plan: 'flagship', state: 'active', credits: 384200, frozen: 1800, todayPub: 142, totalPub: 18420, sites: 18, media: 24, expires: '2027-09-15 23:59' },
  { username: 'beian_beauty', company: '杭州北岸生物护肤科技', short: '北岸美妆', contact: '林知夏', phone: '13957120491', industry: '美妆个护', plan: 'pro', state: 'active', credits: 126500, frozen: 640, todayPub: 86, totalPub: 9310, sites: 7, media: 14, expires: '2027-06-30 23:59' },
  { username: 'jincheng_law', company: '北京谨诚律师事务所', short: '谨诚律所', contact: '陈律', phone: '13601183920', industry: '法律服务', plan: 'pro', state: 'expiring', credits: 19400, frozen: 0, todayPub: 34, totalPub: 4820, sites: 4, media: 9, expires: '2027-01-05 23:59' },
  { username: 'senhe_home', company: '佛山森和全屋定制家居', short: '森和家居', contact: '梁志远', phone: '13728501933', industry: '家居建材', plan: 'standard', state: 'active', credits: 42800, frozen: 320, todayPub: 28, totalPub: 3190, sites: 3, media: 6, expires: '2027-08-12 23:59' },
  { username: 'zhixing_edu', company: '上海知行职业技能培训中心', short: '知行教育', contact: '许清雯', phone: '13524198022', industry: '教育培训', plan: 'pro', state: 'active', credits: 94100, frozen: 480, todayPub: 64, totalPub: 7650, sites: 6, media: 12, expires: '2027-05-20 23:59' },
  { username: 'huahang_cargo', company: '深圳华航跨境供应链管理', short: '华航供应链', contact: '郑凯', phone: '18675529104', industry: '跨境物流', plan: 'flagship', state: 'active', credits: 452000, frozen: 2400, todayPub: 196, totalPub: 26840, sites: 24, media: 31, expires: '2027-11-01 23:59' },
  { username: 'ruide_tax', company: '成都瑞德财税咨询集团', short: '瑞德财税', contact: '唐敏', phone: '13880427195', industry: '企服财税', plan: 'standard', state: 'expiring', credits: 6250, frozen: 0, todayPub: 19, totalPub: 2740, sites: 3, media: 5, expires: '2027-01-04 23:59' },
  { username: 'yikang_dental', company: '广州颐康数字化口腔门诊', short: '颐康口腔', contact: '何院长', phone: '13922187402', industry: '医疗健康', plan: 'pro', state: 'active', credits: 78300, frozen: 160, todayPub: 42, totalPub: 5120, sites: 5, media: 8, expires: '2027-04-18 23:59' },
  { username: 'qinghe_food', company: '厦门青禾餐饮连锁管理', short: '青禾餐饮', contact: '吴昊', phone: '15959241183', industry: '餐饮连锁', plan: 'trial', state: 'trial', credits: 2180, frozen: 0, todayPub: 12, totalPub: 48, sites: 1, media: 2, expires: '2027-01-06 18:00' },
  { username: 'zhongke_solar', company: '无锡中科光伏储能设备', short: '中科储能', contact: '顾工', phone: '13961783301', industry: '新能源', plan: 'flagship', state: 'active', credits: 298400, frozen: 960, todayPub: 118, totalPub: 14900, sites: 15, media: 19, expires: '2027-10-10 23:59' },
  { username: 'lanhai_soft', company: '南京蓝海工业软件科技', short: '蓝海软件', contact: '沈哲', phone: '13770654418', industry: '企业软件', plan: 'trial', state: 'trial', credits: 2840, frozen: 0, todayPub: 8, totalPub: 22, sites: 1, media: 3, expires: '2027-01-05 14:30' },
  { username: 'hongda_pack', company: '东莞宏达环保包装制品', short: '宏达包装', contact: '刘强', phone: '13686025519', industry: '工业制造', plan: 'standard', state: 'expired', credits: 410, frozen: 0, todayPub: 0, totalPub: 1890, sites: 3, media: 4, expires: '2026-12-20 23:59' },
  { username: 'xingyu_travel', company: '昆明行屿定制文旅有限公司', short: '行屿文旅', contact: '杨舒', phone: '13888192044', industry: '文旅酒旅', plan: 'standard', state: 'active', credits: 35900, frozen: 0, todayPub: 26, totalPub: 2410, sites: 2, media: 7, expires: '2027-07-08 23:59' },
  { username: 'boya_ip', company: '武汉博雅知识产权代理', short: '博雅知产', contact: '宋明辉', phone: '13971048832', industry: '企服财税', plan: 'pro', state: 'active', credits: 112000, frozen: 320, todayPub: 53, totalPub: 6340, sites: 8, media: 11, expires: '2027-06-12 23:59' },
  { username: 'jiuzhou_cold', company: '郑州九州冷链仓储设备', short: '九州冷链', contact: '赵鹏', phone: '13598014729', industry: '工业制造', plan: 'standard', state: 'disabled', credits: 0, frozen: 0, todayPub: 0, totalPub: 940, sites: 2, media: 2, expires: '2026-11-15 23:59' },
  { username: 'weilai_auto', company: '重庆蔚徕汽车零部件制造', short: '蔚徕汽配', contact: '蒋涛', phone: '13629741088', industry: '汽车配件', plan: 'pro', state: 'active', credits: 143600, frozen: 720, todayPub: 77, totalPub: 8920, sites: 9, media: 13, expires: '2027-08-29 23:59' },
  { username: 'mingde_arch', company: '西安明德建筑工程设计院', short: '明德设计', contact: '韩峰', phone: '13891826640', industry: '建筑工程', plan: 'standard', state: 'active', credits: 28700, frozen: 0, todayPub: 21, totalPub: 1980, sites: 3, media: 5, expires: '2027-03-25 23:59' },
  { username: 'yunfan_hr', company: '宁波云帆灵活用工服务', short: '云帆人力', contact: '邵佳', phone: '13757429901', industry: '企服财税', plan: 'trial', state: 'trial', credits: 1650, frozen: 0, todayPub: 15, totalPub: 61, sites: 1, media: 2, expires: '2027-01-04 20:00' },
  { username: 'taihe_agro', company: '潍坊泰禾现代农业装备', short: '泰禾农机', contact: '王海涛', phone: '13953618824', industry: '现代农业', plan: 'standard', state: 'expired', credits: 120, frozen: 0, todayPub: 0, totalPub: 1450, sites: 2, media: 3, expires: '2026-12-26 23:59' },
  { username: 'chenxi_med', company: '长沙晨曦康复医疗器械', short: '晨曦医疗', contact: '彭莉', phone: '13873145590', industry: '医疗健康', plan: 'pro', state: 'expiring', credits: 14200, frozen: 0, todayPub: 31, totalPub: 4290, sites: 5, media: 8, expires: '2027-01-06 23:59' },
  { username: 'haichuan_chem', company: '青岛海川特种新材料', short: '海川新材', contact: '崔志强', phone: '13605327198', industry: '化工新材', plan: 'flagship', state: 'active', credits: 319000, frozen: 1120, todayPub: 129, totalPub: 15780, sites: 16, media: 20, expires: '2027-10-22 23:59' },
  { username: 'juxin_laser', company: '济南聚鑫光纤激光切割机', short: '聚鑫激光', contact: '孙磊', phone: '13589023411', industry: '工业制造', plan: 'pro', state: 'active', credits: 88900, frozen: 400, todayPub: 58, totalPub: 6810, sites: 7, media: 10, expires: '2027-05-14 23:59' },
  { username: 'anxin_clean', company: '合肥安心洁净室净化工程', short: '安心净化', contact: '方敏', phone: '13955182034', industry: '建筑工程', plan: 'standard', state: 'active', credits: 47200, frozen: 0, todayPub: 24, totalPub: 2630, sites: 3, media: 6, expires: '2027-07-19 23:59' },
  { username: 'star_display', company: '深圳星耀商用显示大屏', short: '星耀商显', contact: '罗文博', phone: '18575503392', industry: '电子硬件', plan: 'pro', state: 'disabled', credits: 3400, frozen: 0, todayPub: 0, totalPub: 1120, sites: 4, media: 5, expires: '2027-02-10 23:59' },
]

function buildInitialClients(): MockClient[] {
  return SAMPLE_COMPANIES.map((c, idx) => {
    const plan = PLAN_CATALOG.find((p) => p.code === c.plan)!
    return {
      id: 1001 + idx,
      username: c.username,
      companyName: c.company,
      companyShortName: c.short,
      contactName: c.contact,
      phone: c.phone,
      industry: c.industry,
      website: `https://www.${c.username.replace('_', '')}.cn`,
      address: `${c.company.slice(0, 2)}市高新技术产业开发区星辰大道 ${18 + idx} 号`,
      planCode: plan.code,
      planName: plan.name,
      state: c.state,
      websiteUsed: c.sites,
      websiteLimit: plan.websiteLimit,
      mediaAccountCount: c.media,
      dailyPublishQuota: plan.dailyPublishQuota,
      todayPublished: c.todayPub,
      totalPublished: c.totalPub,
      creditsBalance: c.credits,
      creditsFrozen: c.frozen,
      creditsConsumed: Math.round(c.totalPub * 28.5),
      allowWebPublish: plan.allowWebPublish,
      allowDesktopPublish: plan.allowDesktopPublish,
      allowCustomModel: plan.code === 'flagship' || plan.code === 'pro',
      allowCustomStorage: plan.code === 'flagship',
      startedAt: '2026-06-15 10:00',
      expiresAt: c.expires,
      lastLoginAt: `12-31 ${String(8 + (idx % 12)).padStart(2, '0')}:${String((idx * 13) % 60).padStart(2, '0')}`,
      platformLimits: {
        baijiahao: plan.code === 'flagship' ? 20 : 8,
        wechat_mp: plan.code === 'flagship' ? 10 : 5,
        toutiao: 10,
        sohu: 5,
        netease: 6,
        meipian: 3,
      },
      logs: [
        {
          id: `log-${idx}-1`,
          action: '开户开通套餐',
          operator: '林管理员',
          beforePlan: '无',
          afterPlan: plan.name,
          reason: '企业签约正式开通全渠道内容引擎',
          createdAt: '2026-06-15 10:02:18',
        },
      ],
    }
  })
}

function build24hSlots(seed: number, coolingHour?: number, downHour?: number): TrackerSlot[] {
  return Array.from({ length: 24 }, (_, h) => {
    const hourStr = `${String(h).padStart(2, '0')}:00 - ${String(h).padStart(2, '0')}:59`
    if (downHour === h) {
      return {
        key: `${seed}-${h}`,
        status: 'down',
        label: `${hourStr} · 上游超时熔断`,
        detail: '成功率 64.2% · 已自动切流至备用通道',
      }
    }
    if (coolingHour === h || (coolingHour !== undefined && h === coolingHour + 1)) {
      return {
        key: `${seed}-${h}`,
        status: 'degraded',
        label: `${hourStr} · 429 速率限制冷却`,
        detail: '成功率 94.8% · 平均首字响应 1,420ms',
      }
    }
    const rate = (99.4 + ((seed + h) % 6) * 0.1).toFixed(1)
    const latency = 420 + ((seed * 37 + h * 29) % 310)
    return {
      key: `${seed}-${h}`,
      status: 'operational',
      label: `${hourStr} · 运行正常`,
      detail: `成功率 ${rate}% · 平均耗时 ${latency}ms`,
    }
  })
}

function buildInitialChannels(): ModelChannelItem[] {
  return [
    {
      id: 'ch-doubao-lite',
      name: '火山方舟 · 默认主力生成池 A',
      provider: '豆包 / 火山方舟',
      modelCode: 'doubao-seed-2-1-lite-260915',
      roleLabel: '长文主力',
      enabled: true,
      cooling: false,
      inputPriceRmb: 0.8,
      outputPriceRmb: 2.7,
      dailyQuotaRmb: 300,
      usedTodayRmb: 258.4,
      todayCalls: 4820,
      successRate: 99.6,
      avgLatencyMs: 540,
      slots24h: build24hSlots(1),
    },
    {
      id: 'ch-deepseek-v4',
      name: 'DeepSeek 官方直连 · 深度推理池',
      provider: 'DeepSeek',
      modelCode: 'deepseek-v4-pro',
      roleLabel: '深度写作 / 审校',
      enabled: true,
      cooling: true,
      inputPriceRmb: 2.0,
      outputPriceRmb: 8.0,
      dailyQuotaRmb: 200,
      usedTodayRmb: 164.2,
      todayCalls: 2190,
      successRate: 98.4,
      avgLatencyMs: 920,
      slots24h: build24hSlots(2, 14),
    },
    {
      id: 'ch-deepseek-flash',
      name: 'DeepSeek Flash · 热点匹配高速池',
      provider: 'DeepSeek',
      modelCode: 'deepseek-flash',
      roleLabel: '热点雷达 / 标题拓词',
      enabled: true,
      cooling: false,
      inputPriceRmb: 0.04,
      outputPriceRmb: 8.0,
      dailyQuotaRmb: 120,
      usedTodayRmb: 42.8,
      todayCalls: 6410,
      successRate: 99.9,
      avgLatencyMs: 310,
      slots24h: build24hSlots(3),
    },
    {
      id: 'ch-qwen-plus',
      name: '阿里云百炼 · 通义千问灾备池',
      provider: '通义千问 / 百炼',
      modelCode: 'qwen-plus',
      roleLabel: '多平台改写备援',
      enabled: true,
      cooling: false,
      inputPriceRmb: 0.8,
      outputPriceRmb: 2.0,
      dailyQuotaRmb: 150,
      usedTodayRmb: 39.6,
      todayCalls: 1120,
      successRate: 99.7,
      avgLatencyMs: 610,
      slots24h: build24hSlots(4),
    },
    {
      id: 'ch-kimi-32k',
      name: 'Moonshot · 知识库长文档解析池',
      provider: 'Kimi / Moonshot',
      modelCode: 'moonshot-v1-32k',
      roleLabel: '企业档案萃取',
      enabled: false,
      cooling: false,
      inputPriceRmb: 12.0,
      outputPriceRmb: 12.0,
      dailyQuotaRmb: 100,
      usedTodayRmb: 8.5,
      todayCalls: 94,
      successRate: 96.8,
      avgLatencyMs: 1180,
      slots24h: build24hSlots(5, 9, 10),
    },
  ]
}

export function generateTrendSeries(days: 7 | 14 | 30) {
  const end = new Date(2026, 11, 31)
  return Array.from({ length: days }, (_, idx) => {
    const d = new Date(end)
    d.setDate(end.getDate() - (days - 1 - idx))
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const web = Math.round(
      640 + (idx / days) * 260 + Math.sin(idx * 0.85) * 95 + Math.cos(idx * 0.4) * 45
    )
    const media = Math.round(
      420 + (idx / days) * 190 + Math.sin(idx * 0.75 + 1.1) * 70
    )
    const failed = Math.max(4, Math.round(14 + Math.sin(idx * 1.3) * 8))
    const total = web + media
    const rate = (((total - failed) / total) * 100).toFixed(1)
    return {
      date: `${mm}/${dd}`,
      primary: web,
      secondary: media,
      extraLabel: `总计 ${total.toLocaleString('zh-CN')} 篇 · 成功率 ${rate}%`,
    }
  })
}

interface PreviewMockState {
  adminUser: {
    name: string
    role: string
    email: string
  }
  isLoggedIn: boolean
  clients: MockClient[]
  channels: ModelChannelItem[]
  promptConfig: PromptInstructionConfig
  storageConfig: StorageConfigState
  login: (username?: string) => void
  logout: () => void
  createClient: (payload: {
    username: string
    companyName: string
    companyShortName: string
    contactName: string
    phone: string
    industry: string
    website: string
    address: string
    planCode: PlanCode
  }) => void
  updateClientProfile: (
    id: number,
    patch: Partial<
      Pick<
        MockClient,
        | 'companyName'
        | 'companyShortName'
        | 'contactName'
        | 'phone'
        | 'industry'
        | 'website'
        | 'address'
        | 'state'
        | 'allowWebPublish'
        | 'allowDesktopPublish'
        | 'allowCustomModel'
        | 'allowCustomStorage'
        | 'websiteLimit'
        | 'dailyPublishQuota'
      >
    >
  ) => void
  renewClientPlan: (id: number, planCode: PlanCode, reason: string) => void
  adjustClientCredits: (id: number, delta: number, remark: string) => void
  updateClientPlatformLimits: (id: number, limits: Record<string, number>) => void
  toggleClientStatus: (id: number) => void
  deleteClients: (ids: number[]) => void
  toggleChannel: (id: string) => void
  updateChannelQuota: (id: string, dailyQuotaRmb: number) => void
  savePromptConfig: (cfg: PromptInstructionConfig) => void
  saveStorageConfig: (cfg: StorageConfigState) => void
  resetAllMockData: () => void
}

export const useMockStore = create<PreviewMockState>()(
  persist(
    (set) => ({
      adminUser: {
        name: '林管理员',
        role: '平台超级管理员',
        email: 'admin@getfa.cn',
      },
      isLoggedIn: true,
      clients: buildInitialClients(),
      channels: buildInitialChannels(),
      promptConfig: {
        industry: '工业制造',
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
        pathPrefix: 'materials/2026/',
        maxFileMb: 15,
        forceHttps: true,
      },
      login: (username) =>
        set((s) => ({
          isLoggedIn: true,
          adminUser: {
            ...s.adminUser,
            name: username?.trim() || '林管理员',
          },
        })),
      logout: () => set({ isLoggedIn: false }),
      createClient: (payload) =>
        set((s) => {
          const plan =
            PLAN_CATALOG.find((p) => p.code === payload.planCode) || PLAN_CATALOG[1]!
          const nextId = Math.max(1000, ...s.clients.map((c) => c.id)) + 1
          const newClient: MockClient = {
            id: nextId,
            username: payload.username,
            companyName: payload.companyName || payload.username,
            companyShortName: payload.companyShortName || payload.companyName.slice(0, 4),
            contactName: payload.contactName || '未填',
            phone: payload.phone || '—',
            industry: payload.industry || '通用企业',
            website: payload.website || '',
            address: payload.address || '',
            planCode: plan.code,
            planName: plan.name,
            state: plan.code === 'trial' ? 'trial' : 'active',
            websiteUsed: 0,
            websiteLimit: plan.websiteLimit,
            mediaAccountCount: 0,
            dailyPublishQuota: plan.dailyPublishQuota,
            todayPublished: 0,
            totalPublished: 0,
            creditsBalance: plan.includedCredits,
            creditsFrozen: 0,
            creditsConsumed: 0,
            allowWebPublish: plan.allowWebPublish,
            allowDesktopPublish: plan.allowDesktopPublish,
            allowCustomModel: plan.code !== 'trial',
            allowCustomStorage: plan.code === 'flagship',
            startedAt: '2026-12-31 22:00',
            expiresAt: plan.code === 'trial' ? '2027-01-07 22:00' : '2027-12-31 23:59',
            lastLoginAt: '从未登录',
            platformLimits: {
              baijiahao: 5,
              wechat_mp: 5,
              toutiao: 5,
              sohu: 5,
              netease: 5,
              meipian: 3,
            },
            logs: [
              {
                id: `log-${nextId}-init`,
                action: '后台新建开户',
                operator: s.adminUser.name,
                beforePlan: '无',
                afterPlan: plan.name,
                reason: '管理后台手工创建客户并下发初始权益',
                createdAt: '2026-12-31 22:00:00',
              },
            ],
          }
          return { clients: [newClient, ...s.clients] }
        }),
      updateClientProfile: (id, patch) =>
        set((s) => ({
          clients: s.clients.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        })),
      renewClientPlan: (id, planCode, reason) =>
        set((s) => {
          const plan = PLAN_CATALOG.find((p) => p.code === planCode)
          if (!plan) return s
          return {
            clients: s.clients.map((c) => {
              if (c.id !== id) return c
              const log: ClientAuditLog = {
                id: `log-${Date.now()}`,
                action: '开通 / 续费套餐',
                operator: s.adminUser.name,
                beforePlan: c.planName,
                afterPlan: plan.name,
                reason,
                createdAt: '2026-12-31 22:10:00',
              }
              return {
                ...c,
                planCode: plan.code,
                planName: plan.name,
                state: plan.code === 'trial' ? 'trial' : 'active',
                websiteLimit: plan.websiteLimit,
                dailyPublishQuota: plan.dailyPublishQuota,
                allowWebPublish: plan.allowWebPublish,
                allowDesktopPublish: plan.allowDesktopPublish,
                expiresAt: '2027-12-31 23:59',
                logs: [log, ...c.logs],
              }
            }),
          }
        }),
      adjustClientCredits: (id, delta, _remark) =>
        set((s) => ({
          clients: s.clients.map((c) =>
            c.id === id
              ? { ...c, creditsBalance: Math.max(0, c.creditsBalance + delta) }
              : c
          ),
        })),
      updateClientPlatformLimits: (id, limits) =>
        set((s) => ({
          clients: s.clients.map((c) =>
            c.id === id ? { ...c, platformLimits: limits } : c
          ),
        })),
      toggleClientStatus: (id) =>
        set((s) => ({
          clients: s.clients.map((c) =>
            c.id === id
              ? {
                  ...c,
                  state: c.state === 'disabled' ? 'active' : 'disabled',
                }
              : c
          ),
        })),
      deleteClients: (ids) =>
        set((s) => ({
          clients: s.clients.filter((c) => !ids.includes(c.id)),
        })),
      toggleChannel: (id) =>
        set((s) => ({
          channels: s.channels.map((ch) =>
            ch.id === id ? { ...ch, enabled: !ch.enabled } : ch
          ),
        })),
      updateChannelQuota: (id, dailyQuotaRmb) =>
        set((s) => ({
          channels: s.channels.map((ch) =>
            ch.id === id ? { ...ch, dailyQuotaRmb } : ch
          ),
        })),
      savePromptConfig: (cfg) => set({ promptConfig: cfg }),
      saveStorageConfig: (cfg) => set({ storageConfig: cfg }),
      resetAllMockData: () =>
        set({
          clients: buildInitialClients(),
          channels: buildInitialChannels(),
        }),
    }),
    {
      name: 'getfa-system-dashboard-preview-v2',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
)
