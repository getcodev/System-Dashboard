import { cn } from '@/lib/utils'

export interface BarListItem {
  key: string
  name: string
  value: number
  formattedValue?: string
  sub?: string
  icon?: React.ReactNode
}

export function BarList({
  data,
  total,
  valueSuffix = '',
  className,
}: {
  data: BarListItem[]
  total?: number
  valueSuffix?: string
  className?: string
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.value))
  const sum = total ?? data.reduce((acc, d) => acc + d.value, 0)

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {data.map((item) => {
        const widthPct = Math.max(2, Math.round((item.value / maxVal) * 100))
        const sharePct = sum > 0 ? ((item.value / sum) * 100).toFixed(1) : '0.0'
        return (
          <div
            key={item.key}
            className='group relative flex h-8 items-center justify-between overflow-hidden rounded-md px-2.5 text-xs'
          >
            <div
              aria-hidden='true'
              style={{ width: `${widthPct}%` }}
              className='pointer-events-none absolute inset-y-0 left-0 rounded-md bg-muted/85 transition-all duration-300 group-hover:bg-accent'
            />
            <div className='relative z-10 flex min-w-0 items-center gap-2'>
              {item.icon}
              <span className='truncate font-medium text-foreground'>
                {item.name}
              </span>
              {item.sub && (
                <span className='hidden truncate text-[11px] text-muted-foreground sm:inline'>
                  {item.sub}
                </span>
              )}
            </div>
            <div className='relative z-10 flex shrink-0 items-center gap-2 pl-3 tabular-nums'>
              <span className='font-semibold text-foreground'>
                {item.formattedValue ??
                  `${item.value.toLocaleString('zh-CN')}${valueSuffix}`}
              </span>
              <span className='w-11 text-right text-[11px] text-muted-foreground'>
                {sharePct}%
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export interface CategoryBarSegment {
  key: string
  label: string
  value: number
  tone: 'ink' | 'emerald' | 'blue' | 'amber' | 'rose' | 'muted'
}

const SEG_TONE_CLASS: Record<CategoryBarSegment['tone'], string> = {
  ink: 'bg-foreground',
  emerald: 'bg-emerald-500',
  blue: 'bg-[#1769e8] dark:bg-sky-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
  muted: 'bg-muted-foreground/25',
}

export function CategoryBar({
  segments,
  showLegend = true,
  className,
}: {
  segments: CategoryBarSegment[]
  showLegend?: boolean
  className?: string
}) {
  const sum = Math.max(
    1,
    segments.reduce((acc, s) => acc + Math.max(0, s.value), 0)
  )

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className='flex h-2 w-full overflow-hidden rounded-full bg-muted gap-[2px]'>
        {segments
          .filter((s) => s.value > 0)
          .map((seg) => (
            <div
              key={seg.key}
              style={{ width: `${(seg.value / sum) * 100}%` }}
              className={cn(
                'h-full first:rounded-l-full last:rounded-r-full transition-all duration-300',
                SEG_TONE_CLASS[seg.tone]
              )}
              title={`${seg.label}: ${seg.value.toLocaleString('zh-CN')}`}
            />
          ))}
      </div>
      {showLegend && (
        <div className='flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground'>
          {segments.map((seg) => (
            <div key={seg.key} className='inline-flex items-center gap-1.5'>
              <span
                className={cn('size-2 rounded-[2px]', SEG_TONE_CLASS[seg.tone])}
              />
              <span>{seg.label}</span>
              <span className='font-medium tabular-nums text-foreground'>
                {seg.value.toLocaleString('zh-CN')}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
