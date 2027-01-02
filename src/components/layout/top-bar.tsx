import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Bell, ChevronRight, RefreshCw } from 'lucide-react'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { useMockStore } from '@/mocks/mock-db'
import { ConfigDrawer } from '@/components/config-drawer'
import { SystemBanner } from '@/components/layout/system-banner'
import { triggerNavigationProgress } from '@/components/navigation-progress'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { useSystemBannerStore } from '@/stores/system-banner-store'
import { Badge } from '@/components/ui/badge'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { SidebarTrigger } from '@/components/ui/sidebar'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function TopBar({
  section = '总管理后台',
  title,
  onRefresh,
}: {
  section?: string
  title: string
  onRefresh?: () => void
}) {
  const [spinning, setSpinning] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const showBanner = useSystemBannerStore((s) => s.showBanner)

  const pendingApprovals = useMockStore(
    (s) => s.approvals.filter((a) => a.status === 'pending').length
  )
  const channels = useMockStore((s) => s.channels)
  const primaryChannel = channels[0]
  const primaryBudgetPct = primaryChannel
    ? Math.round((primaryChannel.used / Math.max(1, primaryChannel.quota)) * 100)
    : 82

  useEffect(() => {
    document.title = `${title} · 星辰发总管理后台 v2`
  }, [title])

  const handleRefresh = () => {
    setSpinning(true)
    triggerNavigationProgress()
    onRefresh?.()
    appMessage.success('已刷新当前页面数据')
    window.setTimeout(() => setSpinning(false), 520)
  }

  const alertCount =
    (pendingApprovals > 0 ? 1 : 0) + (primaryBudgetPct >= 80 ? 1 : 0) + 1

  return (
    <>
      <header className='sticky top-0 z-[20] flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--surface-border)] bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] px-5 backdrop-blur-md max-md:px-4'>
      {/* 左侧：折叠侧栏 + 刷新视图 + 分隔线 + 全站唯一当前页标题锚点面包屑 */}
      <div className='flex min-w-0 items-center gap-1'>
        <Tooltip>
          <TooltipTrigger asChild>
            <SidebarTrigger className='-ms-1' />
          </TooltipTrigger>
          <TooltipContent>折叠侧栏 (Ctrl+B)</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type='button'
              onClick={handleRefresh}
              aria-label='刷新当前视图'
              className='inline-grid size-8 place-items-center rounded-[8px] text-[var(--foreground-tertiary)] transition-[color,background-color,transform] duration-150 hover:bg-[var(--surface-hover)] hover:text-foreground active:scale-[0.94]'
            >
              <RefreshCw
                className={cn(
                  'size-4 stroke-[1.7]',
                  spinning && 'animate-spin'
                )}
              />
            </button>
          </TooltipTrigger>
          <TooltipContent>刷新视图</TooltipContent>
        </Tooltip>

        <span
          aria-hidden='true'
          className='mx-2 hidden h-4 w-px shrink-0 bg-[var(--surface-border)] sm:inline-block'
        />

        <nav
          aria-label='面包屑'
          className='flex min-w-0 items-center gap-2 overflow-hidden text-[14px] leading-[22px] whitespace-nowrap text-[var(--foreground-muted)]'
        >
          <span className='hidden sm:inline'>{section}</span>
          <span
            aria-hidden='true'
            className='hidden text-[13px] text-[var(--g-300)] select-none sm:inline'
          >
            /
          </span>
          <b className='truncate font-medium text-foreground'>{title}</b>
        </nav>
      </div>

      {/* 右侧：全局命令搜索 + 待办提醒铃铛 + 无闪主题切换 + 外观抽屉 + 当前登录账号 */}
      <div className='flex shrink-0 items-center gap-1.5'>
        <Search placeholder='搜索菜单与命令...' />

        <Popover open={bellOpen} onOpenChange={setBellOpen}>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <button
                  type='button'
                  aria-label={`待办提醒（${alertCount} 条）`}
                  className='relative inline-grid size-[34px] place-items-center rounded-[8px] text-[var(--foreground-tertiary)] transition-[color,background-color,transform] duration-150 hover:bg-[var(--surface-hover)] hover:text-foreground active:scale-[0.94] data-[state=open]:bg-[var(--surface-hover)] data-[state=open]:text-foreground'
                >
                  <Bell className='size-[17px] stroke-[1.7]' />
                  {(pendingApprovals > 0 || primaryBudgetPct >= 80) && (
                    <span
                      aria-hidden='true'
                      className='absolute top-1.5 end-1.5 size-1.5 rounded-full bg-[var(--danger)]'
                    />
                  )}
                </button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>待办提醒</TooltipContent>
          </Tooltip>

          <PopoverContent align='end' className='w-80 p-3'>
            <div className='mb-2 flex items-center justify-between'>
              <span className='text-[13px] font-medium text-[var(--foreground-strong)]'>
                平台待处理提醒
              </span>
              <Badge variant='primary' className='h-[18px] px-1.5 text-[11px]'>
                {alertCount} 条
              </Badge>
            </div>

            <div className='divide-y divide-[var(--row-border)] text-[13px]'>
              <Link
                to='/approvals'
                onClick={() => setBellOpen(false)}
                className='flex items-center justify-between gap-2 rounded-[6px] px-2 py-2 transition-colors hover:bg-[var(--surface-hover)]'
              >
                <div className='min-w-0'>
                  <div className='font-medium text-foreground'>
                    实名认证 {pendingApprovals} 条待人工复核
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    最早等待 26 小时 · 含 1 单信用代码冲突预警
                  </div>
                </div>
                <ChevronRight className='size-4 shrink-0 text-[var(--foreground-muted)]' />
              </Link>

              <Link
                to='/ai-models'
                onClick={() => setBellOpen(false)}
                className='flex items-center justify-between gap-2 rounded-[6px] px-2 py-2 transition-colors hover:bg-[var(--surface-hover)]'
              >
                <div className='min-w-0'>
                  <div className='font-medium text-foreground'>
                    通道「DeepSeek-V3 主力池」预算 {primaryBudgetPct}%
                  </div>
                  <div className='text-xs text-[var(--foreground-tertiary)]'>
                    接近 85% 告警线，备路冷却池已就绪
                  </div>
                </div>
                <ChevronRight className='size-4 shrink-0 text-[var(--foreground-muted)]' />
              </Link>
            </div>

            <div className='mt-2 grid grid-cols-2 gap-1.5'>
              <button
                type='button'
                onClick={() => {
                  setBellOpen(false)
                  appNotify.info(
                    `${alertCount} 条待处理平台提醒`,
                    `实名认证 ${pendingApprovals} 条待审 · 通道「DeepSeek-主」日预算已用 ${primaryBudgetPct}%`
                  )
                }}
                className='rounded-[6px] bg-[var(--surface-muted)] px-2 py-1.5 text-center text-xs text-primary transition-colors hover:bg-[var(--primary-subtle)]'
              >
                右上角通知卡预览
              </button>
              <button
                type='button'
                onClick={() => {
                  setBellOpen(false)
                  showBanner({
                    kind: 'warning',
                    text: `全局大模型共享池单日消耗已达 ${primaryBudgetPct}%（¥1,984 / ¥2,400），达到 100% 将自动切流至冷却备路。`,
                    actionText: '前往通道治理',
                    actionUrl: '/ai-models',
                  })
                }}
                className='rounded-[6px] bg-[var(--warning-bg)] px-2 py-1.5 text-center text-xs text-[var(--warning-fg)] transition-colors hover:opacity-90'
              >
                挂载页顶预警横幅
              </button>
            </div>
          </PopoverContent>
        </Popover>

        <ThemeSwitch />
        <ConfigDrawer />

        <span
          aria-hidden='true'
          className='mx-1.5 hidden h-4 w-px shrink-0 bg-[var(--surface-border)] sm:inline-block'
        />

        <ProfileDropdown />
      </div>
      </header>
      <SystemBanner />
    </>
  )
}
