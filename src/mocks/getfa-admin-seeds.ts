import {
  ALL_CLIENT_MENU_KEYS,
  type AdminAuthRecord,
  type AdminPermissionMenuNode,
  buildDefaultPlatformLimits,
  CLIENT_MENU_PRESETS,
  type ProductItem,
  type ProductPlanItem,
  type SystemAdminItem,
  type SystemRoleItem,
} from '@/contracts/admin-dto'

/* ==================== 1. 只读菜单权限树 & 角色 & 管理员种子 ==================== */

export const SEED_MENU_TREE: AdminPermissionMenuNode[] = [
  {
    id: 100,
    parentId: null,
    title: '总览与运营统计',
    type: 1,
    path: '/operations',
    permission: null,
    sort: 10,
    status: 1,
    children: [
      {
        id: 101,
        parentId: 100,
        title: '控制台总览',
        type: 2,
        path: '/',
        permission: 'system:dashboard:view',
        sort: 1,
        status: 1,
        children: [],
      },
      {
        id: 102,
        parentId: 100,
        title: '运营统计中心',
        type: 2,
        path: '/operations',
        permission: 'system:operations:article-stats',
        sort: 2,
        status: 1,
        children: [
          {
            id: 1021,
            parentId: 102,
            title: '发文统计与下钻',
            type: 3,
            path: null,
            permission: 'system:operations:article-stats',
            sort: 1,
            status: 1,
            children: [],
          },
          {
            id: 1022,
            parentId: 102,
            title: '模型消耗与成本报表',
            type: 3,
            path: null,
            permission: 'system:operations:model-stats',
            sort: 2,
            status: 1,
            children: [],
          },
        ],
      },
    ],
  },
  {
    id: 200,
    parentId: null,
    title: '客户与履约治理',
    type: 1,
    path: '/users',
    permission: null,
    sort: 20,
    status: 1,
    children: [
      {
        id: 201,
        parentId: 200,
        title: '终端客户管理',
        type: 2,
        path: '/users',
        permission: 'system:user:list',
        sort: 1,
        status: 1,
        children: [
          { id: 2011, parentId: 201, title: '客户列表查询', type: 3, path: null, permission: 'system:user:list', sort: 1, status: 1, children: [] },
          { id: 2012, parentId: 201, title: '新建与编辑客户', type: 3, path: null, permission: 'system:user:create', sort: 2, status: 1, children: [] },
          { id: 2013, parentId: 201, title: '会员续费与独立权益微调', type: 3, path: null, permission: 'system:membership:update', sort: 3, status: 1, children: [] },
          { id: 2014, parentId: 201, title: '一键免密代登签票', type: 3, path: null, permission: 'system:user:impersonate', sort: 4, status: 1, children: [] },
          { id: 2015, parentId: 201, title: '零流水客户物理删除', type: 3, path: null, permission: 'system:user:delete', sort: 5, status: 1, children: [] },
        ],
      },
      {
        id: 202,
        parentId: 200,
        title: '实名认证审核',
        type: 2,
        path: '/authentications',
        permission: 'system:authentication:list',
        sort: 2,
        status: 1,
        children: [
          { id: 2021, parentId: 202, title: '查看实名记录与受控证照流', type: 3, path: null, permission: 'system:authentication:list', sort: 1, status: 1, children: [] },
          { id: 2022, parentId: 202, title: '实名初审通过/驳回', type: 3, path: null, permission: 'system:authentication:review', sort: 2, status: 1, children: [] },
          { id: 2023, parentId: 202, title: '实名退回客户重提', type: 3, path: null, permission: 'system:authentication:return', sort: 3, status: 1, children: [] },
        ],
      },
      {
        id: 203,
        parentId: 200,
        title: '文章任务监控',
        type: 2,
        path: '/article-tasks',
        permission: 'system:article-tasks:list',
        sort: 3,
        status: 1,
        children: [
          { id: 2031, parentId: 203, title: '查看自媒体/网站批次与账号', type: 3, path: null, permission: 'system:article-tasks:list', sort: 1, status: 1, children: [] },
          { id: 2032, parentId: 203, title: '暂停/终止任务与账号熔断', type: 3, path: null, permission: 'system:article-tasks:control', sort: 2, status: 1, children: [] },
        ],
      },
    ],
  },
  {
    id: 300,
    parentId: null,
    title: '商业化与 AI 底座',
    type: 1,
    path: '/products',
    permission: null,
    sort: 30,
    status: 1,
    children: [
      {
        id: 301,
        parentId: 300,
        title: '产品与套餐体系',
        type: 2,
        path: '/products',
        permission: 'system:product:list',
        sort: 1,
        status: 1,
        children: [
          { id: 3011, parentId: 301, title: '查看产品与套餐', type: 3, path: null, permission: 'system:product:list', sort: 1, status: 1, children: [] },
          { id: 3012, parentId: 301, title: '编排产品与套餐权益', type: 3, path: null, permission: 'system:product:update', sort: 2, status: 1, children: [] },
          { id: 3013, parentId: 301, title: '删除零关联产品/套餐', type: 3, path: null, permission: 'system:product:delete', sort: 3, status: 1, children: [] },
        ],
      },
      {
        id: 302,
        parentId: 300,
        title: '算力明细账本',
        type: 2,
        path: '/credits-ledger',
        permission: 'system:credits:list',
        sort: 2,
        status: 1,
        children: [
          { id: 3021, parentId: 302, title: '查看不可变算力流水', type: 3, path: null, permission: 'system:credits:list', sort: 1, status: 1, children: [] },
          { id: 3022, parentId: 302, title: '管理员充值与手工调账', type: 3, path: null, permission: 'system:credits:adjust', sort: 2, status: 1, children: [] },
        ],
      },
      {
        id: 303,
        parentId: 300,
        title: '技能与插件中心',
        type: 2,
        path: '/plugins',
        permission: 'system:plugins:manage',
        sort: 3,
        status: 1,
        children: [
          { id: 3031, parentId: 303, title: '插件目录与 PromptAgent 编排', type: 3, path: null, permission: 'system:plugins:manage', sort: 1, status: 1, children: [] },
          { id: 3032, parentId: 303, title: '客户插件手工授权与吊销', type: 3, path: null, permission: 'system:plugins:grant', sort: 2, status: 1, children: [] },
          { id: 3033, parentId: 303, title: '热点雷达信源配置与抓榜', type: 3, path: null, permission: 'system:hot-topics:crawl', sort: 3, status: 1, children: [] },
        ],
      },
      {
        id: 304,
        parentId: 300,
        title: '大模型调度池',
        type: 2,
        path: '/ai-models',
        permission: 'system:platform-model:manage',
        sort: 4,
        status: 1,
        children: [
          { id: 3041, parentId: 304, title: '六层模型资源池与计费治理', type: 3, path: null, permission: 'system:platform-model:manage', sort: 1, status: 1, children: [] },
        ],
      },
      {
        id: 305,
        parentId: 300,
        title: '词库与指令模板',
        type: 2,
        path: '/content-templates',
        permission: 'system:article-template:manage',
        sort: 5,
        status: 1,
        children: [
          { id: 3051, parentId: 305, title: '行业词库与标题/正文指令管理', type: 3, path: null, permission: 'system:article-template:manage', sort: 1, status: 1, children: [] },
        ],
      },
    ],
  },
  {
    id: 400,
    parentId: null,
    title: '基础设施与超管安全',
    type: 1,
    path: '/iam',
    permission: null,
    sort: 40,
    status: 1,
    children: [
      {
        id: 401,
        parentId: 400,
        title: '全局对象存储',
        type: 2,
        path: '/global-storage',
        permission: 'system:platform-storage:manage',
        sort: 1,
        status: 1,
        children: [
          { id: 4011, parentId: 401, title: '存储凭据维护与连通探测', type: 3, path: null, permission: 'system:platform-storage:manage', sort: 1, status: 1, children: [] },
        ],
      },
      {
        id: 402,
        parentId: 400,
        title: '站点 API 适配器',
        type: 2,
        path: '/cms-adapters',
        permission: 'system:cms-adapter:list',
        sort: 2,
        status: 1,
        children: [
          { id: 4021, parentId: 402, title: '查看 CMS 厂商与版本包', type: 3, path: null, permission: 'system:cms-adapter:list', sort: 1, status: 1, children: [] },
          { id: 4022, parentId: 402, title: '新增与编辑适配器版本', type: 3, path: null, permission: 'system:cms-adapter:update', sort: 2, status: 1, children: [] },
          { id: 4023, parentId: 402, title: '上传 ZIP 适配包与上下架', type: 3, path: null, permission: 'system:cms-adapter:upload', sort: 3, status: 1, children: [] },
        ],
      },
      {
        id: 403,
        parentId: 400,
        title: '超管权限与审计',
        type: 2,
        path: '/iam',
        permission: 'system:admin:list',
        sort: 3,
        status: 1,
        children: [
          { id: 4031, parentId: 403, title: '管理员查询', type: 3, path: null, permission: 'system:admin:list', sort: 1, status: 1, children: [] },
          { id: 4032, parentId: 403, title: '管理员维护与个体权限覆盖', type: 3, path: null, permission: 'system:admin:update', sort: 2, status: 1, children: [] },
          { id: 4033, parentId: 403, title: '管理员删除', type: 3, path: null, permission: 'system:admin:delete', sort: 3, status: 1, children: [] },
          { id: 4034, parentId: 403, title: '角色与权限矩阵分配', type: 3, path: null, permission: 'system:role:assign', sort: 4, status: 1, children: [] },
          { id: 4035, parentId: 403, title: '只读菜单权限树检视', type: 3, path: null, permission: 'system:menu:list', sort: 5, status: 1, children: [] },
          { id: 4036, parentId: 403, title: '操作日志与报文检视', type: 3, path: null, permission: 'system:operation-log:detail', sort: 6, status: 1, children: [] },
        ],
      },
    ],
  },
]

export function collectAllMenuIds(nodes: AdminPermissionMenuNode[]): number[] {
  const out: number[] = []
  const walk = (list: AdminPermissionMenuNode[]) => {
    for (const n of list) {
      out.push(n.id)
      if (n.children.length > 0) walk(n.children)
    }
  }
  walk(nodes)
  return out
}

export function resolvePermissionsFromMenuIds(
  nodes: AdminPermissionMenuNode[],
  menuIds: Set<number>
): string[] {
  const perms = new Set<string>()
  const walk = (list: AdminPermissionMenuNode[]) => {
    for (const n of list) {
      if (menuIds.has(n.id) && n.permission) {
        perms.add(n.permission)
      }
      if (n.children.length > 0) walk(n.children)
    }
  }
  walk(nodes)
  return Array.from(perms)
}

export const ALL_MENU_IDS = collectAllMenuIds(SEED_MENU_TREE)

export const SEED_ROLES: Array<SystemRoleItem & { menuIds: number[] }> = [
  {
    id: 1,
    name: '超级管理员',
    code: 'admin',
    remark: '系统内置最高权限角色（全量 * 通配符，禁止修改或删除）',
    adminCount: 2,
    menuCount: ALL_MENU_IDS.length,
    menuIds: [...ALL_MENU_IDS],
    createdAt: '2026-03-01 09:00:00',
    updatedAt: '2026-12-20 10:00:00',
  },
  {
    id: 2,
    name: '平台运营主管',
    code: 'ops_lead',
    remark: '负责客户续费、实名复核、内容任务与商业化套餐日常运营',
    adminCount: 1,
    menuCount: 24,
    menuIds: [
      100, 101, 102, 1021, 1022, 200, 201, 2011, 2012, 2013, 2014, 202, 2021,
      2022, 2023, 203, 2031, 2032, 300, 301, 3011, 3012, 302, 3021, 3022, 303,
      3031, 3032, 3033, 305, 3051,
    ],
    createdAt: '2026-04-12 14:20:00',
    updatedAt: '2026-12-28 16:30:00',
  },
  {
    id: 3,
    name: '风控与实名专员',
    code: 'kyc_auditor',
    remark: '专职企业营业执照与律师/医生执业证审核及账本流水核查',
    adminCount: 1,
    menuCount: 10,
    menuIds: [100, 101, 200, 201, 2011, 202, 2021, 2022, 2023, 300, 302, 3021],
    createdAt: '2026-05-08 11:00:00',
    updatedAt: '2026-12-18 09:45:00',
  },
  {
    id: 4,
    name: 'AI 基础设施架构师',
    code: 'ai_infra',
    remark: '负责大模型调度池、全局对象存储与 CMS 适配器包维护（0 关联管理员可测删除）',
    adminCount: 0,
    menuCount: 9,
    menuIds: [100, 101, 102, 1022, 300, 304, 3041, 400, 401, 4011, 402, 4021, 4022, 4023],
    createdAt: '2026-08-19 15:10:00',
    updatedAt: '2026-12-10 11:20:00',
  },
]

export const SEED_ADMINS: Array<
  SystemAdminItem & { passwordHash: string; customMenuIds: number[] }
> = [
  {
    id: 1,
    username: 'admin',
    phone: '13800138000',
    status: 'enabled',
    loginCount: 418,
    lastLoginAt: '2027-01-02 20:15:08',
    lastLoginIp: '115.236.182.42',
    createdAt: '2026-03-01 09:00:00',
    updatedAt: '2027-01-02 20:15:08',
    isSuperAdmin: true,
    permissionMode: 'role',
    customMenuCount: 0,
    roles: [{ id: 1, name: '超级管理员', code: 'admin' }],
    passwordHash: 'Admin@2026',
    customMenuIds: [],
  },
  {
    id: 2,
    username: 'root_backup',
    phone: '13917002288',
    status: 'enabled',
    loginCount: 63,
    lastLoginAt: '2026-12-30 18:40:12',
    lastLoginIp: '101.81.204.19',
    createdAt: '2026-03-15 10:30:00',
    updatedAt: '2026-12-30 18:40:12',
    isSuperAdmin: true,
    permissionMode: 'role',
    customMenuCount: 0,
    roles: [{ id: 1, name: '超级管理员', code: 'admin' }],
    passwordHash: 'Admin@2026',
    customMenuIds: [],
  },
  {
    id: 3,
    username: 'ops_lin',
    phone: '13758129044',
    status: 'enabled',
    loginCount: 192,
    lastLoginAt: '2027-01-02 19:02:31',
    lastLoginIp: '122.224.160.88',
    createdAt: '2026-04-16 09:20:00',
    updatedAt: '2027-01-02 19:02:31',
    isSuperAdmin: false,
    permissionMode: 'custom',
    customMenuCount: 33,
    roles: [{ id: 2, name: '平台运营主管', code: 'ops_lead' }],
    passwordHash: 'Admin@2026',
    customMenuIds: [
      100, 101, 102, 1021, 1022, 200, 201, 2011, 2012, 2013, 2014, 202, 2021,
      2022, 2023, 203, 2031, 2032, 300, 301, 3011, 3012, 302, 3021, 3022, 303,
      3031, 3032, 3033, 304, 3041, 305, 3051,
    ],
  },
  {
    id: 4,
    username: 'audit_chen',
    phone: '15868104431',
    status: 'enabled',
    loginCount: 145,
    lastLoginAt: '2027-01-02 17:48:00',
    lastLoginIp: '183.157.92.14',
    createdAt: '2026-05-10 13:00:00',
    updatedAt: '2027-01-02 17:48:00',
    isSuperAdmin: false,
    permissionMode: 'role',
    customMenuCount: 0,
    roles: [{ id: 3, name: '风控与实名专员', code: 'kyc_auditor' }],
    passwordHash: 'Admin@2026',
    customMenuIds: [],
  },
  {
    id: 5,
    username: 'ops_intern_zhou',
    phone: '18605719920',
    status: 'disabled',
    loginCount: 12,
    lastLoginAt: '2026-11-20 15:11:09',
    lastLoginIp: '115.236.182.42',
    createdAt: '2026-10-08 10:00:00',
    updatedAt: '2026-12-01 18:00:00',
    isSuperAdmin: false,
    permissionMode: 'role',
    customMenuCount: 0,
    roles: [{ id: 3, name: '风控与实名专员', code: 'kyc_auditor' }],
    passwordHash: 'Admin@2026',
    customMenuIds: [],
  },
]

/* ==================== 2. 产品与会员套餐种子 ==================== */

export const SEED_PRODUCTS: ProductItem[] = [
  {
    id: 1,
    code: 'getfa_omni',
    name: '星辰发全渠道增长引擎',
    groupName: '核心 SaaS 产品线',
    description: '覆盖企业官网 CMS 矩阵发布 + 6 大主流自媒体分发 + AI 技能插件工作台',
    sort: 10,
    enabled: true,
    planCount: 3,
    enabledPlanCount: 3,
    clientCount: 7,
    createdAt: '2026-03-01 10:00:00',
    updatedAt: '2026-12-26 14:00:00',
  },
  {
    id: 2,
    code: 'getfa_seo_matrix',
    name: '星辰发官网 SEO 矩阵专享线',
    groupName: '垂直行业专项线',
    description: '面向制造业与 B2B 企业多站点 PbootCMS / EyouCMS 自动化内容矩阵构建',
    sort: 20,
    enabled: true,
    planCount: 1,
    enabledPlanCount: 1,
    clientCount: 1,
    createdAt: '2026-05-15 10:00:00',
    updatedAt: '2026-12-15 11:30:00',
  },
  {
    id: 3,
    code: 'getfa_partner_oem',
    name: '星辰发区域服务商联营线（预备）',
    groupName: '生态合作产品线',
    description: '零关联套餐预备产品线，可直接用于验证 DELETE /api/products/:id 保护契约',
    sort: 30,
    enabled: false,
    planCount: 0,
    enabledPlanCount: 0,
    clientCount: 0,
    createdAt: '2026-11-02 09:30:00',
    updatedAt: '2026-11-02 09:30:00',
  },
]

const defaultLimits = buildDefaultPlatformLimits()

export const SEED_PLANS: ProductPlanItem[] = [
  {
    id: 1,
    productId: 1,
    productCode: 'getfa_omni',
    productName: '星辰发全渠道增长引擎',
    code: 'free_trial',
    name: '新客体验试用版',
    priceInCents: 0,
    durationMonths: 0,
    durationUnit: 'day',
    durationValue: 7,
    includedWebsiteLimit: 1,
    dailyPublishQuota: 5,
    allowWebPublish: true,
    allowDesktopPublish: false,
    allowCustomModel: false,
    allowCustomStorage: false,
    includedCredits: 300,
    storageQuotaMb: 512,
    clientMenuKeys: [...ALL_CLIENT_MENU_KEYS],
    includedPluginCodes: ['seo_title_diagnosis'],
    clientMenuCount: ALL_CLIENT_MENU_KEYS.length,
    clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
    defaultMediaPlatformLimits: { baijiahao: 1, sohu: 1, toutiao: 1, wechat_mp: 1, netease: 1, meipian: 1 },
    hasCustomPlatformLimits: true,
    extraQuotas: null,
    description: '系统默认新注册客户自动兜底体验套餐（isDefaultTrial=true，禁停禁删）',
    sort: 10,
    enabled: true,
    isDefaultTrial: true,
    clientCount: 2,
    createdAt: '2026-03-01 10:05:00',
    updatedAt: '2026-12-20 10:00:00',
  },
  {
    id: 2,
    productId: 1,
    productCode: 'getfa_omni',
    productName: '星辰发全渠道增长引擎',
    code: 'pro_monthly',
    name: '成长专业版 · 月卡',
    priceInCents: 39900,
    durationMonths: 1,
    durationUnit: 'month',
    durationValue: 1,
    includedWebsiteLimit: 5,
    dailyPublishQuota: 40,
    allowWebPublish: true,
    allowDesktopPublish: true,
    allowCustomModel: false,
    allowCustomStorage: false,
    includedCredits: 5000,
    storageQuotaMb: 5120,
    clientMenuKeys: [...ALL_CLIENT_MENU_KEYS],
    includedPluginCodes: ['seo_title_diagnosis', 'b2b_case_rewriter'],
    clientMenuCount: ALL_CLIENT_MENU_KEYS.length,
    clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
    defaultMediaPlatformLimits: { ...defaultLimits },
    hasCustomPlatformLimits: false,
    extraQuotas: null,
    description: '适合中小企业双端协同日常矩阵运营，赠送 5,000 算力点',
    sort: 20,
    enabled: true,
    isDefaultTrial: false,
    clientCount: 2,
    createdAt: '2026-03-01 10:10:00',
    updatedAt: '2026-12-24 15:20:00',
  },
  {
    id: 3,
    productId: 1,
    productCode: 'getfa_omni',
    productName: '星辰发全渠道增长引擎',
    code: 'flagship_yearly',
    name: '企业旗舰版 · 年卡',
    priceInCents: 398000,
    durationMonths: 12,
    durationUnit: 'month',
    durationValue: 12,
    includedWebsiteLimit: 30,
    dailyPublishQuota: null,
    allowWebPublish: true,
    allowDesktopPublish: true,
    allowCustomModel: true,
    allowCustomStorage: true,
    includedCredits: 80000,
    storageQuotaMb: 51200,
    clientMenuKeys: [...ALL_CLIENT_MENU_KEYS],
    includedPluginCodes: ['seo_title_diagnosis', 'b2b_case_rewriter', 'hotspot_radar_pro', 'legal_compliance_guard'],
    clientMenuCount: ALL_CLIENT_MENU_KEYS.length,
    clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
    defaultMediaPlatformLimits: { baijiahao: 15, sohu: 10, toutiao: 15, wechat_mp: 10, netease: 10, meipian: 8 },
    hasCustomPlatformLimits: true,
    extraQuotas: null,
    description: '不限每日发布配额，开放自有大模型 Key 与私有 OSS 存储接入，含 80,000 算力',
    sort: 30,
    enabled: true,
    isDefaultTrial: false,
    clientCount: 3,
    createdAt: '2026-03-01 10:15:00',
    updatedAt: '2026-12-28 18:00:00',
  },
  {
    id: 4,
    productId: 2,
    productCode: 'getfa_seo_matrix',
    productName: '星辰发官网 SEO 矩阵专享线',
    code: 'website_matrix_quarter',
    name: '官网矩阵专享 · 季卡',
    priceInCents: 89900,
    durationMonths: 3,
    durationUnit: 'month',
    durationValue: 3,
    includedWebsiteLimit: 15,
    dailyPublishQuota: 80,
    allowWebPublish: true,
    allowDesktopPublish: false,
    allowCustomModel: false,
    allowCustomStorage: true,
    includedCredits: 18000,
    storageQuotaMb: 10240,
    clientMenuKeys: [...CLIENT_MENU_PRESETS[1]!.menuKeys],
    includedPluginCodes: ['seo_title_diagnosis'],
    clientMenuCount: CLIENT_MENU_PRESETS[1]!.menuKeys.length,
    clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
    defaultMediaPlatformLimits: { baijiahao: 0, sohu: 0, toutiao: 0, wechat_mp: 0, netease: 0, meipian: 0 },
    hasCustomPlatformLimits: true,
    extraQuotas: null,
    description: '纯企业官网 CMS 批量发稿客户专用套餐（裁剪自媒体菜单）',
    sort: 40,
    enabled: true,
    isDefaultTrial: false,
    clientCount: 1,
    createdAt: '2026-05-16 09:00:00',
    updatedAt: '2026-12-10 12:00:00',
  },
  {
    id: 5,
    productId: 2,
    productCode: 'getfa_seo_matrix',
    productName: '星辰发官网 SEO 矩阵专享线',
    code: 'website_starter_unused',
    name: '官网轻量尝鲜月卡（零客户可测删除）',
    priceInCents: 19900,
    durationMonths: 1,
    durationUnit: 'month',
    durationValue: 1,
    includedWebsiteLimit: 2,
    dailyPublishQuota: 15,
    allowWebPublish: true,
    allowDesktopPublish: false,
    allowCustomModel: false,
    allowCustomStorage: false,
    includedCredits: 2000,
    storageQuotaMb: 2048,
    clientMenuKeys: [...CLIENT_MENU_PRESETS[1]!.menuKeys],
    includedPluginCodes: [],
    clientMenuCount: CLIENT_MENU_PRESETS[1]!.menuKeys.length,
    clientMenuTotal: ALL_CLIENT_MENU_KEYS.length,
    defaultMediaPlatformLimits: { ...defaultLimits },
    hasCustomPlatformLimits: false,
    extraQuotas: null,
    description: '0 在用客户套餐样本，可用于验证套餐物理删除与关联拦截',
    sort: 50,
    enabled: false,
    isDefaultTrial: false,
    clientCount: 0,
    createdAt: '2026-11-12 10:00:00',
    updatedAt: '2026-11-12 10:00:00',
  },
]

/* ==================== 3. 真实感企业营业执照 / 执业证 SVG -> Blob 受控流生成器 ==================== */

export function generateKycDocumentBlob(
  record: AdminAuthRecord,
  docId: string
): Blob {
  const isEnterprise = record.authType === 'enterprise'
  const svg = isEnterprise
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="920" height="640" viewBox="0 0 920 640">
      <rect width="920" height="640" fill="#fbf8f1"/>
      <rect x="24" y="24" width="872" height="592" rx="8" fill="none" stroke="#c7a96b" stroke-width="4"/>
      <rect x="34" y="34" width="852" height="572" rx="4" fill="none" stroke="#dfc896" stroke-width="1.5"/>
      <text x="460" y="96" text-anchor="middle" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" font-size="34" font-weight="500" fill="#8c6218" letter-spacing="8">营业执照</text>
      <text x="460" y="128" text-anchor="middle" font-family="Noto Sans SC, sans-serif" font-size="14" fill="#9c7a3c">（副 本） 扫描核验件 · 附件编号 ${docId}</text>
      <text x="80" y="178" font-family="monospace" font-size="14" fill="#334155">统一社会信用代码：${record.creditCode || '-'}</text>
      <line x1="80" y1="196" x2="840" y2="196" stroke="#e2d5bb" stroke-width="1"/>
      <text x="80" y="236" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">名　　称：</text>
      <text x="190" y="236" font-family="Noto Sans SC, sans-serif" font-size="17" font-weight="500" fill="#0f172a">${record.companyName || '-'}</text>
      <text x="80" y="276" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">类　　型：</text>
      <text x="190" y="276" font-family="Noto Sans SC, sans-serif" font-size="15" fill="#1e293b">${record.companyType || '-'}</text>
      <text x="80" y="316" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">法定代表人：</text>
      <text x="190" y="316" font-family="Noto Sans SC, sans-serif" font-size="16" font-weight="500" fill="#0f172a">${record.legalRepresentative || '-'}</text>
      <text x="480" y="276" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">注册资本：</text>
      <text x="580" y="276" font-family="Noto Sans SC, sans-serif" font-size="15" fill="#1e293b">${record.regCapital || '-'} 万 (${record.regCapitalCurrency})</text>
      <text x="480" y="316" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">成立日期：</text>
      <text x="580" y="316" font-family="monospace" font-size="15" fill="#1e293b">${record.establishDate || '-'}</text>
      <text x="80" y="356" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">营业期限：</text>
      <text x="190" y="356" font-family="monospace" font-size="15" fill="#1e293b">${record.businessTermStart || '-'} 至 ${record.businessTermEnd || '长期'}</text>
      <text x="80" y="396" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">住　　所：</text>
      <text x="190" y="396" font-family="Noto Sans SC, sans-serif" font-size="15" fill="#1e293b">${record.regAddress || '-'}</text>
      <text x="80" y="438" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#475569">经营范围：</text>
      <text x="190" y="438" font-family="Noto Sans SC, sans-serif" font-size="14" fill="#334155">${(record.businessScope || '').slice(0, 42)}</text>
      <text x="190" y="464" font-family="Noto Sans SC, sans-serif" font-size="14" fill="#334155">${(record.businessScope || '').slice(42, 86)}</text>
      <text x="560" y="540" font-family="Noto Sans SC, sans-serif" font-size="15" fill="#334155">登记机关：${record.regAuthority || '-'}</text>
      <circle cx="742" cy="518" r="54" fill="none" stroke="#dc2626" stroke-opacity="0.48" stroke-width="3"/>
      <text x="742" y="523" text-anchor="middle" font-family="Noto Sans SC, sans-serif" font-size="13" fill="#dc2626" fill-opacity="0.62">核验专用印章</text>
    </svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="580" viewBox="0 0 860 580">
      <rect width="860" height="580" fill="#f6f8fc"/>
      <rect x="24" y="24" width="812" height="532" rx="10" fill="#ffffff" stroke="#3b82f6" stroke-opacity="0.35" stroke-width="2"/>
      <rect x="24" y="24" width="812" height="78" rx="10" fill="#1e3a8a"/>
      <text x="60" y="72" font-family="Noto Sans SC, sans-serif" font-size="24" font-weight="500" fill="#ffffff">${record.industry === 'lawyer' ? '中华人民共和国律师执业证' : '中华人民共和国医师执业证书'}</text>
      <text x="796" y="70" text-anchor="end" font-family="monospace" font-size="13" fill="#bfdbfe">DOC: ${docId}</text>
      <rect x="64" y="144" width="144" height="184" rx="6" fill="#eff6ff" stroke="#bfdbfe"/>
      <text x="136" y="238" text-anchor="middle" font-family="Noto Sans SC, sans-serif" font-size="14" fill="#3b82f6">持证人免冠照</text>
      <text x="248" y="176" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#64748b">持证人姓名：</text>
      <text x="368" y="176" font-family="Noto Sans SC, sans-serif" font-size="18" font-weight="500" fill="#0f172a">${record.personalName || '-'}</text>
      <text x="248" y="222" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#64748b">执业证编号：</text>
      <text x="368" y="222" font-family="monospace" font-size="17" fill="#0f172a">${record.licenseNumber || '-'}</text>
      <text x="248" y="268" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#64748b">执业机构：</text>
      <text x="368" y="268" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#1e293b">${record.practiceOrganization || '-'}</text>
      <text x="248" y="314" font-family="Noto Sans SC, sans-serif" font-size="16" fill="#64748b">行业资质分类：</text>
      <text x="368" y="314" font-family="Noto Sans SC, sans-serif" font-size="15" fill="#1d4ed8">${record.industry === 'lawyer' ? '执业律师（法律合规特殊行业准入）' : '执业医师（医疗科普特殊行业准入）'}</text>
      <line x1="64" y1="376" x2="796" y2="376" stroke="#e2e8f0"/>
      <text x="64" y="420" font-family="Noto Sans SC, sans-serif" font-size="14" fill="#475569">年度考核备案页状态：2026-2027 年度执业考核有效 · 已通过主管机关备案</text>
      <text x="64" y="454" font-family="monospace" font-size="13" fill="#64748b">提交版本号：v${record.authVersion} · 提交时间：${record.submittedAt || '-'}</text>
    </svg>`
  return new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
}
