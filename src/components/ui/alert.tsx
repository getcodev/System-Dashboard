import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'

const alertVariants = cva(
  'relative flex w-full items-start gap-3 rounded-[8px] border px-4 py-3 text-[13px] leading-[20px] text-foreground [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'border-[var(--info-border)] bg-[var(--info-bg)] [&>svg]:text-[var(--info-fg)]',
        info: 'border-[var(--info-border)] bg-[var(--info-bg)] [&>svg]:text-[var(--info-fg)]',
        success:
          'border-[var(--success-border)] bg-[var(--success-bg)] [&>svg]:text-[var(--success-fg)]',
        warning:
          'border-[var(--warning-border)] bg-[var(--warning-bg)] [&>svg]:text-[var(--warning-fg)]',
        danger:
          'border-[var(--danger-border)] bg-[var(--danger-bg)] [&>svg]:text-[var(--danger-fg)]',
        destructive:
          'border-[var(--danger-border)] bg-[var(--danger-bg)] [&>svg]:text-[var(--danger-fg)]',
        primary:
          'border-[var(--primary-light-8)] bg-[var(--primary-subtle)] [&>svg]:text-primary',
      },
    },
    defaultVariants: {
      variant: 'info',
    },
  }
)

function Alert({
  className,
  variant = 'info',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot='alert'
      role='alert'
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-title'
      className={cn(
        'text-[13px] leading-[20px] font-medium text-[var(--foreground-strong)]',
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot='alert-description'
      className={cn(
        'mt-0.5 text-[13px] leading-[20px] text-[var(--foreground-secondary)]',
        className
      )}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription }
