import * as React from 'react'
import { cn } from 'cn'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'flex field-sizing-content min-h-[84px] w-full rounded-[8px] border border-[var(--input)] bg-[var(--surface)] px-3 py-2 text-sm leading-[22px] text-foreground transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-[var(--foreground-muted)] hover:not-disabled:border-[var(--border-strong)] focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-[var(--ring)] disabled:cursor-not-allowed disabled:bg-[var(--surface-muted)] disabled:opacity-60 aria-invalid:border-[var(--danger)] aria-invalid:ring-[3px] aria-invalid:ring-[var(--danger-border)]',
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
