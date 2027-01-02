import {
  Activity,
  BarChart3,
  BookOpen,
  Bot,
  Coins,
  Cpu,
  Database,
  FileCheck2,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Flame,
  FolderTree,
  Globe,
  HardDrive,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  MenuSquare,
  Package,
  PlugZap,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tags,
  UserCheck,
  Users,
  Webhook,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: '林管理员',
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
      title: '核心工作台',
      items: [
        {
          title: '经营总览',
          url: '/',
          icon: LayoutDashboard,
        },
        {
          title: '终端客户管理',
          url: '/users',
          icon: Users,
        },
        {
          title: '大模型通道池',
          url: '/ai-models',
          icon: Bot,
        },
        {
          title: '实名认证审核',
          url: '/approvals',
          badge: '6',
          icon: FileCheck2,
        },
      ],
    },
    {
      title: '业务与运营治理',
      items: [
        {
          title: '业务与商业化',
          icon: Package,
          items: [
            {
              title: '产品管理',
              url: '/business/products',
              icon: Layers,
            },
            {
              title: '套餐体系编排',
              url: '/business/plans',
              icon: Database,
            },
            {
              title: '技能与插件中心',
              url: '/business/plugins',
              icon: PlugZap,
            },
            {
              title: '热点雷达 · 运行配置',
              url: '/business/plugins/hotspot-radar',
              icon: Flame,
            },
          ],
        },
        {
          title: '文章任务监控',
          icon: Send,
          items: [
            {
              title: '自媒体发布任务',
              url: '/article-tasks/self-media',
              icon: Send,
            },
            {
              title: '网站发布批次',
              url: '/article-tasks/website',
              icon: Globe,
            },
            {
              title: '平台账号巡检',
              url: '/article-tasks/accounts',
              icon: UserCheck,
            },
          ],
        },
        {
          title: '运营统计中心',
          icon: BarChart3,
          items: [
            {
              title: '发文统计',
              url: '/operations/article-stats',
              icon: FileSpreadsheet,
            },
            {
              title: '模型统计',
              url: '/operations/model-stats',
              icon: Cpu,
            },
          ],
        },
      ],
    },
    {
      title: '系统与超管安全',
      items: [
        {
          title: '系统内容与资源',
          icon: SlidersHorizontal,
          items: [
            {
              title: '行业词库模板',
              url: '/system-config/industry-templates',
              icon: Tags,
            },
            {
              title: '文章指令分类',
              url: '/system-config/instruction-categories',
              icon: FolderTree,
            },
            {
              title: '标题指令模板',
              url: '/system-config/title-instructions',
              icon: FileText,
            },
            {
              title: '正文指令模板',
              url: '/system-config/body-instructions',
              icon: FileCode2,
            },
            {
              title: '全局对象存储',
              url: '/system-config/global-storage',
              icon: HardDrive,
            },
            {
              title: '算力明细账本',
              url: '/system-config/compute-ledger',
              icon: Coins,
            },
          ],
        },
        {
          title: '权限与超管治理',
          icon: ShieldCheck,
          items: [
            {
              title: '管理员管理',
              url: '/iam/admins',
              icon: ShieldAlert,
            },
            {
              title: '角色管理',
              url: '/iam/roles',
              icon: Lock,
            },
            {
              title: '菜单与权限树',
              url: '/iam/menus',
              icon: MenuSquare,
            },
            {
              title: '站点 API · CMS 适配器',
              url: '/iam/cms-adapters',
              icon: Webhook,
            },
            {
              title: '操作日志审计',
              url: '/iam/operation-logs',
              icon: Activity,
            },
          ],
        },
      ],
    },
    {
      title: '认证与设计规范',
      items: [
        {
          title: '独立双因素登录页',
          url: '/sign-in',
          icon: KeyRound,
        },
        {
          title: '量化令牌与组件',
          url: '/design-system',
          icon: BookOpen,
        },
      ],
    },
  ],
}
