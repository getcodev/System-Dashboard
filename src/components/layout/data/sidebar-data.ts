import {
  BookOpen,
  Bot,
  Coins,
  FileCheck2,
  Globe,
  KeyRound,
  LayoutDashboard,
  Package,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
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
      ],
    },
    {
      title: '业务与运营',
      items: [
        {
          title: '实名认证审核',
          url: '/approvals',
          badge: '6',
          icon: FileCheck2,
        },
        {
          title: '产品与套餐体系',
          url: '/module/products',
          icon: Package,
        },
        {
          title: '自媒体发布任务',
          url: '/module/tasks',
          icon: Send,
        },
        {
          title: '网站发布批次',
          url: '/module/sites',
          icon: Globe,
        },
        {
          title: '算力流水账本',
          url: '/module/ledger',
          icon: Coins,
        },
      ],
    },
    {
      title: '系统与安全',
      items: [
        {
          title: '系统设置编排',
          url: '/module/settings',
          icon: SlidersHorizontal,
        },
        {
          title: '管理员与角色矩阵',
          url: '/module/rbac',
          icon: ShieldCheck,
        },
      ],
    },
    {
      title: '设计系统',
      items: [
        {
          title: '会员与后台登录页',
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
