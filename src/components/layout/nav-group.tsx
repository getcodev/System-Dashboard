import { Link, useLocation } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { useMockStore } from '@/mocks/mock-db'
import { type NavGroup as NavGroupProps, type NavItem, type NavLink } from './types'

export function NavGroup({ title, items }: NavGroupProps) {
  const href = useLocation({
    select: (location) => location.pathname,
  })
  const pendingApprovals = useMockStore(
    (s) => s.approvals.filter((a) => a.status === 'pending').length
  )

  return (
    <SidebarGroup>
      <SidebarGroupLabel>{title}</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          if (item.items) {
            return item.items.map((sub) => (
              <SidebarMenuLink
                key={`${sub.title}-${sub.url}`}
                item={sub}
                href={href}
                pendingApprovals={pendingApprovals}
              />
            ))
          }
          return (
            <SidebarMenuLink
              key={`${item.title}-${item.url}`}
              item={item}
              href={href}
              pendingApprovals={pendingApprovals}
            />
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

function SidebarMenuLink({
  item,
  href,
  pendingApprovals,
}: {
  item: NavLink
  href: string
  pendingApprovals: number
}) {
  const { setOpenMobile } = useSidebar()
  const isActive = checkIsActive(href, item)
  const badgeText =
    item.url === '/approvals'
      ? pendingApprovals > 0
        ? String(pendingApprovals)
        : undefined
      : item.badge

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        tooltip={item.title}
      >
        <Link
          to={item.url}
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

function checkIsActive(pathname: string, item: NavItem) {
  const clean = pathname.replace(/\/+$/, '') || '/'
  if (item.items) {
    return item.items.some(
      (s) => ((s.url as string | undefined)?.replace(/\/+$/, '') || '/') === clean
    )
  }
  const target = (item.url as string).replace(/\/+$/, '') || '/'
  if (target === '/module/settings' && clean.startsWith('/settings')) {
    return true
  }
  return clean === target
}
