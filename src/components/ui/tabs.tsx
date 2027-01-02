import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from 'cn'
import { Tabs as TabsPrimitive } from 'radix-ui'

function Tabs({
  className,
  orientation = 'horizontal',
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot='tabs'
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        'group/tabs flex gap-2 data-[orientation=horizontal]:flex-col',
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  'group/tabs-list inline-flex items-center text-[var(--foreground-tertiary)] group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col',
  {
    variants: {
      variant: {
        default:
          'h-8 w-fit justify-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5',
        line: 'h-9 w-fit gap-1 rounded-none bg-transparent p-0',
        underline:
          'relative h-10 w-full justify-start gap-6 rounded-none border-b border-[var(--surface-border)] bg-transparent p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

function TabsList({
  className,
  variant = 'default',
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> &
  VariantProps<typeof tabsListVariants>) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const [ink, setInk] = React.useState<{
    left: number
    width: number
    ready: boolean
    visible: boolean
  }>({ left: 0, width: 0, ready: false, visible: false })

  React.useLayoutEffect(() => {
    if (variant !== 'underline') return
    const el = listRef.current
    if (!el) return

    let rafId = 0
    const sync = (enableTransition: boolean) => {
      const active = el.querySelector<HTMLElement>(
        '[data-slot="tabs-trigger"][data-state="active"]'
      )
      if (!active) {
        setInk((prev) => ({ ...prev, visible: false }))
        return
      }
      const nextLeft = active.offsetLeft
      const nextWidth = active.offsetWidth
      setInk((prev) => ({
        left: nextLeft,
        width: nextWidth,
        visible: true,
        ready: enableTransition ? true : prev.ready,
      }))
    }

    sync(false)
    rafId = requestAnimationFrame(() => {
      setInk((prev) => (prev.ready ? prev : { ...prev, ready: true }))
    })

    const mo = new MutationObserver(() => sync(true))
    mo.observe(el, {
      subtree: true,
      attributes: true,
      attributeFilter: ['data-state'],
    })

    const ro = new ResizeObserver(() => sync(false))
    ro.observe(el)

    return () => {
      cancelAnimationFrame(rafId)
      mo.disconnect()
      ro.disconnect()
    }
  }, [variant])

  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot='tabs-list'
      data-variant={variant}
      className={cn(tabsListVariants({ variant }), className)}
      {...props}
    >
      {children}
      {variant === 'underline' && ink.visible && (
        <span
          aria-hidden='true'
          style={{
            width: `${ink.width}px`,
            transform: `translate3d(${ink.left}px, 0, 0)`,
          }}
          className={cn(
            'pointer-events-none absolute -bottom-px left-0 h-0.5 rounded-full bg-primary',
            ink.ready
              ? 'transition-[transform,width] duration-[220ms] ease-[var(--ease-standard)]'
              : 'transition-none'
          )}
        />
      )}
    </TabsPrimitive.List>
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot='tabs-trigger'
      className={cn(
        "relative inline-flex items-center justify-center gap-1.5 text-sm font-normal whitespace-nowrap text-[var(--foreground-tertiary)] transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:pointer-events-none disabled:opacity-50 data-[state=active]:font-medium [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'group-data-[variant=default]/tabs-list:h-full group-data-[variant=default]/tabs-list:flex-1 group-data-[variant=default]/tabs-list:rounded-[6px] group-data-[variant=default]/tabs-list:px-3 group-data-[variant=default]/tabs-list:text-[13px] group-data-[variant=default]/tabs-list:data-[state=active]:bg-[var(--surface)] group-data-[variant=default]/tabs-list:data-[state=active]:text-foreground group-data-[variant=default]/tabs-list:data-[state=active]:shadow-[0_1px_2px_rgba(15,23,42,0.07)]',
        'group-data-[variant=line]/tabs-list:h-full group-data-[variant=line]/tabs-list:px-2.5 group-data-[variant=line]/tabs-list:data-[state=active]:text-primary',
        'group-data-[variant=underline]/tabs-list:h-full group-data-[variant=underline]/tabs-list:flex-none group-data-[variant=underline]/tabs-list:rounded-none group-data-[variant=underline]/tabs-list:bg-transparent group-data-[variant=underline]/tabs-list:px-0.5 group-data-[variant=underline]/tabs-list:data-[state=active]:text-primary',
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot='tabs-content'
      className={cn('gf-tab-enter-right flex-1 outline-none', className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
