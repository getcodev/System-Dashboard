import { cn } from '@/lib/utils'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export type TrackerStatus = 'operational' | 'degraded' | 'down' | 'idle'

export interface TrackerSlot {
  key: string
  status: TrackerStatus
  label: string
  detail?: string
}

const SLOT_STYLE: Record<TrackerStatus, { track: string; bar?: string }> = {
  operational: {
    track: 'bg-[var(--success-track)]',
    bar: 'bg-[var(--success)]',
  },
  degraded: {
    track: 'bg-[var(--warning-track)]',
    bar: 'bg-[var(--warning)]',
  },
  down: {
    track: 'bg-[var(--danger-track)]',
    bar: 'bg-[var(--danger)]',
  },
  idle: {
    track: 'bg-[var(--g-200)]',
  },
}

export function Tracker({
  data,
  className,
}: {
  data: TrackerSlot[]
  className?: string
}) {
  return (
    <div
      className={cn('flex h-6 w-full items-center gap-[3px]', className)}
      role='group'
      aria-label='24小时分时可用率探针'
    >
      {data.map((slot) => {
        const s = SLOT_STYLE[slot.status]
        return (
          <Tooltip key={slot.key}>
            <TooltipTrigger asChild>
              <div
                tabIndex={0}
                className={cn(
                  'relative h-full flex-1 cursor-crosshair overflow-hidden rounded-[3px] transition-[transform,filter] duration-100 hover:z-10 hover:scale-y-[1.16] hover:brightness-95 focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--ring)]',
                  s.track
                )}
              >
                {s.bar && (
                  <span
                    aria-hidden='true'
                    className={cn('absolute inset-x-0 bottom-0 h-[3px]', s.bar)}
                  />
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side='top'>
              <div className='font-medium'>{slot.label}</div>
              {slot.detail && (
                <div className='text-[11px] opacity-85'>{slot.detail}</div>
              )}
            </TooltipContent>
          </Tooltip>
        )
      })}
    </div>
  )
}
