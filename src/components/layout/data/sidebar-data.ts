import {
  BarChart3,
  Bot,
  Coins,
  FileCheck2,
  HardDrive,
  LayoutDashboard,
  Package,
  PlugZap,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  Webhook,
} from 'lucide-react'
import { type SidebarData } from '../types'

/**
 * 终审方案 A（含修正 2 & 修正 3）：
 * 4 大分组 · 13 个纯一级扁平 40px 胶囊，零二级折叠树；
 * 多视图模块通过页内丝滑下划线 Tabs 承载，并在 subTabs 中声明供 Ctrl+K 全局命令面板直达。
 */
export const sidebarData: SidebarData = {
  user: {
    name: 'admin',
    email: 'admin@getfa.cn',
    avatar: '',
  },
  teams: [
    {
      name: '星辰发',
      logo: Sparkles,
      plan: '总管理后台',
    },
  ],
  navGroups: [
    {
      title: '总览与运营',
      items: [
        {
          title: '控制台总览',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: '运营统计中心',
          url: '/operations',
          icon: BarChart3,
          permissions: [
            'system:operations:article-stats',
            'system:operations:model-stats',
          ],
          subTabs: [
            {
              tab: 'article-stats',
              title: '发文统计与失败下钻重放',
              keywords: '文章统计 失败重置 正文预览',
              permissions: ['system:operations:article-stats'],
            },
            {
              tab: 'model-stats',
              title: '模型消耗与成本统计',
              keywords: 'Token 成本 大模型报表 scope',
              permissions: ['system:operations:model-stats'],
            },
          ],
        },
      ],
    },
    {
      title: '客户与履约治理',
      items: [
        {
          title: '终端客户管理',
          url: '/users',
          icon: Users,
          permissions: ['system:user:list'],
        },
        {
          title: '实名认证审核',
          url: '/authentications',
          icon: FileCheck2,
          permissions: ['system:authentication:list'],
        },
        {
          title: '文章任务监控',
          url: '/article-tasks',
          icon: Send,
          permissions: ['system:article-tasks:list'],
          subTabs: [
            {
              tab: 'self-media',
              title: '自媒体发布任务',
              keywords: '百家号 头条 公众号 九态队列',
            },
            {
              tab: 'website',
              title: '网站发布批次',
              keywords: 'CMS 官网批次 云端 桌面 unknown',
            },
            {
              tab: 'accounts',
              title: '平台授权账号巡检',
              keywords: '账号熔断 日发文上限 Cookie过期',
            },
          ],
        },
      ],
    },
    {
      title: '商业化与 AI 底座',
      items: [
        {
          title: '产品与套餐体系',
          url: '/products',
          icon: Package,
          permissions: ['system:product:list'],
          subTabs: [
            {
              tab: 'plans',
              title: '会员套餐编排（默认首屏）',
              keywords: '套餐 定价 16页菜单树 free_trial',
            },
            {
              tab: 'products',
              title: '产品线目录',
              keywords: '产品管理 产品线',
            },
          ],
        },
        {
          title: '算力明细账本',
          url: '/credits-ledger',
          icon: Coins,
          permissions: ['system:credits:list'],
        },
        {
          title: '技能与插件中心',
          url: '/plugins',
          icon: PlugZap,
          permissions: [
            'system:plugins:manage',
            'system:plugins:grant',
            'system:hot-topics:crawl',
          ],
          subTabs: [
            {
              tab: 'catalog',
              title: '插件与智能体目录',
              keywords: 'PromptAgent SKU 技能市场',
              permissions: ['system:plugins:manage'],
            },
            {
              tab: 'categories',
              title: '插件分类管理',
              keywords: '分类 排序',
              permissions: ['system:plugins:manage'],
            },
            {
              tab: 'subscriptions',
              title: '客户插件授权台账',
              keywords: '手工授权 吊销 试用',
              permissions: ['system:plugins:grant', 'system:plugins:manage'],
            },
            {
              tab: 'hotspot',
              title: '热点雷达信源与风控',
              keywords: '热搜榜 百度 微博 黑名单 Top5探测',
              permissions: ['system:hot-topics:crawl'],
            },
          ],
        },
        {
          title: '大模型调度池',
          url: '/ai-models',
          icon: Bot,
          permissions: ['system:platform-model:manage'],
          subTabs: [
            {
              tab: 'channels',
              title: '模型通道配置',
              keywords: 'DeepSeek 豆包 Kimi Qwen 权重 单价 体检',
            },
            {
              tab: 'pools',
              title: '业务路由调度池',
              keywords: 'article_generation ai_agent 核心池',
            },
            {
              tab: 'credentials',
              title: '共享上游账号凭据',
              keywords: 'API Key RPM TPM 日配额 解除冷却',
            },
            {
              tab: 'providers',
              title: '模型供应商字典',
              keywords: '厂商 Endpoint OpenAI兼容',
            },
            {
              tab: 'logs',
              title: '模型调用实时日志',
              keywords: '推理耗时 Token 报错审计',
            },
          ],
        },
        {
          title: '词库与指令模板',
          url: '/content-templates',
          icon: SlidersHorizontal,
          permissions: ['system:article-template:manage'],
          subTabs: [
            {
              tab: 'industry',
              title: '行业词库与全局默认词 (B/E/D)',
              keywords: '行业词 修饰词 前后缀',
            },
            {
              tab: 'categories',
              title: '文章指令分类与合规词',
              keywords: '关注重点 合规禁区 热点导向',
            },
            {
              tab: 'title',
              title: '标题指令模板（16变量）',
              keywords: '标题公式 {C} {C1} {地址}',
            },
            {
              tab: 'body',
              title: '正文指令模板（22变量）',
              keywords: '正文提示词 写作风格 结构约束 {地址}',
            },
          ],
        },
      ],
    },
    {
      title: '基础设施与超管安全',
      items: [
        {
          title: '全局对象存储',
          url: '/global-storage',
          icon: HardDrive,
          permissions: ['system:platform-storage:manage'],
        },
        {
          title: '站点 API 适配器',
          url: '/cms-adapters',
          icon: Webhook,
          permissions: [
            'system:cms-adapter:list',
            'system:cms-adapter:update',
            'system:cms-adapter:upload',
          ],
        },
        {
          title: '超管权限与审计',
          url: '/iam',
          icon: ShieldCheck,
          permissions: [
            'system:admin:list',
            'system:admin:update',
            'system:role:assign',
            'system:menu:list',
            'system:operation-log:list',
            'system:operation-log:detail',
          ],
          subTabs: [
            {
              tab: 'admins',
              title: '管理员管理与个体权限覆盖',
              keywords: '超管 保底 个体差异 custom role',
            },
            {
              tab: 'roles',
              title: '角色管理与权限矩阵',
              keywords: 'RBAC 角色授权',
            },
            {
              tab: 'menus',
              title: '只读菜单权限树 [只读]',
              keywords: '菜单树 权限码 system:* 只读',
            },
            {
              tab: 'operation-logs',
              title: '操作审计日志 [只读]',
              keywords: '审计 trackId 报文 payload 只读',
            },
          ],
        },
      ],
    },
  ],
}
