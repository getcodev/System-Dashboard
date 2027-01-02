/**
 * Getfa（星辰发）总管理后台 1:1 真实后端同构数据契约层
 * 权威真相源：D:\www\getfa\apps\shared\src\contracts.ts & apps\server\src\**\*.controller.ts (@f745401)
 * 数据库兼容红线：主仓联调锁死 MySQL 5.7.26 (InnoDB / utf8mb4_unicode_ci)，全仓零 MySQL 8 专有语法假设。
 */

export const API_ERROR_CODE = {
  UNAUTHORIZED: 'UNAUTHORIZED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  ACCOUNT_DISABLED: 'ACCOUNT_DISABLED',
  FORBIDDEN: 'FORBIDDEN',
  REALM_MISMATCH: 'REALM_MISMATCH',
  MEMBERSHIP_EXPIRED: 'MEMBERSHIP_EXPIRED',
  WEB_PUBLISH_GATE: 'WEB_PUBLISH_GATE',
  DESKTOP_PUBLISH_GATE: 'DESKTOP_PUBLISH_GATE',
  REALNAME_AUTH_REQUIRED: 'REALNAME_AUTH_REQUIRED',
  FEATURE_NOT_INCLUDED: 'FEATURE_NOT_INCLUDED',
  CUSTOM_MODEL_NOT_ALLOWED: 'CUSTOM_MODEL_NOT_ALLOWED',
  CUSTOM_STORAGE_NOT_ALLOWED: 'CUSTOM_STORAGE_NOT_ALLOWED',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  PLUGIN_NOT_UNLOCKED: 'PLUGIN_NOT_UNLOCKED',
  PLUGIN_TRIAL_EXHAUSTED: 'PLUGIN_TRIAL_EXHAUSTED',
  HOT_TOPIC_COOLDOWN: 'HOT_TOPIC_COOLDOWN',
  HOT_TOPIC_DAILY_LIMIT: 'HOT_TOPIC_DAILY_LIMIT',
  INSUFFICIENT_CREDITS: 'INSUFFICIENT_CREDITS',
  CREDIT_ACCOUNT_FROZEN: 'CREDIT_ACCOUNT_FROZEN',
  DUPLICATE_IDEMPOTENCY_KEY: 'DUPLICATE_IDEMPOTENCY_KEY',
  PLATFORM_MODEL_UNAVAILABLE: 'PLATFORM_MODEL_UNAVAILABLE',
  PLATFORM_STORAGE_UNAVAILABLE: 'PLATFORM_STORAGE_UNAVAILABLE',
  STORAGE_QUOTA_EXCEEDED: 'STORAGE_QUOTA_EXCEEDED',
  REVISION_CONFLICT: 'REVISION_CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
} as const

export type ApiErrorCode = (typeof API_ERROR_CODE)[keyof typeof API_ERROR_CODE]

export interface ApiEnvelope<T = unknown> {
  code: number
  errorCode?: ApiErrorCode | string
  message: string
  data: T
  trackId?: string
}

export interface PageParams {
  page?: number
  pageSize?: number
}

export interface PageResult<T> {
  list: T[]
  total: number
  page?: number
  pageSize?: number
}

/* ==================== 1. 认证与 RBAC 权限契约 ==================== */

export interface AdminRoleBrief {
  id: number
  name: string
  code: string
}

export interface AdminSessionProfile {
  id: number
  username: string
  phone: string | null
  realm: 'admin'
  isSuperAdmin: boolean
  roles: AdminRoleBrief[]
  permissions: string[]
  lastLoginAt: string | null
  lastLoginIp: string | null
}

export interface AdminLoginDto {
  username: string
  password: string
}

export interface AdminLoginResponse {
  accessToken: string
  admin: AdminSessionProfile
}

/* ==================== 2. 控制台总览 & 运营统计契约 ==================== */

export type StatsRangeKey =
  | '24h'
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'last_week'
  | '7d'
  | '14d'
  | '15d'
  | '30d'
  | 'this_month'
  | 'last_month'

export const STATS_RANGE_OPTIONS: ReadonlyArray<{
  value: StatsRangeKey
  label: string
}> = [
  { value: 'today', label: '今日' },
  { value: 'yesterday', label: '昨日' },
  { value: '24h', label: '近24小时' },
  { value: 'this_week', label: '本周' },
  { value: '7d', label: '近7天' },
  { value: '14d', label: '近14天' },
  { value: '30d', label: '近30天' },
  { value: 'this_month', label: '本月' },
  { value: 'last_month', label: '上月' },
]

export type DashboardTrendRange = '7d' | '14d' | '30d' | 'this_month'

export interface DashboardPendingAuthItem {
  id: number
  userId: number
  customerName: string
  subjectName: string
  subjectMismatch: boolean
  authType: 'enterprise' | 'personal'
  industry: 'lawyer' | 'doctor' | null
  submittedAt: string | null
}

export interface DashboardOverviewResponse {
  refreshedAt: string
  trendRange: DashboardTrendRange
  trendRangeLabel: string
  canViewAuthDetail: boolean
  alerts: {
    pendingAuthentications: number
    recentPublishFailures24h: number
    modelAlertsCount: number
    expiringMemberships7d: number
  }
  kpis: {
    users: { total: number; todayNew: number; enabled: number }
    memberships: { activePaid: number; trial: number; expired: number }
    todayPublishing: {
      totalSucceeded: number
      websiteSucceeded: number
      selfMediaSucceeded: number
      failed: number
      successRate: number
      runningTasks: number
    }
    todayModel: {
      calls: number
      successRate: number
      totalTokens: number
      estimatedCostRmb: number
    }
    credits: {
      todayConsumed: number
      totalBalance: number
      totalFrozen: number
      totalConsumed: number
    }
  }
  publishTrend: Array<{
    date: string
    websiteSucceeded: number
    selfMediaSucceeded: number
    totalSucceeded: number
    failed: number
    successRate: number
  }>
  costCreditTrend: Array<{
    date: string
    modelCostRmb: number
    totalTokens: number
    creditsConsumed: number
  }>
  planDistribution: Array<{ name: string; value: number }>
  pendingAuthPreview: DashboardPendingAuthItem[]
  runtimeSnapshot: {
    runningWebBatches: number
    runningSmTasks: number
    mediaAccountsNormal: number
    mediaAccountsAbnormal: number
    enabledChannels: number
    coolingChannels: number
    coolingCredentials: number
    quotaHighCredentials: number
  }
}

export interface ArticleStatsSummaryBlock {
  totalArticles: number
  publishedSucceeded: number
  generateFailed: number
  publishFailed: number
  successRate: number
  totalTokens: number
  estimatedCostRmb: number
}

export interface ArticleStatsPlatformRow {
  platform: string
  label: string
  bizType: 'website' | 'self_media'
  bizLabel: string
  total: number
  succeeded: number
  generateFailed: number
  publishFailed: number
  failed: number
  pendingGenerate: number
  pendingReview: number
  pendingPublish: number
  processing: number
  successRate: number
}

export interface ArticleStatsQueueSuggestion {
  bizType: 'website' | 'self_media'
  label: string
  pendingGenerate: number
  pendingReview: number
  pendingPublish: number
  pausedBlocked: number
  overdue: number
  processing: number
  lastHourSucceeded: number
  suggestion: string
}

export interface ArticleFailureReasonRow {
  bizType: 'website' | 'self_media'
  bizLabel: string
  stage: 'generate' | 'publish'
  platform: string
  platformLabel: string
  reason: string
  rawReason: string
  suggestion: string
  count: number
  lastOccurredAt: string
}

export interface ArticleStatsOverviewResponse {
  range: StatsRangeKey
  rangeLabel: string
  from: string
  to: string
  refreshedAt: string
  summary: ArticleStatsSummaryBlock
  websiteSummary: ArticleStatsSummaryBlock
  selfMediaSummary: ArticleStatsSummaryBlock
  platformRows: ArticleStatsPlatformRow[]
  queueSuggestions: ArticleStatsQueueSuggestion[]
  tokenByBiz: Array<{
    bizType: 'website' | 'self_media'
    label: string
    callCount: number
    successCalls: number
    inputTokens: number
    outputTokens: number
    totalTokens: number
    creditsCost: number
    estimatedCostRmb: number
  }>
  failureReasonCharts: {
    generate: Array<{ name: string; value: number }>
    publish: Array<{ name: string; value: number }>
  }
  generateFailureReasons: ArticleFailureReasonRow[]
  publishFailureReasons: ArticleFailureReasonRow[]
  dailyTrend: Array<{
    date: string
    total: number
    websiteTotal: number
    websiteSucceeded: number
    websiteGenFailed: number
    websitePubFailed: number
    selfMediaTotal: number
    selfMediaSucceeded: number
    selfMediaGenFailed: number
    selfMediaPubFailed: number
    failed: number
  }>
  modelCostRows: Array<{
    providerScope: string
    channelId: string
    channelName: string
    provider: string
    modelCode: string
    callCount: number
    successCount: number
    successRate: number
    inputTokens: number
    outputTokens: number
    totalTokens: number
    estimatedCostRmb: number
    avgDurationMs: number
  }>
}

export interface ArticleDrilldownQuery {
  range?: StatsRangeKey
  bizType?: 'website' | 'self_media'
  platform?: string
  status?: string
  reason?: string
  sortBy?: 'updatedAt' | 'scheduledAt' | 'publishedAt'
  sortOrder?: 'ASC' | 'DESC'
  page?: number
  pageSize?: number
}

export interface ArticleDrilldownItem {
  id: number
  refUid: string
  recordUid: string | null
  taskUid: string
  articleUid: string | null
  bizType: 'website' | 'self_media'
  bizLabel: string
  stage: 'generate' | 'publish'
  platform: string
  platformLabel: string
  accountOrTarget: string
  userId: number
  username: string
  title: string
  status: string
  scheduledAt: string | null
  publishedAt: string | null
  updatedAt: string
  errorCode: string | null
  errorMessage: string | null
  suggestion: string | null
  publishedUrl: string | null
  hasBody: boolean
}

export interface ArticleDrilldownResponse extends PageResult<ArticleDrilldownItem> {
  canReset: boolean
}

export interface ResetFailuresDto {
  range?: StatsRangeKey
  bizType: 'website' | 'self_media'
  stage: 'generate' | 'publish'
  mode: 'selected' | 'all'
  ids?: number[]
  platform?: string
  reason?: string
}

export interface ResetFailuresResponse {
  affected: number
  resetToGenerate: number
  resetToPublish: number
}

export interface ArticlePreviewResponse {
  title: string
  bodyHtml: string
  publishedUrl: string | null
  bizLabel: string
  platformLabel: string
  accountOrTarget: string
  status: string
  publishedAt: string | null
}

export type ModelStatsScope = 'platform' | 'all' | 'custom'

export interface ModelStatsBizRow {
  bizKey: string
  bizLabel: string
  calls: number
  successCalls: number
  failedCalls: number
  successRate: number
  promptTokens: number
  completionTokens: number
  totalTokens: number
  estimatedCostRmb: number
  costShare: number
  tokenShare: number
  avgTokens: number
  avgCostRmb: number
  avgLatencyMs: number | null
  callChangePct: number | null
  tokenChangePct: number | null
  costChangePct: number | null
}

export interface ModelStatsInsightCard {
  key: 'highest_cost' | 'fastest_growth' | 'high_concentration'
  tone: 'info' | 'warn'
  title: string
  headline: string
  detail: string
}

export interface ModelStatsOverviewResponse {
  range: StatsRangeKey
  rangeLabel: string
  scope: ModelStatsScope
  from: string
  to: string
  refreshedAt: string
  scopeNotice: string
  summary: {
    calls: number
    successCalls: number
    failedCalls: number
    successRate: number
    promptTokens: number
    completionTokens: number
    totalTokens: number
    promptShare: number
    completionShare: number
    estimatedCostRmb: number
    avgTokens: number
    avgCostRmb: number
    avgLatencyMs: number | null
    callChangePct: number | null
    tokenChangePct: number | null
    costChangePct: number | null
    previousCalls: number
    previousTokens: number
    previousCostRmb: number
  }
  channelHealth: {
    totalChannels: number
    enabledChannels: number
    coolingChannels: number
    enabledCredentials: number
    coolingCredentials: number
    quotaAlertCount: number
    alerts: Array<{
      id: string
      name: string
      providerCode: string
      providerLabel: string
      dailyQuota: number
      usedToday: number
      usagePct: number
      cooling: boolean
    }>
  }
  insights: ModelStatsInsightCard[]
  dailyTrend: Array<{
    date: string
    calls: number
    totalTokens: number
    estimatedCostRmb: number
    byBiz: Record<string, number>
  }>
  byBusiness: ModelStatsBizRow[]
  byModel: Array<{
    provider: string
    providerLabel: string
    providerScope: string
    modelCode: string
    calls: number
    successCalls: number
    failedCalls: number
    successRate: number
    promptTokens: number
    completionTokens: number
    totalTokens: number
    estimatedCostRmb: number
    avgTokens: number
    avgCostRmb: number
    avgLatencyMs: number | null
  }>
  topFailures: Array<{
    errorCode: string
    provider: string
    providerLabel: string
    modelCode: string
    reason: string
    rawReason: string
    suggestion: string
    count: number
    lastOccurredAt: string | null
  }>
}

/* ==================== 3. 客户端 16 页菜单树 & 14 自媒体平台元数据 ==================== */

export interface ClientMenuGroupItem {
  key: string
  title: string
  path: string
}

export interface ClientMenuGroup {
  key: string
  title: string
  items: readonly ClientMenuGroupItem[]
}

export const CLIENT_MENU_GROUPS: readonly ClientMenuGroup[] = [
  {
    key: 'basic',
    title: '基础信息',
    items: [{ key: 'company_profile', title: '企业资料', path: '/user/company_profile' }],
  },
  {
    key: 'content_strategy',
    title: '内容策略',
    items: [
      { key: 'training_words', title: '关键词策略', path: '/user/training_words' },
      { key: 'materials', title: '素材中心', path: '/user/materials' },
      { key: 'content_knowledge', title: '知识库', path: '/user/content_knowledge' },
      { key: 'article_instructions', title: '文章指令', path: '/user/article_instructions' },
    ],
  },
  {
    key: 'website_publishing',
    title: '网站发布',
    items: [
      { key: 'website', title: '网站管理', path: '/user/website' },
      { key: 'publish_tasks_new', title: '新建发布', path: '/user/publish_tasks/new' },
      { key: 'publish_tasks', title: '发布队列', path: '/user/publish_tasks' },
      { key: 'publish_records', title: '发布记录', path: '/user/publish_records' },
    ],
  },
  {
    key: 'self_media',
    title: '自媒体分发',
    items: [
      { key: 'self_media_accounts', title: '账号授权', path: '/user/self_media/accounts' },
      { key: 'self_media_tasks', title: '内容发布', path: '/user/self_media/tasks' },
      { key: 'self_media_records', title: '发布记录', path: '/user/self_media/records' },
      { key: 'self_media_manual', title: '手动发布', path: '/user/self_media/manual' },
    ],
  },
  {
    key: 'system_config',
    title: '系统配置',
    items: [
      { key: 'oss', title: '对象存储', path: '/user/system_config/oss' },
      { key: 'article_model', title: '文章模型', path: '/user/system_config/article_model' },
    ],
  },
] as const

export const ALL_CLIENT_MENU_KEYS: string[] = CLIENT_MENU_GROUPS.flatMap((g) =>
  g.items.map((it) => it.key)
)

export interface ClientMenuPreset {
  key: 'all' | 'website_only' | 'self_media_only'
  label: string
  menuKeys: string[]
}

export const CLIENT_MENU_PRESETS: readonly ClientMenuPreset[] = [
  { key: 'all', label: '全渠道完整版', menuKeys: [...ALL_CLIENT_MENU_KEYS] },
  {
    key: 'website_only',
    label: '仅网站发布版',
    menuKeys: [
      'company_profile',
      'training_words',
      'materials',
      'content_knowledge',
      'article_instructions',
      'website',
      'publish_tasks_new',
      'publish_tasks',
      'publish_records',
      'oss',
      'article_model',
    ],
  },
  {
    key: 'self_media_only',
    label: '仅自媒体分发版',
    menuKeys: [
      'company_profile',
      'training_words',
      'materials',
      'content_knowledge',
      'article_instructions',
      'self_media_accounts',
      'self_media_tasks',
      'self_media_records',
      'self_media_manual',
      'oss',
      'article_model',
    ],
  },
]

export interface MediaBindPlatformMeta {
  key: string
  pid: number
  name: string
  supported: boolean
  defaultBindLimit: number
}

export const ALL_MEDIA_BIND_PLATFORMS: readonly MediaBindPlatformMeta[] = [
  { key: 'baijiahao', pid: 3, name: '百家号', supported: true, defaultBindLimit: 5 },
  { key: 'sohu', pid: 1, name: '搜狐号', supported: true, defaultBindLimit: 5 },
  { key: 'toutiao', pid: 2, name: '头条号', supported: true, defaultBindLimit: 5 },
  { key: 'wechat_mp', pid: 5, name: '公众号', supported: true, defaultBindLimit: 5 },
  { key: 'netease', pid: 4, name: '网易号', supported: true, defaultBindLimit: 5 },
  { key: 'meipian', pid: 10, name: '美篇', supported: true, defaultBindLimit: 5 },
  { key: 'bilibili', pid: 7, name: '哔哩哔哩', supported: false, defaultBindLimit: 1 },
  { key: 'ctrip', pid: 8, name: '携程网', supported: false, defaultBindLimit: 1 },
  { key: 'eastmoney', pid: 9, name: '东方财富网', supported: false, defaultBindLimit: 1 },
  { key: 'zhihu', pid: 11, name: '知乎', supported: false, defaultBindLimit: 1 },
  { key: 'xiaohongshu', pid: 12, name: '小红书', supported: false, defaultBindLimit: 1 },
  { key: 'kuaishou', pid: 13, name: '快手', supported: false, defaultBindLimit: 1 },
  { key: 'douyin', pid: 14, name: '抖音', supported: false, defaultBindLimit: 1 },
  { key: 'channels', pid: 15, name: '视频号', supported: false, defaultBindLimit: 1 },
] as const

export function buildDefaultPlatformLimits(): Record<string, number> {
  const out: Record<string, number> = {}
  for (const p of ALL_MEDIA_BIND_PLATFORMS) {
    if (p.supported) out[p.key] = p.defaultBindLimit
  }
  return out
}

/* ==================== 4. 终端客户管理 & 会员三态契约 ==================== */

export interface AdminUserSummary {
  total: number
  active: number
  trial: number
  expiring30d: number
  expired: number
  disabled: number
}

export interface AdminUserMembershipInfo {
  planId: number | null
  planName: string
  isDefaultTrial: boolean
  productId: number | null
  productName: string | null
  startedAt: string
  expiresAt: string
  websiteLimit: number
  dailyPublishQuota: number | null
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  allowWebPublishOverride: boolean | null
  allowDesktopPublishOverride: boolean | null
  allowCustomModel: boolean
  allowCustomStorage: boolean
  storageQuotaMb: number
  allowCustomModelOverride: boolean | null
  allowCustomStorageOverride: boolean | null
  storageQuotaMbOverride: number | null
  clientMenuCount: number
  clientMenuTotal: number
  updatedAt: string
  state: 'active' | 'trial' | 'expired'
}

export interface AdminUserListItem {
  id: number
  username: string
  agentId: number | null
  status: 'enabled' | 'disabled'
  createdAt: string
  phone: string | null
  registerIp: string | null
  loginCount: number
  lastLoginAt: string | null
  lastLoginIp: string | null
  companyName: string | null
  companyShortName: string | null
  contactName: string | null
  industryCategoryId: string | null
  website: string | null
  address: string | null
  mediaPlatformLimits: Record<string, number>
  hasLedgerRecords: boolean
  stats: {
    websiteCount: number
    mediaAccountCount: number
    todayPublishedCount: number
    totalPublishedCount: number
  }
  credits: {
    balance: number
    frozenBalance: number
    totalGranted: number
    totalConsumed: number
    status: 'active' | 'frozen'
  }
  membership: AdminUserMembershipInfo | null
}

export interface ListUsersQuery extends PageParams {
  keyword?: string
  username?: string
  phone?: string
  productId?: number
  membershipLevel?: string
  membershipState?: 'active' | 'trial' | 'expiring30d' | 'expired' | 'disabled' | 'missing'
}

export interface CreateUserDto {
  username: string
  password: string
  phone?: string
  companyName?: string
  companyShortName?: string
  contactName?: string
  industryCategoryId?: string | null
  website?: string | null
  address?: string | null
  planId?: number | null
}

export interface UpdateUserDto {
  phone?: string
  password?: string
  status?: 0 | 1
  companyName?: string
  companyShortName?: string
  contactName?: string
  industryCategoryId?: string | null
  website?: string | null
  address?: string | null
  planId?: number | null
  planChangeReason?: string
  membershipUpdatedAt?: string
}

export interface RenewMembershipDto {
  updatedAt: string
  planId?: number
  reason: string
}

export type AdjustMembershipField =
  | 'websiteLimit'
  | 'dailyPublishQuota'
  | 'expiresAt'
  | 'allowWebPublish'
  | 'allowDesktopPublish'
  | 'allowCustomModel'
  | 'allowCustomStorage'
  | 'storageQuotaMb'

/**
 * 修正 6 精确核准：1:1 对齐 apps/server/src/system/membership.controller.ts AdjustMembershipDto
 * 单次修改指定 field 并通过同名字段传递目标值（支持 null 恢复跟随套餐），携带 updatedAt 乐观锁与必填 reason。
 */
export interface AdjustMembershipDto {
  updatedAt: string
  reason: string
  field: AdjustMembershipField
  websiteLimit?: number
  dailyPublishQuota?: number | null
  expiresAt?: string
  allowWebPublish?: boolean | null
  allowDesktopPublish?: boolean | null
  allowCustomModel?: boolean | null
  allowCustomStorage?: boolean | null
  storageQuotaMb?: number | null
}

export interface MembershipSnapshot {
  planId: number | null
  planName: string
  expiresAt: string
  startedAt: string
  websiteLimit: number
  dailyPublishQuota: number | null
  allowWebPublish: boolean
  allowDesktopPublish?: boolean
  mediaPlatformLimits?: Record<string, number>
}

export interface MembershipLogItem {
  id: number
  userId: number
  changeType: 'plan_change' | 'renew' | 'adjust' | 'init'
  beforeSnapshot: MembershipSnapshot | null
  afterSnapshot: MembershipSnapshot
  operatorId: number | null
  operatorType: string
  operatorName: string
  reason: string
  createdAt: string
}

export interface PlatformLimitsDetailResponse {
  userId: number
  username: string
  limits: Record<string, number>
  boundCounts: Record<string, number>
  platforms: readonly MediaBindPlatformMeta[]
}

export interface ImpersonateTicketResponse {
  ticket: string
  expiresInSeconds: number
}

/* ==================== 5. 实名认证审核 (KYC) 契约 ==================== */

export type AuthenticationType = 'enterprise' | 'personal'
export type AuthenticationStatus = 'pending' | 'approved' | 'rejected' | 'returned'
export type AuthenticationIndustry = 'lawyer' | 'doctor'

export interface AdminAuthSummary {
  total: number
  pending: number
  approved: number
  rejected: number
  returned: number
}

export interface AdminAuthListItem {
  id: number
  userId: number
  agentId: number | null
  username: string
  customerName: string
  basicCompanyName: string
  subjectName: string
  subjectMismatch: boolean
  authType: AuthenticationType
  industry: AuthenticationIndustry | null
  status: AuthenticationStatus
  authVersion: number
  creditCode: string | null
  reviewReason: string
  reviewedByName: string | null
  reviewedAt: string | null
  submittedAt: string | null
  updatedAt: string | null
}

export interface AdminAuthRecord {
  id: number
  userId: number
  agentId: number | null
  authType: AuthenticationType
  status: AuthenticationStatus
  authVersion: number
  companyName: string | null
  creditCode: string | null
  legalRepresentative: string | null
  companyType: string | null
  establishDate: string | null
  businessTermStart: string | null
  businessTermEnd: string | null
  regCapital: string | null
  regCapitalCurrency: 'CNY' | 'USD' | string
  regAuthority: string | null
  regAddress: string | null
  businessScope: string | null
  businessLicenseDocId: string | null
  industry: AuthenticationIndustry | null
  personalName: string | null
  licenseNumber: string | null
  practiceOrganization: string | null
  personalDocIds: string[]
  documentCount: number
  agreedAt: string | null
  reviewReason: string
  reviewedBy: number | null
  reviewedByName: string | null
  reviewedAt: string | null
  submittedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminAuthSnapshot {
  authType: AuthenticationType
  status: string
  authVersion: number
  companyName?: string | null
  creditCode?: string | null
  legalRepresentative?: string | null
  companyType?: string | null
  establishDate?: string | null
  businessTermStart?: string | null
  businessTermEnd?: string | null
  regCapital?: string | null
  regCapitalCurrency?: string
  regAuthority?: string | null
  regAddress?: string | null
  businessScope?: string | null
  businessLicenseDocId?: string | null
  industry?: string | null
  personalName?: string | null
  licenseNumber?: string | null
  practiceOrganization?: string | null
  personalDocIds?: string[]
  reviewReason?: string | null
}

export interface AdminAuthLogItem {
  id: string
  authId: number
  action: 'submit' | 'resubmit' | 'approve' | 'reject' | 'return'
  authVersion: number
  actorType: 'client' | 'admin'
  actorId: number
  actorName: string
  reason: string
  before: AdminAuthSnapshot | null
  after: AdminAuthSnapshot | null
  createdAt: string
}

export interface AdminAuthDetailResponse {
  record: AdminAuthRecord
  customer: {
    userId: number
    username: string
    phone: string
    customerName: string
    basicCompanyName: string
  }
  subjectName: string
  subjectMismatch: boolean
  history: {
    list: AdminAuthLogItem[]
    total: number
    page: number
    pageSize: number
  }
}

export interface ListAuthenticationsQuery extends PageParams {
  userId?: string
  customerName?: string
  subjectName?: string
  authType?: string
  industry?: string
  status?: string
  startDate?: string
  endDate?: string
}

/* ==================== 6. 文章任务监控契约 ==================== */

export interface ArticleTaskSummary {
  total: number
  running: number
  paused: number
  finished: number
  stopped: number
}

export interface TaskModelPoolInfo {
  scope: 'platform' | 'custom'
  poolCode: string | null
  label: string
  detail: string | null
}

export interface TaskModelPoolOption {
  code: string
  name: string
  enabled: boolean
}

export interface AdminSelfMediaTaskItem {
  id: number
  taskUid: string
  userId: number
  username: string
  companyName: string | null
  name: string
  status: 'queued' | 'running' | 'paused' | 'finished' | 'stopped' | 'cancelled'
  releaseMode: string
  distributionMode: string
  dailyCount: number
  scheduleText: string
  nextRunAt: string | null
  platforms: string[]
  accountCount: number
  totalArticles: number
  generatedArticles: number
  publishedCount: number
  failedCount: number
  recordTotal: number
  queueCounts: Record<string, number>
  modelPool: TaskModelPoolInfo
  createdAt: string
  updatedAt: string
}

export interface AdminWebsiteTaskItem {
  id: number
  batchUid: string
  userId: number
  username: string
  companyName: string | null
  name: string
  channel: 'server' | 'desktop'
  status: 'queued' | 'running' | 'paused' | 'finished' | 'cancelled'
  releaseMode: string
  distributionMode: string
  perWebsiteCount: number
  plannedArticleCount: number
  scheduleText: string
  nextRunAt: string | null
  targetCount: number
  targetNames: string[]
  totalArticles: number
  generatedArticles: number
  pendingReviewCount: number
  publishedCount: number
  failedCount: number
  recordTotal: number
  queueCounts: Record<string, number>
  modelPool: TaskModelPoolInfo
  createdAt: string
  updatedAt: string
}

export interface AdminTaskArticleRecord {
  id: number
  recordUid: string
  platform: string
  accountNickname?: string
  targetName?: string
  columnName?: string
  status: string
  publishedUrl: string | null
  publishedAt: string | null
  errorCode: string | null
  errorMessage: string | null
}

export interface AdminTaskArticleDetail {
  id: number
  articleUid: string
  sequence: number
  cycleNo: number
  title: string | null
  status: string
  scheduledAt: string | null
  generatedAt: string | null
  rejectReason: string | null
  errorMessage: string | null
  records: AdminTaskArticleRecord[]
}

export interface AdminSelfMediaTaskDetail {
  task: {
    id: number
    taskUid: string
    userId: number
    username: string
    companyName: string | null
    name: string
    status: string
    releaseMode: string
    distributionMode: string
    dailyCount: number
    scheduleText: string
    modelPool: TaskModelPoolInfo
    nextRunAt: string | null
    lastRunAt: string | null
    createdAt: string
    updatedAt: string
    accounts: Array<{
      id: number
      platform: string
      nickname: string
      authStatus: string
      dailyLimit: number
    }>
    logs: Array<{ action: string; operatorName?: string; at: string; detail?: string }>
  }
  articles: AdminTaskArticleDetail[]
}

export interface AdminWebsiteTaskDetail {
  batch: {
    id: number
    batchUid: string
    userId: number
    username: string
    companyName: string | null
    name: string
    channel: 'server' | 'desktop'
    status: string
    releaseMode: string
    distributionMode: string
    perWebsiteCount: number
    plannedArticleCount: number
    scheduleText: string
    modelPool: TaskModelPoolInfo
    nextRunAt: string | null
    lastRunAt: string | null
    createdAt: string
    updatedAt: string
    targets: Array<{ name?: string; targetName?: string; columnName?: string }>
    logs: Array<{ action: string; operatorName?: string; at: string; detail?: string }>
  }
  articles: AdminTaskArticleDetail[]
}

export interface AdminPlatformAccountItem {
  id: number
  userId: number
  username: string
  companyName: string | null
  platform: string
  platformName: string
  platformAccountId: string
  nickname: string
  avatar: string | null
  homepageUrl: string | null
  authStatus: 'authorized' | 'expired' | 'unauthorized'
  authorizedAt: string | null
  expiresAt: string | null
  lastCheckedAt: string | null
  lastCheckError: string | null
  dailyLimit: number
  adminEnabled: boolean
  maxDailyLimit: number
  notes: string
  createdAt: string
  updatedAt: string
}

/* ==================== 7. 产品与会员套餐体系契约 ==================== */

export interface ProductItem {
  id: number
  code: string
  name: string
  groupName: string
  description: string
  sort: number
  enabled: boolean
  planCount: number
  enabledPlanCount: number
  clientCount: number
  createdAt: string
  updatedAt: string
}

export interface CreateProductDto {
  code: string
  name: string
  groupName?: string
  description?: string
  sort?: number
  enabled?: 0 | 1
}

export interface UpdateProductDto {
  code?: string
  name?: string
  groupName?: string | null
  description?: string | null
  sort?: number
  enabled?: 0 | 1
}

export interface ProductPlanItem {
  id: number
  productId: number | null
  productCode: string | null
  productName: string
  code: string
  name: string
  priceInCents: number
  durationMonths: number
  durationUnit: 'day' | 'month'
  durationValue: number
  includedWebsiteLimit: number
  dailyPublishQuota: number | null
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  allowCustomModel: boolean
  allowCustomStorage: boolean
  includedCredits: number
  storageQuotaMb: number
  clientMenuKeys: string[]
  includedPluginCodes: string[]
  clientMenuCount: number
  clientMenuTotal: number
  defaultMediaPlatformLimits: Record<string, number>
  hasCustomPlatformLimits: boolean
  extraQuotas: Record<string, unknown> | null
  description: string
  sort: number
  enabled: boolean
  isDefaultTrial: boolean
  clientCount: number
  createdAt: string
  updatedAt: string
}

export interface SavePlanDto {
  productId: number
  code: string
  name: string
  priceInCents: number
  durationUnit: 'day' | 'month'
  durationValue: number
  includedWebsiteLimit: number
  dailyPublishQuota: number | null
  allowWebPublish: boolean
  allowDesktopPublish: boolean
  allowCustomModel: boolean
  allowCustomStorage: boolean
  includedCredits: number
  storageQuotaMb: number
  clientMenuKeys: string[] | null
  includedPluginCodes: string[] | null
  defaultMediaPlatformLimits: Record<string, number> | null
  description?: string
  sort?: number
  enabled?: 0 | 1
}

/* ==================== 8. 算力明细账本契约（24 字段不可变流水） ==================== */

export const CREDIT_CHANGE_TYPE = {
  GRANT: 'grant',
  FREEZE: 'freeze',
  CONSUME: 'consume',
  RELEASE: 'release',
  REFUND: 'refund',
  ADJUST: 'adjust',
} as const

export type CreditChangeType =
  (typeof CREDIT_CHANGE_TYPE)[keyof typeof CREDIT_CHANGE_TYPE]

export const CREDIT_CHANGE_TYPE_LABELS: Record<string, string> = {
  grant: '发放 / 充值',
  freeze: '生成预冻结',
  consume: '结算实扣',
  release: '释放解冻',
  refund: '异常退回',
  adjust: '手工调减',
}

export const CREDIT_BIZ_SCENE = {
  PACKAGE_ORDER: 'package_order',
  WEBSITE_ARTICLE: 'website_article',
  SELF_MEDIA_ARTICLE: 'self_media_article',
  ADMIN_RECHARGE: 'admin_recharge',
  MANUAL_ADJUST: 'manual_adjust',
  PLUGIN_UNLOCK: 'plugin_unlock',
  PLUGIN_JOB: 'plugin_job',
  PLUGIN_AGENT_RUN: 'plugin_agent_run',
  HOTSPOT_ARTICLE: 'hotspot_article',
  HOTSPOT_MATCH: 'hotspot_match',
  AGENT_COPILOT: 'agent_copilot',
  AGENT_WORKFLOW: 'agent_workflow',
} as const

export type CreditBizScene =
  (typeof CREDIT_BIZ_SCENE)[keyof typeof CREDIT_BIZ_SCENE]

export const CREDIT_BIZ_SCENE_LABELS: Record<string, string> = {
  package_order: '套餐订单赠送',
  website_article: '网站文章生成',
  self_media_article: '自媒体文章生成',
  admin_recharge: '管理员算力充值',
  manual_adjust: '管理员手工调账',
  plugin_unlock: '插件/智能体解锁',
  plugin_job: '技能插件任务',
  plugin_agent_run: '声明式智能体调用',
  hotspot_article: '热点雷达借势成文',
  hotspot_match: '热点雷达话题匹配',
  agent_copilot: 'AI 增长助手对话',
  agent_workflow: 'AI 定时自动化工作流',
}

export interface CreditLedgerItem {
  id: number
  ledgerUid: string
  userId: number
  username: string
  phone: string
  companyName: string
  bizScene: string
  changeType: string
  delta: number
  frozenDelta: number
  netDelta: number
  balanceAfter: number
  frozenAfter: number
  settledCredits: number
  taskStatus: string
  inputTokens: number
  outputTokens: number
  callCount: number
  multiplier: number | null
  inputPrice: number | null
  outputPrice: number | null
  priceSource: string
  channelId: string
  modelCode: string
  refType: string
  refUid: string
  operatorType: string
  operatorId: number | null
  remark: string
  createdAt: string
}

export interface CreditBillingSnapshot {
  creditsPerRmb: number
  multiplier: number
  preFreezeCredits: number
  minCreditsPerArticle: number
}

export interface CreditLedgerListResponse extends PageResult<CreditLedgerItem> {
  billing: CreditBillingSnapshot
}

export interface ListCreditLedgerQuery extends PageParams {
  keyword?: string
  userId?: number
  bizScene?: string
  changeType?: string
  startDate?: string
  endDate?: string
}

export interface CreditAccountSummary {
  userId: number
  username: string
  balance: number
  frozenBalance: number
  expiringSoonCredits: number
  totalGranted: number
  totalConsumed: number
  status: 'active' | 'frozen'
}

export interface AdjustCreditsDto {
  userId: number
  delta: number
  remark: string
  bizScene?: 'admin_recharge' | 'manual_adjust' | 'package_order'
}

/* ==================== 9. 技能与插件中心 & 热点雷达契约 ==================== */

export const PLUGIN_ITEM_TYPES = ['plugin', 'agent', 'skill'] as const
export type PluginItemType = (typeof PLUGIN_ITEM_TYPES)[number]
export type PluginRuntimeType = 'code_plugin' | 'prompt_agent'

export const SKILL_ROLES = [
  'general',
  'seo_writer',
  'media_rewriter',
  'reviewer',
  'researcher',
] as const
export type SkillRole = (typeof SKILL_ROLES)[number]

export const PLUGIN_UNLOCK_MODES = [
  'free',
  'plan_included',
  'credits_unlock',
  'admin_grant',
] as const
export type PluginUnlockMode = (typeof PLUGIN_UNLOCK_MODES)[number]

export interface PluginSkuSpec {
  code: string
  label: string
  durationDays: number
  creditsCost: number
  priceInCents: number
}

export interface PromptAgentInputField {
  key: string
  label: string
  type: 'text' | 'textarea' | 'select'
  required: boolean
  placeholder?: string
  defaultValue?: string
  maxLength?: number
  options?: string[]
}

export interface PromptAgentRuntimeConfig {
  systemPrompt: string
  userPromptTemplate: string
  inputFields: PromptAgentInputField[]
  modelPoolCode?: string
  injectBrandProfile?: boolean
  outputFormat?: 'article_html' | 'markdown' | 'plain_text'
  handoffTargets?: Array<'self_media_manual' | 'website_publish' | 'materials' | 'copy'>
  temperature?: number
  maxTokens?: number
}

export interface AdminPluginCategory {
  id: number
  code: string
  name: string
  icon: string | null
  sort: number
  enabled: boolean
  pluginCount: number
}

export interface AdminPluginItem {
  code: string
  name: string
  itemType: PluginItemType
  runtimeType: PluginRuntimeType
  skillRole: SkillRole
  categoryCode: string
  categoryName: string
  icon: string
  version: string
  routePath: string
  adminConfigRoute?: string
  summary: string
  description: string
  tags: string[]
  status: 'published' | 'disabled'
  unlockMode: PluginUnlockMode
  creditsCost: number
  billingCycle: 'permanent' | 'monthly'
  priceInCents: number
  skus: PluginSkuSpec[]
  trialUses: number
  runCreditsCost: number
  runtimeConfig: PromptAgentRuntimeConfig | null
  usageCostTip: string
  isFeatured: boolean
  sort: number
  installCount: number
  useCount: number
  activeSubscriptionCount: number
  trialUserCount: number
}

export interface AdminPluginSubscriptionItem {
  id: number
  userId: number
  username: string
  phone: string | null
  pluginCode: string
  pluginName: string | null
  status: 'active' | 'trial' | 'expired' | 'revoked'
  grantSource: string
  skuCode: string | null
  trialUsedCount: number
  pinnedToSidebar: number
  expiresAt: string | null
  unlockedAt: string
  updatedAt: string
}

export interface AdminHotTopicSource {
  source: string
  name: string
  isNative: boolean
  nativeEndpointHint: string
  enabled: boolean
  sort: number
  fetchMode: 'native_direct' | 'custom_json_api'
  customUrl: string
  hasCustomHeaders: boolean
  parserConfig: {
    listPath?: string
    titleKey?: string
    urlKey?: string
    hotKey?: string
  }
  consecutiveFailures: number
  cooldownUntil: string | null
  lastSuccessBatchKey: string | null
  lastSuccessAt: string | null
  lastItemCount: number
  lastBlockedCount: number
  lastDurationMs: number
  lastErrorMessage: string | null
  updatedAt: string | null
}

export interface AdminHotTopicCrawlLog {
  id: number
  batchKey: string
  source: string
  sourceName: string
  providerUsed: string
  itemCount: number
  blockedCount: number
  durationMs: number
  ok: boolean
  errorMessage: string | null
  createdAt: string
}

export interface AdminHotTopicTestResult {
  ok: boolean
  source: string
  name: string
  fetchMode: string
  durationMs: number
  totalCount: number
  blockedCount: number
  preview: Array<{
    rankNo: number
    title: string
    url: string
    hotText: string | null
    isBlocked: boolean
  }>
  error?: string
}

export interface AdminHotTopicSettings {
  blacklistKeywords: string[]
  matchCooldownSeconds: number
  dailyMatchLimit: number
  modelPoolCode: string
  updatedAt: string | null
}

/* ==================== 10. 平台大模型 6 层治理契约 ==================== */

export interface PlatformModelProviderSpec {
  code: string
  label: string
  defaultEndpoint: string
}

export const PLATFORM_MODEL_PROVIDERS: readonly PlatformModelProviderSpec[] = [
  { code: 'deepseek', label: 'DeepSeek', defaultEndpoint: 'https://api.deepseek.com/v1' },
  { code: 'doubao', label: '豆包 / 火山方舟', defaultEndpoint: 'https://ark.cn-beijing.volces.com/api/v3' },
  { code: 'kimi', label: 'Kimi / Moonshot', defaultEndpoint: 'https://api.moonshot.cn/v1' },
  { code: 'qwen', label: '通义千问 / 百炼', defaultEndpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
  { code: 'openai_compatible', label: '自定义 OpenAI 兼容', defaultEndpoint: '' },
] as const

export interface PlatformModelPreset {
  value: string
  label: string
  provider: string
  modelName: string
  modelCode: string
  maxContextTokens: number
  maxOutputTokens: number
  inputPrice?: number
  outputPrice?: number
}

export const PLATFORM_MODEL_PRESETS: readonly PlatformModelPreset[] = [
  {
    value: 'doubao-seed-2-1-lite',
    label: 'Doubao Seed 2.1 Lite（1M 上下文 · 高性价比推荐）',
    provider: 'doubao',
    modelName: 'Doubao Seed 2.1 Lite',
    modelCode: 'doubao-seed-2-1-lite-260915',
    maxContextTokens: 1048576,
    maxOutputTokens: 6000,
    inputPrice: 0.8,
    outputPrice: 2.7,
  },
  {
    value: 'deepseek-chat',
    label: 'DeepSeek Chat（长文主力推荐）',
    provider: 'deepseek',
    modelName: 'DeepSeek Chat',
    modelCode: 'deepseek-chat',
    maxContextTokens: 131072,
    maxOutputTokens: 6000,
    inputPrice: 2.0,
    outputPrice: 8.0,
  },
  {
    value: 'deepseek-reasoner',
    label: 'DeepSeek Reasoner（深度推理推荐）',
    provider: 'deepseek',
    modelName: 'DeepSeek Reasoner',
    modelCode: 'deepseek-reasoner',
    maxContextTokens: 131072,
    maxOutputTokens: 8192,
    inputPrice: 4.0,
    outputPrice: 16.0,
  },
  {
    value: 'qwen-plus',
    label: '通义千问 Qwen Plus',
    provider: 'qwen',
    modelName: 'Qwen Plus',
    modelCode: 'qwen-plus',
    maxContextTokens: 131072,
    maxOutputTokens: 6000,
    inputPrice: 0.8,
    outputPrice: 2.0,
  },
  {
    value: 'kimi-custom',
    label: 'Kimi Moonshot v1 32K',
    provider: 'kimi',
    modelName: 'Kimi',
    modelCode: 'moonshot-v1-32k',
    maxContextTokens: 32768,
    maxOutputTokens: 4096,
    inputPrice: 12.0,
    outputPrice: 12.0,
  },
] as const

export type ModelThinkingMode = 'auto' | 'disabled' | 'enabled'

export interface PlatformProviderItem {
  id: string
  code: string
  name: string
  defaultEndpoint: string
  isBuiltin: boolean
  enabled: boolean
  sort: number
  remark: string
  channelCount: number
  createdAt: string
}

export interface PlatformCredentialItem {
  id: string
  name: string
  providerCode: string
  providerLabel: string
  endpoint: string
  apiKeyMasked: string
  concurrencyLimit: number
  activeConcurrency: number
  rpmLimit: number
  tpmLimit: number
  dailyQuota: number
  usedToday: number
  quotaDate: string | null
  last60sRequests: number
  last60sTokens: number
  boundChannelCount: number
  enabled: boolean
  cooldownUntil: string | null
  remark: string
  createdAt: string
}

export interface PlatformModelChannelItem {
  id: string
  name: string
  provider: string
  providerLabel: string
  endpoint: string
  modelType: string
  modelName: string
  modelCode: string
  modelVersion: string
  credentialId: string | null
  credentialName: string
  credentialMode: 'shared' | 'inline'
  apiKeyMasked: string
  maxContextTokens: number
  maxOutputTokens: number
  inputPrice: number
  outputPrice: number
  weight: number
  priority: number
  concurrencyLimit: number
  activeConcurrency: number
  rpmLimit: number
  tpmLimit: number
  timeoutSeconds: number
  retryCount: number
  enabled: boolean
  articleEnabled: boolean
  agentEnabled: boolean
  thinkingMode: ModelThinkingMode
  supportsTools: boolean
  lastSuccessAt: string | null
  lastErrorAt: string | null
  lastErrorMessage: string
  cooldownUntil: string | null
  consecutiveFailures: number
  revision: number
  remark: string
  createdAt: string
  updatedAt: string
}

export interface PlatformModelPoolMember {
  channelId: string
  channelName?: string
  enabled: boolean
  priority: number
}

export interface PlatformModelPoolItem {
  id: number
  code: string
  name: string
  maxChannelSwitches: number
  isDefault: boolean
  isCore: boolean
  enabled: boolean
  channels: PlatformModelPoolMember[]
  remark: string
  updatedAt: string
}

export interface PlatformBillingSettingItem {
  creditsPerRmb: number
  multiplier: number
  preFreezeCredits: number
  minCreditsPerArticle: number
  maxChannelSwitches: number
  revision: number
  updatedAt: string
}

export interface PlatformModelCallLogItem {
  id: string
  callUid: string
  userId: number
  companyName: string
  providerScope: 'platform' | 'custom'
  bizScene: string
  purpose: string
  taskUid: string | null
  articleUid: string | null
  channelId: string | null
  channelName: string
  modelCode: string
  inputTokens: number
  outputTokens: number
  totalTokens: number
  estimatedCostRmb: number
  durationMs: number
  status: 'succeeded' | 'failed'
  errorCode: string | null
  errorMessage: string | null
  startedAt: string
}

export interface PlatformWorkDetailResp {
  channel: PlatformModelChannelItem
  sampledAt: string
  diagnostics: {
    channelActive: number
    channelConcurrencyLimit: number
    bizDistribution: { website: number; selfMedia: number; other: number }
    sharedCredential: {
      id: string
      name: string
      active: number
      concurrencyLimit: number
      boundChannelCount: number
      enabled: boolean
      rpmLimit: number
      tpmLimit: number
      dailyQuota: number
      usedToday: number
      last60sRequests: number
      last60sTokens: number
      cooldownUntil: string | null
    } | null
    boundChannelCount: number
    limitStatusText: string
    isLimited: boolean
    sampledAt: string
    healthStatus: string
    accountStatus: string
    last60sChannel: { requests: number; rpmLimit: number; tokens: number; tpmLimit: number }
    last24h: { total: number; succeeded: number; failed: number }
    lastSuccessAt: string | null
    lastErrorAt: string | null
    lastErrorMessage: string
    channelCooldownUntil: string | null
    accountCooldownUntil: string | null
    routePoolStatus: string
    countingNote: string
  }
  activeSlots: Array<{
    callUid: string
    userId: number
    username: string
    taskUid: string | null
    articleUid: string | null
    bizScene: string
    startedAt: string
  }>
  recentLogs: Array<{
    id: string
    callUid: string
    userId: number
    username: string
    taskUid: string | null
    articleUid: string | null
    bizScene: string
    purpose: string
    modelCode: string
    totalTokens: number
    durationMs: number
    status: string
    errorCode: string | null
    errorMessage: string | null
    startedAt: string
  }>
}

/* ==================== 11. 行业词库 & 文章指令模板库契约 ==================== */

export const INSTRUCTION_SCENES = ['企业官网', '自媒体发布'] as const

export const WRITING_STYLE_ITEMS: ReadonlyArray<{ code: string; name: string }> = [
  { code: 'demand_response', name: '需求回应型' },
  { code: 'scenario_solution', name: '场景解决型' },
  { code: 'selection_guide', name: '选型指南型' },
  { code: 'service_process', name: '服务流程解析型' },
  { code: 'knowledge_popularization', name: '专业知识科普型' },
  { code: 'capability_system', name: '能力体系展示型' },
  { code: 'quality_assurance', name: '品质保障型' },
  { code: 'project_implementation', name: '项目实施型' },
  { code: 'industry_trend', name: '行业趋势观察型' },
  { code: 'misconception_correction', name: '常见误区纠偏型' },
  { code: 'risk_control', name: '风险控制型' },
  { code: 'decision_comparison', name: '决策维度对比型' },
  { code: 'cost_value', name: '成本价值解析型' },
  { code: 'efficiency_improvement', name: '效率改善型' },
  { code: 'custom_solution', name: '定制方案型' },
  { code: 'case_method_review', name: '案例方法复盘型' },
  { code: 'after_sales_service', name: '售后服务型' },
  { code: 'full_lifecycle_service', name: '全周期服务型' },
  { code: 'compliance_interpretation', name: '规范合规解读型' },
  { code: 'brand_trust', name: '品牌信任构建型' },
]

export const TITLE_PLACEHOLDER_LIST = [
  'A',
  'B',
  'C',
  'C1',
  'C2',
  'D',
  'E',
  'F',
  '当前年份',
  '当前年份月份',
  '关键词',
  '客户简称',
  '客户全称',
  '前缀修饰词',
  '后缀修饰词',
  '地址',
] as const

export const BODY_PLACEHOLDER_LIST = [
  'A',
  'B',
  'C',
  'C1',
  'C2',
  'D',
  'E',
  'F',
  '当前年份',
  '当前年份月份',
  '关键词',
  '客户简称',
  '客户全称',
  '公司名称',
  '客户名称',
  '知识库',
  '文章标题',
  '地址',
  '前缀修饰词',
  '后缀修饰词',
  '行业关注重点',
  '合规禁区',
] as const

export const ALLOWED_TITLE_PLACEHOLDERS = new Set<string>(TITLE_PLACEHOLDER_LIST)
export const ALLOWED_BODY_PLACEHOLDERS = new Set<string>(BODY_PLACEHOLDER_LIST)

export function extractPlaceholderKeys(text: string): string[] {
  const src = String(text || '')
  return Array.from(
    new Set((src.match(/\{[^{}]+\}/g) || []).map((s) => s.slice(1, -1)))
  )
}

/** 1:1 镜像 apps/server/src/content/instruction-placeholders.ts */
export function validateAndExtractPlaceholders(
  kind: 'title' | 'body',
  text: string
): { ok: true; keys: string[] } | { ok: false; message: string } {
  const src = String(text || '')
  if (!src.trim()) {
    return {
      ok: false,
      message: kind === 'title' ? '标题组合规则不能为空' : '正文指令内容不能为空',
    }
  }
  if (/[{}]/.test(src.replace(/\{[^{}]+\}/g, ''))) {
    return {
      ok: false,
      message: '占位符格式应为 {变量名}，请检查未配对或空花括号',
    }
  }
  const keys = extractPlaceholderKeys(src)
  const allowed =
    kind === 'title' ? ALLOWED_TITLE_PLACEHOLDERS : ALLOWED_BODY_PLACEHOLDERS
  const unsupported = keys.filter((k) => !allowed.has(k))
  if (unsupported.length) {
    return {
      ok: false,
      message: `包含不支持的占位符：${unsupported.map((k) => `{${k}}`).join('、')}`,
    }
  }
  if (kind === 'title' && !keys.includes('C') && !keys.includes('C1')) {
    return { ok: false, message: '标题指令必须包含 {C} 或 {C1} 核心词占位符' }
  }
  return { ok: true, keys }
}

export interface IndustryTemplateItem {
  id: number
  industry: string
  words: string[]
  hidden: boolean
  createdAt: string
  updatedAt: string
}

export interface KeywordDefaultsResp {
  B: string[]
  E: string[]
  titlePrefix: string[]
  titleSuffix: string[]
}

export interface InstructionCategoryItem {
  id: string
  name: string
  categoryType: 'system' | 'custom'
  sort: number
  enabled: boolean
  focusPoints: string[]
  complianceProhibitions: string[]
  hotTopicsOk: string[]
  hotTopicsAvoid: string[]
  titleCount: number
  bodyCount: number
  totalCount: number
  createdAt: string
  updatedAt: string
}

export interface BodyGenerationConstraints {
  targetLengthChars?: string
  forbidFabricatedFacts?: boolean
  forbidAbsoluteRanking?: boolean
  forbidListicleFormat?: boolean
  forbidContactInBody?: boolean
  formatNote?: string
}

export interface ArticleTemplateItem {
  id: string
  kind: 'title' | 'body'
  industryId: string
  industryName: string
  name: string
  description: string
  template: string
  placeholderKeys: string[]
  modifiers: { prefix: string[]; suffix: string[] }
  scenes: string[]
  titleMode: 'formula' | 'formula_ai'
  titleDefault: boolean
  bodyDefault: boolean
  source: 'system' | 'user'
  ownerId: number | null
  ownerUsername: string
  creatorName: string
  enabled: boolean
  sort: number
  revision: number
  createdAt: string
  updatedAt: string
  body: {
    id: string
    name: string
    prompt: string
    style: string
    styleCode: string
    length: string
    dimensions: string
    compliance: string
    format: string
    constraints: BodyGenerationConstraints
  }
}

export interface SaveTitleTemplateDto {
  industryId: string
  name: string
  description?: string
  template: string
  scenes?: string[]
  titleMode?: 'formula' | 'formula_ai'
  enabled?: boolean
  titleDefault?: boolean
  sort?: number
  modifiers?: { prefix?: string[]; suffix?: string[] } | null
}

export interface SaveBodyTemplateDto {
  industryId: string
  name: string
  description?: string
  bodyStyle?: string
  bodyStyleCode?: string
  scenes?: string[]
  bodyPrompt: string
  bodyConstraints?: BodyGenerationConstraints
  enabled?: boolean
  bodyDefault?: boolean
  sort?: number
}

/* ==================== 12. 全局对象存储契约 ==================== */

export type StorageProviderCode = 'aliyun' | 'tencent' | 'qiniu' | 's3' | 'minio'

export const STORAGE_PROVIDER_OPTIONS: ReadonlyArray<{
  value: StorageProviderCode
  label: string
}> = [
  { value: 'aliyun', label: '阿里云 OSS 对象存储' },
  { value: 'tencent', label: '腾讯云 COS 对象存储' },
  { value: 'qiniu', label: '七牛云 Kodo 对象存储' },
  { value: 's3', label: 'AWS S3 / Cloudflare R2 兼容' },
  { value: 'minio', label: 'MinIO 私有化对象存储' },
]

export interface PlatformStorageConfigItem {
  provider: StorageProviderCode
  endpoint: string
  region: string
  bucket: string
  accessKeyId: string
  accessKeySecretMasked: string
  publicBaseUrl: string
  forcePathStyle: boolean
  enabled: boolean
  revision: number
  updatedAt: string
}

export interface SavePlatformStorageDto {
  provider: StorageProviderCode
  endpoint: string
  region?: string
  bucket: string
  accessKeyId: string
  accessKeySecret?: string
  publicBaseUrl?: string | null
  forcePathStyle?: boolean
  enabled?: boolean
  revision: number
}

/* ==================== 13. 站点 API 适配器 & 超管权限审计契约 ==================== */

export interface CmsVendorItem {
  cms: string
  name: string
  sort: number
  adapterCount: number
  activeCount: number
}

export interface CmsAdapterItem {
  id: number
  cms: string
  cmsName: string
  versionLabel: string
  minVersion: string
  maxVersion: string
  installGuide: string
  notes: string
  fileName: string | null
  fileSize: number
  packageReady: boolean
  status: 'active' | 'disabled'
  sort: number
  createdAt: string
  updatedAt: string
}

export interface SaveCmsAdapterDto {
  cms: string
  versionLabel: string
  minVersion?: string
  maxVersion?: string
  installGuide?: string
  notes?: string
  sort?: number
}

export interface SystemAdminItem {
  id: number
  username: string
  phone: string | null
  status: 'enabled' | 'disabled'
  loginCount: number
  lastLoginAt: string | null
  lastLoginIp: string | null
  createdAt: string
  updatedAt: string
  isSuperAdmin: boolean
  permissionMode: 'role' | 'custom'
  customMenuCount: number
  roles: AdminRoleBrief[]
}

export interface AdminPermissionMenuNode {
  id: number
  parentId: number | null
  title: string
  type: 1 | 2 | 3
  path: string | null
  component?: string | null
  permission: string | null
  icon?: string | null
  sort: number
  status?: number
  children: AdminPermissionMenuNode[]
}

export interface AdminPermissionsDetail {
  userId: number
  username: string
  isSuperAdmin: boolean
  mode: 'role' | 'custom'
  roles: AdminRoleBrief[]
  roleMenuIds: number[]
  effectiveMenuIds: number[]
  tree: AdminPermissionMenuNode[]
  updatedAt: string | null
}

export interface SystemRoleItem {
  id: number
  name: string
  code: string
  remark: string | null
  adminCount: number
  menuCount: number
  createdAt: string
  updatedAt: string
}

export interface OperationLogListItem {
  id: number
  operatorId: number | null
  operatorName: string
  module: string
  action: string
  objectType: string | null
  objectId: string | number | null
  summary: string
  createdAt: string
}

export interface OperationLogDetailItem extends OperationLogListItem {
  trackId: string | null
  method: string | null
  path: string | null
  payload: unknown
  ip: string | null
  ua: string | null
}
