import { useId, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

export interface TelemetryPoint {
  date: string
  primary: number
  secondary?: number
  extraLabel?: string
}

export function SvgTelemetryChart({
  data,
  primaryLabel,
  secondaryLabel,
  unit = '',
  height = 224,
  formatValue = (v) => `${v.toLocaleString('zh-CN')}${unit}`,
  className,
}: {
  data: TelemetryPoint[]
  primaryLabel: string
  secondaryLabel?: string
  unit?: string
  height?: number
  formatValue?: (val: number) => string
  className?: string
}) {
  const gradId = useId().replace(/:/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  if (!data.length) return null

  const vbW = 680
  const vbH = height
  const padL = 44
  const padR = 14
  const padT = 16
  const padB = 26
  const plotW = vbW - padL - padR
  const plotH = vbH - padT - padB

  const allValues = data.flatMap((d) =>
    d.secondary !== undefined ? [d.primary, d.secondary] : [d.primary]
  )
  const rawMax = Math.max(10, ...allValues)
  const niceMax = Math.ceil(rawMax / 100) * 100
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * (1 - t)))

  const xOf = (idx: number) =>
    padL + (data.length === 1 ? plotW / 2 : (idx / (data.length - 1)) * plotW)
  const yOf = (val: number) => padT + plotH - (val / niceMax) * plotH

  const primaryPts = data.map((d, i) => [xOf(i), yOf(d.primary)] as const)
  const primaryPath = primaryPts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')
  const areaPath = `${primaryPath} L${primaryPts[primaryPts.length - 1]![0].toFixed(1)},${(padT + plotH).toFixed(1)} L${primaryPts[0]![0].toFixed(1)},${(padT + plotH).toFixed(1)} Z`

  const hasSecondary = data.some((d) => d.secondary !== undefined)
  const secondaryPts = hasSecondary
    ? data.map((d, i) => [xOf(i), yOf(d.secondary ?? 0)] as const)
    : []
  const secondaryPath = secondaryPts
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ')

  const activeIdx = hoverIdx ?? data.length - 1
  const activePoint = data[activeIdx]!
  const activeX = xOf(activeIdx)
  const activePrimaryY = yOf(activePoint.primary)
  const activeSecondaryY =
    activePoint.secondary !== undefined ? yOf(activePoint.secondary) : null

  const xLabelIndices = Array.from(
    new Set([
      0,
      Math.floor((data.length - 1) * 0.25),
      Math.floor((data.length - 1) * 0.5),
      Math.floor((data.length - 1) * 0.75),
      data.length - 1,
    ])
  )

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const relX = ((e.clientX - rect.left) / rect.width) * vbW
    const ratio = Math.max(0, Math.min(1, (relX - padL) / plotW))
    const idx = Math.round(ratio * (data.length - 1))
    setHoverIdx(idx)
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {/* Live Magnetic Readout Strip */}
      <div className='flex flex-wrap items-center justify-between gap-3 text-xs'>
        <div className='flex items-center gap-4'>
          <span className='inline-flex items-center gap-1.5 text-muted-foreground'>
            <span
              className='size-2 rounded-full'
              style={{ backgroundColor: 'var(--telemetry-ink)' }}
            />
            <span>{primaryLabel}</span>
            <strong className='tabular-nums text-foreground'>
              {formatValue(activePoint.primary)}
            </strong>
          </span>
          {hasSecondary && secondaryLabel && (
            <span className='inline-flex items-center gap-1.5 text-muted-foreground'>
              <span
                className='size-2 rounded-full'
                style={{ backgroundColor: 'var(--telemetry-emerald)' }}
              />
              <span>{secondaryLabel}</span>
              <strong className='tabular-nums text-foreground'>
                {formatValue(activePoint.secondary ?? 0)}
              </strong>
            </span>
          )}
        </div>
        <span className='font-mono text-[11px] tabular-nums text-muted-foreground'>
          {activePoint.date}
          {activePoint.extraLabel ? ` · ${activePoint.extraLabel}` : ''}
        </span>
      </div>

      {/* Crisp Pure SVG Telemetry Surface */}
      <div className='relative w-full select-none'>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${vbW} ${vbH}`}
          className='h-auto w-full overflow-visible touch-none'
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoverIdx(null)}
          role='img'
          aria-label={`${primaryLabel}遥测趋势图`}
        >
          <defs>
            <linearGradient id={`area-${gradId}`} x1='0' y1='0' x2='0' y2='1'>
              <stop
                offset='0%'
                stopColor='var(--telemetry-ink)'
                stopOpacity={0.12}
              />
              <stop
                offset='100%'
                stopColor='var(--telemetry-ink)'
                stopOpacity={0}
              />
            </linearGradient>
          </defs>

          {/* Horizontal Reference Hairlines */}
          {ticks.map((tickVal, idx) => {
            const y = padT + (idx / (ticks.length - 1)) * plotH
            return (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={y}
                  x2={vbW - padR}
                  y2={y}
                  stroke='var(--border)'
                  strokeWidth={1}
                  strokeDasharray={idx === ticks.length - 1 ? undefined : '3 4'}
                />
                <text
                  x={padL - 8}
                  y={y + 3.5}
                  textAnchor='end'
                  className='fill-muted-foreground text-[10px] tabular-nums'
                >
                  {tickVal >= 1000
                    ? `${(tickVal / 1000).toFixed(tickVal % 1000 === 0 ? 0 : 1)}k`
                    : tickVal}
                </text>
              </g>
            )
          })}

          {/* Area & Primary Stroke */}
          <path d={areaPath} fill={`url(#area-${gradId})`} />
          <path
            d={primaryPath}
            fill='none'
            stroke='var(--telemetry-ink)'
            strokeWidth={1.85}
            strokeLinecap='round'
            strokeLinejoin='round'
          />

          {/* Optional Secondary Stroke */}
          {hasSecondary && (
            <path
              d={secondaryPath}
              fill='none'
              stroke='var(--telemetry-emerald)'
              strokeWidth={1.6}
              strokeLinecap='round'
              strokeLinejoin='round'
            />
          )}

          {/* Magnetic Crosshair */}
          <line
            x1={activeX}
            y1={padT}
            x2={activeX}
            y2={padT + plotH}
            stroke='var(--muted-foreground)'
            strokeOpacity={0.35}
            strokeWidth={1}
            strokeDasharray='2 2'
          />

          {/* Active Point Halos */}
          <circle
            cx={activeX}
            cy={activePrimaryY}
            r={3.5}
            fill='var(--card)'
            stroke='var(--telemetry-ink)'
            strokeWidth={2}
          />
          {activeSecondaryY !== null && (
            <circle
              cx={activeX}
              cy={activeSecondaryY}
              r={3.2}
              fill='var(--card)'
              stroke='var(--telemetry-emerald)'
              strokeWidth={2}
            />
          )}

          {/* X Axis Date Ticks */}
          {xLabelIndices.map((idx) => (
            <text
              key={idx}
              x={xOf(idx)}
              y={vbH - 6}
              textAnchor={
                idx === 0
                  ? 'start'
                  : idx === data.length - 1
                    ? 'end'
                    : 'middle'
              }
              className='fill-muted-foreground text-[10px] tabular-nums'
            >
              {data[idx]!.date}
            </text>
          ))}
        </svg>
      </div>
    </div>
  )
}
