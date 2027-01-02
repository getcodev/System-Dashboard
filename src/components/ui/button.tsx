import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Loader2 } from 'lucide-react'
import { Slot } from 'radix-ui'

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-[background-color,border-color,color,box-shadow,transform] duration-150 outline-none active:not-disabled:scale-[0.98] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-[var(--ring)] disabled:pointer-events-none disabled:opacity-48 aria-invalid:border-[var(--danger)] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          'border border-transparent bg-primary font-medium text-primary-foreground hover:bg-[var(--primary-hover)] hover:shadow-[0_3px_10px_-2px_color-mix(in_srgb,var(--primary)_42%,transparent)] active:bg-[var(--primary-active)]',
        outline:
          'border border-[var(--surface-border)] bg-[var(--surface)] font-normal text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-foreground',
        secondary:
          'border border-[var(--surface-border)] bg-[var(--surface-muted)] font-normal text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-foreground',
        soft: 'border border-[var(--primary-light-8)] bg-[var(--primary-subtle)] font-normal text-primary hover:bg-primary hover:text-primary-foreground',
        'danger-soft':
          'border border-[var(--danger-border)] bg-[var(--danger-bg)] font-normal text-[var(--danger-fg)] hover:opacity-90',
        destructive:
          'border border-transparent bg-[var(--danger)] font-medium text-white hover:brightness-95',
        ghost:
          'border border-transparent font-normal text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)] hover:text-foreground',
        link: 'h-auto border-0 p-0 font-normal text-primary underline-offset-4 hover:underline active:scale-100',
      },
      size: {
        xs: "h-7 gap-1 rounded-[6px] px-2.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-8 gap-1.5 rounded-[6px] px-3 text-[13px] [&_svg:not([class*='size-'])]:size-3.5",
        default:
          "h-9 gap-1.5 rounded-[8px] px-3.5 text-sm [&_svg:not([class*='size-'])]:size-4",
        lg: "h-10 gap-2 rounded-[8px] px-4 text-sm [&_svg:not([class*='size-'])]:size-4",
        'icon-xs':
          "size-7 rounded-[6px] p-0 [&_svg:not([class*='size-'])]:size-3.5",
        'icon-sm':
          "size-8 rounded-[8px] p-0 [&_svg:not([class*='size-'])]:size-4",
        icon: "size-9 rounded-[8px] p-0 [&_svg:not([class*='size-'])]:size-4",
        'icon-lg':
          "size-10 rounded-[8px] p-0 [&_svg:not([class*='size-'])]:size-4",
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

export type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    loading?: boolean
  }

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button'

  if (asChild) {
    return (
      <Comp
        data-slot='button'
        data-variant={variant}
        data-size={size}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Comp>
    )
  }

  return (
    <button
      data-slot='button'
      data-variant={variant}
      data-size={size}
      data-loading={loading ? 'true' : undefined}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading && <Loader2 className='size-3.5 animate-spin' />}
      {children}
    </button>
  )
}

export { Button, buttonVariants }
