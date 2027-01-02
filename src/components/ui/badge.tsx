import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Slot } from 'radix-ui'

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-[4px] border px-2 h-[22px] text-xs leading-none font-normal whitespace-nowrap transition-colors [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default:
          'border-[var(--primary-light-8)] bg-[var(--primary-subtle)] text-primary',
        primary:
          'border-[var(--primary-light-8)] bg-[var(--primary-subtle)] text-primary',
        neutral:
          'border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--foreground-secondary)]',
        secondary:
          'border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--foreground-secondary)]',
        outline:
          'border-[var(--surface-border)] bg-[var(--surface-muted)] text-[var(--foreground-secondary)]',
        success:
          'border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-fg)]',
        warning:
          'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)]',
        danger:
          'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)]',
        destructive:
          'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)]',
        info: 'border-[var(--info-border)] bg-[var(--info-bg)] text-[var(--info-fg)]',
        count:
          'h-[18px] min-w-[18px] rounded-full border-0 bg-[var(--surface-muted)] px-1.5 font-mono text-[11px] text-[var(--foreground-secondary)] tabular-nums',
        'count-danger':
          'h-[18px] min-w-[18px] rounded-full border-0 bg-[var(--danger)] px-1.5 font-mono text-[11px] text-white tabular-nums',
        ghost: 'border-transparent bg-transparent text-[var(--foreground-secondary)]',
        link: 'border-transparent bg-transparent text-primary underline-offset-4 hover:underline',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
)

function Badge({
  className,
  variant = 'neutral',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span'

  return (
    <Comp
      data-slot='badge'
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const STATUS_DOT: Record<StatusTone, string> = {
  success: 'bg-[var(--success)]',
  warning: 'bg-[var(--warning)]',
  danger: 'bg-[var(--danger)]',
  info: 'bg-[var(--info)]',
  neutral: 'bg-[var(--g-400)]',
}

const STATUS_TEXT: Record<StatusTone, string> = {
  success: 'text-[var(--foreground-secondary)]',
  warning: 'text-[var(--warning-fg)] font-medium',
  danger: 'text-[var(--danger-fg)]',
  info: 'text-[var(--foreground-secondary)]',
  neutral: 'text-[var(--foreground-muted)]',
}

function StatusBadge({
  tone = 'neutral',
  label,
  className,
}: {
  tone?: StatusTone
  label: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-[13px] leading-[20px] whitespace-nowrap',
        STATUS_TEXT[tone],
        className
      )}
    >
      <span
        aria-hidden='true'
        className={cn('size-1.5 shrink-0 rounded-full', STATUS_DOT[tone])}
      />
      <span>{label}</span>
    </span>
  )
}

export { Badge, StatusBadge, badgeVariants }
