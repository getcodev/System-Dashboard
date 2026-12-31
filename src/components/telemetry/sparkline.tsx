import { useId } from 'react'
import { cn } from '@/lib/utils'

export type SparklineTone = 'ink' | 'emerald' | 'blue' | 'amber' | 'rose'

const TONE_VARS: Record<SparklineTone, string> = {
  ink: 'var(--telemetry-ink)',
  emerald: 'var(--telemetry-emerald)',
  blue: 'var(--telemetry-blue)',
  amber: 'var(--telemetry-amber)',
  rose: 'var(--telemetry-rose)',
}

export function Sparkline({
  data,
  tone = 'ink',
  width = 84,
  height = 28,
  fill = true,
  className,
}: {
  data: number[]
  tone?: SparklineTone
  width?: number
  height?: number
  fill?: boolean
  className?: string
}) {
  const gradId = useId().replace(/:/g, '')
  if (!data.length) return null

  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const padX = 2.5
  const padY = 3.5
  const innerW = width - padX * 2
  const innerH = height - padY * 2

  const pts = data.map((val, idx) => {
    const x = padX + (data.length === 1 ? innerW / 2 : (idx / (data.length - 1)) * innerW)
    const y = padY + innerH - ((val - min) / span) * innerH
    return [x, y] as const
  })

  const linePath = pts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')

  const last = pts[pts.length - 1]!
  const first = pts[0]!
  const areaPath = `${linePath} L${last[0].toFixed(1)},${(height - 1).toFixed(1)} L${first[0].toFixed(1)},${(height - 1).toFixed(1)} Z`
  const color = TONE_VARS[tone]

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={cn('shrink-0 overflow-visible', className)}
      aria-hidden='true'
    >
      {fill && (
        <defs>
          <linearGradient id={`spark-${gradId}`} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor={color} stopOpacity={0.18} />
            <stop offset='100%' stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      {fill && <path d={areaPath} fill={`url(#spark-${gradId})`} />}
      <path
        d={linePath}
        fill='none'
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <circle cx={last[0]} cy={last[1]} r={2} fill={color} />
    </svg>
  )
}
