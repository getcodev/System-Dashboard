import {
  Activity,
  BarChart3,
  Blocks,
  BookType,
  Bot,
  Coins,
  Cpu,
  Database,
  FileCheck2,
  FileCode2,
  Globe,
  KeyRound,
  LayoutDashboard,
  ListChecks,
  LogIn,
  Package,
  Palette,
  ScrollText,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
} from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  user: {
    name: '林管理员',
    email: '平台超级管理员 · admin@getfa.cn',
    avatar: '',
  },
  teams: [
    {
      name: '星辰发',
      logo: Sparkles,
      plan: 'GETFA · 总管理后台',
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
      ],
    },
    {
      title: '业务与运营',
      items: [
        {
          title: '平台经营管理',
          icon: Package,
          items: [
            {
              title: '产品与套餐体系',
              url: '/module/products',
              icon: Package,
            },
            {
              title: '实名认证审核',
              url: '/module/authentication',
              badge: '6',
              icon: FileCheck2,
            },
            {
              title: '技能与插件中心',
              url: '/module/plugins',
              icon: Blocks,
            },
          ],
        },
        {
          title: '内容发布调度',
          icon: ListChecks,
          items: [
            {
              title: '自媒体发布任务',
              url: '/module/self-media-tasks',
              icon: Send,
            },
            {
              title: '网站发布批次',
              url: '/module/website-tasks',
              icon: Globe,
            },
            {
              title: '绑定账号巡检',
              url: '/module/accounts',
              icon: KeyRound,
            },
          ],
        },
        {
          title: '运营遥测中心',
          icon: Activity,
          items: [
            {
              title: '发文成功率归因',
              url: '/module/article-stats',
              icon: BarChart3,
            },
            {
              title: '模型成本与算力',
              url: '/module/model-stats',
              icon: Cpu,
            },
            {
              title: '算力流水账本',
              url: '/module/credit-ledger',
              icon: Coins,
            },
          ],
        },
      ],
    },
    {
      title: '系统与安全',
      items: [
        {
          title: '系统设置编排',
          icon: Settings,
          items: [
            {
              title: '行业与指令模板',
              url: '/settings',
              icon: BookType,
            },
            {
              title: '全局对象存储',
              url: '/settings/storage',
              icon: Database,
            },
            {
              title: '界面与布局调校',
              url: '/settings/appearance',
              icon: Palette,
            },
          ],
        },
        {
          title: '超管权限治理',
          icon: ShieldCheck,
          items: [
            {
              title: '管理员与角色矩阵',
              url: '/module/rbac',
              icon: UserCog,
            },
            {
              title: '站点 API 适配器',
              url: '/module/cms-api',
              icon: FileCode2,
            },
            {
              title: '操作审计日志',
              url: '/module/operation-logs',
              icon: ScrollText,
            },
          ],
        },
        {
          title: '登录门户预览',
          url: '/sign-in',
          icon: LogIn,
        },
      ],
    },
  ],
}
