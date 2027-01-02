import { Check, RotateCcw } from 'lucide-react'
import { appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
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
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'

export function SettingsAppearance() {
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
    <div className='flex w-full max-w-3xl flex-col gap-6 pb-4'>
      <div className='space-y-2'>
        <Label className='text-xs text-[var(--foreground-tertiary)]'>
          主题模式
        </Label>
        <div className='grid grid-cols-3 gap-2.5'>
          {(
            [
              { value: 'light', label: '浅色画布', desc: '#f2f4f8 冷灰底独立白卡' },
              { value: 'dark', label: '暗色主题', desc: '#090b10 深邃低眩光暗底' },
              { value: 'auto', label: '跟随系统', desc: '自动同步操作系统偏好' },
            ] as Array<{ value: ThemeMode; label: string; desc: string }>
          ).map((item) => (
            <button
              key={item.value}
              type='button'
              onClick={() => setTheme(item.value)}
              className={cn(
                'flex flex-col items-start rounded-[8px] border p-3 text-start transition-colors',
                theme === item.value
                  ? 'border-primary bg-[var(--primary-row)]'
                  : 'border-[var(--surface-border)] hover:bg-[var(--surface-hover)]'
              )}
            >
              <span className='text-[13px] font-medium text-foreground'>
                {item.label}
              </span>
              <span className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                {item.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className='space-y-2'>
        <Label className='text-xs text-[var(--foreground-tertiary)]'>
          侧栏风格与品牌主色（默认 #377DFF）
        </Label>
        <div className='flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[var(--surface-border)] p-3.5'>
          <div className='inline-flex h-8 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
            {(
              [
                ['light', '跟随主题'],
                ['dark', '深色侧栏 (#12151f)'],
              ] as Array<[MenuTone, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type='button'
                onClick={() => setMenu(val)}
                className={cn(
                  'h-full rounded-[6px] px-3 text-[13px] transition-colors',
                  menu === val
                    ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                    : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className='flex flex-wrap items-center gap-2.5'>
            {PRIMARY_PRESETS.map((c) => {
              const active = primary.toUpperCase() === c
              return (
                <button
                  key={c}
                  type='button'
                  aria-label={`主色 ${c}`}
                  onClick={() => setPrimary(c)}
                  style={{ backgroundColor: c }}
                  className={cn(
                    'grid size-7 place-items-center rounded-full text-white',
                    active &&
                      'shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--primary)]'
                  )}
                >
                  {active && <Check className='size-3.5' />}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <div className='space-y-1.5'>
          <Label className='text-xs text-[var(--foreground-tertiary)]'>
            表格内边距密度
          </Label>
          <div className='flex h-8 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
            {(
              [
                ['compact', '紧凑'],
                ['default', '默认'],
                ['comfortable', '宽松'],
              ] as Array<[TableDensity, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type='button'
                onClick={() => setDensity(val)}
                className={cn(
                  'h-full flex-1 rounded-[6px] text-[13px] transition-colors',
                  density === val
                    ? 'bg-[var(--surface)] font-medium text-foreground'
                    : 'text-[var(--foreground-tertiary)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label className='text-xs text-[var(--foreground-tertiary)]'>
            主容器宽度
          </Label>
          <div className='flex h-8 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
            {(
              [
                ['full', '铺满 100%'],
                ['boxed', '定宽 1200px'],
              ] as Array<[ContainerWidth, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type='button'
                onClick={() => setContainer(val)}
                className={cn(
                  'h-full flex-1 rounded-[6px] text-[13px] transition-colors',
                  container === val
                    ? 'bg-[var(--surface)] font-medium text-foreground'
                    : 'text-[var(--foreground-tertiary)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className='space-y-1.5'>
          <Label className='text-xs text-[var(--foreground-tertiary)]'>
            卡片表面形态
          </Label>
          <div className='flex h-8 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
            {(
              [
                ['border', '1px 线框'],
                ['shadow', '微阴影'],
              ] as Array<[BoxSurface, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type='button'
                onClick={() => setBox(val)}
                className={cn(
                  'h-full flex-1 rounded-[6px] text-[13px] transition-colors',
                  box === val
                    ? 'bg-[var(--surface)] font-medium text-foreground'
                    : 'text-[var(--foreground-tertiary)]'
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className='flex items-center justify-between rounded-[8px] border border-[var(--surface-border)] px-4 py-3 text-[13px]'>
        <span>开启页面切换与 Tab 微位移过渡动效</span>
        <Switch checked={transition} onCheckedChange={setTransition} />
      </div>

      <div className='flex justify-end'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => {
            resetPrefs()
            appNotify.success('已恢复 Draft 3.6 默认外观与密度规范')
          }}
        >
          <RotateCcw className='size-3.5' />
          恢复默认外观
        </Button>
      </div>
    </div>
  )
}
