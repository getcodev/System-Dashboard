import { Link } from '@tanstack/react-router'
import { Sparkles } from 'lucide-react'
import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'

function GetfaBrandHeader() {
  const { setOpenMobile } = useSidebar()
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size='lg'
          asChild
          tooltip='星辰发 · 总管理后台'
          className='group/brand hover:bg-[var(--menu-hover)] [&>svg]:size-auto'
        >
          <Link to='/' onClick={() => setOpenMobile(false)}>
            <span className='grid size-7 shrink-0 place-items-center rounded-[8px] bg-primary text-primary-foreground transition-[transform,box-shadow] duration-150 group-hover/brand:scale-[1.04] group-hover/brand:shadow-[0_3px_10px_-2px_color-mix(in_srgb,var(--primary)_48%,transparent)]'>
              <Sparkles className='size-3.5 stroke-[1.8]' />
            </span>
            <span className='flex min-w-0 flex-1 flex-col leading-[1.2] group-data-[collapsible=icon]:hidden'>
              <span className='truncate text-[14px] font-medium tracking-[-0.01em] text-foreground [[data-menu=dark]_&]:text-white'>
                星辰发
              </span>
              <span className='mt-0.5 truncate font-mono text-[11px] tracking-[0.02em] text-[var(--menu-group)]'>
                总管理后台
              </span>
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function ClusterHealthFooter() {
  const { setOpenMobile } = useSidebar()
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          tooltip='生产主集群 · API 42ms'
          className='h-12 px-3'
        >
          <Link to='/ai-models' onClick={() => setOpenMobile(false)}>
            <span className='grid size-7 shrink-0 place-items-center rounded-[6px] bg-[var(--success-bg)]'>
              <span className='size-1.5 rounded-full bg-[var(--success)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--success)_18%,transparent)]' />
            </span>
            <span className='flex min-w-0 flex-1 flex-col leading-[1.25] group-data-[collapsible=icon]:hidden'>
              <span className='truncate text-[13px] font-medium text-foreground [[data-menu=dark]_&]:text-white'>
                生产主集群 · v2.4
              </span>
              <span className='truncate font-mono text-xs text-[var(--menu-group)]'>
                API 42ms · 双域隔离
              </span>
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        <GetfaBrandHeader />
      </SidebarHeader>
      <SidebarContent>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <ClusterHealthFooter />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
