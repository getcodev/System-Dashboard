import { type LinkProps } from '@tanstack/react-router'

type User = {
  name: string
  email: string
  avatar: string
}

type Team = {
  name: string
  logo: React.ElementType
  plan: string
}

type NavSubTab = {
  tab: string
  title: string
  keywords?: string
  permissions?: string[]
}

type BaseNavItem = {
  title: string
  badge?: string
  icon?: React.ElementType
  permissions?: string[]
}

type NavLink = BaseNavItem & {
  url: LinkProps['to'] | (string & {})
  subTabs?: NavSubTab[]
  items?: never
}

type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: LinkProps['to'] | (string & {}) })[]
  url?: never
}

type NavItem = NavCollapsible | NavLink

type NavGroup = {
  title: string
  items: NavItem[]
}

type SidebarData = {
  user: User
  teams: Team[]
  navGroups: NavGroup[]
}

export type {
  SidebarData,
  NavGroup,
  NavItem,
  NavCollapsible,
  NavLink,
  NavSubTab,
}
