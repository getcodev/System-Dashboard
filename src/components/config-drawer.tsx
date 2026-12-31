import { type SVGProps } from 'react'
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import { CircleCheck, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { IconLayoutCompact } from '@/assets/custom/icon-layout-compact'
import { IconLayoutDefault } from '@/assets/custom/icon-layout-default'
import { IconLayoutFull } from '@/assets/custom/icon-layout-full'
import { IconSidebarFloating } from '@/assets/custom/icon-sidebar-floating'
import { IconSidebarInset } from '@/assets/custom/icon-sidebar-inset'
import { IconSidebarSidebar } from '@/assets/custom/icon-sidebar-sidebar'
import { IconThemeDark } from '@/assets/custom/icon-theme-dark'
import { IconThemeLight } from '@/assets/custom/icon-theme-light'
import { IconThemeSystem } from '@/assets/custom/icon-theme-system'
import { cn } from '@/lib/utils'
import { type Collapsible, useLayout } from '@/context/layout-provider'
import { type AccentPreset, useTheme } from '@/context/theme-provider'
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
import { useSidebar } from './ui/sidebar'

export function ConfigDrawer({ onResetMock }: { onResetMock?: () => void }) {
  const { setOpen } = useSidebar()
  const { resetTheme } = useTheme()
  const { resetLayout } = useLayout()

  const handleReset = () => {
    setOpen(true)
    resetTheme()
    resetLayout()
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          size='icon'
          variant='ghost'
          aria-label='打开界面与布局配置'
          title='界面外观与布局切换'
          className='size-8 rounded-md'
        >
          <SlidersHorizontal className='size-4' aria-hidden='true' />
        </Button>
      </SheetTrigger>
      <SheetContent className='flex flex-col'>
        <SheetHeader className='pb-0 text-start'>
          <SheetTitle>界面外观与布局调校</SheetTitle>
          <SheetDescription>
            实时对比主题色调、侧边栏架构与导航密度，辅助云端预览定稿。
          </SheetDescription>
        </SheetHeader>
        <div className='space-y-6 overflow-y-auto px-4 py-2'>
          <ThemeConfig />
          <AccentConfig />
          <SidebarConfig />
          <LayoutConfig />
        </div>
        <SheetFooter className='flex-col gap-2 sm:flex-col'>
          {onResetMock && (
            <Button
              variant='outline'
              className='w-full'
              onClick={onResetMock}
            >
              重置仿真演示数据
            </Button>
          )}
          <Button
            variant='secondary'
            className='w-full'
            onClick={handleReset}
          >
            恢复默认外观配置
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function SectionTitle({
  title,
  showReset = false,
  onReset,
  className,
}: {
  title: string
  showReset?: boolean
  onReset?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        'mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted-foreground',
        className
      )}
    >
      {title}
      {showReset && onReset && (
        <Button
          type='button'
          size='icon'
          variant='secondary'
          className='size-4 rounded-full'
          onClick={onReset}
          aria-label={`重置${title}`}
        >
          <RotateCcw className='size-2.5' />
        </Button>
      )}
    </div>
  )
}

function RadioGroupItem({
  item,
  isTheme = false,
}: {
  item: {
    value: string
    label: string
    icon: (props: SVGProps<SVGSVGElement>) => React.ReactElement
  }
  isTheme?: boolean
}) {
  return (
    <RadioGroupPrimitive.Item
      value={item.value}
      className={cn('group outline-none transition duration-150')}
      aria-label={item.label}
    >
      <div
        className={cn(
          'relative rounded-[6px] ring-[1px] ring-border',
          'group-data-[state=checked]:ring-2 group-data-[state=checked]:ring-primary',
          'group-focus-visible:ring-2'
        )}
      >
        <CircleCheck
          className={cn(
            'size-5 fill-primary stroke-primary-foreground',
            'group-data-[state=unchecked]:hidden',
            'absolute top-0 right-0 translate-x-1/3 -translate-y-1/3'
          )}
          aria-hidden='true'
        />
        <item.icon
          className={cn(
            !isTheme &&
              'fill-primary stroke-primary group-data-[state=unchecked]:fill-muted-foreground group-data-[state=unchecked]:stroke-muted-foreground'
          )}
          aria-hidden='true'
        />
      </div>
      <div className='mt-1.5 text-center text-xs text-foreground'>
        {item.label}
      </div>
    </RadioGroupPrimitive.Item>
  )
}

function ThemeConfig() {
  const { defaultTheme, theme, setTheme } = useTheme()
  return (
    <div>
      <SectionTitle
        title='明暗模式'
        showReset={theme !== defaultTheme}
        onReset={() => setTheme(defaultTheme)}
      />
      <RadioGroupPrimitive.Root
        value={theme}
        onValueChange={setTheme}
        className='grid w-full grid-cols-3 gap-3.5'
      >
        {[
          { value: 'light', label: '浅色', icon: IconThemeLight },
          { value: 'dark', label: '深色', icon: IconThemeDark },
          { value: 'system', label: '跟随系统', icon: IconThemeSystem },
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} isTheme />
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}

function AccentConfig() {
  const { accent, setAccent } = useTheme()
  const options: Array<{
    value: AccentPreset
    label: string
    desc: string
    swatch: string
  }> = [
    {
      value: 'zinc',
      label: '墨黑极简',
      desc: '单色基底 · 信号色遥测（默认）',
      swatch: 'bg-zinc-900 dark:bg-zinc-100',
    },
    {
      value: 'cobalt',
      label: '商务钴蓝',
      desc: '克制深蓝主操作点缀',
      swatch: 'bg-[#1769e8]',
    },
  ]

  return (
    <div>
      <SectionTitle
        title='主色基调对比'
        showReset={accent !== 'zinc'}
        onReset={() => setAccent('zinc')}
      />
      <div className='grid grid-cols-2 gap-2.5'>
        {options.map((opt) => {
          const active = accent === opt.value
          return (
            <button
              key={opt.value}
              type='button'
              onClick={() => setAccent(opt.value)}
              className={cn(
                'flex flex-col items-start gap-1 rounded-lg border p-2.5 text-left transition-colors',
                active
                  ? 'border-primary bg-accent/60'
                  : 'border-border bg-card hover:bg-accent/30'
              )}
            >
              <div className='flex items-center gap-2'>
                <span className={cn('size-3 rounded-full', opt.swatch)} />
                <span className='text-xs font-semibold text-foreground'>
                  {opt.label}
                </span>
              </div>
              <span className='text-[11px] leading-snug text-muted-foreground'>
                {opt.desc}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function SidebarConfig() {
  const { defaultVariant, variant, setVariant } = useLayout()
  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title='侧边栏容器形态'
        showReset={defaultVariant !== variant}
        onReset={() => setVariant(defaultVariant)}
      />
      <RadioGroupPrimitive.Root
        value={variant}
        onValueChange={setVariant}
        className='grid w-full grid-cols-3 gap-3.5'
      >
        {[
          { value: 'inset', label: '内嵌画布', icon: IconSidebarInset },
          { value: 'floating', label: '悬浮侧栏', icon: IconSidebarFloating },
          { value: 'sidebar', label: '标准边框', icon: IconSidebarSidebar },
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} />
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}

function LayoutConfig() {
  const { open, setOpen } = useSidebar()
  const { defaultCollapsible, collapsible, setCollapsible } = useLayout()
  const radioState = open ? 'default' : collapsible

  return (
    <div className='max-md:hidden'>
      <SectionTitle
        title='侧边栏折叠模式'
        showReset={radioState !== 'default'}
        onReset={() => {
          setOpen(true)
          setCollapsible(defaultCollapsible)
        }}
      />
      <RadioGroupPrimitive.Root
        value={radioState}
        onValueChange={(v) => {
          if (v === 'default') {
            setOpen(true)
            return
          }
          setOpen(false)
          setCollapsible(v as Collapsible)
        }}
        className='grid w-full grid-cols-3 gap-3.5'
      >
        {[
          { value: 'default', label: '标准展开', icon: IconLayoutDefault },
          { value: 'icon', label: '图标窄栏', icon: IconLayoutCompact },
          { value: 'offcanvas', label: '沉浸全宽', icon: IconLayoutFull },
        ].map((item) => (
          <RadioGroupItem key={item.value} item={item} />
        ))}
      </RadioGroupPrimitive.Root>
    </div>
  )
}
