import { useEffect, useRef, useState } from 'react'
import { type ReactTable, type RowData } from '@tanstack/react-table'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { type DataTableFeatures } from './features'

type DataTableBulkActionsProps<TData extends RowData> = {
  table: ReactTable<DataTableFeatures, TData>
  entityName: string
  children: React.ReactNode
}

export function DataTableBulkActions<TData extends RowData>({
  table,
  entityName,
  children,
}: DataTableBulkActionsProps<TData>): React.ReactNode | null {
  const selectedRows = table.getFilteredSelectedRowModel().rows
  const selectedCount = selectedRows.length
  const toolbarRef = useRef<HTMLDivElement>(null)
  const [announcement, setAnnouncement] = useState('')

  useEffect(() => {
    if (selectedCount > 0) {
      const message = `已选中 ${selectedCount} 项${entityName}，可执行底部批量操作。`
      queueMicrotask(() => {
        setAnnouncement(message)
      })
      const timer = setTimeout(() => setAnnouncement(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [selectedCount, entityName])

  const handleClearSelection = () => {
    table.resetRowSelection()
  }

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const buttons = toolbarRef.current?.querySelectorAll('button')
    if (!buttons) return

    const currentIndex = Array.from(buttons).findIndex(
      (button) => button === document.activeElement
    )

    switch (event.key) {
      case 'ArrowRight': {
        event.preventDefault()
        const nextIndex = (currentIndex + 1) % buttons.length
        buttons[nextIndex]?.focus()
        break
      }
      case 'ArrowLeft': {
        event.preventDefault()
        const prevIndex =
          currentIndex === 0 ? buttons.length - 1 : currentIndex - 1
        buttons[prevIndex]?.focus()
        break
      }
      case 'Escape': {
        const target = event.target as HTMLElement
        const activeElement = document.activeElement as HTMLElement
        const isFromDropdown =
          target?.closest('[data-slot="dropdown-menu-trigger"]') ||
          activeElement?.closest('[data-slot="dropdown-menu-trigger"]') ||
          activeElement?.closest('[data-slot="dropdown-menu-content"]') ||
          target?.closest('[data-slot="dropdown-menu-content"]')

        if (isFromDropdown) return
        event.preventDefault()
        handleClearSelection()
        break
      }
    }
  }

  if (selectedCount === 0) {
    return null
  }

  return (
    <>
      <div
        aria-live='polite'
        aria-atomic='true'
        className='sr-only'
        role='status'
      >
        {announcement}
      </div>

      <div
        ref={toolbarRef}
        role='toolbar'
        aria-label={`已选 ${selectedCount} 项${entityName}批量操作栏`}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl',
          'transition-all duration-200 ease-out',
          'focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none'
        )}
      >
        <div
          className={cn(
            'px-3 py-2 shadow-lg',
            'rounded-xl border border-border/90',
            'bg-background/95 backdrop-blur-md',
            'flex items-center gap-x-2.5 text-xs'
          )}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant='outline'
                size='icon'
                onClick={handleClearSelection}
                className='size-6 rounded-full'
                aria-label='清空勾选'
              >
                <X className='size-3.5' />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>清空勾选 (Esc)</p>
            </TooltipContent>
          </Tooltip>

          <Separator
            className='data-[orientation=vertical]:h-4'
            orientation='vertical'
            aria-hidden='true'
          />

          <div className='flex items-center gap-x-1.5 text-xs'>
            <span className='text-muted-foreground'>已选</span>
            <Badge
              variant='default'
              className='h-5 min-w-6 justify-center rounded-md px-1.5 font-mono text-[11px] tabular-nums'
            >
              {selectedCount}
            </Badge>
            <span className='hidden text-muted-foreground sm:inline'>
              项{entityName}
            </span>
          </div>

          <Separator
            className='data-[orientation=vertical]:h-4'
            orientation='vertical'
            aria-hidden='true'
          />

          <div className='flex items-center gap-x-1.5'>{children}</div>
        </div>
      </div>
    </>
  )
}
