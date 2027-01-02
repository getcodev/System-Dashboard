import * as React from 'react'
import { format, startOfMonth, subDays, subHours } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Calendar as CalendarIcon, ChevronDown } from 'lucide-react'
import { type DateRange } from 'react-day-picker'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'

export type DatePresetKey =
  | '24h'
  | 'today'
  | 'yesterday'
  | '7d'
  | '14d'
  | '30d'
  | 'mtd'
  | 'custom'

export interface DateRangeValue {
  from: Date
  to: Date
  preset: DatePresetKey
}

const PRESET_DEFS: Array<{
  key: Exclude<DatePresetKey, 'custom'>
  label: string
  build: (anchor: Date) => { from: Date; to: Date }
}> = [
  {
    key: '24h',
    label: '24 小时',
    build: (now) => ({ from: subHours(now, 24), to: now }),
  },
  {
    key: 'today',
    label: '今日',
    build: (now) => ({ from: now, to: now }),
  },
  {
    key: 'yesterday',
    label: '昨日',
    build: (now) => {
      const y = subDays(now, 1)
      return { from: y, to: y }
    },
  },
  {
    key: '7d',
    label: '近 7 天',
    build: (now) => ({ from: subDays(now, 6), to: now }),
  },
  {
    key: '14d',
    label: '近 14 天',
    build: (now) => ({ from: subDays(now, 13), to: now }),
  },
  {
    key: '30d',
    label: '近 30 天',
    build: (now) => ({ from: subDays(now, 29), to: now }),
  },
  {
    key: 'mtd',
    label: '本月迄今',
    build: (now) => ({ from: startOfMonth(now), to: now }),
  },
]

export function createDefaultDateRange(
  preset: Exclude<DatePresetKey, 'custom'> = '7d',
  anchor = new Date(2027, 0, 2, 18, 0, 0)
): DateRangeValue {
  const def = PRESET_DEFS.find((p) => p.key === preset) ?? PRESET_DEFS[3]
  const range = def.build(anchor)
  return { ...range, preset: def.key }
}

export interface DateRangePickerProps {
  value: DateRangeValue
  onChange: (next: DateRangeValue) => void
  align?: 'start' | 'center' | 'end'
  size?: 'sm' | 'default'
  className?: string
}

/**
 * 业务原语 8：日期区间快捷选择器（DateRangePicker）
 * 100% 组合既有 Popover + react-day-picker (Calendar mode="range") + date-fns zhCN 本地化；
 * 左栏 116px 7 档快捷预设菜单，右栏真实可交互双月/单月日历区间选择。
 */
export function DateRangePicker({
  value,
  onChange,
  align = 'end',
  size = 'sm',
  className,
}: DateRangePickerProps) {
  const [open, setOpen] = React.useState(false)
  const anchor = React.useMemo(() => new Date(2027, 0, 2, 18, 0, 0), [])

  const presetLabel =
    PRESET_DEFS.find((p) => p.key === value.preset)?.label || '自定义区间'

  const handleSelectRange = (range: DateRange | undefined) => {
    if (!range?.from) return
    onChange({
      from: range.from,
      to: range.to ?? range.from,
      preset: 'custom',
    })
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type='button'
          aria-label='选择统计日期区间'
          className={cn(
            'inline-flex items-center gap-2 rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] px-2.5 text-[13px] text-foreground transition-colors outline-none hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
            size === 'sm' ? 'h-8' : 'h-9 rounded-[8px]',
            className
          )}
        >
          <CalendarIcon className='size-3.5 shrink-0 text-[var(--foreground-tertiary)]' />
          <span className='font-mono text-xs text-foreground tabular-nums'>
            {format(value.from, 'yyyy-MM-dd')} ~{' '}
            {format(value.to, 'yyyy-MM-dd')}
          </span>
          <Badge
            variant='primary'
            className='h-[18px] rounded-[4px] px-1.5 text-[11px]'
          >
            {presetLabel}
          </Badge>
          <ChevronDown className='size-3.5 text-[var(--foreground-muted)]' />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align={align}
        className='w-auto overflow-hidden p-0'
      >
        <div className='flex flex-col sm:flex-row'>
          {/* 左栏 116px 快捷预设菜单 */}
          <div className='flex w-full shrink-0 flex-row flex-wrap gap-1 border-b border-[var(--row-border)] bg-[var(--surface-muted)] p-2 sm:w-[116px] sm:flex-col sm:border-e sm:border-b-0'>
            {PRESET_DEFS.map((preset) => {
              const active = value.preset === preset.key
              return (
                <button
                  key={preset.key}
                  type='button'
                  onClick={() => {
                    const nextRange = preset.build(anchor)
                    onChange({ ...nextRange, preset: preset.key })
                    setOpen(false)
                  }}
                  className={cn(
                    'flex h-7 items-center rounded-[6px] px-2.5 text-start text-xs transition-colors',
                    active
                      ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                      : 'text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)] hover:text-foreground'
                  )}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>

          {/* 右栏真实 react-day-picker 区间日历 */}
          <div className='p-1'>
            <Calendar
              mode='range'
              locale={zhCN}
              defaultMonth={value.to}
              selected={{ from: value.from, to: value.to }}
              onSelect={handleSelectRange}
              numberOfMonths={1}
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
