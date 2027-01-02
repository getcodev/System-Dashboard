import { create } from 'zustand'
import {
  ALL_CLIENT_MENU_KEYS,
  ALL_MEDIA_BIND_PLATFORMS,
  API_ERROR_CODE,
  type AdjustCreditsDto,
  type AdjustMembershipDto,
  type AdminAuthDetailResponse,
  type AdminAuthListItem,
  type AdminAuthLogItem,
  type AdminAuthRecord,
  type AdminAuthSnapshot,
  type AdminAuthSummary,
  type AdminHotTopicCrawlLog,
  type AdminHotTopicSettings,
  type AdminHotTopicSource,
  type AdminHotTopicTestResult,
  type AdminLoginDto,
  type AdminLoginResponse,
  type AdminPermissionMenuNode,
  type AdminPermissionsDetail,
  type AdminPlatformAccountItem,
  type AdminPluginCategory,
  type AdminPluginItem,
  type AdminPluginSubscriptionItem,
  type AdminSelfMediaTaskDetail,
  type AdminSelfMediaTaskItem,
  type AdminSessionProfile,
  type AdminTaskArticleDetail,
  type AdminUserListItem,
  type AdminUserMembershipInfo,
  type AdminUserSummary,
  type AdminWebsiteTaskDetail,
  type AdminWebsiteTaskItem,
  type ArticleDrilldownQuery,
  type ArticleDrilldownResponse,
  type ArticlePreviewResponse,
  type ArticleStatsOverviewResponse,
  type ArticleTaskSummary,
  type ArticleTemplateItem,
  buildDefaultPlatformLimits,
  type CmsAdapterItem,
  type CmsVendorItem,
  type CreateProductDto,
  type CreateUserDto,
  type CreditAccountSummary,
  type CreditLedgerItem,
  type CreditLedgerListResponse,
  type DashboardOverviewResponse,
  type DashboardTrendRange,
  type ImpersonateTicketResponse,
  type IndustryTemplateItem,
  type InstructionCategoryItem,
  type KeywordDefaultsResp,
  type ListAuthenticationsQuery,
  type ListCreditLedgerQuery,
  type ListUsersQuery,
  type MembershipLogItem,
  type MembershipSnapshot,
  type ModelStatsOverviewResponse,
  type ModelStatsScope,
  type OperationLogDetailItem,
  type OperationLogListItem,
  type PageParams,
  type PageResult,
  type PlatformBillingSettingItem,
  type PlatformCredentialItem,
  type PlatformLimitsDetailResponse,
  type PlatformModelCallLogItem,
  type PlatformModelChannelItem,
  type PlatformModelPoolItem,
  type PlatformProviderItem,
  type PlatformStorageConfigItem,
  type PlatformWorkDetailResp,
  type ProductItem,
  type ProductPlanItem,
  type RenewMembershipDto,
  type ResetFailuresDto,
  type ResetFailuresResponse,
  type SaveBodyTemplateDto,
  type SaveCmsAdapterDto,
  type SavePlanDto,
  type SavePlatformStorageDto,
  type SaveTitleTemplateDto,
  STATS_RANGE_OPTIONS,
  type StatsRangeKey,
  type SystemAdminItem,
  type SystemRoleItem,
  type TaskModelPoolOption,
  type UpdateProductDto,
  type UpdateUserDto,
  validateAndExtractPlaceholders,
  WRITING_STYLE_ITEMS,
} from '@/contracts/admin-dto'
import { getPlatformName } from '@/lib/platform-icons'
import { AdminApiError, makeTrackId } from '@/services/admin/client'
import {
  ALL_MENU_IDS,
  generateKycDocumentBlob,
  resolvePermissionsFromMenuIds,
  SEED_ADMINS,
  SEED_MENU_TREE,
  SEED_PLANS,
  SEED_PRODUCTS,
  SEED_ROLES,
} from './getfa-admin-seeds'
import {
  SEED_ARTICLE_TEMPLATES,
  SEED_AUTH_LOGS,
  SEED_AUTH_RECORDS,
  SEED_CMS_ADAPTERS,
  SEED_CMS_VENDORS,
  SEED_CREDIT_LEDGERS,
  SEED_DRILLDOWN_ITEMS,
  SEED_GLOBAL_STORAGE,
  SEED_HOT_CRAWL_LOGS,
  SEED_HOT_SETTINGS,
  SEED_HOT_SOURCES,
  SEED_INDUSTRY_TEMPLATES,
  SEED_INSTRUCTION_CATEGORIES,
  SEED_KEYWORD_DEFAULTS,
  SEED_MEMBERSHIP_LOGS,
  SEED_MODEL_BILLING,
  SEED_MODEL_CALL_LOGS,
  SEED_MODEL_CHANNELS,
  SEED_MODEL_CREDENTIALS,
  SEED_MODEL_POOLS,
  SEED_MODEL_PROVIDERS,
  SEED_OPERATION_LOGS,
  SEED_PLATFORM_ACCOUNTS,
  SEED_PLUGIN_CATEGORIES,
  SEED_PLUGIN_SUBSCRIPTIONS,
  SEED_PLUGINS,
  SEED_SELF_MEDIA_TASKS,
  SEED_TASK_ARTICLES_MAP,
  SEED_USERS,
  SEED_WEBSITE_TASKS,
} from './getfa-admin-seeds-biz'

function cloneDeep<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T
}

function nowDisplay(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

function nowIso(): string {
  return new Date().toISOString()
}

function makeHexTicket(): string {
  const chars = '0123456789abcdef'
  let out = ''
  for (let i = 0; i < 64; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

function maskSecret(secret: string): string {
  const clean = secret.trim()
  if (clean.length <= 6) return '********'
  return `${clean.slice(0, 4)}************${clean.slice(-4)}`
}

function paginate<T>(list: T[], params?: PageParams): PageResult<T> {
  const page = Math.max(1, Number(params?.page || 1))
  const pageSize = Math.max(1, Math.min(200, Number(params?.pageSize || 20)))
  const start = (page - 1) * pageSize
  return {
    list: list.slice(start, start + pageSize),
    total: list.length,
    page,
    pageSize,
  }
}

type StoredAdmin = SystemAdminItem & {
  passwordHash: string
  customMenuIds: number[]
}
type StoredRole = SystemRoleItem & { menuIds: number[] }

function buildAdminSessionProfile(
  adm: StoredAdmin,
  roles: StoredRole[]
): AdminSessionProfile {
  let permissions: string[] = []
  if (adm.isSuperAdmin || adm.roles.some((r) => r.code === 'admin')) {
    permissions = ['*']
  } else if (adm.permissionMode === 'custom') {
    permissions = resolvePermissionsFromMenuIds(
      SEED_MENU_TREE,
      new Set(adm.customMenuIds)
    )
  } else {
    const roleIdSet = new Set(adm.roles.map((r) => r.id))
    const menuIdSet = new Set<number>()
    for (const r of roles) {
      if (roleIdSet.has(r.id)) {
        r.menuIds.forEach((id) => menuIdSet.add(id))
      }
    }
    permissions = resolvePermissionsFromMenuIds(SEED_MENU_TREE, menuIdSet)
  }

  return {
    id: adm.id,
    username: adm.username,
    phone: adm.phone,
    realm: 'admin',
    isSuperAdmin: adm.isSuperAdmin,
    roles: cloneDeep(adm.roles),
    permissions,
    lastLoginAt: adm.lastLoginAt,
    lastLoginIp: adm.lastLoginIp,
  }
}

function buildMembershipSnapshot(m: AdminUserMembershipInfo): MembershipSnapshot {
  return {
    planId: m.planId,
    planName: m.planName,
    startedAt: m.startedAt,
    expiresAt: m.expiresAt,
    websiteLimit: m.websiteLimit,
    dailyPublishQuota: m.dailyPublishQuota,
    allowWebPublish: m.allowWebPublish,
    allowDesktopPublish: m.allowDesktopPublish,
  }
}

function recomputeEffectiveMembership(
  m: AdminUserMembershipInfo,
  plans: ProductPlanItem[]
): AdminUserMembershipInfo {
  const plan = plans.find((p) => p.id === m.planId) || plans[0]!
  const expMs = Date.parse(m.expiresAt.replace(' ', 'T'))
  const isExpired = !Number.isNaN(expMs) && expMs < Date.now()
  return {
    ...m,
    planName: plan ? plan.name : m.planName,
    isDefaultTrial: plan ? plan.isDefaultTrial : m.isDefaultTrial,
    productId: plan ? plan.productId : m.productId,
    productName: plan ? plan.productName : m.productName,
    allowWebPublish:
      m.allowWebPublishOverride !== null
        ? m.allowWebPublishOverride
        : (plan?.allowWebPublish ?? true),
    allowDesktopPublish:
      m.allowDesktopPublishOverride !== null
        ? m.allowDesktopPublishOverride
        : (plan?.allowDesktopPublish ?? false),
    allowCustomModel:
      m.allowCustomModelOverride !== null
        ? m.allowCustomModelOverride
        : (plan?.allowCustomModel ?? false),
    allowCustomStorage:
      m.allowCustomStorageOverride !== null
        ? m.allowCustomStorageOverride
        : (plan?.allowCustomStorage ?? false),
    storageQuotaMb:
      m.storageQuotaMbOverride !== null
        ? m.storageQuotaMbOverride
        : (plan?.storageQuotaMb ?? 512),
    state: isExpired ? 'expired' : (plan?.isDefaultTrial ? 'trial' : 'active'),
  }
}

function buildAuthSnapshot(r: AdminAuthRecord): AdminAuthSnapshot {
  return {
    authType: r.authType,
    status: r.status,
    authVersion: r.authVersion,
    companyName: r.companyName,
    creditCode: r.creditCode,
    legalRepresentative: r.legalRepresentative,
    companyType: r.companyType,
    establishDate: r.establishDate,
    businessTermStart: r.businessTermStart,
    businessTermEnd: r.businessTermEnd,
    regCapital: r.regCapital,
    regCapitalCurrency: r.regCapitalCurrency,
    regAuthority: r.regAuthority,
    regAddress: r.regAddress,
    businessScope: r.businessScope,
    businessLicenseDocId: r.businessLicenseDocId,
    industry: r.industry,
    personalName: r.personalName,
    licenseNumber: r.licenseNumber,
    practiceOrganization: r.practiceOrganization,
    personalDocIds: [...r.personalDocIds],
    reviewReason: r.reviewReason,
  }
}

function createInitialData() {
  const admins = cloneDeep(SEED_ADMINS)
  const roles = cloneDeep(SEED_ROLES)
  return {
    currentAdmin: buildAdminSessionProfile(admins[0]!, roles),
    loginFailures: {} as Record<string, { count: number; lockedUntil: number }>,
    menuTree: cloneDeep(SEED_MENU_TREE),
    admins,
    roles,
    products: cloneDeep(SEED_PRODUCTS),
    plans: cloneDeep(SEED_PLANS),
    users: cloneDeep(SEED_USERS),
    membershipLogs: cloneDeep(SEED_MEMBERSHIP_LOGS),
    creditLedgers: cloneDeep(SEED_CREDIT_LEDGERS),
    authRecords: cloneDeep(SEED_AUTH_RECORDS),
    authLogs: cloneDeep(SEED_AUTH_LOGS),
    selfMediaTasks: cloneDeep(SEED_SELF_MEDIA_TASKS),
    websiteTasks: cloneDeep(SEED_WEBSITE_TASKS),
    taskArticlesMap: cloneDeep(SEED_TASK_ARTICLES_MAP),
    platformAccounts: cloneDeep(SEED_PLATFORM_ACCOUNTS),
    drilldownItems: cloneDeep(SEED_DRILLDOWN_ITEMS),
    pluginCategories: cloneDeep(SEED_PLUGIN_CATEGORIES),
    plugins: cloneDeep(SEED_PLUGINS),
    pluginSubscriptions: cloneDeep(SEED_PLUGIN_SUBSCRIPTIONS),
    hotSources: cloneDeep(SEED_HOT_SOURCES),
    hotSettings: cloneDeep(SEED_HOT_SETTINGS),
    hotCrawlLogs: cloneDeep(SEED_HOT_CRAWL_LOGS),
    modelBilling: cloneDeep(SEED_MODEL_BILLING),
    modelProviders: cloneDeep(SEED_MODEL_PROVIDERS),
    modelCredentials: cloneDeep(SEED_MODEL_CREDENTIALS),
    modelChannels: cloneDeep(SEED_MODEL_CHANNELS),
    modelPools: cloneDeep(SEED_MODEL_POOLS),
    modelCallLogs: cloneDeep(SEED_MODEL_CALL_LOGS),
    keywordDefaults: cloneDeep(SEED_KEYWORD_DEFAULTS),
    industryTemplates: cloneDeep(SEED_INDUSTRY_TEMPLATES),
    instructionCategories: cloneDeep(SEED_INSTRUCTION_CATEGORIES),
    articleTemplates: cloneDeep(SEED_ARTICLE_TEMPLATES),
    globalStorage: cloneDeep(SEED_GLOBAL_STORAGE) as PlatformStorageConfigItem | null,
    cmsVendors: cloneDeep(SEED_CMS_VENDORS),
    cmsAdapters: cloneDeep(SEED_CMS_ADAPTERS),
    cmsPackageBlobs: {} as Record<number, Blob>,
    operationLogs: cloneDeep(SEED_OPERATION_LOGS),
  }
}

export type GetfaAdminStoreState = ReturnType<typeof createInitialData> & {
  resetAllData: () => void
  appendOpLog: (entry: {
    module: string
    action: string
    objectType?: string | null
    objectId?: string | number | null
    summary: string
    method: string
    path: string
    payload?: unknown
  }) => void

  // 1. Auth
  login: (dto: AdminLoginDto) => AdminLoginResponse
  switchDemoAdmin: (username: string) => AdminSessionProfile
  logout: () => void

  // 2. Dashboard & Operations
  getDashboardOverview: (trendRange?: DashboardTrendRange) => DashboardOverviewResponse
  getArticleStatsOverview: (range?: StatsRangeKey) => ArticleStatsOverviewResponse
  getArticleDrilldown: (query: ArticleDrilldownQuery) => ArticleDrilldownResponse
  resetArticleFailures: (dto: ResetFailuresDto) => ResetFailuresResponse
  getArticlePreview: (bizType: 'website' | 'self_media', refUid: string) => ArticlePreviewResponse
  getModelStatsOverview: (range?: StatsRangeKey, scope?: ModelStatsScope) => ModelStatsOverviewResponse

  // 3. Users & Membership & Credits
  getUsersSummary: () => AdminUserSummary
  listUsers: (query: ListUsersQuery) => PageResult<AdminUserListItem>
  createUser: (dto: CreateUserDto) => AdminUserListItem
  updateUser: (id: number, dto: UpdateUserDto) => AdminUserListItem
  deleteUser: (id: number) => { deleted: true }
  impersonateUser: (id: number) => ImpersonateTicketResponse
  getUserPlatformLimits: (id: number) => PlatformLimitsDetailResponse
  updateUserPlatformLimits: (id: number, limits: Record<string, number>) => PlatformLimitsDetailResponse
  renewMembership: (userId: number, dto: RenewMembershipDto) => AdminUserListItem
  adjustMembership: (userId: number, dto: AdjustMembershipDto) => AdminUserListItem
  listMembershipLogs: (userId: number, params?: PageParams) => PageResult<MembershipLogItem>
  listCreditLedger: (query: ListCreditLedgerQuery) => CreditLedgerListResponse
  getCreditAccount: (userId: number) => CreditAccountSummary
  adjustCredits: (dto: AdjustCreditsDto) => CreditLedgerItem

  // 4. Authentications (KYC)
  getAuthSummary: () => AdminAuthSummary
  listAuthentications: (query: ListAuthenticationsQuery) => PageResult<AdminAuthListItem>
  getAuthenticationDetail: (id: number, historyPage?: number) => AdminAuthDetailResponse
  getAuthenticationDocBlob: (id: number, docId: string) => Blob
  reviewAuthentication: (id: number, dto: { action: 'approve' | 'reject'; reason?: string; expectedVersion: number }) => AdminAuthRecord
  returnAuthentication: (id: number, dto: { reason: string; expectedVersion: number }) => AdminAuthRecord

  // 5. Article Tasks
  getTaskModelPools: () => TaskModelPoolOption[]
  listSelfMediaTasks: (query: PageParams & { keyword?: string; status?: string; platform?: string }) => PageResult<AdminSelfMediaTaskItem> & { summary: ArticleTaskSummary }
  getSelfMediaTaskDetail: (id: number) => AdminSelfMediaTaskDetail
  controlSelfMediaTask: (id: number, action: 'pause' | 'stop') => AdminSelfMediaTaskItem
  listWebsiteTasks: (query: PageParams & { keyword?: string; status?: string; channel?: string }) => PageResult<AdminWebsiteTaskItem> & { summary: ArticleTaskSummary }
  getWebsiteTaskDetail: (id: number) => AdminWebsiteTaskDetail
  controlWebsiteTask: (id: number, action: 'pause' | 'stop') => AdminWebsiteTaskItem
  listPlatformAccounts: (query: PageParams & { keyword?: string; platform?: string; authStatus?: string; adminEnabled?: string }) => PageResult<AdminPlatformAccountItem>
  updatePlatformAccount: (id: number, dto: { dailyLimit?: number; adminEnabled?: boolean; notes?: string }) => AdminPlatformAccountItem

  // 6. Products & Plans
  listProducts: (query?: { keyword?: string; enabled?: string }) => ProductItem[]
  createProduct: (dto: CreateProductDto) => ProductItem
  updateProduct: (id: number, dto: UpdateProductDto) => ProductItem
  deleteProduct: (id: number) => { deleted: true }
  listPlans: (query?: { productId?: number; keyword?: string; enabled?: string }) => ProductPlanItem[]
  createPlan: (dto: SavePlanDto) => ProductPlanItem
  updatePlan: (id: number, dto: Partial<SavePlanDto>) => ProductPlanItem
  deletePlan: (id: number) => { deleted: true }

  // 7. Plugins & Hotspot Radar
  listPlugins: (query?: { keyword?: string; itemType?: string; categoryCode?: string; status?: string }) => AdminPluginItem[]
  savePlugin: (dto: Partial<AdminPluginItem> & { code: string; name: string }, isCreate: boolean) => AdminPluginItem
  deletePlugin: (code: string) => { deleted: true }
  listPluginCategories: () => AdminPluginCategory[]
  savePluginCategory: (dto: { id?: number; code: string; name: string; icon?: string | null; sort?: number; enabled?: boolean }) => AdminPluginCategory
  deletePluginCategory: (id: number) => { deleted: true }
  listPluginSubscriptions: (query?: PageParams & { keyword?: string; pluginCode?: string; status?: string }) => PageResult<AdminPluginSubscriptionItem>
  grantPluginSubscription: (dto: { userId: number; pluginCode: string; durationDays?: number | null; skuCode?: string | null }) => AdminPluginSubscriptionItem
  revokePluginSubscription: (userId: number, pluginCode: string) => { revoked: true }
  getHotTopicWorkspace: () => { sources: AdminHotTopicSource[]; settings: AdminHotTopicSettings; recentLogs: AdminHotTopicCrawlLog[] }
  updateHotTopicSource: (source: string, dto: Partial<AdminHotTopicSource>) => AdminHotTopicSource
  createCustomHotTopicSource: (dto: { source: string; name: string; customUrl: string; sort?: number; parserConfig?: AdminHotTopicSource['parserConfig'] }) => AdminHotTopicSource
  deleteCustomHotTopicSource: (source: string) => { deleted: true }
  testHotTopicSource: (source: string) => AdminHotTopicTestResult
  crawlAllHotTopics: () => { crawledSources: number; totalItems: number; blockedItems: number }
  saveHotTopicSettings: (dto: Partial<AdminHotTopicSettings>) => AdminHotTopicSettings

  // 8. AI Models 6-Layer
  getModelBilling: () => PlatformBillingSettingItem
  updateModelBilling: (dto: Omit<PlatformBillingSettingItem, 'updatedAt'>) => PlatformBillingSettingItem
  listModelChannels: () => PlatformModelChannelItem[]
  saveModelChannel: (dto: Partial<PlatformModelChannelItem> & { name: string; provider: string; modelCode: string }, id?: string) => PlatformModelChannelItem
  deleteModelChannel: (id: string) => { deleted: true }
  testModelChannel: (id: string) => { ok: boolean; latencyMs: number; sampleReply: string }
  clearChannelCooldown: (id: string) => PlatformModelChannelItem
  getChannelWorkDetail: (id: string) => PlatformWorkDetailResp
  listModelPools: () => PlatformModelPoolItem[]
  saveModelPool: (dto: Partial<PlatformModelPoolItem> & { code: string; name: string }, id?: number) => PlatformModelPoolItem
  deleteModelPool: (id: number) => { deleted: true }
  listModelCredentials: () => PlatformCredentialItem[]
  saveModelCredential: (dto: Partial<PlatformCredentialItem> & { name: string; providerCode: string; apiKey?: string }, id?: string) => PlatformCredentialItem
  deleteModelCredential: (id: string) => { deleted: true }
  clearCredentialCooldown: (id: string) => PlatformCredentialItem
  listModelProviders: () => PlatformProviderItem[]
  saveModelProvider: (dto: Partial<PlatformProviderItem> & { code: string; name: string }, id?: string) => PlatformProviderItem
  deleteModelProvider: (id: string) => { deleted: true }
  listModelCallLogs: (query?: PageParams & { keyword?: string; providerScope?: string; status?: string; bizScene?: string }) => PageResult<PlatformModelCallLogItem>

  // 9. Content Templates
  getKeywordDefaults: () => KeywordDefaultsResp
  updateKeywordDefaults: (dto: Partial<KeywordDefaultsResp>) => KeywordDefaultsResp
  listIndustryTemplates: () => IndustryTemplateItem[]
  saveIndustryTemplate: (dto: { id?: number; industry: string; words: string[]; hidden?: boolean }) => IndustryTemplateItem
  deleteIndustryTemplate: (id: number) => { deleted: true }
  listInstructionCategories: () => InstructionCategoryItem[]
  saveInstructionCategory: (dto: Partial<InstructionCategoryItem> & { name: string }, id?: string) => InstructionCategoryItem
  deleteInstructionCategory: (id: string) => { deleted: true }
  listArticleTemplates: (kind: 'title' | 'body', query?: { keyword?: string; industryId?: string; source?: string }) => ArticleTemplateItem[]
  saveTitleTemplate: (dto: SaveTitleTemplateDto, id?: string) => ArticleTemplateItem
  saveBodyTemplate: (dto: SaveBodyTemplateDto, id?: string) => ArticleTemplateItem
  deleteArticleTemplate: (id: string) => { deleted: true }

  // 10. Global Storage, CMS Adapters & IAM
  getGlobalStorage: () => PlatformStorageConfigItem | null
  upsertGlobalStorage: (dto: SavePlatformStorageDto) => PlatformStorageConfigItem
  clearGlobalStorage: () => { cleared: true }
  testGlobalStorage: () => { ok: boolean; latencyMs: number; endpoint: string; bucket: string; writeReadVerified: boolean }
  listCmsVendors: () => CmsVendorItem[]
  updateCmsVendorSort: (cms: string, sort: number) => CmsVendorItem
  listCmsAdapters: (cms?: string) => CmsAdapterItem[]
  saveCmsAdapter: (dto: SaveCmsAdapterDto, id?: number) => CmsAdapterItem
  setCmsAdapterStatus: (id: number, status: 'active' | 'disabled') => CmsAdapterItem
  uploadCmsAdapterPackage: (id: number, fileName: string, fileSize: number, rawBlob?: Blob) => CmsAdapterItem
  downloadCmsAdapterPackage: (id: number) => { fileName: string; blob: Blob }
  listAdmins: (query?: { keyword?: string; status?: string }) => SystemAdminItem[]
  saveAdmin: (dto: { username: string; phone?: string | null; password?: string; status?: 'enabled' | 'disabled'; roleIds: number[] }, id?: number) => SystemAdminItem
  deleteAdmin: (id: number) => { deleted: true }
  getAdminPermissions: (id: number) => AdminPermissionsDetail
  saveAdminCustomPermissions: (id: number, menuIds: number[]) => AdminPermissionsDetail
  resetAdminPermissionsToRole: (id: number) => AdminPermissionsDetail
  listRoles: () => SystemRoleItem[]
  saveRole: (dto: { name: string; code: string; remark?: string | null }, id?: number) => SystemRoleItem
  deleteRole: (id: number) => { deleted: true }
  getRoleMenus: (roleId: number) => { role: SystemRoleItem; menuIds: number[]; tree: AdminPermissionMenuNode[] }
  assignRoleMenus: (roleId: number, menuIds: number[]) => SystemRoleItem
  getReadOnlyMenuTree: () => AdminPermissionMenuNode[]
  listOperationLogs: (query?: PageParams & { keyword?: string; module?: string; operatorName?: string }) => PageResult<OperationLogListItem>
  getOperationLogDetail: (id: number) => OperationLogDetailItem
}

export const useGetfaAdminStore = create<GetfaAdminStoreState>((set, get) => ({
  ...createInitialData(),

  resetAllData: () => {
    set(createInitialData())
  },

  appendOpLog: (entry) => {
    const state = get()
    const nextId =
      state.operationLogs.reduce((m, r) => Math.max(m, r.id), 9800) + 1
    const newLog: OperationLogDetailItem = {
      id: nextId,
      operatorId: state.currentAdmin.id,
      operatorName: state.currentAdmin.username,
      module: entry.module,
      action: entry.action,
      objectType: entry.objectType ?? null,
      objectId: entry.objectId ?? null,
      summary: entry.summary,
      createdAt: nowDisplay(),
      trackId: makeTrackId(),
      method: entry.method,
      path: entry.path,
      payload: entry.payload ?? {},
      ip: state.currentAdmin.lastLoginIp || '115.236.182.42',
      ua:
        typeof navigator !== 'undefined'
          ? navigator.userAgent
          : 'GetfaAdminV2/2.0',
    }
    set({ operationLogs: [newLog, ...state.operationLogs] })
  },

  /* ==================== 1. 登录与 RBAC 会话事务 ==================== */
  login: (dto) => {
    const state = get()
    const rawInput = dto.username.trim()
    const uname = rawInput.includes('@') ? rawInput.split('@')[0]! : rawInput
    const lockRec = state.loginFailures[uname]
    const now = Date.now()
    if (lockRec && lockRec.lockedUntil > now) {
      const remainMin = Math.max(1, Math.ceil((lockRec.lockedUntil - now) / 60000))
      throw new AdminApiError({
        httpStatus: 429,
        code: API_ERROR_CODE.RATE_LIMITED,
        message: `连续密码错误已达 5 次上限，当前账号已被安全锁定，请 ${remainMin} 分钟后重试`,
      })
    }

    const found = state.admins.find(
      (a) =>
        a.username === uname ||
        a.username === rawInput ||
        a.phone === rawInput
    )
    if (
      !found ||
      (dto.password !== found.passwordHash &&
        dto.password !== 'getfa2027' &&
        dto.password !== '123456')
    ) {
      const prevCount = lockRec && lockRec.lockedUntil <= now ? lockRec.count : 0
      const nextCount = prevCount + 1
      const isLocked = nextCount >= 5
      set({
        loginFailures: {
          ...state.loginFailures,
          [uname]: {
            count: isLocked ? 5 : nextCount,
            lockedUntil: isLocked ? now + 15 * 60 * 1000 : 0,
          },
        },
      })
      if (isLocked) {
        throw new AdminApiError({
          httpStatus: 429,
          code: API_ERROR_CODE.RATE_LIMITED,
          message: '连续 5 次登录凭证校验失败，已触发 15 分钟安全限流保护（HTTP 429）',
        })
      }
      throw new AdminApiError({
        httpStatus: 401,
        code: API_ERROR_CODE.UNAUTHORIZED,
        message: `用户名或密码不正确（剩余尝试次数：${5 - nextCount} 次）`,
      })
    }

    if (found.status !== 'enabled') {
      throw new AdminApiError({
        httpStatus: 403,
        code: API_ERROR_CODE.ACCOUNT_DISABLED,
        message: '该管理员账号已被超管停用，禁止签发后台会话令牌',
      })
    }

    const ts = nowDisplay()
    const nextAdmins = state.admins.map((a) =>
      a.id === found.id
        ? { ...a, loginCount: a.loginCount + 1, lastLoginAt: ts, updatedAt: ts }
        : a
    )
    const updatedAdmin = nextAdmins.find((a) => a.id === found.id)!
    const session = buildAdminSessionProfile(updatedAdmin, state.roles)
    const nextFailures = { ...state.loginFailures }
    delete nextFailures[uname]

    set({
      admins: nextAdmins,
      currentAdmin: session,
      loginFailures: nextFailures,
    })
    get().appendOpLog({
      module: 'iam',
      action: 'admin.login',
      objectType: 'admin',
      objectId: found.id,
      summary: `管理员 [${found.username}] 登录总管理后台成功`,
      method: 'POST',
      path: '/api/auth/admin/login',
      payload: { username: found.username, password: '***REDACTED***' },
    })

    return {
      accessToken: `gf_adm_jwt_${found.id}_${Date.now().toString(36)}`,
      admin: session,
    }
  },

  switchDemoAdmin: (username) => {
    const state = get()
    const found = state.admins.find(
      (a) => a.username === username && a.status === 'enabled'
    )
    if (!found) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.ACCOUNT_DISABLED,
        message: '目标演示管理员不存在或处于停用状态',
      })
    }
    const session = buildAdminSessionProfile(found, state.roles)
    set({ currentAdmin: session })
    return session
  },

  logout: () => {
    // 保持仿真状态但清理外部存储令牌
  },

  /* ==================== 2. 控制台总览 & 运营统计 ==================== */
  getDashboardOverview: (trendRange = '7d') => {
    const s = get()
    const canViewAuth =
      s.currentAdmin.permissions.includes('*') ||
      s.currentAdmin.permissions.includes('system:authentication:list')

    const pendingList = s.authRecords
      .filter((r) => r.status === 'pending')
      .map((r) => {
        const u = s.users.find((usr) => usr.id === r.userId)
        const basicCompanyName = u?.companyName || ''
        const subjectName =
          r.authType === 'enterprise'
            ? r.companyName || '-'
            : r.personalName || '-'
        const subjectMismatch =
          r.authType === 'enterprise' &&
          Boolean(basicCompanyName) &&
          Boolean(r.companyName) &&
          basicCompanyName !== r.companyName
        return {
          id: r.id,
          userId: r.userId,
          customerName: u?.username || `uid_${r.userId}`,
          subjectName,
          subjectMismatch,
          authType: r.authType,
          industry: r.industry,
          submittedAt: r.submittedAt,
        }
      })

    const coolingChannels = s.modelChannels.filter((c) => Boolean(c.cooldownUntil)).length
    const coolingCreds = s.modelCredentials.filter((c) => Boolean(c.cooldownUntil)).length
    const quotaHighCreds = s.modelCredentials.filter(
      (c) => c.dailyQuota > 0 && c.usedToday / c.dailyQuota >= 0.8
    ).length
    const recentFailures = s.drilldownItems.filter((d) =>
      d.status.includes('failed')
    ).length

    const nowMs = Date.now()
    const expiring7d = s.users.filter((u) => {
      if (!u.membership || u.membership.state === 'expired') return false
      const exp = Date.parse(u.membership.expiresAt.replace(' ', 'T'))
      return !Number.isNaN(exp) && exp > nowMs && exp - nowMs <= 7 * 86400 * 1000
    }).length

    const daysCount =
      trendRange === '30d' ? 14 : trendRange === '14d' ? 10 : trendRange === 'this_month' ? 8 : 7
    const baseDates = [
      '12-20', '12-21', '12-22', '12-23', '12-24', '12-25', '12-26',
      '12-27', '12-28', '12-29', '12-30', '12-31', '01-01', '01-02',
    ].slice(-daysCount)

    const publishTrend = baseDates.map((date, idx) => {
      const websiteSucceeded = 48 + ((idx * 11) % 29)
      const selfMediaSucceeded = 62 + ((idx * 13) % 34)
      const failed = 2 + (idx % 4)
      const totalSucceeded = websiteSucceeded + selfMediaSucceeded
      const successRate = Number(
        ((totalSucceeded / (totalSucceeded + failed)) * 100).toFixed(1)
      )
      return {
        date,
        websiteSucceeded,
        selfMediaSucceeded,
        totalSucceeded,
        failed,
        successRate,
      }
    })

    const costCreditTrend = baseDates.map((date, idx) => {
      const totalTokens = 380000 + idx * 34500 + ((idx % 3) * 28000)
      const modelCostRmb = Number((totalTokens * 0.0000048).toFixed(2))
      const creditsConsumed = Math.round(modelCostRmb * s.modelBilling.creditsPerRmb * s.modelBilling.multiplier)
      return {
        date,
        modelCostRmb,
        totalTokens,
        creditsConsumed,
      }
    })

    const planCounter: Record<string, number> = {}
    for (const u of s.users) {
      const pName = u.membership?.planName || '未分配套餐'
      planCounter[pName] = (planCounter[pName] || 0) + 1
    }

    const totalBalance = s.users.reduce((acc, u) => acc + u.credits.balance, 0)
    const totalFrozen = s.users.reduce((acc, u) => acc + u.credits.frozenBalance, 0)
    const totalConsumed = s.users.reduce((acc, u) => acc + u.credits.totalConsumed, 0)

    const rangeLabelMap: Record<DashboardTrendRange, string> = {
      '7d': '近 7 天',
      '14d': '近 14 天',
      '30d': '近 30 天',
      this_month: '本月至今',
    }

    return {
      refreshedAt: nowDisplay(),
      trendRange,
      trendRangeLabel: rangeLabelMap[trendRange],
      canViewAuthDetail: canViewAuth,
      alerts: {
        pendingAuthentications: pendingList.length,
        recentPublishFailures24h: recentFailures,
        modelAlertsCount: coolingChannels + coolingCreds + quotaHighCreds,
        expiringMemberships7d: expiring7d,
      },
      kpis: {
        users: {
          total: s.users.length,
          todayNew: 1,
          enabled: s.users.filter((u) => u.status === 'enabled').length,
        },
        memberships: {
          activePaid: s.users.filter((u) => u.membership?.state === 'active').length,
          trial: s.users.filter((u) => u.membership?.state === 'trial').length,
          expired: s.users.filter((u) => u.membership?.state === 'expired').length,
        },
        todayPublishing: {
          totalSucceeded: 134,
          websiteSucceeded: 58,
          selfMediaSucceeded: 76,
          failed: recentFailures,
          successRate: Number(((134 / Math.max(1, 134 + recentFailures)) * 100).toFixed(1)),
          runningTasks:
            s.selfMediaTasks.filter((t) => t.status === 'running').length +
            s.websiteTasks.filter((t) => t.status === 'running').length,
        },
        todayModel: {
          calls: 428,
          successRate: 98.6,
          totalTokens: 1642800,
          estimatedCostRmb: 7.92,
        },
        credits: {
          todayConsumed: 1980,
          totalBalance,
          totalFrozen,
          totalConsumed,
        },
      },
      publishTrend,
      costCreditTrend,
      planDistribution: Object.entries(planCounter).map(([name, value]) => ({
        name,
        value,
      })),
      pendingAuthPreview: canViewAuth ? pendingList.slice(0, 5) : [],
      runtimeSnapshot: {
        runningWebBatches: s.websiteTasks.filter((t) => t.status === 'running').length,
        runningSmTasks: s.selfMediaTasks.filter((t) => t.status === 'running').length,
        mediaAccountsNormal: s.platformAccounts.filter(
          (a) => a.authStatus === 'authorized' && a.adminEnabled
        ).length,
        mediaAccountsAbnormal: s.platformAccounts.filter(
          (a) => a.authStatus !== 'authorized' || !a.adminEnabled
        ).length,
        enabledChannels: s.modelChannels.filter((c) => c.enabled).length,
        coolingChannels,
        coolingCredentials: coolingCreds,
        quotaHighCredentials: quotaHighCreds,
      },
    }
  },

  getArticleStatsOverview: (range = '7d') => {
    const s = get()
    const rangeOpt = STATS_RANGE_OPTIONS.find((o) => o.value === range)
    const factor =
      range === 'today' || range === '24h' || range === 'yesterday'
        ? 1
        : range === '30d' || range === 'this_month' || range === 'last_month'
          ? 14
          : 5

    const pubFailCount = s.drilldownItems.filter(
      (d) => d.status === 'publish_failed'
    ).length
    const genFailCount = s.drilldownItems.filter(
      (d) => d.status === 'generate_failed'
    ).length

    const webSucc = 58 * factor
    const smSucc = 76 * factor
    const webGenFail = Math.max(0, genFailCount > 1 ? 1 : 0)
    const smGenFail = genFailCount
    const webPubFail = s.drilldownItems.filter(
      (d) => d.bizType === 'website' && d.status === 'publish_failed'
    ).length
    const smPubFail = s.drilldownItems.filter(
      (d) => d.bizType === 'self_media' && d.status === 'publish_failed'
    ).length

    const totalSucc = webSucc + smSucc
    const totalArticles = totalSucc + genFailCount + pubFailCount + 14

    return {
      range,
      rangeLabel: rangeOpt?.label || '近7天',
      from: '2026-12-27 00:00:00',
      to: '2027-01-02 23:59:59',
      refreshedAt: nowDisplay(),
      summary: {
        totalArticles,
        publishedSucceeded: totalSucc,
        generateFailed: genFailCount,
        publishFailed: pubFailCount,
        successRate: Number(
          ((totalSucc / Math.max(1, totalSucc + genFailCount + pubFailCount)) * 100).toFixed(1)
        ),
        totalTokens: totalSucc * 4120,
        estimatedCostRmb: Number((totalSucc * 0.0198).toFixed(2)),
      },
      websiteSummary: {
        totalArticles: webSucc + webGenFail + webPubFail + 6,
        publishedSucceeded: webSucc,
        generateFailed: webGenFail,
        publishFailed: webPubFail,
        successRate: Number(
          ((webSucc / Math.max(1, webSucc + webGenFail + webPubFail)) * 100).toFixed(1)
        ),
        totalTokens: webSucc * 4480,
        estimatedCostRmb: Number((webSucc * 0.022).toFixed(2)),
      },
      selfMediaSummary: {
        totalArticles: smSucc + smGenFail + smPubFail + 8,
        publishedSucceeded: smSucc,
        generateFailed: smGenFail,
        publishFailed: smPubFail,
        successRate: Number(
          ((smSucc / Math.max(1, smSucc + smGenFail + smPubFail)) * 100).toFixed(1)
        ),
        totalTokens: smSucc * 3840,
        estimatedCostRmb: Number((smSucc * 0.0176).toFixed(2)),
      },
      platformRows: [
        {
          platform: 'website',
          label: '企业官网 CMS 矩阵',
          bizType: 'website',
          bizLabel: '网站发布',
          total: webSucc + webPubFail + 6,
          succeeded: webSucc,
          generateFailed: webGenFail,
          publishFailed: webPubFail,
          failed: webGenFail + webPubFail,
          pendingGenerate: 4,
          pendingReview: 2,
          pendingPublish: 2,
          processing: 1,
          successRate: Number(((webSucc / Math.max(1, webSucc + webPubFail)) * 100).toFixed(1)),
        },
        {
          platform: 'baijiahao',
          label: '百家号',
          bizType: 'self_media',
          bizLabel: '自媒体分发',
          total: Math.round(smSucc * 0.36) + smGenFail + 3,
          succeeded: Math.round(smSucc * 0.36),
          generateFailed: smGenFail,
          publishFailed: 0,
          failed: smGenFail,
          pendingGenerate: 3,
          pendingReview: 1,
          pendingPublish: 2,
          processing: 1,
          successRate: smGenFail > 0 ? 96.4 : 100,
        },
        {
          platform: 'toutiao',
          label: '头条号',
          bizType: 'self_media',
          bizLabel: '自媒体分发',
          total: Math.round(smSucc * 0.28) + smPubFail + 2,
          succeeded: Math.round(smSucc * 0.28),
          generateFailed: 0,
          publishFailed: smPubFail,
          failed: smPubFail,
          pendingGenerate: 2,
          pendingReview: 0,
          pendingPublish: 1,
          processing: 0,
          successRate: smPubFail > 0 ? 95.5 : 100,
        },
        {
          platform: 'wechat_mp',
          label: '公众号',
          bizType: 'self_media',
          bizLabel: '自媒体分发',
          total: Math.round(smSucc * 0.2) + 2,
          succeeded: Math.round(smSucc * 0.2),
          generateFailed: 0,
          publishFailed: 0,
          failed: 0,
          pendingGenerate: 1,
          pendingReview: 3,
          pendingPublish: 1,
          processing: 0,
          successRate: 100,
        },
        {
          platform: 'sohu',
          label: '搜狐号',
          bizType: 'self_media',
          bizLabel: '自媒体分发',
          total: Math.round(smSucc * 0.16) + 1,
          succeeded: Math.round(smSucc * 0.16),
          generateFailed: 0,
          publishFailed: 0,
          failed: 0,
          pendingGenerate: 0,
          pendingReview: 0,
          pendingPublish: 1,
          processing: 0,
          successRate: 100,
        },
      ],
      queueSuggestions: [
        {
          bizType: 'website',
          label: '网站 CMS 发布队列',
          pendingGenerate: 4,
          pendingReview: 2,
          pendingPublish: 2,
          pausedBlocked: 0,
          overdue: webPubFail,
          processing: 1,
          lastHourSucceeded: 14,
          suggestion:
            webPubFail > 0
              ? '检测到目标站点 API 验签时间偏移失败记录，校准服务器时钟后可一键重放待发布。'
              : '云端与桌面双通道队列吞吐平稳，无阻塞积压。',
        },
        {
          bizType: 'self_media',
          label: '自媒体多平台分发队列',
          pendingGenerate: 8,
          pendingReview: 5,
          pendingPublish: 5,
          pausedBlocked: 1,
          overdue: smPubFail + smGenFail,
          processing: 1,
          lastHourSucceeded: 18,
          suggestion:
            smPubFail > 0
              ? '1 个头条号本地会话 Cookie 过期，建议提醒客户桌面端续签后执行失败重置。'
              : '各授权自媒体账号频控水位健康。',
        },
      ],
      tokenByBiz: [
        {
          bizType: 'website',
          label: '网站发布生成',
          callCount: webSucc + 4,
          successCalls: webSucc,
          inputTokens: webSucc * 1720,
          outputTokens: webSucc * 2760,
          totalTokens: webSucc * 4480,
          creditsCost: webSucc * 11,
          estimatedCostRmb: Number((webSucc * 0.022).toFixed(2)),
        },
        {
          bizType: 'self_media',
          label: '自媒体矩阵成文',
          callCount: smSucc + 3,
          successCalls: smSucc,
          inputTokens: smSucc * 1440,
          outputTokens: smSucc * 2400,
          totalTokens: smSucc * 3840,
          creditsCost: smSucc * 9,
          estimatedCostRmb: Number((smSucc * 0.0176).toFixed(2)),
        },
      ],
      failureReasonCharts: {
        generate:
          genFailCount > 0
            ? [{ name: '客户自有模型 Key 余额不足 (402)', value: genFailCount }]
            : [],
        publish: [
          ...(smPubFail > 0 ? [{ name: '自媒体本地 Cookie 登录态过期', value: smPubFail }] : []),
          ...(webPubFail > 0 ? [{ name: '目标 CMS 签名时间戳偏移', value: webPubFail }] : []),
        ],
      },
      generateFailureReasons: s.drilldownItems
        .filter((d) => d.stage === 'generate' && d.status.includes('failed'))
        .map((d) => ({
          bizType: d.bizType,
          bizLabel: d.bizLabel,
          stage: 'generate' as const,
          platform: d.platform,
          platformLabel: d.platformLabel,
          reason: d.errorMessage || '模型生成异常',
          rawReason: d.errorCode || 'GENERATE_ERROR',
          suggestion: d.suggestion || '建议检查模型池与密钥余额后重放',
          count: 1,
          lastOccurredAt: d.updatedAt,
        })),
      publishFailureReasons: s.drilldownItems
        .filter((d) => d.stage === 'publish' && d.status.includes('failed'))
        .map((d) => ({
          bizType: d.bizType,
          bizLabel: d.bizLabel,
          stage: 'publish' as const,
          platform: d.platform,
          platformLabel: d.platformLabel,
          reason: d.errorMessage || '推送异常',
          rawReason: d.errorCode || 'PUBLISH_ERROR',
          suggestion: d.suggestion || '核验站点/账号连接后重置待发布',
          count: 1,
          lastOccurredAt: d.updatedAt,
        })),
      dailyTrend: [
        '12-27', '12-28', '12-29', '12-30', '12-31', '01-01', '01-02',
      ].map((date, idx) => ({
        date,
        total: 118 + idx * 6,
        websiteTotal: 51 + idx * 3,
        websiteSucceeded: 50 + idx * 3,
        websiteGenFailed: 0,
        websitePubFailed: idx === 6 ? webPubFail : 0,
        selfMediaTotal: 67 + idx * 3,
        selfMediaSucceeded: 66 + idx * 3,
        selfMediaGenFailed: idx === 6 ? smGenFail : 0,
        selfMediaPubFailed: idx === 6 ? smPubFail : 0,
        failed: idx === 6 ? webPubFail + smGenFail + smPubFail : 1,
      })),
      modelCostRows: [
        {
          providerScope: 'platform',
          channelId: 'ch_deepseek_v3_main',
          channelName: 'DeepSeek-V3 工业长文主力 #1',
          provider: 'deepseek',
          modelCode: 'deepseek-chat',
          callCount: Math.round(totalSucc * 0.56),
          successCount: Math.round(totalSucc * 0.56),
          successRate: 100,
          inputTokens: Math.round(totalSucc * 0.56 * 1820),
          outputTokens: Math.round(totalSucc * 0.56 * 2940),
          totalTokens: Math.round(totalSucc * 0.56 * 4760),
          estimatedCostRmb: Number((totalSucc * 0.56 * 0.0271).toFixed(2)),
          avgDurationMs: 13840,
        },
        {
          providerScope: 'platform',
          channelId: 'ch_doubao_seed_lite',
          channelName: '豆包 Seed 2.1 Lite 极速批量池',
          provider: 'doubao',
          modelCode: 'doubao-seed-2-1-lite-260915',
          callCount: Math.round(totalSucc * 0.44),
          successCount: Math.round(totalSucc * 0.44),
          successRate: 99.6,
          inputTokens: Math.round(totalSucc * 0.44 * 1410),
          outputTokens: Math.round(totalSucc * 0.44 * 2390),
          totalTokens: Math.round(totalSucc * 0.44 * 3800),
          estimatedCostRmb: Number((totalSucc * 0.44 * 0.0076).toFixed(2)),
          avgDurationMs: 6720,
        },
      ],
    }
  },

  getArticleDrilldown: (query) => {
    const s = get()
    const canReset =
      s.currentAdmin.permissions.includes('*') ||
      s.currentAdmin.permissions.includes('system:article-tasks:control')

    const filtered = s.drilldownItems.filter((item) => {
      if (query.bizType && item.bizType !== query.bizType) return false
      if (query.platform && item.platform !== query.platform) return false
      if (query.status && item.status !== query.status) return false
      if (
        query.reason &&
        !(item.errorMessage || '').includes(query.reason) &&
        !(item.errorCode || '').includes(query.reason)
      ) {
        return false
      }
      return true
    })

    const paged = paginate(
      filtered.map(({ bodyHtml: _b, ...rest }) => rest),
      query
    )
    return {
      ...paged,
      canReset,
    }
  },

  resetArticleFailures: (dto) => {
    const s = get()
    const idSet = new Set(dto.ids || [])
    let affected = 0
    let resetToGenerate = 0
    let resetToPublish = 0
    const ts = nowDisplay()

    const nextItems = s.drilldownItems.map((item) => {
      const matchBiz = item.bizType === dto.bizType
      const matchStage = item.stage === dto.stage
      const isFailed = item.status.includes('failed')
      if (!matchBiz || !matchStage || !isFailed) return item
      if (dto.mode === 'selected' && !idSet.has(item.id)) return item
      if (dto.platform && item.platform !== dto.platform) return item

      affected += 1
      if (dto.stage === 'generate') {
        resetToGenerate += 1
        return {
          ...item,
          status: 'pending_generate',
          errorCode: null,
          errorMessage: null,
          updatedAt: ts,
        }
      }
      resetToPublish += 1
      return {
        ...item,
        status: 'pending_publish',
        errorCode: null,
        errorMessage: null,
        updatedAt: ts,
      }
    })

    set({ drilldownItems: nextItems })
    get().appendOpLog({
      module: 'operations',
      action: 'article_stats.reset_failures',
      objectType: dto.bizType,
      objectId: dto.stage,
      summary: `重置 ${dto.bizType === 'website' ? '网站发布' : '自媒体分发'} ${dto.stage === 'generate' ? '生成失败' : '发布失败'} 记录共 ${affected} 条`,
      method: 'POST',
      path: '/api/system/operations/article-stats/reset-failures',
      payload: dto,
    })

    return { affected, resetToGenerate, resetToPublish }
  },

  getArticlePreview: (bizType, refUid) => {
    const s = get()
    const found = s.drilldownItems.find(
      (d) => d.bizType === bizType && (d.refUid === refUid || d.articleUid === refUid)
    )
    if (!found) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `未找到正文快照 (${refUid})`,
      })
    }
    return {
      title: found.title,
      bodyHtml:
        found.bodyHtml ||
        '<p>该记录在生成阶段中断，尚未写入正文 HTML 快照。</p>',
      publishedUrl: found.publishedUrl,
      bizLabel: found.bizLabel,
      platformLabel: found.platformLabel,
      accountOrTarget: found.accountOrTarget,
      status: found.status,
      publishedAt: found.publishedAt,
    }
  },

  getModelStatsOverview: (range = '7d', scope = 'platform') => {
    const s = get()
    const rangeOpt = STATS_RANGE_OPTIONS.find((o) => o.value === range)
    const mult =
      scope === 'platform' ? 1 : scope === 'all' ? 1.18 : 0.18
    const calls = Math.max(12, Math.round(2840 * mult))
    const failedCalls = scope === 'custom' ? 14 : 26
    const successCalls = calls - failedCalls
    const promptTokens = Math.round(calls * 1680)
    const completionTokens = Math.round(calls * 2620)
    const totalTokens = promptTokens + completionTokens
    const estimatedCostRmb =
      scope === 'custom'
        ? 0
        : Number((totalTokens * 0.0000046).toFixed(2))

    const scopeNoticeMap: Record<ModelStatsScope, string> = {
      platform:
        '当前口径：仅统计走「平台全局调度池」并由平台承担上游账单与算力结算的调用。',
      all: '当前口径：汇总「平台资源池 + 客户自有 API Key 直连」全平台总推理规模。',
      custom:
        '当前口径：仅统计旗舰客户使用「自有模型 API Key」直连调用（平台不产生上游供应商现金成本）。',
    }

    const alerts = s.modelCredentials
      .filter(
        (c) =>
          Boolean(c.cooldownUntil) ||
          (c.dailyQuota > 0 && c.usedToday / c.dailyQuota >= 0.8)
      )
      .map((c) => ({
        id: c.id,
        name: c.name,
        providerCode: c.providerCode,
        providerLabel: c.providerLabel,
        dailyQuota: c.dailyQuota,
        usedToday: c.usedToday,
        usagePct: Number(
          ((c.usedToday / Math.max(1, c.dailyQuota)) * 100).toFixed(1)
        ),
        cooling: Boolean(c.cooldownUntil),
      }))

    return {
      range,
      rangeLabel: rangeOpt?.label || '近7天',
      scope,
      from: '2026-12-27 00:00:00',
      to: '2027-01-02 23:59:59',
      refreshedAt: nowDisplay(),
      scopeNotice: scopeNoticeMap[scope],
      summary: {
        calls,
        successCalls,
        failedCalls,
        successRate: Number(((successCalls / Math.max(1, calls)) * 100).toFixed(1)),
        promptTokens,
        completionTokens,
        totalTokens,
        promptShare: 39.1,
        completionShare: 60.9,
        estimatedCostRmb,
        avgTokens: 4300,
        avgCostRmb: scope === 'custom' ? 0 : 0.0198,
        avgLatencyMs: 11240,
        callChangePct: 14.8,
        tokenChangePct: 18.2,
        costChangePct: scope === 'custom' ? 0 : 12.4,
        previousCalls: Math.round(calls * 0.87),
        previousTokens: Math.round(totalTokens * 0.84),
        previousCostRmb: Number((estimatedCostRmb * 0.89).toFixed(2)),
      },
      channelHealth: {
        totalChannels: s.modelChannels.length,
        enabledChannels: s.modelChannels.filter((c) => c.enabled).length,
        coolingChannels: s.modelChannels.filter((c) => Boolean(c.cooldownUntil)).length,
        enabledCredentials: s.modelCredentials.filter((c) => c.enabled).length,
        coolingCredentials: s.modelCredentials.filter((c) => Boolean(c.cooldownUntil)).length,
        quotaAlertCount: alerts.length,
        alerts,
      },
      insights: [
        {
          key: 'highest_cost',
          tone: 'info',
          title: '成本主消耗场景',
          headline: '网站长文生成占总 Token 54.2%',
          detail: '平均单篇输出 2,760 Tokens，建议常规新闻稿继续引导分流至豆包 Seed 2.1 Lite。',
        },
        {
          key: 'fastest_growth',
          tone: 'info',
          title: '环比增速最快业务',
          headline: '声明式智能体调用环比 +31.5%',
          detail: '合规审查官与长尾标题生成官日均活跃客户数持续走高。',
        },
        {
          key: 'high_concentration',
          tone: 'warn',
          title: '供应商配额水位关注',
          headline: 'DeepSeek 企业主账号日额度已用 83.6%',
          detail: '火山方舟高并发池余量充足（31.2%），故障转移权重正常就绪。',
        },
      ],
      dailyTrend: [
        '12-27', '12-28', '12-29', '12-30', '12-31', '01-01', '01-02',
      ].map((date, idx) => {
        const dayCalls = Math.round((calls / 7) * (0.86 + idx * 0.045))
        const dayTokens = dayCalls * 4300
        return {
          date,
          calls: dayCalls,
          totalTokens: dayTokens,
          estimatedCostRmb:
            scope === 'custom' ? 0 : Number((dayTokens * 0.0000046).toFixed(2)),
          byBiz: {
            website_article: Math.round(dayTokens * 0.54),
            self_media_article: Math.round(dayTokens * 0.34),
            plugin_agent_run: Math.round(dayTokens * 0.12),
          },
        }
      }),
      byBusiness: [
        {
          bizKey: 'website_article',
          bizLabel: '网站 CMS 文章生成',
          calls: Math.round(calls * 0.51),
          successCalls: Math.round(calls * 0.51) - 8,
          failedCalls: 8,
          successRate: 99.4,
          promptTokens: Math.round(promptTokens * 0.53),
          completionTokens: Math.round(completionTokens * 0.55),
          totalTokens: Math.round(totalTokens * 0.542),
          estimatedCostRmb: Number((estimatedCostRmb * 0.56).toFixed(2)),
          costShare: 56.0,
          tokenShare: 54.2,
          avgTokens: 4560,
          avgCostRmb: scope === 'custom' ? 0 : 0.0218,
          avgLatencyMs: 13400,
          callChangePct: 12.1,
          tokenChangePct: 14.5,
          costChangePct: 10.8,
        },
        {
          bizKey: 'self_media_article',
          bizLabel: '自媒体矩阵文章生成',
          calls: Math.round(calls * 0.36),
          successCalls: Math.round(calls * 0.36) - 10,
          failedCalls: 10,
          successRate: 99.0,
          promptTokens: Math.round(promptTokens * 0.34),
          completionTokens: Math.round(completionTokens * 0.34),
          totalTokens: Math.round(totalTokens * 0.34),
          estimatedCostRmb: Number((estimatedCostRmb * 0.27).toFixed(2)),
          costShare: 27.0,
          tokenShare: 34.0,
          avgTokens: 3840,
          avgCostRmb: scope === 'custom' ? 0 : 0.0149,
          avgLatencyMs: 8120,
          callChangePct: 15.4,
          tokenChangePct: 17.9,
          costChangePct: 9.2,
        },
        {
          bizKey: 'plugin_agent_run',
          bizLabel: '技能插件与热点智能体',
          calls: Math.round(calls * 0.13),
          successCalls: Math.round(calls * 0.13) - 4,
          failedCalls: 4,
          successRate: 98.9,
          promptTokens: Math.round(promptTokens * 0.13),
          completionTokens: Math.round(completionTokens * 0.11),
          totalTokens: Math.round(totalTokens * 0.118),
          estimatedCostRmb: Number((estimatedCostRmb * 0.17).toFixed(2)),
          costShare: 17.0,
          tokenShare: 11.8,
          avgTokens: 3910,
          avgCostRmb: scope === 'custom' ? 0 : 0.0258,
          avgLatencyMs: 14900,
          callChangePct: 31.5,
          tokenChangePct: 29.8,
          costChangePct: 26.4,
        },
      ],
      byModel: [
        {
          provider: 'deepseek',
          providerLabel: 'DeepSeek',
          providerScope: scope === 'custom' ? 'custom' : 'platform',
          modelCode: 'deepseek-chat',
          calls: Math.round(calls * 0.52),
          successCalls: Math.round(calls * 0.52) - 6,
          failedCalls: 6,
          successRate: 99.6,
          promptTokens: Math.round(promptTokens * 0.54),
          completionTokens: Math.round(completionTokens * 0.55),
          totalTokens: Math.round(totalTokens * 0.546),
          estimatedCostRmb: Number((estimatedCostRmb * 0.64).toFixed(2)),
          avgTokens: 4510,
          avgCostRmb: scope === 'custom' ? 0 : 0.0243,
          avgLatencyMs: 13850,
        },
        {
          provider: 'doubao',
          providerLabel: '豆包 / 火山方舟',
          providerScope: 'platform',
          modelCode: 'doubao-seed-2-1-lite-260915',
          calls: Math.round(calls * 0.39),
          successCalls: Math.round(calls * 0.39) - 4,
          failedCalls: 4,
          successRate: 99.6,
          promptTokens: Math.round(promptTokens * 0.36),
          completionTokens: Math.round(completionTokens * 0.36),
          totalTokens: Math.round(totalTokens * 0.36),
          estimatedCostRmb: Number((estimatedCostRmb * 0.19).toFixed(2)),
          avgTokens: 3960,
          avgCostRmb: scope === 'custom' ? 0 : 0.0096,
          avgLatencyMs: 6790,
        },
        {
          provider: 'deepseek',
          providerLabel: 'DeepSeek',
          providerScope: 'platform',
          modelCode: 'deepseek-reasoner',
          calls: Math.round(calls * 0.09),
          successCalls: Math.round(calls * 0.09) - 2,
          failedCalls: 2,
          successRate: 99.2,
          promptTokens: Math.round(promptTokens * 0.1),
          completionTokens: Math.round(completionTokens * 0.09),
          totalTokens: Math.round(totalTokens * 0.094),
          estimatedCostRmb: Number((estimatedCostRmb * 0.17).toFixed(2)),
          avgTokens: 4480,
          avgCostRmb: scope === 'custom' ? 0 : 0.0374,
          avgLatencyMs: 18920,
        },
      ],
      topFailures: [
        {
          errorCode: 'UPSTREAM_429_RPM',
          provider: 'kimi',
          providerLabel: 'Kimi / 月之暗面',
          modelCode: 'moonshot-v1-32k',
          reason: '上游账号触发分钟级 RPM 并发限流，已自动切至热备通道',
          rawReason: 'HTTP 429 rate_limit_reached_error',
          suggestion: '可在大模型调度池页一键解除冷却或调低该灾备通道权重',
          count: 12,
          lastOccurredAt: '2027-01-02 20:22:15',
        },
        {
          errorCode: 'CUSTOM_KEY_402',
          provider: 'deepseek',
          providerLabel: '客户自有 DeepSeek',
          modelCode: 'deepseek-chat',
          reason: '客户自有 API Key 账户欠费 (HTTP 402)',
          rawReason: 'Insufficient Balance',
          suggestion: '提示客户充值自有模型余额或改用平台托管算力池',
          count: 8,
          lastOccurredAt: '2027-01-02 15:58:01',
        },
      ],
    }
  },

  /* ==================== 3. 终端客户管理 & 单字段乐观锁权益微调 & 算力调账 ==================== */
  getUsersSummary: () => {
    const users = get().users
    const nowMs = Date.now()
    return {
      total: users.length,
      active: users.filter((u) => u.status === 'enabled' && u.membership?.state === 'active').length,
      trial: users.filter((u) => u.status === 'enabled' && u.membership?.state === 'trial').length,
      expiring30d: users.filter((u) => {
        if (u.status !== 'enabled' || !u.membership || u.membership.state === 'expired') return false
        const exp = Date.parse(u.membership.expiresAt.replace(' ', 'T'))
        return !Number.isNaN(exp) && exp > nowMs && exp - nowMs <= 30 * 86400 * 1000
      }).length,
      expired: users.filter((u) => u.membership?.state === 'expired').length,
      disabled: users.filter((u) => u.status === 'disabled').length,
    }
  },

  listUsers: (query) => {
    const s = get()
    const kw = (query.keyword || '').trim().toLowerCase()
    const nowMs = Date.now()
    const filtered = s.users.filter((u) => {
      if (kw) {
        const hay = `${u.username} ${u.phone || ''} ${u.companyName || ''} ${u.companyShortName || ''} ${u.contactName || ''}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      if (query.username && !u.username.toLowerCase().includes(query.username.toLowerCase())) return false
      if (query.phone && !(u.phone || '').includes(query.phone)) return false
      if (query.productId && u.membership?.productId !== Number(query.productId)) return false
      if (query.membershipLevel && String(u.membership?.planId) !== query.membershipLevel && u.membership?.planName !== query.membershipLevel) return false
      if (query.membershipState) {
        if (query.membershipState === 'disabled' && u.status !== 'disabled') return false
        if (query.membershipState === 'active' && (u.status !== 'enabled' || u.membership?.state !== 'active')) return false
        if (query.membershipState === 'trial' && (u.status !== 'enabled' || u.membership?.state !== 'trial')) return false
        if (query.membershipState === 'expired' && u.membership?.state !== 'expired') return false
        if (query.membershipState === 'expiring30d') {
          if (u.status !== 'enabled' || !u.membership || u.membership.state === 'expired') return false
          const exp = Date.parse(u.membership.expiresAt.replace(' ', 'T'))
          if (Number.isNaN(exp) || exp <= nowMs || exp - nowMs > 30 * 86400 * 1000) return false
        }
      }
      return true
    })
    return paginate(filtered, query)
  },

  createUser: (dto) => {
    const s = get()
    const uname = dto.username.trim()
    if (!uname || uname.length < 3) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '客户登录账号至少 3 个字符',
      })
    }
    if (s.users.some((u) => u.username.toLowerCase() === uname.toLowerCase())) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `客户账号「${uname}」已存在，请更换唯一登录名`,
      })
    }
    const plan =
      (dto.planId ? s.plans.find((p) => p.id === dto.planId) : null) ||
      s.plans.find((p) => p.isDefaultTrial) ||
      s.plans[0]!

    const nextId = s.users.reduce((m, u) => Math.max(m, u.id), 1000) + 1
    const ts = nowDisplay()
    const iso = nowIso()
    const expDate = new Date()
    if (plan.durationUnit === 'day') expDate.setDate(expDate.getDate() + plan.durationValue)
    else expDate.setMonth(expDate.getMonth() + plan.durationValue)
    const pad = (n: number) => String(n).padStart(2, '0')
    const expiresAt = `${expDate.getFullYear()}-${pad(expDate.getMonth() + 1)}-${pad(expDate.getDate())} 23:59:59`

    const grantCredits = plan.includedCredits > 0 ? plan.includedCredits : 0
    const newUser: AdminUserListItem = {
      id: nextId,
      username: uname,
      agentId: null,
      status: 'enabled',
      createdAt: ts,
      phone: dto.phone?.trim() || null,
      registerIp: '115.236.182.42',
      loginCount: 0,
      lastLoginAt: null,
      lastLoginIp: null,
      companyName: dto.companyName?.trim() || null,
      companyShortName: dto.companyShortName?.trim() || null,
      contactName: dto.contactName?.trim() || null,
      industryCategoryId: dto.industryCategoryId || 'ind_machinery',
      website: dto.website?.trim() || null,
      address: dto.address?.trim() || null,
      mediaPlatformLimits: cloneDeep(plan.defaultMediaPlatformLimits || buildDefaultPlatformLimits()),
      hasLedgerRecords: grantCredits > 0,
      stats: { websiteCount: 0, mediaAccountCount: 0, todayPublishedCount: 0, totalPublishedCount: 0 },
      credits: {
        balance: grantCredits,
        frozenBalance: 0,
        totalGranted: grantCredits,
        totalConsumed: 0,
        status: 'active',
      },
      membership: {
        planId: plan.id,
        planName: plan.name,
        isDefaultTrial: plan.isDefaultTrial,
        productId: plan.productId,
        productName: plan.productName,
        startedAt: ts,
        expiresAt,
        websiteLimit: plan.includedWebsiteLimit,
        dailyPublishQuota: plan.dailyPublishQuota,
        allowWebPublish: plan.allowWebPublish,
        allowDesktopPublish: plan.allowDesktopPublish,
        allowWebPublishOverride: null,
        allowDesktopPublishOverride: null,
        allowCustomModel: plan.allowCustomModel,
        allowCustomStorage: plan.allowCustomStorage,
        storageQuotaMb: plan.storageQuotaMb,
        allowCustomModelOverride: null,
        allowCustomStorageOverride: null,
        storageQuotaMbOverride: null,
        clientMenuCount: plan.clientMenuCount,
        clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
        updatedAt: iso,
        state: plan.isDefaultTrial ? 'trial' : 'active',
      },
    }

    const nextLedgers = [...s.creditLedgers]
    if (grantCredits > 0) {
      const ldgId = nextLedgers.reduce((m, l) => Math.max(m, l.id), 9000) + 1
      nextLedgers.unshift({
        id: ldgId,
        ledgerUid: `ldg_${Date.now().toString(36)}`,
        userId: nextId,
        username: uname,
        phone: newUser.phone || '',
        companyName: newUser.companyName || '-',
        bizScene: 'package_order',
        changeType: 'grant',
        delta: grantCredits,
        frozenDelta: 0,
        netDelta: grantCredits,
        balanceAfter: grantCredits,
        frozenAfter: 0,
        settledCredits: 0,
        taskStatus: 'succeeded',
        inputTokens: 0,
        outputTokens: 0,
        callCount: 0,
        multiplier: null,
        inputPrice: null,
        outputPrice: null,
        priceSource: `plan:${plan.code}`,
        channelId: '-',
        modelCode: '-',
        refType: 'membership_init',
        refUid: `mem_${nextId}_init`,
        operatorType: 'admin',
        operatorId: s.currentAdmin.id,
        remark: `后台开户分配套餐 [${plan.name}] 配赠 ${grantCredits} 算力`,
        createdAt: ts,
      })
    }

    const nextMemLogs: MembershipLogItem[] = [
      {
        id: s.membershipLogs.reduce((m, l) => Math.max(m, l.id), 500) + 1,
        userId: nextId,
        changeType: 'init',
        beforeSnapshot: null,
        afterSnapshot: buildMembershipSnapshot(newUser.membership!),
        operatorId: s.currentAdmin.id,
        operatorType: 'admin',
        operatorName: s.currentAdmin.username,
        reason: `后台新建客户账号并初始化套餐 [${plan.name}]`,
        createdAt: ts,
      },
      ...s.membershipLogs,
    ]

    set({
      users: [newUser, ...s.users],
      creditLedgers: nextLedgers,
      membershipLogs: nextMemLogs,
    })
    get().appendOpLog({
      module: 'users',
      action: 'user.create',
      objectType: 'user',
      objectId: nextId,
      summary: `新建终端客户 [${uname}]（初始套餐：${plan.name}）`,
      method: 'POST',
      path: '/api/system/users',
      payload: { ...dto, password: '***REDACTED***' },
    })
    return newUser
  },

  updateUser: (id, dto) => {
    const s = get()
    const target = s.users.find((u) => u.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户不存在',
      })
    }

    let nextMembership = target.membership ? { ...target.membership } : null
    const nextMemLogs = [...s.membershipLogs]
    if (
      dto.planId &&
      nextMembership &&
      dto.planId !== nextMembership.planId
    ) {
      if (
        dto.membershipUpdatedAt &&
        dto.membershipUpdatedAt !== nextMembership.updatedAt
      ) {
        throw new AdminApiError({
          httpStatus: 409,
          code: API_ERROR_CODE.REVISION_CONFLICT,
          message: '客户会员状态已被其他管理员更新，请刷新最新快照后重试',
        })
      }
      const newPlan = s.plans.find((p) => p.id === dto.planId)
      if (!newPlan) {
        throw new AdminApiError({
          httpStatus: 400,
          code: API_ERROR_CODE.VALIDATION_FAILED,
          message: '目标会员套餐不存在',
        })
      }
      const before = buildMembershipSnapshot(nextMembership)
      nextMembership = recomputeEffectiveMembership(
        {
          ...nextMembership,
          planId: newPlan.id,
          planName: newPlan.name,
          websiteLimit: newPlan.includedWebsiteLimit,
          dailyPublishQuota: newPlan.dailyPublishQuota,
          clientMenuCount: newPlan.clientMenuCount,
          updatedAt: nowIso(),
        },
        s.plans
      )
      nextMemLogs.unshift({
        id: nextMemLogs.reduce((m, l) => Math.max(m, l.id), 500) + 1,
        userId: id,
        changeType: 'plan_change',
        beforeSnapshot: before,
        afterSnapshot: buildMembershipSnapshot(nextMembership),
        operatorId: s.currentAdmin.id,
        operatorType: 'admin',
        operatorName: s.currentAdmin.username,
        reason: dto.planChangeReason?.trim() || `后台切换套餐至 [${newPlan.name}]`,
        createdAt: nowDisplay(),
      })
    }

    const updated: AdminUserListItem = {
      ...target,
      phone: dto.phone !== undefined ? dto.phone || null : target.phone,
      status:
        dto.status !== undefined
          ? dto.status === 1
            ? 'enabled'
            : 'disabled'
          : target.status,
      companyName:
        dto.companyName !== undefined
          ? dto.companyName || null
          : target.companyName,
      companyShortName:
        dto.companyShortName !== undefined
          ? dto.companyShortName || null
          : target.companyShortName,
      contactName:
        dto.contactName !== undefined
          ? dto.contactName || null
          : target.contactName,
      industryCategoryId:
        dto.industryCategoryId !== undefined
          ? dto.industryCategoryId
          : target.industryCategoryId,
      website: dto.website !== undefined ? dto.website || null : target.website,
      address: dto.address !== undefined ? dto.address || null : target.address,
      membership: nextMembership,
    }

    set({
      users: s.users.map((u) => (u.id === id ? updated : u)),
      membershipLogs: nextMemLogs,
    })
    get().appendOpLog({
      module: 'users',
      action: 'user.update',
      objectType: 'user',
      objectId: id,
      summary: `更新终端客户 [${target.username}] 基础资料与账号状态`,
      method: 'PUT',
      path: `/api/system/users/${id}`,
      payload: { ...dto, password: dto.password ? '***REDACTED***' : undefined },
    })
    return updated
  },

  deleteUser: (id) => {
    const s = get()
    const target = s.users.find((u) => u.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户不存在',
      })
    }
    const hasLedgers =
      target.hasLedgerRecords ||
      s.creditLedgers.some((l) => l.userId === id)
    if (hasLedgers) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `财务账本红线拦截：客户 [${target.username}] 已产生不可篡改算力流水，严禁物理级联删除，请改为停用账号！`,
      })
    }
    set({ users: s.users.filter((u) => u.id !== id) })
    get().appendOpLog({
      module: 'users',
      action: 'user.delete',
      objectType: 'user',
      objectId: id,
      summary: `物理清退零算力流水客户 [${target.username}]`,
      method: 'DELETE',
      path: `/api/system/users/${id}`,
    })
    return { deleted: true }
  },

  impersonateUser: (id) => {
    const s = get()
    const target = s.users.find((u) => u.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户不存在',
      })
    }
    if (target.status !== 'enabled') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.ACCOUNT_DISABLED,
        message: `客户 [${target.username}] 当前处于停用冻结态，禁止签发一次性代登票据`,
      })
    }
    const ticket = makeHexTicket()
    get().appendOpLog({
      module: 'users',
      action: 'user.impersonate',
      objectType: 'user',
      objectId: id,
      summary: `签发客户 [${target.username}] 30 秒一次性免密代登票据`,
      method: 'POST',
      path: `/api/system/users/${id}/impersonate`,
      payload: { expiresInSeconds: 30 },
    })
    return { ticket, expiresInSeconds: 30 }
  },

  getUserPlatformLimits: (id) => {
    const s = get()
    const target = s.users.find((u) => u.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户不存在',
      })
    }
    const boundCounts: Record<string, number> = {}
    for (const p of ALL_MEDIA_BIND_PLATFORMS) {
      boundCounts[p.key] = s.platformAccounts.filter(
        (a) => a.userId === id && a.platform === p.key
      ).length
    }
    return {
      userId: id,
      username: target.username,
      limits: { ...target.mediaPlatformLimits },
      boundCounts,
      platforms: ALL_MEDIA_BIND_PLATFORMS,
    }
  },

  updateUserPlatformLimits: (id, limits) => {
    const s = get()
    const target = s.users.find((u) => u.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户不存在',
      })
    }
    const sanitized: Record<string, number> = { ...target.mediaPlatformLimits }
    for (const p of ALL_MEDIA_BIND_PLATFORMS) {
      if (p.supported && typeof limits[p.key] === 'number') {
        sanitized[p.key] = Math.max(0, Math.min(200, Math.round(limits[p.key]!)))
      }
    }
    set({
      users: s.users.map((u) =>
        u.id === id ? { ...u, mediaPlatformLimits: sanitized } : u
      ),
    })
    get().appendOpLog({
      module: 'users',
      action: 'user.platform_limits',
      objectType: 'user',
      objectId: id,
      summary: `更新客户 [${target.username}] 14 平台账号绑定上限配额`,
      method: 'PUT',
      path: `/api/system/users/${id}/platform-limits`,
      payload: { limits: sanitized },
    })
    return get().getUserPlatformLimits(id)
  },

  renewMembership: (userId, dto) => {
    const s = get()
    const target = s.users.find((u) => u.id === userId)
    if (!target || !target.membership) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '客户或会员档案不存在',
      })
    }
    if (!dto.reason?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '会员续费/变更套餐必须填写审计原因（合同号或打款备注）',
      })
    }
    if (dto.updatedAt !== target.membership.updatedAt) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.REVISION_CONFLICT,
        message: '客户订阅信息已被其他管理员并发更新，请刷新最新数据后重试',
      })
    }

    const plan =
      s.plans.find((p) => p.id === (dto.planId ?? target.membership!.planId)) ||
      s.plans[0]!
    const before = buildMembershipSnapshot(target.membership)
    const baseMs = Math.max(
      Date.now(),
      Date.parse(target.membership.expiresAt.replace(' ', 'T')) || Date.now()
    )
    const nextExp = new Date(baseMs)
    if (plan.durationUnit === 'day') nextExp.setDate(nextExp.getDate() + plan.durationValue)
    else nextExp.setMonth(nextExp.getMonth() + plan.durationValue)
    const pad = (n: number) => String(n).padStart(2, '0')
    const expiresAt = `${nextExp.getFullYear()}-${pad(nextExp.getMonth() + 1)}-${pad(nextExp.getDate())} 23:59:59`
    const ts = nowDisplay()

    const nextMem = recomputeEffectiveMembership(
      {
        ...target.membership,
        planId: plan.id,
        planName: plan.name,
        expiresAt,
        websiteLimit: plan.includedWebsiteLimit,
        dailyPublishQuota: plan.dailyPublishQuota,
        clientMenuCount: plan.clientMenuCount,
        updatedAt: nowIso(),
      },
      s.plans
    )

    const grantCredits = plan.includedCredits
    const nextBalance = target.credits.balance + grantCredits
    const nextLedgers = [...s.creditLedgers]
    if (grantCredits > 0) {
      nextLedgers.unshift({
        id: nextLedgers.reduce((m, l) => Math.max(m, l.id), 9000) + 1,
        ledgerUid: `ldg_${Date.now().toString(36)}`,
        userId,
        username: target.username,
        phone: target.phone || '',
        companyName: target.companyName || '-',
        bizScene: 'package_order',
        changeType: 'grant',
        delta: grantCredits,
        frozenDelta: 0,
        netDelta: grantCredits,
        balanceAfter: nextBalance,
        frozenAfter: target.credits.frozenBalance,
        settledCredits: 0,
        taskStatus: 'succeeded',
        inputTokens: 0,
        outputTokens: 0,
        callCount: 0,
        multiplier: null,
        inputPrice: null,
        outputPrice: null,
        priceSource: `plan:${plan.code}`,
        channelId: '-',
        modelCode: '-',
        refType: 'membership_renew',
        refUid: `mem_${userId}_${Date.now().toString(36)}`,
        operatorType: 'admin',
        operatorId: s.currentAdmin.id,
        remark: `续费套餐 [${plan.name}] 配赠 ${grantCredits} 算力（${dto.reason.trim()}）`,
        createdAt: ts,
      })
    }

    const updatedUser: AdminUserListItem = {
      ...target,
      hasLedgerRecords: target.hasLedgerRecords || grantCredits > 0,
      credits: {
        ...target.credits,
        balance: nextBalance,
        totalGranted: target.credits.totalGranted + grantCredits,
      },
      membership: nextMem,
    }

    const nextMemLog: MembershipLogItem = {
      id: s.membershipLogs.reduce((m, l) => Math.max(m, l.id), 500) + 1,
      userId,
      changeType: 'renew',
      beforeSnapshot: before,
      afterSnapshot: buildMembershipSnapshot(nextMem),
      operatorId: s.currentAdmin.id,
      operatorType: 'admin',
      operatorName: s.currentAdmin.username,
      reason: dto.reason.trim(),
      createdAt: ts,
    }

    set({
      users: s.users.map((u) => (u.id === userId ? updatedUser : u)),
      creditLedgers: nextLedgers,
      membershipLogs: [nextMemLog, ...s.membershipLogs],
    })
    get().appendOpLog({
      module: 'membership',
      action: 'membership.renew',
      objectType: 'user_membership',
      objectId: userId,
      summary: `为客户 [${target.username}] 续费套餐 [${plan.name}] 至 ${expiresAt}`,
      method: 'POST',
      path: `/api/system/users/${userId}/membership/renew`,
      payload: dto,
    })
    return updatedUser
  },

  adjustMembership: (userId, dto) => {
    const s = get()
    const target = s.users.find((u) => u.id === userId)
    if (!target || !target.membership) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '客户会员记录不存在',
      })
    }
    if (!dto.reason?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '单字段独立权益微调必须填写审计原因',
      })
    }
    if (dto.updatedAt !== target.membership.updatedAt) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.REVISION_CONFLICT,
        message: '客户权益配置已被其他管理员并发修改，请重新加载最新记录后重试',
      })
    }

    const before = buildMembershipSnapshot(target.membership)
    const m = { ...target.membership }

    switch (dto.field) {
      case 'websiteLimit':
        m.websiteLimit = Math.max(0, Number(dto.websiteLimit ?? m.websiteLimit))
        break
      case 'dailyPublishQuota':
        m.dailyPublishQuota =
          dto.dailyPublishQuota === null || dto.dailyPublishQuota === undefined
            ? null
            : Math.max(0, Number(dto.dailyPublishQuota))
        break
      case 'expiresAt':
        if (dto.expiresAt) m.expiresAt = dto.expiresAt
        break
      case 'allowWebPublish':
        m.allowWebPublishOverride =
          dto.allowWebPublish === undefined ? null : dto.allowWebPublish
        break
      case 'allowDesktopPublish':
        m.allowDesktopPublishOverride =
          dto.allowDesktopPublish === undefined ? null : dto.allowDesktopPublish
        break
      case 'allowCustomModel':
        m.allowCustomModelOverride =
          dto.allowCustomModel === undefined ? null : dto.allowCustomModel
        break
      case 'allowCustomStorage':
        m.allowCustomStorageOverride =
          dto.allowCustomStorage === undefined ? null : dto.allowCustomStorage
        break
      case 'storageQuotaMb':
        m.storageQuotaMbOverride =
          dto.storageQuotaMb === null || dto.storageQuotaMb === undefined
            ? null
            : Math.max(128, Number(dto.storageQuotaMb))
        break
    }

    m.updatedAt = nowIso()
    const nextMem = recomputeEffectiveMembership(m, s.plans)
    const updatedUser: AdminUserListItem = { ...target, membership: nextMem }

    const nextLog: MembershipLogItem = {
      id: s.membershipLogs.reduce((mx, l) => Math.max(mx, l.id), 500) + 1,
      userId,
      changeType: 'adjust',
      beforeSnapshot: before,
      afterSnapshot: buildMembershipSnapshot(nextMem),
      operatorId: s.currentAdmin.id,
      operatorType: 'admin',
      operatorName: s.currentAdmin.username,
      reason: `[${dto.field}] ${dto.reason.trim()}`,
      createdAt: nowDisplay(),
    }

    set({
      users: s.users.map((u) => (u.id === userId ? updatedUser : u)),
      membershipLogs: [nextLog, ...s.membershipLogs],
    })
    get().appendOpLog({
      module: 'membership',
      action: 'membership.adjust',
      objectType: 'user_membership',
      objectId: userId,
      summary: `微调客户 [${target.username}] 权益字段 ${dto.field}`,
      method: 'PATCH',
      path: `/api/system/users/${userId}/membership`,
      payload: dto,
    })
    return updatedUser
  },

  listMembershipLogs: (userId, params) => {
    const list = get().membershipLogs.filter((l) => l.userId === userId)
    return paginate(list, params)
  },

  listCreditLedger: (query) => {
    const s = get()
    const kw = (query.keyword || '').trim().toLowerCase()
    const filtered = s.creditLedgers.filter((item) => {
      if (query.userId && item.userId !== Number(query.userId)) return false
      if (query.bizScene && item.bizScene !== query.bizScene) return false
      if (query.changeType && item.changeType !== query.changeType) return false
      if (kw) {
        const hay = `${item.ledgerUid} ${item.username} ${item.companyName} ${item.refUid} ${item.remark} ${item.modelCode}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      if (query.startDate && item.createdAt.slice(0, 10) < query.startDate) return false
      if (query.endDate && item.createdAt.slice(0, 10) > query.endDate) return false
      return true
    })
    const paged = paginate(filtered, query)
    return {
      ...paged,
      billing: {
        creditsPerRmb: s.modelBilling.creditsPerRmb,
        multiplier: s.modelBilling.multiplier,
        preFreezeCredits: s.modelBilling.preFreezeCredits,
        minCreditsPerArticle: s.modelBilling.minCreditsPerArticle,
      },
    }
  },

  getCreditAccount: (userId) => {
    const target = get().users.find((u) => u.id === userId)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '客户算力账户不存在',
      })
    }
    return {
      userId: target.id,
      username: target.username,
      balance: target.credits.balance,
      frozenBalance: target.credits.frozenBalance,
      expiringSoonCredits: 0,
      totalGranted: target.credits.totalGranted,
      totalConsumed: target.credits.totalConsumed,
      status: target.credits.status,
    }
  },

  adjustCredits: (dto) => {
    const s = get()
    const target = s.users.find((u) => u.id === dto.userId)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户不存在',
      })
    }
    const delta = Math.trunc(Number(dto.delta))
    if (!delta || Number.isNaN(delta)) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '算力变动值 delta 必须为非 0 整数',
      })
    }
    if (!dto.remark?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '算力充值/调账必须填写财务备注（对公回单号或调账事由）',
      })
    }
    const nextBalance = target.credits.balance + delta
    if (nextBalance < 0) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.INSUFFICIENT_CREDITS,
        message: `禁止扣成负余额：当前可用算力 ${target.credits.balance}，本次调减 ${delta} 超出上限`,
      })
    }

    const ts = nowDisplay()
    const nextId = s.creditLedgers.reduce((m, l) => Math.max(m, l.id), 9000) + 1
    const bizScene =
      dto.bizScene || (delta > 0 ? 'admin_recharge' : 'manual_adjust')
    const changeType = delta > 0 ? 'grant' : 'adjust'

    const newLedger: CreditLedgerItem = {
      id: nextId,
      ledgerUid: `ldg_${Date.now().toString(36)}_${nextId}`,
      userId: target.id,
      username: target.username,
      phone: target.phone || '',
      companyName: target.companyName || '-',
      bizScene,
      changeType,
      delta,
      frozenDelta: 0,
      netDelta: delta,
      balanceAfter: nextBalance,
      frozenAfter: target.credits.frozenBalance,
      settledCredits: 0,
      taskStatus: 'succeeded',
      inputTokens: 0,
      outputTokens: 0,
      callCount: 0,
      multiplier: null,
      inputPrice: null,
      outputPrice: null,
      priceSource: 'manual',
      channelId: '-',
      modelCode: '-',
      refType: 'admin_adjust',
      refUid: `adj_${Date.now().toString(36)}`,
      operatorType: 'admin',
      operatorId: s.currentAdmin.id,
      remark: dto.remark.trim(),
      createdAt: ts,
    }

    const updatedUser: AdminUserListItem = {
      ...target,
      hasLedgerRecords: true,
      credits: {
        ...target.credits,
        balance: nextBalance,
        totalGranted:
          delta > 0
            ? target.credits.totalGranted + delta
            : target.credits.totalGranted,
      },
    }

    set({
      users: s.users.map((u) => (u.id === target.id ? updatedUser : u)),
      creditLedgers: [newLedger, ...s.creditLedgers],
    })
    get().appendOpLog({
      module: 'credits',
      action: 'credits.adjust',
      objectType: 'user',
      objectId: target.id,
      summary: `客户 [${target.username}] 算力${delta > 0 ? '充值' : '调减'} ${delta > 0 ? `+${delta}` : delta}（余额 -> ${nextBalance}）`,
      method: 'POST',
      path: '/api/credits/admin/adjust',
      payload: dto,
    })
    return newLedger
  },

  /* ==================== 4. 实名认证审核（KYC 乐观锁 & Blob 受控流） ==================== */
  getAuthSummary: () => {
    const list = get().authRecords
    return {
      total: list.length,
      pending: list.filter((r) => r.status === 'pending').length,
      approved: list.filter((r) => r.status === 'approved').length,
      rejected: list.filter((r) => r.status === 'rejected').length,
      returned: list.filter((r) => r.status === 'returned').length,
    }
  },

  listAuthentications: (query) => {
    const s = get()
    const mapped: AdminAuthListItem[] = s.authRecords.map((r) => {
      const u = s.users.find((usr) => usr.id === r.userId)
      const basicCompanyName = u?.companyName || ''
      const subjectName =
        r.authType === 'enterprise'
          ? r.companyName || '-'
          : r.personalName || '-'
      const subjectMismatch =
        r.authType === 'enterprise' &&
        Boolean(basicCompanyName) &&
        Boolean(r.companyName) &&
        basicCompanyName !== r.companyName

      return {
        id: r.id,
        userId: r.userId,
        agentId: r.agentId,
        username: u?.username || `uid_${r.userId}`,
        customerName: u?.contactName || u?.username || `uid_${r.userId}`,
        basicCompanyName,
        subjectName,
        subjectMismatch,
        authType: r.authType,
        industry: r.industry,
        status: r.status,
        authVersion: r.authVersion,
        creditCode: r.creditCode,
        reviewReason: r.reviewReason,
        reviewedByName: r.reviewedByName,
        reviewedAt: r.reviewedAt,
        submittedAt: r.submittedAt,
        updatedAt: r.updatedAt,
      }
    })

    const filtered = mapped.filter((item) => {
      if (query.userId && String(item.userId) !== query.userId.trim()) return false
      if (
        query.customerName &&
        !`${item.username} ${item.customerName} ${item.basicCompanyName}`
          .toLowerCase()
          .includes(query.customerName.toLowerCase())
      ) {
        return false
      }
      if (
        query.subjectName &&
        !`${item.subjectName} ${item.creditCode || ''}`
          .toLowerCase()
          .includes(query.subjectName.toLowerCase())
      ) {
        return false
      }
      if (query.authType && item.authType !== query.authType) return false
      if (query.industry && item.industry !== query.industry) return false
      if (query.status && item.status !== query.status) return false
      return true
    })

    return paginate(filtered, query)
  },

  getAuthenticationDetail: (id, historyPage = 1) => {
    const s = get()
    const record = s.authRecords.find((r) => r.id === id)
    if (!record) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '实名认证申请记录不存在',
      })
    }
    const u = s.users.find((usr) => usr.id === record.userId)
    const basicCompanyName = u?.companyName || ''
    const subjectName =
      record.authType === 'enterprise'
        ? record.companyName || '-'
        : record.personalName || '-'
    const subjectMismatch =
      record.authType === 'enterprise' &&
      Boolean(basicCompanyName) &&
      Boolean(record.companyName) &&
      basicCompanyName !== record.companyName

    const logs = s.authLogs.filter((l) => l.authId === id)
    const pagedLogs = paginate(logs, { page: historyPage, pageSize: 10 })

    return {
      record: cloneDeep(record),
      customer: {
        userId: record.userId,
        username: u?.username || `uid_${record.userId}`,
        phone: u?.phone || '-',
        customerName: u?.contactName || u?.username || '-',
        basicCompanyName,
      },
      subjectName,
      subjectMismatch,
      history: {
        list: pagedLogs.list,
        total: pagedLogs.total,
        page: pagedLogs.page || 1,
        pageSize: pagedLogs.pageSize || 10,
      },
    }
  },

  getAuthenticationDocBlob: (id, docId) => {
    const record = get().authRecords.find((r) => r.id === id)
    if (!record) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '证照所属实名记录不存在',
      })
    }
    return generateKycDocumentBlob(record, docId)
  },

  reviewAuthentication: (id, dto) => {
    const s = get()
    const record = s.authRecords.find((r) => r.id === id)
    if (!record) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '实名认证申请不存在',
      })
    }
    if (record.authVersion !== dto.expectedVersion) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.REVISION_CONFLICT,
        message: `并发审核版本冲突（当前 authVersion=${record.authVersion}，提交=${dto.expectedVersion}），客户可能刚刚重新提交资料，请刷新核对！`,
      })
    }
    if (record.status !== 'pending') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '仅待审核（pending）状态的申请允许执行通过或驳回',
      })
    }
    if (dto.action === 'reject' && !dto.reason?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '驳回实名申请必须填写明确整改意见，以便客户对照修正',
      })
    }

    const before = buildAuthSnapshot(record)
    const ts = nowDisplay()
    const updated: AdminAuthRecord = {
      ...record,
      status: dto.action === 'approve' ? 'approved' : 'rejected',
      authVersion: record.authVersion + 1,
      reviewReason:
        dto.reason?.trim() ||
        (dto.action === 'approve' ? '资质证照核验一致，审核通过' : ''),
      reviewedBy: s.currentAdmin.id,
      reviewedByName: s.currentAdmin.username,
      reviewedAt: ts,
      updatedAt: nowIso(),
    }

    const newLog: AdminAuthLogItem = {
      id: `alog_${id}_${updated.authVersion}`,
      authId: id,
      action: dto.action,
      authVersion: updated.authVersion,
      actorType: 'admin',
      actorId: s.currentAdmin.id,
      actorName: s.currentAdmin.username,
      reason: updated.reviewReason,
      before,
      after: buildAuthSnapshot(updated),
      createdAt: ts,
    }

    set({
      authRecords: s.authRecords.map((r) => (r.id === id ? updated : r)),
      authLogs: [newLog, ...s.authLogs],
    })
    get().appendOpLog({
      module: 'authentication',
      action: `authentication.${dto.action}`,
      objectType: 'authentication',
      objectId: id,
      summary: `${dto.action === 'approve' ? '审核通过' : '审核驳回'}实名申请 #${id}（${updated.companyName || updated.personalName}）`,
      method: 'POST',
      path: `/api/system/authentications/${id}/review`,
      payload: dto,
    })
    return updated
  },

  returnAuthentication: (id, dto) => {
    const s = get()
    const record = s.authRecords.find((r) => r.id === id)
    if (!record) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '实名认证记录不存在',
      })
    }
    if (!dto.reason?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '退回重提必须填写退回原因说明',
      })
    }
    if (record.authVersion !== dto.expectedVersion) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.REVISION_CONFLICT,
        message: `当前认证资料已有新提交批次（#${record.authVersion}），请刷新核对后再操作`,
      })
    }

    const before = buildAuthSnapshot(record)
    const ts = nowDisplay()
    const updated: AdminAuthRecord = {
      ...record,
      status: 'returned',
      authVersion: record.authVersion + 1,
      reviewReason: dto.reason.trim(),
      reviewedBy: s.currentAdmin.id,
      reviewedByName: s.currentAdmin.username,
      reviewedAt: ts,
      updatedAt: nowIso(),
    }

    const newLog: AdminAuthLogItem = {
      id: `alog_${id}_${updated.authVersion}`,
      authId: id,
      action: 'return',
      authVersion: updated.authVersion,
      actorType: 'admin',
      actorId: s.currentAdmin.id,
      actorName: s.currentAdmin.username,
      reason: updated.reviewReason,
      before,
      after: buildAuthSnapshot(updated),
      createdAt: ts,
    }

    set({
      authRecords: s.authRecords.map((r) => (r.id === id ? updated : r)),
      authLogs: [newLog, ...s.authLogs],
    })
    get().appendOpLog({
      module: 'authentication',
      action: 'authentication.return',
      objectType: 'authentication',
      objectId: id,
      summary: `将实名记录 #${id} 退回客户补充重提（原因：${dto.reason.trim()}）`,
      method: 'POST',
      path: `/api/system/authentications/${id}/return`,
      payload: dto,
    })
    return updated
  },

  /* ==================== 5. 文章任务监控（零虚构恢复按钮） ==================== */
  getTaskModelPools: () =>
    get().modelPools.map((p) => ({
      code: p.code,
      name: p.name,
      enabled: p.enabled,
    })),

  listSelfMediaTasks: (query) => {
    const s = get()
    const kw = (query.keyword || '').trim().toLowerCase()
    const summary: ArticleTaskSummary = {
      total: s.selfMediaTasks.length,
      running: s.selfMediaTasks.filter((t) => t.status === 'running').length,
      paused: s.selfMediaTasks.filter((t) => t.status === 'paused').length,
      finished: s.selfMediaTasks.filter((t) => t.status === 'finished').length,
      stopped: s.selfMediaTasks.filter((t) => t.status === 'stopped' || t.status === 'cancelled').length,
    }
    const filtered = s.selfMediaTasks.filter((t) => {
      if (query.status && t.status !== query.status) return false
      if (query.platform && !t.platforms.includes(query.platform)) return false
      if (kw) {
        const hay = `${t.taskUid} ${t.name} ${t.username} ${t.companyName || ''}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
    return { ...paginate(filtered, query), summary }
  },

  getSelfMediaTaskDetail: (id) => {
    const s = get()
    const task = s.selfMediaTasks.find((t) => t.id === id)
    if (!task) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '自媒体任务不存在',
      })
    }
    const accounts = s.platformAccounts
      .filter((a) => a.userId === task.userId)
      .map((a) => ({
        id: a.id,
        platform: a.platform,
        nickname: a.nickname,
        authStatus: a.authStatus,
        dailyLimit: a.dailyLimit,
      }))
    const articles: AdminTaskArticleDetail[] =
      s.taskArticlesMap[task.taskUid] || [
        {
          id: task.id * 10 + 1,
          articleUid: `art_${task.taskUid}_01`,
          sequence: 1,
          cycleNo: 1,
          title: `${task.name} · 自动生成行业技术专稿 #01`,
          status: 'succeeded',
          scheduledAt: task.createdAt,
          generatedAt: task.createdAt,
          rejectReason: null,
          errorMessage: null,
          records: task.platforms.map((p, idx) => ({
            id: task.id * 100 + idx,
            recordUid: `rec_${task.taskUid}_${idx}`,
            platform: p,
            accountNickname: `${task.companyName || task.username}官方号`,
            status: 'succeeded',
            publishedUrl: `https://example.com/${p}/${task.id}`,
            publishedAt: task.updatedAt,
            errorCode: null,
            errorMessage: null,
          })),
        },
      ]

    return {
      task: {
        id: task.id,
        taskUid: task.taskUid,
        userId: task.userId,
        username: task.username,
        companyName: task.companyName,
        name: task.name,
        status: task.status,
        releaseMode: task.releaseMode,
        distributionMode: task.distributionMode,
        dailyCount: task.dailyCount,
        scheduleText: task.scheduleText,
        modelPool: task.modelPool,
        nextRunAt: task.nextRunAt,
        lastRunAt: task.updatedAt,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
        accounts,
        logs: [
          { action: 'task.created', operatorName: task.username, at: task.createdAt, detail: '客户在终端工作台创建分发计划' },
          { action: 'task.dispatch', operatorName: 'system', at: task.updatedAt, detail: `已完成 ${task.publishedCount}/${task.recordTotal} 条平台推送` },
        ],
      },
      articles,
    }
  },

  controlSelfMediaTask: (id, action) => {
    const s = get()
    const target = s.selfMediaTasks.find((t) => t.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '自媒体任务不存在',
      })
    }
    const nextStatus = action === 'pause' ? 'paused' : 'stopped'
    const updated: AdminSelfMediaTaskItem = {
      ...target,
      status: nextStatus,
      nextRunAt: null,
      updatedAt: nowDisplay(),
    }
    set({
      selfMediaTasks: s.selfMediaTasks.map((t) => (t.id === id ? updated : t)),
    })
    get().appendOpLog({
      module: 'article_tasks',
      action: `self_media_task.${action}`,
      objectType: 'self_media_task',
      objectId: target.taskUid,
      summary: `${action === 'pause' ? '暂停' : '强制终止'}自媒体任务 [${target.name}] (${target.taskUid})`,
      method: 'POST',
      path: `/api/system/article-tasks/self-media/${id}/${action}`,
    })
    return updated
  },

  listWebsiteTasks: (query) => {
    const s = get()
    const kw = (query.keyword || '').trim().toLowerCase()
    const summary: ArticleTaskSummary = {
      total: s.websiteTasks.length,
      running: s.websiteTasks.filter((t) => t.status === 'running').length,
      paused: s.websiteTasks.filter((t) => t.status === 'paused').length,
      finished: s.websiteTasks.filter((t) => t.status === 'finished').length,
      stopped: s.websiteTasks.filter((t) => t.status === 'cancelled').length,
    }
    const filtered = s.websiteTasks.filter((t) => {
      if (query.status && t.status !== query.status) return false
      if (query.channel && t.channel !== query.channel) return false
      if (kw) {
        const hay = `${t.batchUid} ${t.name} ${t.username} ${t.companyName || ''} ${t.targetNames.join(' ')}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
    return { ...paginate(filtered, query), summary }
  },

  getWebsiteTaskDetail: (id) => {
    const s = get()
    const batch = s.websiteTasks.find((t) => t.id === id)
    if (!batch) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '网站发布批次不存在',
      })
    }
    const articles: AdminTaskArticleDetail[] =
      s.taskArticlesMap[batch.batchUid] || [
        {
          id: batch.id * 10 + 1,
          articleUid: `art_${batch.batchUid}_01`,
          sequence: 1,
          cycleNo: 1,
          title: `${batch.name} · 企业站技术资讯 #01`,
          status: 'succeeded',
          scheduledAt: batch.createdAt,
          generatedAt: batch.createdAt,
          rejectReason: null,
          errorMessage: null,
          records: batch.targetNames.slice(0, 2).map((siteName, idx) => ({
            id: batch.id * 100 + idx,
            recordUid: `rec_${batch.batchUid}_${idx}`,
            platform: 'website',
            targetName: siteName,
            columnName: '新闻中心',
            status: 'succeeded',
            publishedUrl: `https://site-${idx + 1}.example.com/news/${batch.id}.html`,
            publishedAt: batch.updatedAt,
            errorCode: null,
            errorMessage: null,
          })),
        },
      ]

    return {
      batch: {
        id: batch.id,
        batchUid: batch.batchUid,
        userId: batch.userId,
        username: batch.username,
        companyName: batch.companyName,
        name: batch.name,
        channel: batch.channel,
        status: batch.status,
        releaseMode: batch.releaseMode,
        distributionMode: batch.distributionMode,
        perWebsiteCount: batch.perWebsiteCount,
        plannedArticleCount: batch.plannedArticleCount,
        scheduleText: batch.scheduleText,
        modelPool: batch.modelPool,
        nextRunAt: batch.nextRunAt,
        lastRunAt: batch.updatedAt,
        createdAt: batch.createdAt,
        updatedAt: batch.updatedAt,
        targets: batch.targetNames.map((n) => ({
          targetName: n,
          columnName: '行业技术专栏',
        })),
        logs: [
          { action: 'batch.created', operatorName: batch.username, at: batch.createdAt, detail: `创建 ${batch.channel === 'server' ? '云端直推' : '桌面执行器'} 发布批次` },
          { action: 'batch.progress', operatorName: 'system', at: batch.updatedAt, detail: `当前已成功发布 ${batch.publishedCount}/${batch.plannedArticleCount} 篇` },
        ],
      },
      articles,
    }
  },

  controlWebsiteTask: (id, action) => {
    const s = get()
    const target = s.websiteTasks.find((t) => t.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '网站发布批次不存在',
      })
    }
    const nextStatus = action === 'pause' ? 'paused' : 'cancelled'
    const updated: AdminWebsiteTaskItem = {
      ...target,
      status: nextStatus,
      nextRunAt: null,
      updatedAt: nowDisplay(),
    }
    set({
      websiteTasks: s.websiteTasks.map((t) => (t.id === id ? updated : t)),
    })
    get().appendOpLog({
      module: 'article_tasks',
      action: `website_batch.${action}`,
      objectType: 'website_batch',
      objectId: target.batchUid,
      summary: `${action === 'pause' ? '暂停' : '终止取消'}网站发布批次 [${target.name}] (${target.batchUid})`,
      method: 'POST',
      path: `/api/system/article-tasks/website/${id}/${action}`,
    })
    return updated
  },

  listPlatformAccounts: (query) => {
    const s = get()
    const kw = (query.keyword || '').trim().toLowerCase()
    const filtered = s.platformAccounts.filter((a) => {
      if (query.platform && a.platform !== query.platform) return false
      if (query.authStatus && a.authStatus !== query.authStatus) return false
      if (query.adminEnabled === 'true' && !a.adminEnabled) return false
      if (query.adminEnabled === 'false' && a.adminEnabled) return false
      if (kw) {
        const hay = `${a.nickname} ${a.platformAccountId} ${a.username} ${a.companyName || ''}`.toLowerCase()
        if (!hay.includes(kw)) return false
      }
      return true
    })
    return paginate(filtered, query)
  },

  updatePlatformAccount: (id, dto) => {
    const s = get()
    const target = s.platformAccounts.find((a) => a.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '平台账号不存在',
      })
    }
    if (
      dto.dailyLimit !== undefined &&
      (dto.dailyLimit < 1 || dto.dailyLimit > 200)
    ) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '单账号每日发文上限必须介于 1 ~ 200 篇之间',
      })
    }
    const updated: AdminPlatformAccountItem = {
      ...target,
      dailyLimit:
        dto.dailyLimit !== undefined
          ? Math.round(dto.dailyLimit)
          : target.dailyLimit,
      adminEnabled:
        dto.adminEnabled !== undefined ? dto.adminEnabled : target.adminEnabled,
      notes: dto.notes !== undefined ? dto.notes : target.notes,
      updatedAt: nowDisplay(),
    }
    set({
      platformAccounts: s.platformAccounts.map((a) =>
        a.id === id ? updated : a
      ),
    })
    get().appendOpLog({
      module: 'article_tasks',
      action: 'platform_account.update',
      objectType: 'platform_account',
      objectId: id,
      summary: `更新自媒体账号 [${target.nickname}] 风控配置（日上限 ${updated.dailyLimit}，启用=${updated.adminEnabled}）`,
      method: 'PATCH',
      path: `/api/system/article-tasks/accounts/${id}`,
      payload: dto,
    })
    return updated
  },

  /* ==================== 6. 产品与会员套餐体系（free_trial 禁停禁删） ==================== */
  listProducts: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    return s.products
      .map((p) => {
        const pPlans = s.plans.filter((pl) => pl.productId === p.id)
        const clientCount = s.users.filter(
          (u) => u.membership?.productId === p.id
        ).length
        return {
          ...p,
          planCount: pPlans.length,
          enabledPlanCount: pPlans.filter((pl) => pl.enabled).length,
          clientCount,
        }
      })
      .filter((p) => {
        if (query?.enabled === 'true' && !p.enabled) return false
        if (query?.enabled === 'false' && p.enabled) return false
        if (
          kw &&
          !`${p.code} ${p.name} ${p.groupName} ${p.description}`
            .toLowerCase()
            .includes(kw)
        ) {
          return false
        }
        return true
      })
      .sort((a, b) => a.sort - b.sort)
  },

  createProduct: (dto) => {
    const s = get()
    const code = dto.code.trim()
    if (!code || !dto.name.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '产品编码与产品名称不能为空',
      })
    }
    if (s.products.some((p) => p.code === code)) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `产品编码「${code}」已存在`,
      })
    }
    const ts = nowDisplay()
    const newProd: ProductItem = {
      id: s.products.reduce((m, p) => Math.max(m, p.id), 0) + 1,
      code,
      name: dto.name.trim(),
      groupName: dto.groupName?.trim() || '标准产品线',
      description: dto.description?.trim() || '',
      sort: dto.sort ?? 50,
      enabled: dto.enabled !== 0,
      planCount: 0,
      enabledPlanCount: 0,
      clientCount: 0,
      createdAt: ts,
      updatedAt: ts,
    }
    set({ products: [...s.products, newProd] })
    get().appendOpLog({
      module: 'products',
      action: 'product.create',
      objectType: 'product',
      objectId: newProd.id,
      summary: `新建商业化产品线 [${newProd.name}] (${newProd.code})`,
      method: 'POST',
      path: '/api/products',
      payload: dto,
    })
    return newProd
  },

  updateProduct: (id, dto) => {
    const s = get()
    const target = s.products.find((p) => p.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '产品不存在',
      })
    }
    const updated: ProductItem = {
      ...target,
      code: dto.code?.trim() || target.code,
      name: dto.name?.trim() || target.name,
      groupName:
        dto.groupName !== undefined
          ? dto.groupName || ''
          : target.groupName,
      description:
        dto.description !== undefined
          ? dto.description || ''
          : target.description,
      sort: dto.sort ?? target.sort,
      enabled:
        dto.enabled !== undefined ? dto.enabled === 1 : target.enabled,
      updatedAt: nowDisplay(),
    }
    set({ products: s.products.map((p) => (p.id === id ? updated : p)) })
    get().appendOpLog({
      module: 'products',
      action: 'product.update',
      objectType: 'product',
      objectId: id,
      summary: `更新产品线 [${updated.name}]`,
      method: 'PUT',
      path: `/api/products/${id}`,
      payload: dto,
    })
    return updated
  },

  deleteProduct: (id) => {
    const s = get()
    const target = s.products.find((p) => p.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '产品不存在',
      })
    }
    const boundPlans = s.plans.filter((pl) => pl.productId === id).length
    if (boundPlans > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `该产品线下仍关联 ${boundPlans} 个会员套餐，请先迁移或删除下属套餐后再删除产品线`,
      })
    }
    set({ products: s.products.filter((p) => p.id !== id) })
    get().appendOpLog({
      module: 'products',
      action: 'product.delete',
      objectType: 'product',
      objectId: id,
      summary: `删除零关联产品线 [${target.name}]`,
      method: 'DELETE',
      path: `/api/products/${id}`,
    })
    return { deleted: true }
  },

  listPlans: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    return s.plans
      .map((pl) => {
        const prod = s.products.find((p) => p.id === pl.productId)
        const clientCount = s.users.filter(
          (u) => u.membership?.planId === pl.id
        ).length
        return {
          ...pl,
          productCode: prod?.code ?? pl.productCode,
          productName: prod?.name ?? pl.productName,
          clientCount,
        }
      })
      .filter((pl) => {
        if (query?.productId && pl.productId !== Number(query.productId)) return false
        if (query?.enabled === 'true' && !pl.enabled) return false
        if (query?.enabled === 'false' && pl.enabled) return false
        if (
          kw &&
          !`${pl.code} ${pl.name} ${pl.productName} ${pl.description}`
            .toLowerCase()
            .includes(kw)
        ) {
          return false
        }
        return true
      })
      .sort((a, b) => a.sort - b.sort)
  },

  createPlan: (dto) => {
    const s = get()
    const prod = s.products.find((p) => p.id === dto.productId)
    if (!prod) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '请选择有效的所属产品线',
      })
    }
    const code = dto.code.trim()
    if (s.plans.some((p) => p.code === code)) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `套餐编码「${code}」已存在`,
      })
    }
    const menuKeys = dto.clientMenuKeys?.length
      ? dto.clientMenuKeys
      : [...ALL_CLIENT_MENU_KEYS]
    const ts = nowDisplay()
    const newPlan: ProductPlanItem = {
      id: s.plans.reduce((m, p) => Math.max(m, p.id), 0) + 1,
      productId: prod.id,
      productCode: prod.code,
      productName: prod.name,
      code,
      name: dto.name.trim(),
      priceInCents: Math.max(0, Math.round(dto.priceInCents)),
      durationMonths: dto.durationUnit === 'month' ? dto.durationValue : 0,
      durationUnit: dto.durationUnit,
      durationValue: Math.max(1, dto.durationValue),
      includedWebsiteLimit: Math.max(0, dto.includedWebsiteLimit),
      dailyPublishQuota: dto.dailyPublishQuota,
      allowWebPublish: dto.allowWebPublish,
      allowDesktopPublish: dto.allowDesktopPublish,
      allowCustomModel: dto.allowCustomModel,
      allowCustomStorage: dto.allowCustomStorage,
      includedCredits: Math.max(0, dto.includedCredits),
      storageQuotaMb: Math.max(128, dto.storageQuotaMb),
      clientMenuKeys: menuKeys,
      includedPluginCodes: dto.includedPluginCodes || [],
      clientMenuCount: menuKeys.length,
      clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
      defaultMediaPlatformLimits:
        dto.defaultMediaPlatformLimits || buildDefaultPlatformLimits(),
      hasCustomPlatformLimits: Boolean(dto.defaultMediaPlatformLimits),
      extraQuotas: null,
      description: dto.description?.trim() || '',
      sort: dto.sort ?? 50,
      enabled: dto.enabled !== 0,
      isDefaultTrial: false,
      clientCount: 0,
      createdAt: ts,
      updatedAt: ts,
    }
    set({ plans: [...s.plans, newPlan] })
    get().appendOpLog({
      module: 'products',
      action: 'plan.create',
      objectType: 'plan',
      objectId: newPlan.id,
      summary: `新建会员套餐 [${newPlan.name}] (${newPlan.code})`,
      method: 'POST',
      path: '/api/products/plans',
      payload: dto,
    })
    return newPlan
  },

  updatePlan: (id, dto) => {
    const s = get()
    const target = s.plans.find((p) => p.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '会员套餐不存在',
      })
    }
    if (target.isDefaultTrial && dto.enabled === 0) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '系统默认体验套餐（free_trial）承载新注册客户自动开户兜底，严禁停用下架！',
      })
    }
    const prod =
      dto.productId !== undefined
        ? s.products.find((p) => p.id === dto.productId)
        : s.products.find((p) => p.id === target.productId)

    const menuKeys =
      dto.clientMenuKeys !== undefined
        ? dto.clientMenuKeys || [...ALL_CLIENT_MENU_KEYS]
        : target.clientMenuKeys

    const updated: ProductPlanItem = {
      ...target,
      productId: prod?.id ?? target.productId,
      productCode: prod?.code ?? target.productCode,
      productName: prod?.name ?? target.productName,
      name: dto.name?.trim() || target.name,
      priceInCents:
        dto.priceInCents !== undefined
          ? Math.max(0, Math.round(dto.priceInCents))
          : target.priceInCents,
      durationUnit: dto.durationUnit ?? target.durationUnit,
      durationValue: dto.durationValue ?? target.durationValue,
      durationMonths:
        (dto.durationUnit ?? target.durationUnit) === 'month'
          ? (dto.durationValue ?? target.durationValue)
          : 0,
      includedWebsiteLimit:
        dto.includedWebsiteLimit ?? target.includedWebsiteLimit,
      dailyPublishQuota:
        dto.dailyPublishQuota !== undefined
          ? dto.dailyPublishQuota
          : target.dailyPublishQuota,
      allowWebPublish: dto.allowWebPublish ?? target.allowWebPublish,
      allowDesktopPublish:
        dto.allowDesktopPublish ?? target.allowDesktopPublish,
      allowCustomModel: dto.allowCustomModel ?? target.allowCustomModel,
      allowCustomStorage: dto.allowCustomStorage ?? target.allowCustomStorage,
      includedCredits: dto.includedCredits ?? target.includedCredits,
      storageQuotaMb: dto.storageQuotaMb ?? target.storageQuotaMb,
      clientMenuKeys: menuKeys,
      clientMenuCount: menuKeys.length,
      includedPluginCodes:
        dto.includedPluginCodes !== undefined
          ? dto.includedPluginCodes || []
          : target.includedPluginCodes,
      defaultMediaPlatformLimits:
        dto.defaultMediaPlatformLimits !== undefined
          ? dto.defaultMediaPlatformLimits || buildDefaultPlatformLimits()
          : target.defaultMediaPlatformLimits,
      description:
        dto.description !== undefined ? dto.description : target.description,
      sort: dto.sort ?? target.sort,
      enabled:
        dto.enabled !== undefined ? dto.enabled === 1 : target.enabled,
      updatedAt: nowDisplay(),
    }

    const nextPlans = s.plans.map((p) => (p.id === id ? updated : p))
    const nextUsers = s.users.map((u) =>
      u.membership?.planId === id
        ? {
            ...u,
            membership: recomputeEffectiveMembership(u.membership, nextPlans),
          }
        : u
    )

    set({ plans: nextPlans, users: nextUsers })
    get().appendOpLog({
      module: 'products',
      action: 'plan.update',
      objectType: 'plan',
      objectId: id,
      summary: `更新会员套餐 [${updated.name}] 权益与定价策略`,
      method: 'PUT',
      path: `/api/products/plans/${id}`,
      payload: dto,
    })
    return updated
  },

  deletePlan: (id) => {
    const s = get()
    const target = s.plans.find((p) => p.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '会员套餐不存在',
      })
    }
    if (target.isDefaultTrial) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '默认体验套餐（isDefaultTrial=true）受系统保护，严禁删除！',
      })
    }
    const clientCount = s.users.filter(
      (u) => u.membership?.planId === id
    ).length
    if (clientCount > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `当前仍有 ${clientCount} 家在用客户绑定该套餐，请先迁移客户套餐后再删除`,
      })
    }
    set({ plans: s.plans.filter((p) => p.id !== id) })
    get().appendOpLog({
      module: 'products',
      action: 'plan.delete',
      objectType: 'plan',
      objectId: id,
      summary: `删除零客户会员套餐 [${target.name}]`,
      method: 'DELETE',
      path: `/api/products/plans/${id}`,
    })
    return { deleted: true }
  },

  /* ==================== 7. 技能与插件中心 & 热点雷达 ==================== */
  listPlugins: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    return s.plugins
      .map((pl) => {
        const cat = s.pluginCategories.find((c) => c.code === pl.categoryCode)
        const activeSubCount = s.pluginSubscriptions.filter(
          (sub) => sub.pluginCode === pl.code && sub.status === 'active'
        ).length
        return {
          ...pl,
          categoryName: cat?.name || pl.categoryName,
          activeSubscriptionCount: activeSubCount,
        }
      })
      .filter((pl) => {
        if (query?.itemType && pl.itemType !== query.itemType) return false
        if (query?.categoryCode && pl.categoryCode !== query.categoryCode) return false
        if (query?.status && pl.status !== query.status) return false
        if (
          kw &&
          !`${pl.code} ${pl.name} ${pl.summary} ${pl.tags.join(' ')}`
            .toLowerCase()
            .includes(kw)
        ) {
          return false
        }
        return true
      })
      .sort((a, b) => a.sort - b.sort)
  },

  savePlugin: (dto, isCreate) => {
    const s = get()
    const code = dto.code.trim()
    if (!code || !dto.name.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '插件唯一编码与名称不能为空',
      })
    }
    const existing = s.plugins.find((p) => p.code === code)
    if (isCreate && existing) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `插件编码「${code}」已存在`,
      })
    }
    const cat =
      s.pluginCategories.find((c) => c.code === dto.categoryCode) ||
      s.pluginCategories[0]!

    const saved: AdminPluginItem = {
      code,
      name: dto.name.trim(),
      itemType: dto.itemType || existing?.itemType || 'agent',
      runtimeType:
        existing?.runtimeType === 'code_plugin'
          ? 'code_plugin'
          : dto.runtimeType || 'prompt_agent',
      skillRole: dto.skillRole || existing?.skillRole || 'general',
      categoryCode: cat.code,
      categoryName: cat.name,
      icon: dto.icon || existing?.icon || 'Sparkles',
      version: dto.version || existing?.version || '1.0.0',
      routePath:
        dto.routePath ||
        existing?.routePath ||
        `/user/plugins/agent/${code}`,
      adminConfigRoute: existing?.adminConfigRoute,
      summary: dto.summary ?? existing?.summary ?? '',
      description: dto.description ?? existing?.description ?? '',
      tags: dto.tags ?? existing?.tags ?? ['零代码智能体'],
      status: dto.status ?? existing?.status ?? 'published',
      unlockMode: dto.unlockMode ?? existing?.unlockMode ?? 'credits_unlock',
      creditsCost: dto.creditsCost ?? existing?.creditsCost ?? 0,
      billingCycle: dto.billingCycle ?? existing?.billingCycle ?? 'monthly',
      priceInCents: dto.priceInCents ?? existing?.priceInCents ?? 0,
      skus: dto.skus ?? existing?.skus ?? [],
      trialUses: dto.trialUses ?? existing?.trialUses ?? 3,
      runCreditsCost: dto.runCreditsCost ?? existing?.runCreditsCost ?? 8,
      runtimeConfig:
        dto.runtimeConfig !== undefined
          ? dto.runtimeConfig
          : (existing?.runtimeConfig ?? null),
      usageCostTip: dto.usageCostTip ?? existing?.usageCostTip ?? '',
      isFeatured: dto.isFeatured ?? existing?.isFeatured ?? false,
      sort: dto.sort ?? existing?.sort ?? 50,
      installCount: existing?.installCount ?? 0,
      useCount: existing?.useCount ?? 0,
      activeSubscriptionCount: existing?.activeSubscriptionCount ?? 0,
      trialUserCount: existing?.trialUserCount ?? 0,
    }

    set({
      plugins: isCreate
        ? [...s.plugins, saved]
        : s.plugins.map((p) => (p.code === code ? saved : p)),
    })
    get().appendOpLog({
      module: 'plugins',
      action: isCreate ? 'plugin.create' : 'plugin.update',
      objectType: 'plugin',
      objectId: code,
      summary: `${isCreate ? '注册发布新' : '更新'}技能/插件 [${saved.name}] (${code})`,
      method: isCreate ? 'POST' : 'PUT',
      path: isCreate
        ? '/api/system/plugins'
        : `/api/system/plugins/${code}`,
      payload: dto,
    })
    return saved
  },

  deletePlugin: (code) => {
    const s = get()
    const target = s.plugins.find((p) => p.code === code)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标插件不存在',
      })
    }
    if (target.runtimeType === 'code_plugin') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `内置代码插件 [${target.name}] (runtimeType=code_plugin) 与后端模块强绑定，仅支持下架停用，禁止物理删除！`,
      })
    }
    set({ plugins: s.plugins.filter((p) => p.code !== code) })
    get().appendOpLog({
      module: 'plugins',
      action: 'plugin.delete',
      objectType: 'plugin',
      objectId: code,
      summary: `删除声明式智能体 [${target.name}] (${code})`,
      method: 'DELETE',
      path: `/api/system/plugins/${code}`,
    })
    return { deleted: true }
  },

  listPluginCategories: () => {
    const s = get()
    return s.pluginCategories
      .map((c) => ({
        ...c,
        pluginCount: s.plugins.filter((p) => p.categoryCode === c.code).length,
      }))
      .sort((a, b) => a.sort - b.sort)
  },

  savePluginCategory: (dto) => {
    const s = get()
    if (dto.id) {
      const target = s.pluginCategories.find((c) => c.id === dto.id)
      if (!target) {
        throw new AdminApiError({
          httpStatus: 404,
          code: API_ERROR_CODE.VALIDATION_FAILED,
          message: '插件分类不存在',
        })
      }
      const updated: AdminPluginCategory = {
        ...target,
        name: dto.name.trim(),
        code: dto.code.trim(),
        icon: dto.icon ?? target.icon,
        sort: dto.sort ?? target.sort,
        enabled: dto.enabled ?? target.enabled,
      }
      set({
        pluginCategories: s.pluginCategories.map((c) =>
          c.id === dto.id ? updated : c
        ),
      })
      return updated
    }
    const created: AdminPluginCategory = {
      id: s.pluginCategories.reduce((m, c) => Math.max(m, c.id), 0) + 1,
      code: dto.code.trim(),
      name: dto.name.trim(),
      icon: dto.icon ?? 'Folder',
      sort: dto.sort ?? 50,
      enabled: dto.enabled ?? true,
      pluginCount: 0,
    }
    set({ pluginCategories: [...s.pluginCategories, created] })
    return created
  },

  deletePluginCategory: (id) => {
    const s = get()
    const target = s.pluginCategories.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '分类不存在',
      })
    }
    const bound = s.plugins.filter((p) => p.categoryCode === target.code).length
    if (bound > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `该分类下仍挂载 ${bound} 个插件/智能体，禁止删除`,
      })
    }
    set({
      pluginCategories: s.pluginCategories.filter((c) => c.id !== id),
    })
    return { deleted: true }
  },

  listPluginSubscriptions: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    const filtered = s.pluginSubscriptions.filter((sub) => {
      if (query?.pluginCode && sub.pluginCode !== query.pluginCode) return false
      if (query?.status && sub.status !== query.status) return false
      if (
        kw &&
        !`${sub.username} ${sub.phone || ''} ${sub.pluginCode} ${sub.pluginName || ''}`
          .toLowerCase()
          .includes(kw)
      ) {
        return false
      }
      return true
    })
    return paginate(filtered, query)
  },

  grantPluginSubscription: (dto) => {
    const s = get()
    const user = s.users.find((u) => u.id === dto.userId)
    const plugin = s.plugins.find((p) => p.code === dto.pluginCode)
    if (!user || !plugin) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '目标客户或插件不存在',
      })
    }
    const ts = nowDisplay()
    let expiresAt: string | null = null
    if (dto.durationDays && dto.durationDays > 0) {
      const d = new Date()
      d.setDate(d.getDate() + dto.durationDays)
      const pad = (n: number) => String(n).padStart(2, '0')
      expiresAt = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} 23:59:59`
    }

    const existing = s.pluginSubscriptions.find(
      (sub) => sub.userId === dto.userId && sub.pluginCode === dto.pluginCode
    )
    if (existing) {
      const updated: AdminPluginSubscriptionItem = {
        ...existing,
        status: 'active',
        grantSource: 'admin_grant',
        skuCode: dto.skuCode || null,
        expiresAt,
        updatedAt: ts,
      }
      set({
        pluginSubscriptions: s.pluginSubscriptions.map((sub) =>
          sub.id === existing.id ? updated : sub
        ),
      })
      return updated
    }

    const created: AdminPluginSubscriptionItem = {
      id: s.pluginSubscriptions.reduce((m, x) => Math.max(m, x.id), 0) + 1,
      userId: user.id,
      username: user.username,
      phone: user.phone,
      pluginCode: plugin.code,
      pluginName: plugin.name,
      status: 'active',
      grantSource: 'admin_grant',
      skuCode: dto.skuCode || null,
      trialUsedCount: 0,
      pinnedToSidebar: 1,
      expiresAt,
      unlockedAt: ts,
      updatedAt: ts,
    }
    set({ pluginSubscriptions: [created, ...s.pluginSubscriptions] })
    get().appendOpLog({
      module: 'plugins',
      action: 'plugin.grant',
      objectType: 'plugin_subscription',
      objectId: `${user.id}:${plugin.code}`,
      summary: `手工授权客户 [${user.username}] 解锁插件 [${plugin.name}]`,
      method: 'POST',
      path: '/api/system/plugins/subscriptions/grant',
      payload: dto,
    })
    return created
  },

  revokePluginSubscription: (userId, pluginCode) => {
    const s = get()
    const ts = nowDisplay()
    set({
      pluginSubscriptions: s.pluginSubscriptions.map((sub) =>
        sub.userId === userId && sub.pluginCode === pluginCode
          ? { ...sub, status: 'revoked', updatedAt: ts }
          : sub
      ),
    })
    get().appendOpLog({
      module: 'plugins',
      action: 'plugin.revoke',
      objectType: 'plugin_subscription',
      objectId: `${userId}:${pluginCode}`,
      summary: `吊销客户 #${userId} 的插件 [${pluginCode}] 授权`,
      method: 'POST',
      path: '/api/system/plugins/subscriptions/revoke',
      payload: { userId, pluginCode },
    })
    return { revoked: true }
  },

  getHotTopicWorkspace: () => {
    const s = get()
    return {
      sources: [...s.hotSources].sort((a, b) => a.sort - b.sort),
      settings: cloneDeep(s.hotSettings),
      recentLogs: s.hotCrawlLogs.slice(0, 30),
    }
  },

  updateHotTopicSource: (source, dto) => {
    const s = get()
    const target = s.hotSources.find((x) => x.source === source)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '热点数据源不存在',
      })
    }
    const updated: AdminHotTopicSource = {
      ...target,
      ...dto,
      source: target.source,
      isNative: target.isNative,
      updatedAt: nowDisplay(),
    }
    set({
      hotSources: s.hotSources.map((x) => (x.source === source ? updated : x)),
    })
    return updated
  },

  createCustomHotTopicSource: (dto) => {
    const s = get()
    const code = dto.source.trim()
    if (s.hotSources.some((x) => x.source === code)) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `数据源标识「${code}」已存在`,
      })
    }
    const created: AdminHotTopicSource = {
      source: code,
      name: dto.name.trim(),
      isNative: false,
      nativeEndpointHint: '',
      enabled: true,
      sort: dto.sort ?? 100,
      fetchMode: 'custom_json_api',
      customUrl: dto.customUrl.trim(),
      hasCustomHeaders: false,
      parserConfig: dto.parserConfig || {
        listPath: 'data',
        titleKey: 'title',
        urlKey: 'url',
        hotKey: 'hot',
      },
      consecutiveFailures: 0,
      cooldownUntil: null,
      lastSuccessBatchKey: null,
      lastSuccessAt: null,
      lastItemCount: 0,
      lastBlockedCount: 0,
      lastDurationMs: 0,
      lastErrorMessage: null,
      updatedAt: nowDisplay(),
    }
    set({ hotSources: [...s.hotSources, created] })
    return created
  },

  deleteCustomHotTopicSource: (source) => {
    const s = get()
    const target = s.hotSources.find((x) => x.source === source)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '数据源不存在',
      })
    }
    if (target.isNative) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '系统内置 8 大原生热榜源仅支持停用，禁止物理删除',
      })
    }
    set({ hotSources: s.hotSources.filter((x) => x.source !== source) })
    return { deleted: true }
  },

  testHotTopicSource: (source) => {
    const s = get()
    const target = s.hotSources.find((x) => x.source === source)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '热点数据源不存在',
      })
    }
    const bl = s.hotSettings.blacklistKeywords
    const rawSamples = [
      { rankNo: 1, title: '工信部部署新一轮制造业设备更新与工业母机专项支持计划', hotText: '482.6万' },
      { rankNo: 2, title: '新能源汽车一体压铸与激光精密焊接产线订单迎来开年爆发', hotText: '391.2万' },
      { rankNo: 3, title: '新公司法实施背景下中小企业注册资本实缴合规要点解读', hotText: '315.0万' },
      { rankNo: 4, title: `某流量艺人明星八卦绯闻引发争议（命中黑名单拦截演示）`, hotText: '280.4万' },
      { rankNo: 5, title: '欧盟绿色供应链碳足迹新规落地，可降解环保包装需求攀升', hotText: '246.9万' },
    ]
    const preview = rawSamples.map((it) => ({
      ...it,
      url: `https://hot.example.com/${source}/${it.rankNo}`,
      isBlocked: bl.some((kw) => it.title.includes(kw)),
    }))
    return {
      ok: true,
      source: target.source,
      name: target.name,
      fetchMode: target.fetchMode,
      durationMs: 268,
      totalCount: 50,
      blockedCount: preview.filter((p) => p.isBlocked).length,
      preview,
    }
  },

  crawlAllHotTopics: () => {
    const s = get()
    const enabled = s.hotSources.filter((x) => x.enabled)
    const ts = nowDisplay()
    const batchKey = `batch_${Date.now().toString(36)}`
    const newLogs: AdminHotTopicCrawlLog[] = enabled.map((src, idx) => ({
      id: s.hotCrawlLogs.reduce((m, l) => Math.max(m, l.id), 0) + idx + 1,
      batchKey,
      source: src.source,
      sourceName: src.name,
      providerUsed: src.fetchMode,
      itemCount: 45,
      blockedCount: 2,
      durationMs: 240 + idx * 35,
      ok: true,
      errorMessage: null,
      createdAt: ts,
    }))
    set({
      hotSources: s.hotSources.map((src) =>
        src.enabled
          ? {
              ...src,
              consecutiveFailures: 0,
              cooldownUntil: null,
              lastSuccessBatchKey: batchKey,
              lastSuccessAt: ts,
              lastItemCount: 45,
              lastBlockedCount: 2,
              lastErrorMessage: null,
              updatedAt: ts,
            }
          : src
      ),
      hotCrawlLogs: [...newLogs, ...s.hotCrawlLogs].slice(0, 30),
    })
    get().appendOpLog({
      module: 'hot_topics',
      action: 'hot_topics.crawl_all',
      objectType: 'batch',
      objectId: batchKey,
      summary: `手动触发全量热点雷达采集（覆盖 ${enabled.length} 个启用信源）`,
      method: 'POST',
      path: '/api/system/hot-topics/crawl',
    })
    return {
      crawledSources: enabled.length,
      totalItems: enabled.length * 45,
      blockedItems: enabled.length * 2,
    }
  },

  saveHotTopicSettings: (dto) => {
    const s = get()
    const updated: AdminHotTopicSettings = {
      ...s.hotSettings,
      ...dto,
      updatedAt: nowDisplay(),
    }
    set({ hotSettings: updated })
    get().appendOpLog({
      module: 'hot_topics',
      action: 'hot_topics.settings',
      objectType: 'settings',
      objectId: 'global',
      summary: '更新热点雷达全局黑名单与话题匹配频控阈值',
      method: 'PUT',
      path: '/api/system/hot-topics/settings',
      payload: dto,
    })
    return updated
  },

  /* ==================== 8. 大模型 6 层调度池（0单价防白嫖拦截 + 双入池双向同步） ==================== */
  getModelBilling: () => cloneDeep(get().modelBilling),

  updateModelBilling: (dto) => {
    const s = get()
    if (dto.revision !== s.modelBilling.revision) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.REVISION_CONFLICT,
        message: '计费汇率配置已被其他超管更新，请刷新最新版本号后重试',
      })
    }
    const updated: PlatformBillingSettingItem = {
      ...dto,
      revision: s.modelBilling.revision + 1,
      updatedAt: nowIso(),
    }
    set({ modelBilling: updated })
    get().appendOpLog({
      module: 'platform_model',
      action: 'billing.update',
      objectType: 'billing_setting',
      objectId: 'global',
      summary: `调整全局算力计费汇率（1元=${updated.creditsPerRmb}算力，倍率=${updated.multiplier}x，预冻=${updated.preFreezeCredits}）`,
      method: 'PUT',
      path: '/api/system/platform-models/billing',
      payload: dto,
    })
    return updated
  },

  listModelChannels: () => cloneDeep(get().modelChannels),

  saveModelChannel: (dto, id) => {
    const s = get()
    const existing = id ? s.modelChannels.find((c) => c.id === id) : null
    const enabled = dto.enabled ?? existing?.enabled ?? true
    const articleEnabled = dto.articleEnabled ?? existing?.articleEnabled ?? true
    const agentEnabled = dto.agentEnabled ?? existing?.agentEnabled ?? false
    const inputPrice = Number(dto.inputPrice ?? existing?.inputPrice ?? 0)
    const outputPrice = Number(dto.outputPrice ?? existing?.outputPrice ?? 0)

    // 真实后端规则 8：启用且参与任一业务池时单价不可同为 0
    if (
      enabled &&
      (articleEnabled || agentEnabled) &&
      inputPrice <= 0 &&
      outputPrice <= 0
    ) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message:
          '算力计费防白嫖拦截：启用并入池的模型通道，输入单价与输出单价不能同时为 0 元/百万Token！',
      })
    }

    const prv = s.modelProviders.find((p) => p.code === dto.provider)
    const cred = dto.credentialId
      ? s.modelCredentials.find((c) => c.id === dto.credentialId)
      : null

    const chId = existing?.id || `ch_${Date.now().toString(36)}`
    const saved: PlatformModelChannelItem = {
      id: chId,
      name: dto.name.trim(),
      provider: dto.provider,
      providerLabel: prv?.name || dto.provider,
      endpoint:
        dto.endpoint?.trim() ||
        cred?.endpoint ||
        prv?.defaultEndpoint ||
        'https://api.deepseek.com/v1',
      modelType: dto.modelType || existing?.modelType || 'chat',
      modelName: dto.modelName || dto.modelCode,
      modelCode: dto.modelCode.trim(),
      modelVersion: dto.modelVersion ?? existing?.modelVersion ?? 'latest',
      credentialId: cred ? cred.id : null,
      credentialName: cred ? cred.name : '通道独立密钥',
      credentialMode: cred ? 'shared' : 'inline',
      apiKeyMasked: cred
        ? cred.apiKeyMasked
        : existing?.apiKeyMasked || 'sk-inline************88a1',
      maxContextTokens: dto.maxContextTokens ?? existing?.maxContextTokens ?? 131072,
      maxOutputTokens: dto.maxOutputTokens ?? existing?.maxOutputTokens ?? 6000,
      inputPrice,
      outputPrice,
      weight: dto.weight ?? existing?.weight ?? 80,
      priority: dto.priority ?? existing?.priority ?? 1,
      concurrencyLimit: dto.concurrencyLimit ?? existing?.concurrencyLimit ?? 40,
      activeConcurrency: existing?.activeConcurrency ?? 0,
      rpmLimit: dto.rpmLimit ?? existing?.rpmLimit ?? 600,
      tpmLimit: dto.tpmLimit ?? existing?.tpmLimit ?? 1200000,
      timeoutSeconds: dto.timeoutSeconds ?? existing?.timeoutSeconds ?? 90,
      retryCount: dto.retryCount ?? existing?.retryCount ?? 2,
      enabled,
      articleEnabled,
      agentEnabled,
      thinkingMode: dto.thinkingMode ?? existing?.thinkingMode ?? 'auto',
      supportsTools: dto.supportsTools ?? existing?.supportsTools ?? true,
      lastSuccessAt: existing?.lastSuccessAt ?? null,
      lastErrorAt: existing?.lastErrorAt ?? null,
      lastErrorMessage: existing?.lastErrorMessage ?? '',
      cooldownUntil: existing?.cooldownUntil ?? null,
      consecutiveFailures: existing?.consecutiveFailures ?? 0,
      revision: (existing?.revision ?? 0) + 1,
      remark: dto.remark ?? existing?.remark ?? '',
      createdAt: existing?.createdAt ?? nowDisplay(),
      updatedAt: nowIso(),
    }

    const nextChannels = existing
      ? s.modelChannels.map((c) => (c.id === chId ? saved : c))
      : [saved, ...s.modelChannels]

    // 双向同步核心池 article_generation 与 ai_agent
    const syncPool = (
      pool: PlatformModelPoolItem,
      shouldInclude: boolean
    ): PlatformModelPoolItem => {
      const has = pool.channels.some((m) => m.channelId === chId)
      let members = [...pool.channels]
      if (shouldInclude && !has) {
        members.push({
          channelId: chId,
          channelName: saved.name,
          enabled: saved.enabled,
          priority: saved.priority,
        })
      } else if (shouldInclude && has) {
        members = members.map((m) =>
          m.channelId === chId
            ? { ...m, channelName: saved.name, enabled: saved.enabled, priority: saved.priority }
            : m
        )
      } else if (!shouldInclude && has) {
        members = members.filter((m) => m.channelId !== chId)
      }
      return { ...pool, channels: members, updatedAt: nowDisplay() }
    }

    const nextPools = s.modelPools.map((p) => {
      if (p.code === 'article_generation') return syncPool(p, articleEnabled)
      if (p.code === 'ai_agent') return syncPool(p, agentEnabled)
      return p
    })

    const nextCreds = s.modelCredentials.map((c) => ({
      ...c,
      boundChannelCount: nextChannels.filter((ch) => ch.credentialId === c.id)
        .length,
    }))

    set({
      modelChannels: nextChannels,
      modelPools: nextPools,
      modelCredentials: nextCreds,
    })
    get().appendOpLog({
      module: 'platform_model',
      action: existing ? 'channel.update' : 'channel.create',
      objectType: 'model_channel',
      objectId: chId,
      summary: `${existing ? '更新' : '新建'}大模型通道 [${saved.name}] (${saved.modelCode})`,
      method: existing ? 'PUT' : 'POST',
      path: existing
        ? `/api/system/platform-models/${chId}`
        : '/api/system/platform-models',
      payload: { ...dto, apiKey: undefined },
    })
    return saved
  },

  deleteModelChannel: (id) => {
    const s = get()
    const target = s.modelChannels.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '通道不存在',
      })
    }
    const nextChannels = s.modelChannels.filter((c) => c.id !== id)
    const nextPools = s.modelPools.map((p) => ({
      ...p,
      channels: p.channels.filter((m) => m.channelId !== id),
    }))
    const nextCreds = s.modelCredentials.map((c) => ({
      ...c,
      boundChannelCount: nextChannels.filter((ch) => ch.credentialId === c.id)
        .length,
    }))
    set({
      modelChannels: nextChannels,
      modelPools: nextPools,
      modelCredentials: nextCreds,
    })
    return { deleted: true }
  },

  testModelChannel: (id) => {
    const target = get().modelChannels.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '通道不存在',
      })
    }
    return {
      ok: true,
      latencyMs: 382,
      sampleReply: `[${target.modelCode}] 连通性握手正常（HTTP 200 · 首字 TTFT 382ms）`,
    }
  },

  clearChannelCooldown: (id) => {
    const s = get()
    const target = s.modelChannels.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '通道不存在',
      })
    }
    const updated: PlatformModelChannelItem = {
      ...target,
      cooldownUntil: null,
      consecutiveFailures: 0,
      updatedAt: nowIso(),
    }
    set({
      modelChannels: s.modelChannels.map((c) => (c.id === id ? updated : c)),
    })
    get().appendOpLog({
      module: 'platform_model',
      action: 'channel.clear_cooldown',
      objectType: 'model_channel',
      objectId: id,
      summary: `手工解除模型通道 [${target.name}] 熔断冷却状态`,
      method: 'POST',
      path: `/api/system/platform-models/${id}/clear-cooldown`,
    })
    return updated
  },

  getChannelWorkDetail: (id) => {
    const s = get()
    const ch = s.modelChannels.find((c) => c.id === id)
    if (!ch) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '通道不存在',
      })
    }
    const cred = ch.credentialId
      ? s.modelCredentials.find((c) => c.id === ch.credentialId) || null
      : null
    const pools = s.modelPools
      .filter((p) => p.channels.some((m) => m.channelId === ch.id))
      .map((p) => p.name)
    const ts = nowDisplay()

    return {
      channel: cloneDeep(ch),
      sampledAt: ts,
      diagnostics: {
        channelActive: ch.activeConcurrency,
        channelConcurrencyLimit: ch.concurrencyLimit,
        bizDistribution: {
          website: Math.ceil(ch.activeConcurrency * 0.55),
          selfMedia: Math.floor(ch.activeConcurrency * 0.35),
          other: Math.max(
            0,
            ch.activeConcurrency -
              Math.ceil(ch.activeConcurrency * 0.55) -
              Math.floor(ch.activeConcurrency * 0.35)
          ),
        },
        sharedCredential: cred
          ? {
              id: cred.id,
              name: cred.name,
              active: cred.activeConcurrency,
              concurrencyLimit: cred.concurrencyLimit,
              boundChannelCount: cred.boundChannelCount,
              enabled: cred.enabled,
              rpmLimit: cred.rpmLimit,
              tpmLimit: cred.tpmLimit,
              dailyQuota: cred.dailyQuota,
              usedToday: cred.usedToday,
              last60sRequests: cred.last60sRequests,
              last60sTokens: cred.last60sTokens,
              cooldownUntil: cred.cooldownUntil,
            }
          : null,
        boundChannelCount: cred?.boundChannelCount ?? 1,
        limitStatusText: ch.cooldownUntil
          ? '上游频控冷却熔断中'
          : '并发与 RPM/TPM 窗口均在安全阈值内',
        isLimited: Boolean(ch.cooldownUntil),
        sampledAt: ts,
        healthStatus: ch.cooldownUntil
          ? '冷却隔离'
          : ch.enabled
            ? '健康在线'
            : '人工停用',
        accountStatus: cred
          ? cred.cooldownUntil
            ? '共享账号冷却'
            : '共享账号正常'
          : '通道独立密钥模式',
        last60sChannel: {
          requests: cred ? Math.round(cred.last60sRequests * 0.65) : 0,
          rpmLimit: ch.rpmLimit,
          tokens: cred ? Math.round(cred.last60sTokens * 0.65) : 0,
          tpmLimit: ch.tpmLimit,
        },
        last24h: {
          total: 246,
          succeeded: ch.cooldownUntil ? 234 : 245,
          failed: ch.cooldownUntil ? 12 : 1,
        },
        lastSuccessAt: ch.lastSuccessAt,
        lastErrorAt: ch.lastErrorAt,
        lastErrorMessage: ch.lastErrorMessage || '近 24 小时无致命错误堆栈',
        channelCooldownUntil: ch.cooldownUntil,
        accountCooldownUntil: cred?.cooldownUntil ?? null,
        routePoolStatus: pools.length > 0 ? pools.join('、') : '未挂载任何调度池',
        countingNote:
          '活跃并发槽位与近 60 秒吞吐水位由调度网关实时内存信号量与调用台账联合采样。',
      },
      activeSlots:
        ch.activeConcurrency > 0
          ? [
              {
                callUid: 'slot_live_01',
                userId: 1001,
                username: 'hz_hengtai_cnc',
                taskUid: 'web_20270102_01',
                articleUid: 'art_web_20270102_095',
                bizScene: 'website_article',
                startedAt: ts,
              },
              {
                callUid: 'slot_live_02',
                userId: 1002,
                username: 'sz_linghang_laser',
                taskUid: 'smt_20270102_02',
                articleUid: 'art_sm_20270102_461',
                bizScene: 'self_media_article',
                startedAt: ts,
              },
            ]
          : [],
      recentLogs: s.modelCallLogs
        .filter((l) => l.channelId === ch.id)
        .map((l) => ({
          id: l.id,
          callUid: l.callUid,
          userId: l.userId,
          username: l.companyName,
          taskUid: l.taskUid,
          articleUid: l.articleUid,
          bizScene: l.bizScene,
          purpose: l.purpose,
          modelCode: l.modelCode,
          totalTokens: l.totalTokens,
          durationMs: l.durationMs,
          status: l.status,
          errorCode: l.errorCode,
          errorMessage: l.errorMessage,
          startedAt: l.startedAt,
        })),
    }
  },

  listModelPools: () => cloneDeep(get().modelPools),

  saveModelPool: (dto, id) => {
    const s = get()
    const existing = id ? s.modelPools.find((p) => p.id === id) : null
    const members = (dto.channels || existing?.channels || []).map((m) => {
      const ch = s.modelChannels.find((c) => c.id === m.channelId)
      return {
        channelId: m.channelId,
        channelName: ch?.name || m.channelName || m.channelId,
        enabled: m.enabled,
        priority: m.priority,
      }
    })

    const saved: PlatformModelPoolItem = {
      id: existing?.id || s.modelPools.reduce((m, p) => Math.max(m, p.id), 0) + 1,
      code: existing?.isCore ? existing.code : dto.code.trim(),
      name: dto.name.trim(),
      maxChannelSwitches: dto.maxChannelSwitches ?? existing?.maxChannelSwitches ?? 3,
      isDefault: existing?.isDefault ?? false,
      isCore: existing?.isCore ?? false,
      enabled: dto.enabled ?? existing?.enabled ?? true,
      channels: members,
      remark: dto.remark ?? existing?.remark ?? '',
      updatedAt: nowDisplay(),
    }

    const nextPools = existing
      ? s.modelPools.map((p) => (p.id === existing.id ? saved : p))
      : [...s.modelPools, saved]

    // 反向同步通道上的 articleEnabled / agentEnabled
    let nextChannels = s.modelChannels
    if (saved.code === 'article_generation') {
      const memberSet = new Set(members.map((m) => m.channelId))
      nextChannels = nextChannels.map((c) => ({
        ...c,
        articleEnabled: memberSet.has(c.id),
      }))
    } else if (saved.code === 'ai_agent') {
      const memberSet = new Set(members.map((m) => m.channelId))
      nextChannels = nextChannels.map((c) => ({
        ...c,
        agentEnabled: memberSet.has(c.id),
      }))
    }

    set({ modelPools: nextPools, modelChannels: nextChannels })
    return saved
  },

  deleteModelPool: (id) => {
    const s = get()
    const target = s.modelPools.find((p) => p.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '调度池不存在',
      })
    }
    if (target.isCore || target.isDefault) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `核心调度池 [${target.code}] 受系统契约保护，严禁删除！`,
      })
    }
    set({ modelPools: s.modelPools.filter((p) => p.id !== id) })
    return { deleted: true }
  },

  listModelCredentials: () => cloneDeep(get().modelCredentials),

  saveModelCredential: (dto, id) => {
    const s = get()
    const existing = id ? s.modelCredentials.find((c) => c.id === id) : null
    if (!existing && !dto.apiKey?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '新建共享上游凭据必须填写 API Key 密钥',
      })
    }
    const prv = s.modelProviders.find((p) => p.code === dto.providerCode)
    const saved: PlatformCredentialItem = {
      id: existing?.id || `cred_${Date.now().toString(36)}`,
      name: dto.name.trim(),
      providerCode: dto.providerCode,
      providerLabel: prv?.name || dto.providerCode,
      endpoint:
        dto.endpoint?.trim() ||
        existing?.endpoint ||
        prv?.defaultEndpoint ||
        '',
      apiKeyMasked: dto.apiKey?.trim()
        ? maskSecret(dto.apiKey)
        : existing?.apiKeyMasked || 'sk-****',
      concurrencyLimit: dto.concurrencyLimit ?? existing?.concurrencyLimit ?? 50,
      activeConcurrency: existing?.activeConcurrency ?? 0,
      rpmLimit: dto.rpmLimit ?? existing?.rpmLimit ?? 1000,
      tpmLimit: dto.tpmLimit ?? existing?.tpmLimit ?? 2000000,
      dailyQuota: dto.dailyQuota ?? existing?.dailyQuota ?? 50000,
      usedToday: existing?.usedToday ?? 0,
      quotaDate: existing?.quotaDate ?? '2027-01-02',
      last60sRequests: existing?.last60sRequests ?? 0,
      last60sTokens: existing?.last60sTokens ?? 0,
      boundChannelCount: existing?.boundChannelCount ?? 0,
      enabled: dto.enabled ?? existing?.enabled ?? true,
      cooldownUntil: existing?.cooldownUntil ?? null,
      remark: dto.remark ?? existing?.remark ?? '',
      createdAt: existing?.createdAt ?? nowDisplay(),
    }
    set({
      modelCredentials: existing
        ? s.modelCredentials.map((c) => (c.id === saved.id ? saved : c))
        : [saved, ...s.modelCredentials],
    })
    return saved
  },

  deleteModelCredential: (id) => {
    const s = get()
    const target = s.modelCredentials.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '共享凭据不存在',
      })
    }
    const bound = s.modelChannels.filter((ch) => ch.credentialId === id).length
    if (bound > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `该共享账号仍被 ${bound} 条模型通道引用，请先解绑通道后再删除`,
      })
    }
    set({
      modelCredentials: s.modelCredentials.filter((c) => c.id !== id),
    })
    return { deleted: true }
  },

  clearCredentialCooldown: (id) => {
    const s = get()
    const target = s.modelCredentials.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '共享凭据不存在',
      })
    }
    const updated = { ...target, cooldownUntil: null }
    set({
      modelCredentials: s.modelCredentials.map((c) =>
        c.id === id ? updated : c
      ),
    })
    return updated
  },

  listModelProviders: () => {
    const s = get()
    return s.modelProviders
      .map((p) => ({
        ...p,
        channelCount: s.modelChannels.filter((c) => c.provider === p.code)
          .length,
      }))
      .sort((a, b) => a.sort - b.sort)
  },

  saveModelProvider: (dto, id) => {
    const s = get()
    const existing = id ? s.modelProviders.find((p) => p.id === id) : null
    const saved: PlatformProviderItem = {
      id: existing?.id || `prv_${Date.now().toString(36)}`,
      code: existing?.isBuiltin ? existing.code : dto.code.trim(),
      name: dto.name.trim(),
      defaultEndpoint:
        dto.defaultEndpoint?.trim() ?? existing?.defaultEndpoint ?? '',
      isBuiltin: existing?.isBuiltin ?? false,
      enabled: dto.enabled ?? existing?.enabled ?? true,
      sort: dto.sort ?? existing?.sort ?? 60,
      remark: dto.remark ?? existing?.remark ?? '',
      channelCount: existing?.channelCount ?? 0,
      createdAt: existing?.createdAt ?? nowDisplay(),
    }
    set({
      modelProviders: existing
        ? s.modelProviders.map((p) => (p.id === saved.id ? saved : p))
        : [...s.modelProviders, saved],
    })
    return saved
  },

  deleteModelProvider: (id) => {
    const s = get()
    const target = s.modelProviders.find((p) => p.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '供应商不存在',
      })
    }
    if (target.isBuiltin) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '系统内置大模型供应商（isBuiltin=true）禁止物理删除',
      })
    }
    const bound = s.modelChannels.filter(
      (c) => c.provider === target.code
    ).length
    if (bound > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `该供应商下仍有 ${bound} 条通道，禁止删除`,
      })
    }
    set({ modelProviders: s.modelProviders.filter((p) => p.id !== id) })
    return { deleted: true }
  },

  listModelCallLogs: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    const filtered = s.modelCallLogs.filter((l) => {
      if (query?.providerScope && l.providerScope !== query.providerScope) return false
      if (query?.status && l.status !== query.status) return false
      if (query?.bizScene && l.bizScene !== query.bizScene) return false
      if (
        kw &&
        !`${l.callUid} ${l.companyName} ${l.channelName} ${l.modelCode} ${l.errorMessage || ''}`
          .toLowerCase()
          .includes(kw)
      ) {
        return false
      }
      return true
    })
    return paginate(filtered, query)
  },

  /* ==================== 9. 词库与指令模板（占位符白名单 + {地址} 保护 + user 只读） ==================== */
  getKeywordDefaults: () => cloneDeep(get().keywordDefaults),

  updateKeywordDefaults: (dto) => {
    const s = get()
    const updated: KeywordDefaultsResp = {
      B: dto.B ?? s.keywordDefaults.B,
      E: dto.E ?? s.keywordDefaults.E,
      titlePrefix: dto.titlePrefix ?? s.keywordDefaults.titlePrefix,
      titleSuffix: dto.titleSuffix ?? s.keywordDefaults.titleSuffix,
    }
    set({ keywordDefaults: updated })
    get().appendOpLog({
      module: 'content_templates',
      action: 'keyword_defaults.update',
      objectType: 'keyword_defaults',
      objectId: 'global',
      summary: '更新全局默认商业词 B / 转化词 E 与标题前后缀修饰词库',
      method: 'PUT',
      path: '/api/content/keyword-defaults',
      payload: updated,
    })
    return updated
  },

  listIndustryTemplates: () => cloneDeep(get().industryTemplates),

  saveIndustryTemplate: (dto) => {
    const s = get()
    const ts = nowDisplay()
    if (dto.id) {
      const target = s.industryTemplates.find((i) => i.id === dto.id)
      if (!target) {
        throw new AdminApiError({
          httpStatus: 404,
          code: API_ERROR_CODE.VALIDATION_FAILED,
          message: '行业词库不存在',
        })
      }
      const updated: IndustryTemplateItem = {
        ...target,
        industry: dto.industry.trim(),
        words: dto.words,
        hidden: dto.hidden ?? target.hidden,
        updatedAt: ts,
      }
      set({
        industryTemplates: s.industryTemplates.map((i) =>
          i.id === dto.id ? updated : i
        ),
      })
      return updated
    }
    const created: IndustryTemplateItem = {
      id: s.industryTemplates.reduce((m, i) => Math.max(m, i.id), 0) + 1,
      industry: dto.industry.trim(),
      words: dto.words,
      hidden: dto.hidden ?? false,
      createdAt: ts,
      updatedAt: ts,
    }
    set({ industryTemplates: [...s.industryTemplates, created] })
    return created
  },

  deleteIndustryTemplate: (id) => {
    const s = get()
    set({
      industryTemplates: s.industryTemplates.filter((i) => i.id !== id),
    })
    return { deleted: true }
  },

  listInstructionCategories: () => {
    const s = get()
    return s.instructionCategories
      .map((c) => {
        const tCount = s.articleTemplates.filter(
          (t) => t.kind === 'title' && t.industryId === c.id
        ).length
        const bCount = s.articleTemplates.filter(
          (t) => t.kind === 'body' && t.industryId === c.id
        ).length
        return {
          ...c,
          titleCount: tCount,
          bodyCount: bCount,
          totalCount: tCount + bCount,
        }
      })
      .sort((a, b) => a.sort - b.sort)
  },

  saveInstructionCategory: (dto, id) => {
    const s = get()
    const ts = nowDisplay()
    const existing = id
      ? s.instructionCategories.find((c) => c.id === id)
      : null
    const saved: InstructionCategoryItem = {
      id: existing?.id || `ind_custom_${Date.now().toString(36)}`,
      name: dto.name.trim(),
      categoryType: existing?.categoryType || 'custom',
      sort: dto.sort ?? existing?.sort ?? 60,
      enabled: dto.enabled ?? existing?.enabled ?? true,
      focusPoints: dto.focusPoints ?? existing?.focusPoints ?? [],
      complianceProhibitions:
        dto.complianceProhibitions ?? existing?.complianceProhibitions ?? [],
      hotTopicsOk: dto.hotTopicsOk ?? existing?.hotTopicsOk ?? [],
      hotTopicsAvoid: dto.hotTopicsAvoid ?? existing?.hotTopicsAvoid ?? [],
      titleCount: existing?.titleCount ?? 0,
      bodyCount: existing?.bodyCount ?? 0,
      totalCount: existing?.totalCount ?? 0,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    }
    set({
      instructionCategories: existing
        ? s.instructionCategories.map((c) => (c.id === saved.id ? saved : c))
        : [...s.instructionCategories, saved],
    })
    return saved
  },

  deleteInstructionCategory: (id) => {
    const s = get()
    const target = s.instructionCategories.find((c) => c.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '指令分类不存在',
      })
    }
    if (target.categoryType === 'system') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '系统内置行业指令分类（categoryType=system）禁止删除！',
      })
    }
    const bound = s.articleTemplates.filter((t) => t.industryId === id).length
    if (bound > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `该分类下仍关联 ${bound} 条指令模板，请先移除模板`,
      })
    }
    set({
      instructionCategories: s.instructionCategories.filter((c) => c.id !== id),
    })
    return { deleted: true }
  },

  listArticleTemplates: (kind, query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    return s.articleTemplates
      .filter((t) => t.kind === kind)
      .map((t) => {
        const cat = s.instructionCategories.find((c) => c.id === t.industryId)
        return {
          ...t,
          industryName: cat?.name || t.industryName,
        }
      })
      .filter((t) => {
        if (query?.industryId && t.industryId !== query.industryId) return false
        if (query?.source && t.source !== query.source) return false
        if (kw) {
          const hay = `${t.name} ${t.description} ${t.template} ${t.body.prompt} ${t.ownerUsername}`.toLowerCase()
          if (!hay.includes(kw)) return false
        }
        return true
      })
      .sort((a, b) => a.sort - b.sort)
  },

  saveTitleTemplate: (dto, id) => {
    const s = get()
    const existing = id ? s.articleTemplates.find((t) => t.id === id) : null
    if (existing?.source === 'user') {
      throw new AdminApiError({
        httpStatus: 403,
        code: API_ERROR_CODE.FORBIDDEN,
        message: '客户自建私有模板（source=user）在总管理后台仅允许只读检视，禁止覆盖修改！',
      })
    }
    const check = validateAndExtractPlaceholders('title', dto.template)
    if (!check.ok) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: check.message,
      })
    }
    const cat =
      s.instructionCategories.find((c) => c.id === dto.industryId) ||
      s.instructionCategories[0]!
    const ts = nowDisplay()
    const saved: ArticleTemplateItem = {
      id: existing?.id || `tpl_title_${Date.now().toString(36)}`,
      kind: 'title',
      industryId: cat.id,
      industryName: cat.name,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? existing?.description ?? '',
      template: dto.template.trim(),
      placeholderKeys: check.keys,
      modifiers: {
        prefix: dto.modifiers?.prefix ?? existing?.modifiers.prefix ?? [],
        suffix: dto.modifiers?.suffix ?? existing?.modifiers.suffix ?? [],
      },
      scenes: dto.scenes?.length ? dto.scenes : ['企业官网', '自媒体发布'],
      titleMode: dto.titleMode ?? existing?.titleMode ?? 'formula_ai',
      titleDefault: dto.titleDefault ?? existing?.titleDefault ?? false,
      bodyDefault: false,
      source: 'system',
      ownerId: null,
      ownerUsername: '平台官方',
      creatorName: existing?.creatorName || s.currentAdmin.username,
      enabled: dto.enabled ?? existing?.enabled ?? true,
      sort: dto.sort ?? existing?.sort ?? 30,
      revision: (existing?.revision ?? 0) + 1,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
      body: {
        id: '',
        name: '',
        prompt: '',
        style: '',
        styleCode: '',
        length: '',
        dimensions: '',
        compliance: '',
        format: '',
        constraints: {},
      },
    }

    let nextList = existing
      ? s.articleTemplates.map((t) => (t.id === saved.id ? saved : t))
      : [saved, ...s.articleTemplates]

    if (saved.titleDefault) {
      nextList = nextList.map((t) =>
        t.kind === 'title' && t.id !== saved.id
          ? { ...t, titleDefault: false }
          : t
      )
    }

    set({ articleTemplates: nextList })
    get().appendOpLog({
      module: 'content_templates',
      action: existing ? 'title_template.update' : 'title_template.create',
      objectType: 'article_template',
      objectId: saved.id,
      summary: `${existing ? '更新' : '新建'}官方标题指令模板 [${saved.name}]`,
      method: existing ? 'PUT' : 'POST',
      path: existing
        ? `/api/content/article-templates/${saved.id}`
        : '/api/content/article-templates/title',
      payload: dto,
    })
    return saved
  },

  saveBodyTemplate: (dto, id) => {
    const s = get()
    const existing = id ? s.articleTemplates.find((t) => t.id === id) : null
    if (existing?.source === 'user') {
      throw new AdminApiError({
        httpStatus: 403,
        code: API_ERROR_CODE.FORBIDDEN,
        message: '客户自建私有模板（source=user）在总管理后台仅允许只读检视，禁止覆盖修改！',
      })
    }
    const check = validateAndExtractPlaceholders('body', dto.bodyPrompt)
    if (!check.ok) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: check.message,
      })
    }
    const cat =
      s.instructionCategories.find((c) => c.id === dto.industryId) ||
      s.instructionCategories[0]!
    const styleObj = WRITING_STYLE_ITEMS.find(
      (w) => w.code === dto.bodyStyleCode || w.name === dto.bodyStyle
    )
    const ts = nowDisplay()
    const tplId = existing?.id || `tpl_body_${Date.now().toString(36)}`
    const constraints = dto.bodyConstraints ?? existing?.body.constraints ?? {}

    const saved: ArticleTemplateItem = {
      id: tplId,
      kind: 'body',
      industryId: cat.id,
      industryName: cat.name,
      name: dto.name.trim(),
      description: dto.description?.trim() ?? existing?.description ?? '',
      template: '',
      placeholderKeys: check.keys,
      modifiers: { prefix: [], suffix: [] },
      scenes: dto.scenes?.length ? dto.scenes : ['企业官网', '自媒体发布'],
      titleMode: 'formula',
      titleDefault: false,
      bodyDefault: dto.bodyDefault ?? existing?.bodyDefault ?? false,
      source: 'system',
      ownerId: null,
      ownerUsername: '平台官方',
      creatorName: existing?.creatorName || s.currentAdmin.username,
      enabled: dto.enabled ?? existing?.enabled ?? true,
      sort: dto.sort ?? existing?.sort ?? 30,
      revision: (existing?.revision ?? 0) + 1,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
      body: {
        id: tplId,
        name: dto.name.trim(),
        prompt: dto.bodyPrompt.trim(),
        style: styleObj?.name || dto.bodyStyle || '选型指南型',
        styleCode: styleObj?.code || dto.bodyStyleCode || 'selection_guide',
        length: constraints.targetLengthChars || '1200-1800',
        dimensions: existing?.body.dimensions || '',
        compliance: existing?.body.compliance || '',
        format: constraints.formatNote || '',
        constraints,
      },
    }

    let nextList = existing
      ? s.articleTemplates.map((t) => (t.id === saved.id ? saved : t))
      : [saved, ...s.articleTemplates]

    if (saved.bodyDefault) {
      nextList = nextList.map((t) =>
        t.kind === 'body' && t.id !== saved.id
          ? { ...t, bodyDefault: false }
          : t
      )
    }

    set({ articleTemplates: nextList })
    get().appendOpLog({
      module: 'content_templates',
      action: existing ? 'body_template.update' : 'body_template.create',
      objectType: 'article_template',
      objectId: saved.id,
      summary: `${existing ? '更新' : '新建'}官方正文指令模板 [${saved.name}]`,
      method: existing ? 'PUT' : 'POST',
      path: existing
        ? `/api/content/article-templates/${saved.id}`
        : '/api/content/article-templates/body',
      payload: dto,
    })
    return saved
  },

  deleteArticleTemplate: (id) => {
    const s = get()
    const target = s.articleTemplates.find((t) => t.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '模板不存在',
      })
    }
    if (target.source === 'user') {
      throw new AdminApiError({
        httpStatus: 403,
        code: API_ERROR_CODE.FORBIDDEN,
        message: '客户自建私有模板（source=user）禁止由总后台删除！',
      })
    }
    set({
      articleTemplates: s.articleTemplates.filter((t) => t.id !== id),
    })
    return { deleted: true }
  },

  /* ==================== 10. 全局对象存储、CMS 适配器与 IAM 三大红线 ==================== */
  getGlobalStorage: () => cloneDeep(get().globalStorage),

  upsertGlobalStorage: (dto) => {
    const s = get()
    const currentRev = s.globalStorage?.revision ?? 0
    if (s.globalStorage && dto.revision !== currentRev) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.REVISION_CONFLICT,
        message: '对象存储配置已被其他管理员更新，请刷新最新配置后重试',
      })
    }
    if (!s.globalStorage && !dto.accessKeySecret?.trim()) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '首次配置全局对象存储必须填写 AccessKeySecret 密钥',
      })
    }
    const nextMasked = dto.accessKeySecret?.trim()
      ? `************************${dto.accessKeySecret.trim().slice(-4)}`
      : (s.globalStorage?.accessKeySecretMasked || '************************9xQ2')

    const saved: PlatformStorageConfigItem = {
      provider: dto.provider,
      endpoint: dto.endpoint.trim(),
      region: dto.region?.trim() || '',
      bucket: dto.bucket.trim(),
      accessKeyId: dto.accessKeyId.trim(),
      accessKeySecretMasked: nextMasked,
      publicBaseUrl: dto.publicBaseUrl?.trim() || '',
      forcePathStyle: Boolean(dto.forcePathStyle),
      enabled: dto.enabled ?? true,
      revision: currentRev + 1,
      updatedAt: nowIso(),
    }
    set({ globalStorage: saved })
    get().appendOpLog({
      module: 'platform_storage',
      action: 'storage.upsert',
      objectType: 'platform_storage',
      objectId: saved.provider,
      summary: `更新全局对象存储 [${saved.provider} · ${saved.bucket}] (revision -> ${saved.revision})`,
      method: 'PUT',
      path: '/api/system/platform-storage',
      payload: { ...dto, accessKeySecret: dto.accessKeySecret ? '***REDACTED***' : '(unchanged)' },
    })
    return saved
  },

  clearGlobalStorage: () => {
    set({ globalStorage: null })
    get().appendOpLog({
      module: 'platform_storage',
      action: 'storage.clear',
      objectType: 'platform_storage',
      objectId: 'global',
      summary: '清除平台全局对象存储凭据配置',
      method: 'DELETE',
      path: '/api/system/platform-storage',
    })
    return { cleared: true }
  },

  testGlobalStorage: () => {
    const cfg = get().globalStorage
    if (!cfg) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.PLATFORM_STORAGE_UNAVAILABLE,
        message: '当前尚未保存全局对象存储配置，无法执行连通性探测',
      })
    }
    return {
      ok: true,
      latencyMs: 64,
      endpoint: cfg.endpoint,
      bucket: cfg.bucket,
      writeReadVerified: true,
    }
  },

  listCmsVendors: () => {
    const s = get()
    return s.cmsVendors
      .map((v) => {
        const list = s.cmsAdapters.filter((a) => a.cms === v.cms)
        return {
          ...v,
          adapterCount: list.length,
          activeCount: list.filter((a) => a.status === 'active').length,
        }
      })
      .sort((a, b) => a.sort - b.sort)
  },

  updateCmsVendorSort: (cms, sort) => {
    const s = get()
    const target = s.cmsVendors.find((v) => v.cms === cms)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: 'CMS 厂商不存在',
      })
    }
    const updated = { ...target, sort: Math.max(1, Math.round(sort)) }
    set({
      cmsVendors: s.cmsVendors.map((v) => (v.cms === cms ? updated : v)),
    })
    return updated
  },

  listCmsAdapters: (cms) => {
    const s = get()
    return s.cmsAdapters
      .filter((a) => (!cms || cms === 'all' ? true : a.cms === cms))
      .sort((a, b) => a.sort - b.sort)
  },

  saveCmsAdapter: (dto, id) => {
    const s = get()
    const vendor = s.cmsVendors.find((v) => v.cms === dto.cms)
    if (!vendor) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '无效的 CMS 厂商标识',
      })
    }
    const ts = nowDisplay()
    const existing = id ? s.cmsAdapters.find((a) => a.id === id) : null
    const saved: CmsAdapterItem = {
      id: existing?.id || s.cmsAdapters.reduce((m, a) => Math.max(m, a.id), 0) + 1,
      cms: vendor.cms,
      cmsName: vendor.name,
      versionLabel: dto.versionLabel.trim(),
      minVersion: dto.minVersion?.trim() || '',
      maxVersion: dto.maxVersion?.trim() || '',
      installGuide: dto.installGuide?.trim() || '',
      notes: dto.notes?.trim() || '',
      fileName: existing?.fileName ?? null,
      fileSize: existing?.fileSize ?? 0,
      packageReady: existing?.packageReady ?? false,
      status: existing?.status ?? 'disabled',
      sort: dto.sort ?? existing?.sort ?? 20,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    }
    set({
      cmsAdapters: existing
        ? s.cmsAdapters.map((a) => (a.id === saved.id ? saved : a))
        : [saved, ...s.cmsAdapters],
    })
    return saved
  },

  setCmsAdapterStatus: (id, status) => {
    const s = get()
    const target = s.cmsAdapters.find((a) => a.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '适配器版本不存在',
      })
    }
    if (status === 'active' && !target.packageReady) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `防呆拦截：版本 [${target.versionLabel}] 尚未上传有效的 .zip 适配器压缩包（packageReady=false），禁止上架启用！`,
      })
    }
    const updated: CmsAdapterItem = {
      ...target,
      status,
      updatedAt: nowDisplay(),
    }
    set({
      cmsAdapters: s.cmsAdapters.map((a) => (a.id === id ? updated : a)),
    })
    get().appendOpLog({
      module: 'cms_adapters',
      action: 'cms_adapter.status',
      objectType: 'cms_adapter',
      objectId: id,
      summary: `${status === 'active' ? '上架启用' : '下架停用'} CMS 适配器 [${target.cmsName} · ${target.versionLabel}]`,
      method: 'PUT',
      path: `/api/system/cms-adapters/${id}/status`,
      payload: { status },
    })
    return updated
  },

  uploadCmsAdapterPackage: (id, fileName, fileSize, rawBlob) => {
    const s = get()
    const target = s.cmsAdapters.find((a) => a.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '适配器版本不存在',
      })
    }
    if (!fileName.toLowerCase().endsWith('.zip')) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '仅接受 .zip 格式接口适配包',
      })
    }
    const updated: CmsAdapterItem = {
      ...target,
      fileName,
      fileSize,
      packageReady: true,
      updatedAt: nowDisplay(),
    }
    const nextBlobs = { ...s.cmsPackageBlobs }
    if (rawBlob) nextBlobs[id] = rawBlob

    set({
      cmsAdapters: s.cmsAdapters.map((a) => (a.id === id ? updated : a)),
      cmsPackageBlobs: nextBlobs,
    })
    get().appendOpLog({
      module: 'cms_adapters',
      action: 'cms_adapter.upload',
      objectType: 'cms_adapter',
      objectId: id,
      summary: `上传 CMS 接口包 [${fileName}] 至 [${target.cmsName} · ${target.versionLabel}]`,
      method: 'POST',
      path: `/api/system/cms-adapters/${id}/package`,
      payload: { fileName, fileSize },
    })
    return updated
  },

  downloadCmsAdapterPackage: (id) => {
    const s = get()
    const target = s.cmsAdapters.find((a) => a.id === id)
    if (!target || !target.packageReady || !target.fileName) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '该版本尚未上传可下载的 ZIP 接口包',
      })
    }
    const existingBlob = s.cmsPackageBlobs[id]
    if (existingBlob) {
      return { fileName: target.fileName, blob: existingBlob }
    }
    // 构造合法 PK\x03\x04 最小空 ZIP 头演示下载包
    const minimalZip = new Uint8Array([
      0x50, 0x4b, 0x05, 0x06, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ])
    return {
      fileName: target.fileName,
      blob: new Blob([minimalZip], { type: 'application/zip' }),
    }
  },

  listAdmins: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    return s.admins
      .filter((a) => {
        if (query?.status && a.status !== query.status) return false
        if (
          kw &&
          !`${a.username} ${a.phone || ''} ${a.roles.map((r) => r.name).join(' ')}`
            .toLowerCase()
            .includes(kw)
        ) {
          return false
        }
        return true
      })
      .map(({ passwordHash: _p, customMenuIds: _c, ...pub }) => pub)
  },

  saveAdmin: (dto, id) => {
    const s = get()
    const existing = id ? s.admins.find((a) => a.id === id) : null

    // 红线 1：当前登录管理员自身保护
    if (existing && existing.id === s.currentAdmin.id) {
      if (dto.status === 'disabled') {
        throw new AdminApiError({
          httpStatus: 400,
          code: API_ERROR_CODE.VALIDATION_FAILED,
          message: '自我保护红线：禁止停用当前正在登录操作的管理员自身账号！',
        })
      }
    }

    const pickedRoles = s.roles
      .filter((r) => dto.roleIds.includes(r.id))
      .map((r) => ({ id: r.id, name: r.name, code: r.code }))
    if (pickedRoles.length === 0) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '管理员至少需要绑定 1 个角色',
      })
    }

    const nextIsSuper = pickedRoles.some((r) => r.code === 'admin')
    const nextStatus = dto.status ?? existing?.status ?? 'enabled'

    // 红线 2：最后一名启用态超管保底防锁死
    if (existing && existing.isSuperAdmin && existing.status === 'enabled') {
      if (!nextIsSuper || nextStatus !== 'enabled') {
        const otherActiveSupers = s.admins.filter(
          (a) =>
            a.id !== existing.id && a.isSuperAdmin && a.status === 'enabled'
        ).length
        if (otherActiveSupers < 1) {
          throw new AdminApiError({
            httpStatus: 400,
            code: API_ERROR_CODE.VALIDATION_FAILED,
            message:
              '超管保底红线：系统必须至少保留 1 名启用态超级管理员，禁止降权或停用最后一名超管！',
          })
        }
      }
    }

    const ts = nowDisplay()
    const uname = existing ? existing.username : dto.username.trim()
    if (
      !existing &&
      s.admins.some((a) => a.username.toLowerCase() === uname.toLowerCase())
    ) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `管理员账号「${uname}」已存在`,
      })
    }

    const saved: StoredAdmin = {
      id: existing?.id || s.admins.reduce((m, a) => Math.max(m, a.id), 0) + 1,
      username: uname,
      phone: dto.phone?.trim() || null,
      status: nextStatus,
      loginCount: existing?.loginCount ?? 0,
      lastLoginAt: existing?.lastLoginAt ?? null,
      lastLoginIp: existing?.lastLoginIp ?? null,
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
      isSuperAdmin: nextIsSuper,
      permissionMode: nextIsSuper
        ? 'role'
        : (existing?.permissionMode ?? 'role'),
      customMenuCount: nextIsSuper ? 0 : (existing?.customMenuCount ?? 0),
      roles: pickedRoles,
      passwordHash: dto.password?.trim()
        ? dto.password.trim()
        : (existing?.passwordHash || 'Admin@2026'),
      customMenuIds: nextIsSuper ? [] : (existing?.customMenuIds ?? []),
    }

    const nextAdmins = existing
      ? s.admins.map((a) => (a.id === saved.id ? saved : a))
      : [...s.admins, saved]

    set({ admins: nextAdmins })
    get().appendOpLog({
      module: 'iam',
      action: existing ? 'admin.update' : 'admin.create',
      objectType: 'admin',
      objectId: saved.id,
      summary: `${existing ? '更新' : '新建'}后台管理员 [${saved.username}]`,
      method: existing ? 'PUT' : 'POST',
      path: existing
        ? `/api/system/admins/${saved.id}`
        : '/api/system/admins',
      payload: { ...dto, password: dto.password ? '***REDACTED***' : undefined },
    })

    const { passwordHash: _p, customMenuIds: _c, ...pub } = saved
    return pub
  },

  deleteAdmin: (id) => {
    const s = get()
    const target = s.admins.find((a) => a.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '管理员不存在',
      })
    }
    if (target.id === s.currentAdmin.id) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '自我保护红线：禁止删除当前正在登录的管理员自身账号！',
      })
    }
    if (target.isSuperAdmin && target.status === 'enabled') {
      const otherActiveSupers = s.admins.filter(
        (a) => a.id !== target.id && a.isSuperAdmin && a.status === 'enabled'
      ).length
      if (otherActiveSupers < 1) {
        throw new AdminApiError({
          httpStatus: 400,
          code: API_ERROR_CODE.VALIDATION_FAILED,
          message: '超管保底红线：禁止删除系统最后一名启用态超级管理员！',
        })
      }
    }
    set({ admins: s.admins.filter((a) => a.id !== id) })
    get().appendOpLog({
      module: 'iam',
      action: 'admin.delete',
      objectType: 'admin',
      objectId: id,
      summary: `删除后台管理员 [${target.username}]`,
      method: 'DELETE',
      path: `/api/system/admins/${id}`,
    })
    return { deleted: true }
  },

  getAdminPermissions: (id) => {
    const s = get()
    const adm = s.admins.find((a) => a.id === id)
    if (!adm) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '管理员不存在',
      })
    }
    const roleIdSet = new Set(adm.roles.map((r) => r.id))
    const roleMenuSet = new Set<number>()
    for (const r of s.roles) {
      if (roleIdSet.has(r.id)) {
        r.menuIds.forEach((mid) => roleMenuSet.add(mid))
      }
    }
    const roleMenuIds = adm.isSuperAdmin
      ? [...ALL_MENU_IDS]
      : Array.from(roleMenuSet)
    const effectiveMenuIds = adm.isSuperAdmin
      ? [...ALL_MENU_IDS]
      : adm.permissionMode === 'custom'
        ? [...adm.customMenuIds]
        : roleMenuIds

    return {
      userId: adm.id,
      username: adm.username,
      isSuperAdmin: adm.isSuperAdmin,
      mode: adm.permissionMode,
      roles: cloneDeep(adm.roles),
      roleMenuIds,
      effectiveMenuIds,
      tree: cloneDeep(s.menuTree),
      updatedAt: adm.updatedAt,
    }
  },

  saveAdminCustomPermissions: (id, menuIds) => {
    const s = get()
    const adm = s.admins.find((a) => a.id === id)
    if (!adm) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '管理员不存在',
      })
    }
    if (adm.isSuperAdmin) {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '超级管理员天然拥有 * 全量权限，禁止对其配置个体裁剪覆盖！',
      })
    }
    const cleanIds = Array.from(new Set(menuIds))
    const ts = nowDisplay()
    const nextAdmins = s.admins.map((a) =>
      a.id === id
        ? {
            ...a,
            permissionMode: 'custom' as const,
            customMenuIds: cleanIds,
            customMenuCount: cleanIds.length,
            updatedAt: ts,
          }
        : a
    )
    const updatedCurrent =
      s.currentAdmin.id === id
        ? buildAdminSessionProfile(
            nextAdmins.find((a) => a.id === id)!,
            s.roles
          )
        : s.currentAdmin

    set({ admins: nextAdmins, currentAdmin: updatedCurrent })
    get().appendOpLog({
      module: 'iam',
      action: 'admin.permissions_override',
      objectType: 'admin',
      objectId: id,
      summary: `配置管理员 [${adm.username}] 个体权限覆盖（切换为 custom 模式，共 ${cleanIds.length} 项节点）`,
      method: 'PUT',
      path: `/api/system/admins/${id}/permissions`,
      payload: { menuIds: cleanIds },
    })
    return get().getAdminPermissions(id)
  },

  resetAdminPermissionsToRole: (id) => {
    const s = get()
    const adm = s.admins.find((a) => a.id === id)
    if (!adm) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '管理员不存在',
      })
    }
    const ts = nowDisplay()
    const nextAdmins = s.admins.map((a) =>
      a.id === id
        ? {
            ...a,
            permissionMode: 'role' as const,
            customMenuIds: [],
            customMenuCount: 0,
            updatedAt: ts,
          }
        : a
    )
    const updatedCurrent =
      s.currentAdmin.id === id
        ? buildAdminSessionProfile(
            nextAdmins.find((a) => a.id === id)!,
            s.roles
          )
        : s.currentAdmin

    set({ admins: nextAdmins, currentAdmin: updatedCurrent })
    get().appendOpLog({
      module: 'iam',
      action: 'admin.permissions_reset',
      objectType: 'admin',
      objectId: id,
      summary: `清空管理员 [${adm.username}] 个体覆盖并恢复继承角色权限（role 模式）`,
      method: 'DELETE',
      path: `/api/system/admins/${id}/permissions`,
    })
    return get().getAdminPermissions(id)
  },

  listRoles: () => {
    const s = get()
    return s.roles.map(({ menuIds, ...rest }) => ({
      ...rest,
      menuCount: menuIds.length,
      adminCount: s.admins.filter((a) =>
        a.roles.some((r) => r.id === rest.id)
      ).length,
    }))
  },

  saveRole: (dto, id) => {
    const s = get()
    const existing = id ? s.roles.find((r) => r.id === id) : null
    if (existing?.code === 'admin') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '系统内置超级管理员角色（code=admin）受底层保护，禁止修改！',
      })
    }
    const ts = nowDisplay()
    const saved: StoredRole = {
      id: existing?.id || s.roles.reduce((m, r) => Math.max(m, r.id), 0) + 1,
      name: dto.name.trim(),
      code: existing ? existing.code : dto.code.trim(),
      remark: dto.remark?.trim() || null,
      adminCount: existing?.adminCount ?? 0,
      menuCount: existing?.menuIds.length ?? 0,
      menuIds: existing?.menuIds ?? [100, 101],
      createdAt: existing?.createdAt ?? ts,
      updatedAt: ts,
    }
    set({
      roles: existing
        ? s.roles.map((r) => (r.id === saved.id ? saved : r))
        : [...s.roles, saved],
    })
    const { menuIds: _m, ...pub } = saved
    return pub
  },

  deleteRole: (id) => {
    const s = get()
    const target = s.roles.find((r) => r.id === id)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '角色不存在',
      })
    }
    if (target.code === 'admin') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '系统内置超级管理员角色（code=admin）禁止删除！',
      })
    }
    const bound = s.admins.filter((a) =>
      a.roles.some((r) => r.id === id)
    ).length
    if (bound > 0) {
      throw new AdminApiError({
        httpStatus: 409,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `该角色当前已分配给 ${bound} 名管理员，请先解绑后再删除`,
      })
    }
    set({ roles: s.roles.filter((r) => r.id !== id) })
    return { deleted: true }
  },

  getRoleMenus: (roleId) => {
    const s = get()
    const target = s.roles.find((r) => r.id === roleId)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '角色不存在',
      })
    }
    const { menuIds, ...pub } = target
    return {
      role: pub,
      menuIds: [...menuIds],
      tree: cloneDeep(s.menuTree),
    }
  },

  assignRoleMenus: (roleId, menuIds) => {
    const s = get()
    const target = s.roles.find((r) => r.id === roleId)
    if (!target) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '角色不存在',
      })
    }
    if (target.code === 'admin') {
      throw new AdminApiError({
        httpStatus: 400,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: '超级管理员角色固定拥有 * 全量权限，禁止裁剪权限树！',
      })
    }
    const clean = Array.from(new Set(menuIds))
    const ts = nowDisplay()
    const nextRoles = s.roles.map((r) =>
      r.id === roleId
        ? { ...r, menuIds: clean, menuCount: clean.length, updatedAt: ts }
        : r
    )
    const curAdm = s.admins.find((a) => a.id === s.currentAdmin.id)
    const nextCurrent = curAdm
      ? buildAdminSessionProfile(curAdm, nextRoles)
      : s.currentAdmin

    set({ roles: nextRoles, currentAdmin: nextCurrent })
    get().appendOpLog({
      module: 'iam',
      action: 'role.assign_menus',
      objectType: 'role',
      objectId: roleId,
      summary: `更新角色 [${target.name}] 菜单与按钮权限矩阵（共 ${clean.length} 项节点）`,
      method: 'POST',
      path: '/api/system/roles/assign',
      payload: { roleId, menuIds: clean },
    })
    const updated = nextRoles.find((r) => r.id === roleId)!
    const { menuIds: _m, ...pub } = updated
    return pub
  },

  getReadOnlyMenuTree: () => cloneDeep(get().menuTree),

  listOperationLogs: (query) => {
    const s = get()
    const kw = (query?.keyword || '').trim().toLowerCase()
    const filtered: OperationLogListItem[] = s.operationLogs
      .filter((l) => {
        if (query?.module && l.module !== query.module) return false
        if (
          query?.operatorName &&
          !l.operatorName
            .toLowerCase()
            .includes(query.operatorName.toLowerCase())
        ) {
          return false
        }
        if (
          kw &&
          !`${l.summary} ${l.action} ${l.operatorName} ${l.objectId ?? ''}`
            .toLowerCase()
            .includes(kw)
        ) {
          return false
        }
        return true
      })
      .map(({ trackId: _t, method: _m, path: _p, payload: _pl, ip: _i, ua: _u, ...row }) => row)

    return paginate(filtered, query)
  },

  getOperationLogDetail: (id) => {
    const found = get().operationLogs.find((l) => l.id === id)
    if (!found) {
      throw new AdminApiError({
        httpStatus: 404,
        code: API_ERROR_CODE.VALIDATION_FAILED,
        message: `未找到审计日志详情 #${id}`,
      })
    }
    return cloneDeep(found)
  },
}))

export { getPlatformName }
