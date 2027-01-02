import { useEffect, useRef, useState } from 'react'
import { type ReactTable, type RowData } from '@tanstack/react-table'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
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
      const message = `已选 ${selectedCount} ${entityName}，底部批量操作栏已就绪。`
      queueMicrotask(() => setAnnouncement(message))
      const timer = window.setTimeout(() => setAnnouncement(''), 3000)
      return () => window.clearTimeout(timer)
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
          currentIndex <= 0 ? buttons.length - 1 : currentIndex - 1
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
        aria-label={`已选 ${selectedCount} ${entityName}批量操作`}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={cn(
          'fixed bottom-6 left-1/2 z-[35] -translate-x-1/2',
          'flex flex-wrap items-center gap-2 rounded-[12px] border border-[var(--surface-border)] bg-[var(--overlay)] px-3 py-2 shadow-[var(--shadow-bulk)]',
          'animate-in duration-200 fade-in-0 slide-in-from-bottom-2',
          'focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:outline-none'
        )}
      >
        <span className='inline-flex h-7 items-center gap-1.5 rounded-[6px] bg-[var(--primary-subtle)] px-2.5 text-[13px] font-medium whitespace-nowrap text-primary tabular-nums'>
          已选 <span>{selectedCount}</span> {entityName}
        </span>

        <div className='flex items-center gap-1.5'>{children}</div>

        <Button
          type='button'
          variant='ghost'
          size='xs'
          onClick={handleClearSelection}
        >
          取消
        </Button>
      </div>
    </>
  )
}
