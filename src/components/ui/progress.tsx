import * as React from 'react'
import { Progress as ProgressPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export type ProgressTone = 'primary' | 'success' | 'warning' | 'danger' | 'info'

const TONE_BAR: Record<ProgressTone, string> = {
  primary: 'bg-primary',
  success: 'bg-[var(--success)]',
  warning: 'bg-[var(--warning)]',
  danger: 'bg-[var(--danger)]',
  info: 'bg-[var(--info)]',
}

function Progress({
  className,
  value = 0,
  tone = 'primary',
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root> & {
  tone?: ProgressTone
}) {
  const clamped = Math.max(0, Math.min(100, Number(value) || 0))
  return (
    <ProgressPrimitive.Root
      data-slot='progress'
      value={clamped}
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-[var(--g-200)] tabular-nums',
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot='progress-indicator'
        style={{ transform: `translateX(-${100 - clamped}%)` }}
        className={cn(
          'h-full w-full flex-1 rounded-full transition-transform duration-200',
          TONE_BAR[tone]
        )}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
