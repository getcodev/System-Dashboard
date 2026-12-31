import { RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
  type Collapsible,
  type Variant,
  useLayout,
} from '@/context/layout-provider'
import {
  type AccentPreset,
  type Theme,
  useTheme,
} from '@/context/theme-provider'
import { cn } from '@/lib/utils'

export function SettingsAppearance() {
  const { theme, setTheme, accent, setAccent, resetTheme } = useTheme()
  const { variant, setVariant, collapsible, setCollapsible, resetLayout } =
    useLayout()

  return (
    <div className='flex w-full max-w-3xl flex-col gap-6 pb-10'>
      {/* 1. 昼夜外观模式 */}
      <div className='space-y-2'>
        <Label className='text-xs'>昼夜色彩外观</Label>
        <div className='grid grid-cols-3 gap-2.5'>
          {(
            [
              { value: 'light', label: '浅色纸面', desc: '高对比白底墨黑字' },
              { value: 'dark', label: '深色暗夜', desc: '低眩光纯正碳灰底' },
              { value: 'system', label: '跟随系统', desc: '自动同步操作系统' },
            ] as Array<{ value: Theme; label: string; desc: string }>
          ).map((item) => (
            <button
              key={item.value}
              type='button'
              onClick={() => setTheme(item.value)}
              className={cn(
                'flex flex-col items-start rounded-lg border p-3 text-start transition-colors',
                theme === item.value
                  ? 'border-foreground bg-muted/40'
                  : 'border-border/80 hover:bg-muted/20'
              )}
            >
              <span className='text-xs font-semibold'>{item.label}</span>
              <span className='mt-0.5 text-[11px] text-muted-foreground'>
                {item.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 2. 主色基调 */}
      <div className='space-y-2'>
        <Label className='text-xs'>主色强调基调（克制用色原则）</Label>
        <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
          {(
            [
              {
                value: 'zinc',
                label: '墨黑极简（推荐默认）',
                dot: 'bg-zinc-900 dark:bg-zinc-100',
                desc: '95% 中性灰阶留白，彩色仅用于告警与遥测曲线，彻底消除廉价 AI 模板感',
              },
              {
                value: 'cobalt',
                label: '商务钴蓝',
                dot: 'bg-[#1769e8]',
                desc: '主操作按钮与焦点态采用克制的深海钴蓝，适配传统政企审美偏好',
              },
            ] as Array<{
              value: AccentPreset
              label: string
              dot: string
              desc: string
            }>
          ).map((item) => (
            <button
              key={item.value}
              type='button'
              onClick={() => setAccent(item.value)}
              className={cn(
                'flex flex-col items-start rounded-lg border p-3.5 text-start transition-colors',
                accent === item.value
                  ? 'border-foreground bg-muted/40'
                  : 'border-border/80 hover:bg-muted/20'
              )}
            >
              <div className='flex items-center gap-2 text-xs font-semibold'>
                <span className={cn('size-2.5 rounded-full', item.dot)} />
                <span>{item.label}</span>
              </div>
              <span className='mt-1 text-[11px] leading-relaxed text-muted-foreground'>
                {item.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 3. 侧栏骨架形态 */}
      <div className='space-y-2'>
        <Label className='text-xs'>工作台侧栏容器形态</Label>
        <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-3'>
          {(
            [
              {
                value: 'inset',
                label: '内嵌画布 (Inset)',
                desc: '圆角内嵌主内容区，层次分明',
              },
              {
                value: 'sidebar',
                label: '标准通栏 (Sidebar)',
                desc: '经典平直分割线高密后台布局',
              },
              {
                value: 'floating',
                label: '悬浮卡片 (Floating)',
                desc: '侧栏独立悬浮留白呼吸感',
              },
            ] as Array<{ value: Variant; label: string; desc: string }>
          ).map((item) => (
            <button
              key={item.value}
              type='button'
              onClick={() => setVariant(item.value)}
              className={cn(
                'flex flex-col items-start rounded-lg border p-3 text-start transition-colors',
                variant === item.value
                  ? 'border-foreground bg-muted/40'
                  : 'border-border/80 hover:bg-muted/20'
              )}
            >
              <span className='text-xs font-semibold'>{item.label}</span>
              <span className='mt-0.5 text-[11px] text-muted-foreground'>
                {item.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. 折叠行为 */}
      <div className='space-y-2'>
        <Label className='text-xs'>侧栏收起交互策略</Label>
        <div className='grid grid-cols-1 gap-2.5 sm:grid-cols-2'>
          {(
            [
              {
                value: 'icon',
                label: '保留图标窄栏',
                desc: '折叠后保留一级图标悬浮气泡菜单，便于高频切换',
              },
              {
                value: 'offcanvas',
                label: '沉浸全宽收起',
                desc: '折叠后完全隐藏侧栏，把 100% 横向视口让给宽表对账',
              },
            ] as Array<{ value: Collapsible; label: string; desc: string }>
          ).map((item) => (
            <button
              key={item.value}
              type='button'
              onClick={() => setCollapsible(item.value)}
              className={cn(
                'flex flex-col items-start rounded-lg border p-3 text-start transition-colors',
                collapsible === item.value
                  ? 'border-foreground bg-muted/40'
                  : 'border-border/80 hover:bg-muted/20'
              )}
            >
              <span className='text-xs font-semibold'>{item.label}</span>
              <span className='mt-0.5 text-[11px] text-muted-foreground'>
                {item.desc}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className='flex justify-end pt-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => {
            resetTheme()
            resetLayout()
            toast.success('已恢复星辰发墨黑极简默认视觉基线')
          }}
        >
          <RotateCcw className='me-1.5 size-3.5' />
          恢复默认视觉基线
        </Button>
      </div>
    </div>
  )
}
