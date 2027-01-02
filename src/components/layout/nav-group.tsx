import * as React from 'react'
import { Link, useLocation } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useMockStore } from '@/mocks/mock-db'
import { Badge } from '@/components/ui/badge'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import {
  type NavCollapsible,
  type NavGroup as NavGroupProps,
  type NavItem,
  type NavLink,
} from './types'

export function NavGroup({ title, items }: NavGroupProps) {
  const { state, isMobile } = useSidebar()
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
          const key = `${item.title}-${item.url ?? 'folder'}`
          if (!item.items) {
            return (
              <SidebarMenuLink
                key={key}
                item={item}
                href={href}
                pendingApprovals={pendingApprovals}
              />
            )
          }

          if (state === 'collapsed' && !isMobile) {
            return (
              <SidebarMenuCollapsedDropdown
                key={key}
                item={item}
                href={href}
              />
            )
          }

          return (
            <SidebarMenuCollapsible
              key={key}
              item={item}
              href={href}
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

function SidebarMenuCollapsible({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const { setOpenMobile } = useSidebar()
  const isChildActive = checkIsActive(href, item)
  const [open, setOpen] = React.useState(isChildActive)

  React.useEffect(() => {
    if (isChildActive) {
      setOpen(true)
    }
  }, [isChildActive])

  return (
    <Collapsible
      asChild
      open={open}
      onOpenChange={setOpen}
      className='group/collapsible'
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            tooltip={item.title}
            isActive={isChildActive && !open}
          >
            {item.icon && <item.icon />}
            <span className='gf-nav-label flex-1 truncate'>{item.title}</span>
            {item.badge && (
              <Badge variant='count-danger' className='me-1'>
                {item.badge}
              </Badge>
            )}
            <ChevronRight className='ms-auto size-3.5 shrink-0 text-[var(--foreground-muted)] transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90' />
          </SidebarMenuButton>
        </CollapsibleTrigger>

        <CollapsibleContent className='overflow-hidden data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0'>
          <SidebarMenuSub className='mt-0.5 mb-1'>
            {item.items.map((subItem) => {
              const subActive = checkUrlMatch(href, subItem.url)
              return (
                <SidebarMenuSubItem key={`${subItem.title}-${subItem.url}`}>
                  <SidebarMenuSubButton asChild isActive={subActive}>
                    <Link
                      to={subItem.url as never}
                      aria-current={subActive ? 'page' : undefined}
                      onClick={() => setOpenMobile(false)}
                      className={cn(
                        'flex h-8 items-center gap-2 rounded-[8px] px-2.5 text-[13px] transition-colors',
                        subActive
                          ? 'bg-[var(--menu-active-bg)] font-medium text-primary'
                          : 'font-normal text-[var(--menu-fg)] hover:bg-[var(--menu-hover)] hover:text-foreground'
                      )}
                    >
                      {subItem.icon && (
                        <subItem.icon
                          className={cn(
                            'size-3.5 shrink-0',
                            subActive
                              ? 'text-primary'
                              : 'text-[var(--menu-icon)]'
                          )}
                        />
                      )}
                      <span className='truncate'>{subItem.title}</span>
                    </Link>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              )
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function SidebarMenuCollapsedDropdown({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const isChildActive = checkIsActive(href, item)

  return (
    <SidebarMenuItem>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton tooltip={item.title} isActive={isChildActive}>
            {item.icon && <item.icon />}
            <span className='gf-nav-label flex-1 truncate'>{item.title}</span>
            <ChevronRight className='ms-auto size-3.5' />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={6} className='min-w-[196px]'>
          <DropdownMenuLabel className='text-xs font-medium text-[var(--foreground-tertiary)]'>
            {item.title}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {item.items.map((sub) => {
            const subActive = checkUrlMatch(href, sub.url)
            return (
              <DropdownMenuItem key={`${sub.title}-${sub.url}`} asChild>
                <Link
                  to={sub.url as never}
                  aria-current={subActive ? 'page' : undefined}
                  className={cn(
                    'flex cursor-pointer items-center gap-2',
                    subActive && 'bg-[var(--primary-subtle)] font-medium text-primary'
                  )}
                >
                  {sub.icon && (
                    <sub.icon
                      className={cn(
                        'size-3.5',
                        subActive ? 'text-primary' : 'text-[var(--foreground-tertiary)]'
                      )}
                    />
                  )}
                  <span className='flex-1 truncate'>{sub.title}</span>
                </Link>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function normalizePath(p?: string): string {
  if (!p) return '/'
  const clean = p.split('?')[0]?.replace(/\/+$/, '')
  return clean || '/'
}

function checkUrlMatch(pathname: string, targetUrl?: string): boolean {
  return normalizePath(pathname) === normalizePath(targetUrl)
}

function checkIsActive(pathname: string, item: NavItem): boolean {
  if (item.items) {
    return item.items.some((s) => checkUrlMatch(pathname, s.url))
  }
  return checkUrlMatch(pathname, item.url)
}
