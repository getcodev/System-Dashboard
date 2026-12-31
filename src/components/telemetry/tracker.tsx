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

const SLOT_BG: Record<TrackerStatus, string> = {
  operational: 'bg-emerald-500/85 hover:bg-emerald-500',
  degraded: 'bg-amber-500/90 hover:bg-amber-500',
  down: 'bg-rose-500/90 hover:bg-rose-500',
  idle: 'bg-muted hover:bg-muted-foreground/30',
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
      aria-label='分时健康度遥测条'
    >
      {data.map((slot) => (
        <Tooltip key={slot.key}>
          <TooltipTrigger asChild>
            <div
              tabIndex={0}
              className={cn(
                'h-full flex-1 rounded-[2px] transition-all duration-150 hover:scale-y-110 focus:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                SLOT_BG[slot.status]
              )}
            />
          </TooltipTrigger>
          <TooltipContent side='top' className='text-xs'>
            <div className='font-medium'>{slot.label}</div>
            {slot.detail && (
              <div className='text-[11px] opacity-85'>{slot.detail}</div>
            )}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  )
}
