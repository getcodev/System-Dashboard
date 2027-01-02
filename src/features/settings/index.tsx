import { Outlet } from '@tanstack/react-router'
import { BookType, Database, Palette } from 'lucide-react'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Card } from '@/components/ui/card'
import { SidebarNav } from './components/sidebar-nav'

const sidebarNavItems = [
  {
    title: '行业与指令模板',
    href: '/settings',
    icon: <BookType size={15} />,
  },
  {
    title: '全局对象存储',
    href: '/settings/storage',
    icon: <Database size={15} />,
  },
  {
    title: '界面与布局调校',
    href: '/settings/appearance',
    icon: <Palette size={15} />,
  },
]

export function Settings() {
  return (
    <>
      <TopBar section='系统与安全' title='系统设置编排' />

      <Main>
        <Card className='flex flex-1 flex-col gap-6 p-5 lg:flex-row lg:gap-8'>
          <aside className='lg:w-48 lg:shrink-0'>
            <SidebarNav items={sidebarNavItems} />
          </aside>
          <div className='flex min-w-0 flex-1'>
            <Outlet />
          </div>
        </Card>
      </Main>
    </>
  )
}
