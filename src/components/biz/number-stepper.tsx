import * as React from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface NumberStepperProps {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  size?: 'xs' | 'sm' | 'default'
  disabled?: boolean
  ariaLabel?: string
  className?: string
  inputWidthClassName?: string
}

/**
 * 业务原语 2A：数字步进器（NumberStepper）
 * 默认 36px（支持 sm=32px / xs=28px），触达 min/max 自动禁用 -/+ 按钮，等宽居中 tabular-nums。
 */
export function NumberStepper({
  value,
  onChange,
  min = 0,
  max = 999999,
  step = 1,
  size = 'default',
  disabled = false,
  ariaLabel = '数值步进输入',
  className,
  inputWidthClassName = 'w-16',
}: NumberStepperProps) {
  const [draft, setDraft] = React.useState(String(value))

  React.useEffect(() => {
    setDraft(String(value))
  }, [value])

  const clamp = (n: number) => Math.min(max, Math.max(min, n))

  const commit = (raw: string) => {
    const parsed = Number(raw)
    if (Number.isNaN(parsed)) {
      setDraft(String(value))
      return
    }
    const clamped = clamp(parsed)
    setDraft(String(clamped))
    if (clamped !== value) onChange(clamped)
  }

  const heightCls =
    size === 'xs'
      ? 'h-7 rounded-[6px]'
      : size === 'sm'
        ? 'h-8 rounded-[6px]'
        : 'h-9 rounded-[8px]'
  const btnWidthCls = size === 'xs' ? 'w-7' : size === 'sm' ? 'w-8' : 'w-[34px]'

  return (
    <div
      className={cn(
        'inline-flex items-center overflow-hidden border border-[var(--input)] bg-[var(--surface)] transition-[border-color,box-shadow] focus-within:border-primary focus-within:ring-3 focus-within:ring-[var(--ring)]',
        heightCls,
        disabled && 'pointer-events-none opacity-50',
        className
      )}
    >
      <button
        type='button'
        disabled={disabled || value <= min}
        aria-label='减少'
        onClick={() => onChange(clamp(Number((value - step).toFixed(4))))}
        className={cn(
          'grid h-full shrink-0 place-items-center text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground disabled:cursor-not-allowed disabled:text-[var(--foreground-disabled)] disabled:hover:bg-transparent',
          btnWidthCls
        )}
      >
        <Minus className='size-3.5 stroke-[1.75]' />
      </button>

      <input
        type='text'
        inputMode='numeric'
        disabled={disabled}
        aria-label={ariaLabel}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commit(draft)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            onChange(clamp(Number((value + step).toFixed(4))))
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            onChange(clamp(Number((value - step).toFixed(4))))
          }
        }}
        className={cn(
          'h-full border-x border-[var(--row-border)] bg-transparent px-1.5 text-center font-mono text-[13px] text-foreground tabular-nums outline-none',
          inputWidthClassName
        )}
      />

      <button
        type='button'
        disabled={disabled || value >= max}
        aria-label='增加'
        onClick={() => onChange(clamp(Number((value + step).toFixed(4))))}
        className={cn(
          'grid h-full shrink-0 place-items-center text-[var(--foreground-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-foreground disabled:cursor-not-allowed disabled:text-[var(--foreground-disabled)] disabled:hover:bg-transparent',
          btnWidthCls
        )}
      >
        <Plus className='size-3.5 stroke-[1.75]' />
      </button>
    </div>
  )
}
