import { Outlet } from '@tanstack/react-router'
import { BookType, Database, Palette } from 'lucide-react'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Separator } from '@/components/ui/separator'
import { SidebarNav } from './components/sidebar-nav'

const sidebarNavItems = [
  {
    title: '行业与指令模板',
    href: '/settings',
    icon: <BookType size={16} />,
  },
  {
    title: '全局对象存储',
    href: '/settings/storage',
    icon: <Database size={16} />,
  },
  {
    title: '界面与布局调校',
    href: '/settings/appearance',
    icon: <Palette size={16} />,
  },
]

export function Settings() {
  return (
    <>
      <TopBar section='系统与安全' title='系统设置编排' />

      <Main fixed>
        <div className='space-y-0.5'>
          <h1 className='text-lg font-semibold tracking-tight'>
            平台系统设置与全局编排
          </h1>
          <p className='text-xs text-muted-foreground'>
            集中管理行业提示词变量模板、全局云存储网关与管理后台界面视觉规范。
          </p>
        </div>
        <Separator className='my-4' />
        <div className='flex flex-1 flex-col space-y-4 overflow-hidden lg:flex-row lg:space-y-0 lg:space-x-10'>
          <aside className='top-0 lg:sticky lg:w-52 lg:shrink-0'>
            <SidebarNav items={sidebarNavItems} />
          </aside>
          <div className='flex w-full flex-1 overflow-y-auto p-0.5'>
            <Outlet />
          </div>
        </div>
      </Main>
    </>
  )
}
