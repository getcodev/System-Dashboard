import { Link } from '@tanstack/react-router'
import { BookOpen, Check, RotateCcw, Settings } from 'lucide-react'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { authAdminService } from '@/services/admin'
import {
  type BoxSurface,
  type ContainerWidth,
  type MenuTone,
  PRIMARY_PRESETS,
  type TableDensity,
  type ThemeMode,
  useUiPrefsStore,
} from '@/stores/ui-prefs-store'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export function ConfigDrawer({ showTrigger = true }: { showTrigger?: boolean }) {
  const open = useUiPrefsStore((s) => s.configDrawerOpen)
  const setOpen = useUiPrefsStore((s) => s.setConfigDrawerOpen)

  const theme = useUiPrefsStore((s) => s.theme)
  const setTheme = useUiPrefsStore((s) => s.setTheme)
  const menu = useUiPrefsStore((s) => s.menu)
  const setMenu = useUiPrefsStore((s) => s.setMenu)
  const primary = useUiPrefsStore((s) => s.primary)
  const setPrimary = useUiPrefsStore((s) => s.setPrimary)
  const density = useUiPrefsStore((s) => s.density)
  const setDensity = useUiPrefsStore((s) => s.setDensity)
  const container = useUiPrefsStore((s) => s.container)
  const setContainer = useUiPrefsStore((s) => s.setContainer)
  const box = useUiPrefsStore((s) => s.box)
  const setBox = useUiPrefsStore((s) => s.setBox)
  const transition = useUiPrefsStore((s) => s.transition)
  const setTransition = useUiPrefsStore((s) => s.setTransition)
  const resetPrefs = useUiPrefsStore((s) => s.resetPrefs)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {showTrigger && (
        <Tooltip>
          <TooltipTrigger asChild>
            <SheetTrigger asChild>
              <button
                type='button'
                aria-label='外观与规范调校'
                className='group/gear inline-grid size-[34px] place-items-center rounded-[8px] text-[var(--foreground-tertiary)] transition-[color,background-color,transform] duration-150 hover:bg-[var(--surface-hover)] hover:text-foreground active:scale-[0.94]'
              >
                <Settings className='size-[17px] stroke-[1.7] transition-transform duration-200 group-hover/gear:rotate-[32deg]' />
              </button>
            </SheetTrigger>
          </TooltipTrigger>
          <TooltipContent>外观设置</TooltipContent>
        </Tooltip>
      )}

      <SheetContent size='md' className='flex flex-col'>
        <SheetHeader>
          <SheetTitle>外观与密度调校</SheetTitle>
          <SheetDescription>
            实时调校主题、深色侧栏、7 品牌主色、三档表格密度与容器宽度。
          </SheetDescription>
        </SheetHeader>

        <div className='flex-1 space-y-6 overflow-y-auto p-5'>
          {/* 1. 主题模式 */}
          <section>
            <div className='mb-2.5 text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              主题模式
            </div>
            <div className='grid grid-cols-3 gap-2.5'>
              {(
                [
                  {
                    value: 'light',
                    label: '浅色',
                    sideBg: '#f5f7fa',
                    mainBg: '#ffffff',
                  },
                  {
                    value: 'dark',
                    label: '暗色',
                    sideBg: '#13151f',
                    mainBg: '#14161d',
                  },
                  {
                    value: 'auto',
                    label: '跟随系统',
                    sideBg: '#f5f7fa',
                    mainBg: '#14161d',
                  },
                ] as Array<{
                  value: ThemeMode
                  label: string
                  sideBg: string
                  mainBg: string
                }>
              ).map((opt) => {
                const active = theme === opt.value
                return (
                  <button
                    key={opt.value}
                    type='button'
                    aria-pressed={active}
                    onClick={() => setTheme(opt.value)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 text-xs transition-colors',
                      active
                        ? 'font-medium text-primary'
                        : 'text-[var(--foreground-secondary)]'
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-[50px] w-full grid-cols-[28%_1fr] overflow-hidden rounded-[8px] border-[1.5px]',
                        active
                          ? 'border-primary shadow-[0_0_0_2px_var(--ring)]'
                          : 'border-[var(--surface-border)]'
                      )}
                    >
                      <i style={{ background: opt.sideBg }} className='block' />
                      <i style={{ background: opt.mainBg }} className='block' />
                    </span>
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* 2. 侧栏风格 */}
          <section>
            <div className='mb-2.5 text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              侧栏风格
            </div>
            <div className='grid grid-cols-2 gap-2.5'>
              {(
                [
                  {
                    value: 'light',
                    label: '跟随主题',
                    sideBg: '#ffffff',
                    mainBg: '#fafbfc',
                  },
                  {
                    value: 'dark',
                    label: '深色侧栏',
                    sideBg: '#12151f',
                    mainBg: '#f2f4f8',
                  },
                ] as Array<{
                  value: MenuTone
                  label: string
                  sideBg: string
                  mainBg: string
                }>
              ).map((opt) => {
                const active = menu === opt.value
                return (
                  <button
                    key={opt.value}
                    type='button'
                    aria-pressed={active}
                    onClick={() => setMenu(opt.value)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 text-xs transition-colors',
                      active
                        ? 'font-medium text-primary'
                        : 'text-[var(--foreground-secondary)]'
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-[50px] w-full grid-cols-[28%_1fr] overflow-hidden rounded-[8px] border-[1.5px]',
                        active
                          ? 'border-primary shadow-[0_0_0_2px_var(--ring)]'
                          : 'border-[var(--surface-border)]'
                      )}
                    >
                      <i style={{ background: opt.sideBg }} className='block' />
                      <i style={{ background: opt.mainBg }} className='block' />
                    </span>
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </section>

          {/* 3. 品牌主色 */}
          <section>
            <div className='mb-2.5 flex items-center justify-between text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              <span>品牌主色（默认 #377DFF）</span>
              <span className='font-mono text-[11px] font-normal'>
                {primary.toUpperCase()}
              </span>
            </div>
            <div className='flex flex-wrap gap-2.5'>
              {PRIMARY_PRESETS.map((color) => {
                const active = primary.toUpperCase() === color
                return (
                  <button
                    key={color}
                    type='button'
                    aria-pressed={active}
                    aria-label={`主色 ${color}`}
                    onClick={() => setPrimary(color)}
                    style={{ backgroundColor: color }}
                    className={cn(
                      'grid size-7 place-items-center rounded-full text-white transition-transform active:scale-95',
                      active &&
                        'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--primary)]'
                    )}
                  >
                    {active && <Check className='size-3.5 stroke-[2.2]' />}
                  </button>
                )
              })}
            </div>
          </section>

          {/* 4. 表格密度 */}
          <section>
            <div className='mb-2.5 text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              表格密度（内边距驱动）
            </div>
            <div className='flex h-8 w-full items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
              {(
                [
                  ['compact', '紧凑'],
                  ['default', '默认'],
                  ['comfortable', '宽松'],
                ] as Array<[TableDensity, string]>
              ).map(([val, label]) => {
                const active = density === val
                return (
                  <button
                    key={val}
                    type='button'
                    aria-pressed={active}
                    onClick={() => setDensity(val)}
                    className={cn(
                      'h-full flex-1 rounded-[6px] text-[13px] transition-colors',
                      active
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* 5. 容器宽度 */}
          <section>
            <div className='mb-2.5 text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              容器宽度（对齐 Art Design Pro）
            </div>
            <div className='flex h-8 w-full items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
              {(
                [
                  ['full', '铺满 100%（默认）'],
                  ['boxed', '定宽 1200px'],
                ] as Array<[ContainerWidth, string]>
              ).map(([val, label]) => {
                const active = container === val
                return (
                  <button
                    key={val}
                    type='button'
                    aria-pressed={active}
                    onClick={() => setContainer(val)}
                    className={cn(
                      'h-full flex-1 rounded-[6px] text-[13px] transition-colors',
                      active
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* 6. 卡片表面 */}
          <section>
            <div className='mb-2.5 text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              卡片表面
            </div>
            <div className='flex h-8 w-full items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
              {(
                [
                  ['border', '1px 线框（默认）'],
                  ['shadow', '线框 + 微阴影'],
                ] as Array<[BoxSurface, string]>
              ).map(([val, label]) => {
                const active = box === val
                return (
                  <button
                    key={val}
                    type='button'
                    aria-pressed={active}
                    onClick={() => setBox(val)}
                    className={cn(
                      'h-full flex-1 rounded-[6px] text-[13px] transition-colors',
                      active
                        ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                        : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          </section>

          {/* 7. 动效与规范画廊入口 */}
          <section className='space-y-3'>
            <div className='mb-2 text-xs font-medium tracking-[0.04em] text-[var(--foreground-tertiary)] uppercase'>
              动效与设计规范
            </div>
            <div className='flex min-h-9 items-center justify-between gap-3 text-[13px] text-[var(--foreground-secondary)]'>
              <span>页面切换过渡动效</span>
              <Switch
                checked={transition}
                onCheckedChange={setTransition}
                aria-label='页面切换过渡动效'
              />
            </div>
            <Button
              type='button'
              variant='outline'
              size='sm'
              asChild
              className='w-full justify-start'
            >
              <Link to='/design-system' onClick={() => setOpen(false)}>
                <BookOpen className='size-3.5 text-primary' />
                打开量化设计令牌与组件画廊 (/design-system)
              </Link>
            </Button>
          </section>
        </div>

        <SheetFooter className='flex-row gap-2'>
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='flex-1'
            onClick={() => {
              resetPrefs()
              appNotify.success('已恢复默认外观与密度规范')
            }}
          >
            <RotateCcw className='size-3.5' />
            恢复默认外观
          </Button>
          <Button
            type='button'
            variant='secondary'
            size='sm'
            onClick={() => {
              authAdminService.resetSimulationData()
              appMessage.success('已重置全量业务仿真数据')
            }}
          >
            重置全量业务仿真数据
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
