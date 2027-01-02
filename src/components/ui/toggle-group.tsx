import * as React from 'react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const toggleGroupVariants = cva(
  'inline-flex items-center rounded-[8px] transition-colors',
  {
    variants: {
      variant: {
        segmented:
          'border border-[var(--row-border)] bg-[var(--surface-muted)] p-0.5 gap-0.5',
        outline: 'gap-1.5 bg-transparent',
      },
      size: {
        xs: 'min-h-7',
        sm: 'min-h-8',
        default: 'min-h-9',
      },
    },
    defaultVariants: {
      variant: 'segmented',
      size: 'sm',
    },
  }
)

const toggleGroupItemVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-normal text-[var(--foreground-tertiary)] outline-none transition-[color,background-color,border-color,box-shadow] duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:pointer-events-none disabled:opacity-45 tabular-nums select-none',
  {
    variants: {
      variant: {
        segmented:
          'rounded-[6px] data-[state=on]:bg-[var(--surface)] data-[state=on]:font-medium data-[state=on]:text-primary data-[state=on]:shadow-[0_1px_2px_rgba(15,23,42,0.07)]',
        outline:
          'rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] data-[state=on]:border-primary data-[state=on]:bg-[var(--primary-subtle)] data-[state=on]:font-medium data-[state=on]:text-primary',
      },
      size: {
        xs: 'h-6 px-2.5 text-xs',
        sm: 'h-7 px-3 text-[13px]',
        default: 'h-8 px-3.5 text-[13px]',
      },
    },
    defaultVariants: {
      variant: 'segmented',
      size: 'sm',
    },
  }
)

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleGroupVariants>
>({
  size: 'sm',
  variant: 'segmented',
})

function ToggleGroup({
  className,
  variant = 'segmented',
  size = 'sm',
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleGroupVariants>) {
  return (
    <ToggleGroupPrimitive.Root
      data-slot='toggle-group'
      data-variant={variant}
      data-size={size}
      className={cn(toggleGroupVariants({ variant, size }), className)}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size }}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> &
  VariantProps<typeof toggleGroupItemVariants>) {
  const ctx = React.useContext(ToggleGroupContext)
  return (
    <ToggleGroupPrimitive.Item
      data-slot='toggle-group-item'
      className={cn(
        toggleGroupItemVariants({
          variant: variant || ctx.variant,
          size: size || ctx.size,
        }),
        className
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  )
}

export { ToggleGroup, ToggleGroupItem }
