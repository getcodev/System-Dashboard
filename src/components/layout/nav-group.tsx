import { Link, useLocation } from '@tanstack/react-router'
import {
  checkAdminPermission,
  useAdminLiveBadges,
  useAdminSession,
} from '@/services/admin'
import { Badge } from '@/components/ui/badge'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  type NavGroup as NavGroupProps,
  type NavItem,
  type NavLink,
} from './types'

export function NavGroup({ title, items }: NavGroupProps) {
  const href = useLocation({
    select: (location) => location.pathname,
  })
  const session = useAdminSession()
  const { pendingAuthCount } = useAdminLiveBadges()

  const visibleItems = items.filter((item): item is NavLink => {
    if ('items' in item && item.items) return false
    return checkAdminPermission(session, item.permissions)
  })

  if (visibleItems.length === 0) return null

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {visibleItems.map((item) => (
          <SidebarMenuLink
            key={`${item.title}-${item.url}`}
            item={item}
            href={href}
            pendingAuthCount={pendingAuthCount}
          />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function SidebarMenuLink({
  item,
  href,
  pendingAuthCount,
}: {
  item: NavLink
  href: string
  pendingAuthCount: number
}) {
  const { setOpenMobile } = useSidebar()
  const isActive = checkIsActive(href, item)
  const badgeText =
    item.url === '/authentications'
      ? pendingAuthCount > 0
        ? String(pendingAuthCount)
        : undefined
      : item.badge

  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={isActive} tooltip={item.title}>
        <Link
          to={item.url as never}
          aria-current={isActive ? 'page' : undefined}
          onClick={() => setOpenMobile(false)}
        >
          {item.icon && <item.icon />}
          <span className='gf-nav-label flex-1 truncate'>{item.title}</span>
          {badgeText && (
            <Badge
              variant='count-danger'
              className='ms-auto group-data-[collapsible=icon]:hidden'
            >
              {badgeText}
            </Badge>
          )}
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function checkIsActive(href: string, item: NavItem) {
  if (!('url' in item) || !item.url) return false
  const cleanHref = href.split('?')[0]
  if (item.url === '/') return cleanHref === '/'
  return cleanHref === item.url || cleanHref.startsWith(`${item.url}/`)
}
