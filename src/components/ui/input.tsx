import * as React from 'react'
import { cn } from 'cn'

export type InputProps = Omit<React.ComponentProps<'input'>, 'size'> & {
  size?: 'sm' | 'default' | 'lg'
  htmlSize?: number
}

function Input({
  className,
  type,
  size = 'default',
  htmlSize,
  ...props
}: InputProps) {
  return (
    <input
      type={type}
      size={htmlSize}
      data-slot='input'
      data-size={size}
      className={cn(
        'w-full min-w-0 border border-[var(--input)] bg-[var(--surface)] text-foreground transition-[border-color,box-shadow] duration-150 outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-[var(--foreground-muted)] hover:not-disabled:border-[var(--border-strong)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:text-[var(--foreground-disabled)]',
        size === 'sm' && 'h-8 rounded-[6px] px-2.5 text-[13px]',
        size === 'default' && 'h-9 rounded-[8px] px-3 text-sm',
        size === 'lg' && 'h-10 rounded-[8px] px-3.5 text-sm',
        'focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-[var(--ring)]',
        'aria-invalid:border-[var(--danger)] aria-invalid:ring-[3px] aria-invalid:ring-[var(--danger-border)]',
        className
      )}
      {...props}
    />
  )
}

export { Input }
