import { toast } from 'sonner'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useMockStore } from '@/mocks/mock-db'

export function TopBar({
  section,
  title,
  fixed = true,
}: {
  section?: string
  title: string
  fixed?: boolean
}) {
  const resetAllMockData = useMockStore((s) => s.resetAllMockData)

  return (
    <Header fixed={fixed} className='h-13 border-b border-border/70'>
      <div className='hidden items-center gap-1.5 text-xs sm:flex'>
        <span className='text-muted-foreground'>{section || '总管理后台'}</span>
        <span className='text-muted-foreground/50'>/</span>
        <span className='font-medium text-foreground'>{title}</span>
      </div>

      <div className='ms-auto flex items-center gap-2'>
        <Search placeholder='搜索菜单与命令...' />
        <ThemeSwitch />
        <ConfigDrawer
          onResetMock={() => {
            resetAllMockData()
            toast.success('仿真演示数据已恢复初始状态')
          }}
        />
        <ProfileDropdown />
      </div>
    </Header>
  )
}
