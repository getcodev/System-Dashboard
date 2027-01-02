import { cn } from '@/lib/utils'
import { Slider } from '@/components/ui/slider'

export interface ParamSliderProps {
  label: string
  description?: string
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  formatValue?: (val: number) => string
  disabled?: boolean
  className?: string
}

/**
 * 业务原语 2B：参数滑块（ParamSlider）
 * 基于 Radix Slider 封装，实时渲染 --primary 已填充轨道与右上角等宽数值回显。
 */
export function ParamSlider({
  label,
  description,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  formatValue,
  disabled = false,
  className,
}: ParamSliderProps) {
  const display = formatValue ? formatValue(value) : String(value)

  return (
    <div className={cn('space-y-2', className)}>
      <div className='flex items-center justify-between gap-2'>
        <div className='min-w-0'>
          <div className='text-[13px] leading-5 font-medium text-[var(--foreground-strong)]'>
            {label}
          </div>
          {description && (
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              {description}
            </div>
          )}
        </div>
        <span className='shrink-0 rounded-[4px] bg-[var(--primary-subtle)] px-2 py-0.5 font-mono text-xs font-medium text-primary tabular-nums'>
          {display}
        </span>
      </div>

      <Slider
        aria-label={label}
        value={[value]}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(vals) => {
          if (typeof vals[0] === 'number') {
            onChange(vals[0])
          }
        }}
      />
    </div>
  )
}
