import { useId } from 'react'
import { type ReactTable, type RowData } from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { cn, getPageNumbers } from '@/lib/utils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type DataTableFeatures } from './features'

type DataTablePaginationProps<TData extends RowData> = {
  table: ReactTable<DataTableFeatures, TData>
  entityLabel?: string
  className?: string
}

export function DataTablePagination<TData extends RowData>({
  table,
  entityLabel = '条记录',
  className,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.state.pagination
  const currentPage = pageIndex + 1
  const totalPages = Math.max(1, table.getPageCount())
  const totalRows = table.getFilteredRowModel().rows.length
  const selectedCount = table.getFilteredSelectedRowModel().rows.length
  const pageNumbers = getPageNumbers(currentPage, totalPages)
  const rowsPerPageId = useId()

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 text-[13px] text-[var(--foreground-tertiary)]',
        className
      )}
    >
      <div className='tabular-nums'>
        {selectedCount > 0 ? (
          <>
            已选{' '}
            <b className='font-medium text-primary'>{selectedCount}</b> / 共{' '}
            <b className='font-medium text-[var(--foreground-strong)]'>
              {totalRows}
            </b>{' '}
            {entityLabel}
          </>
        ) : (
          <>
            共{' '}
            <b className='font-medium text-[var(--foreground-strong)]'>
              {totalRows}
            </b>{' '}
            {entityLabel}
          </>
        )}
      </div>

      <div className='flex flex-wrap items-center gap-4'>
        <div className='flex items-center gap-2'>
          <span id={rowsPerPageId} className='hidden sm:inline'>
            每页
          </span>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value))
            }}
          >
            <SelectTrigger
              size='sm'
              className='w-[84px] tabular-nums'
              aria-labelledby={rowsPerPageId}
            >
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent position='popper' align='end' side='top'>
              {[10, 20, 30, 50].map((size) => (
                <SelectItem
                  key={size}
                  value={`${size}`}
                  className='tabular-nums'
                >
                  {size} 条
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <span className='hidden tabular-nums sm:inline'>
          第 {currentPage} / {totalPages} 页
        </span>

        <div className='flex items-center gap-1.5'>
          <button
            type='button'
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            aria-label='首页'
            className='hidden size-8 place-items-center rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-colors hover:not-disabled:border-[var(--border-strong)] hover:not-disabled:bg-[var(--surface-hover)] hover:not-disabled:text-foreground disabled:opacity-42 sm:inline-grid'
          >
            <ChevronsLeft className='size-3.5' />
          </button>
          <button
            type='button'
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label='上一页'
            className='inline-grid size-8 place-items-center rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-colors hover:not-disabled:border-[var(--border-strong)] hover:not-disabled:bg-[var(--surface-hover)] hover:not-disabled:text-foreground disabled:opacity-42'
          >
            <ChevronLeft className='size-3.5' />
          </button>

          {pageNumbers.map((pageNumber, index) =>
            pageNumber === '...' ? (
              <span
                key={`dots-${index}`}
                aria-hidden='true'
                className='px-1 text-[var(--foreground-muted)]'
              >
                …
              </span>
            ) : (
              <button
                key={pageNumber}
                type='button'
                aria-current={currentPage === pageNumber ? 'true' : undefined}
                aria-label={`第 ${pageNumber} 页`}
                onClick={() => table.setPageIndex((pageNumber as number) - 1)}
                className={cn(
                  'inline-grid h-8 min-w-8 place-items-center rounded-[6px] border px-2 text-[13px] tabular-nums transition-colors',
                  currentPage === pageNumber
                    ? 'border-primary bg-primary font-medium text-primary-foreground'
                    : 'border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-hover)] hover:text-foreground'
                )}
              >
                {pageNumber}
              </button>
            )
          )}

          <button
            type='button'
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label='下一页'
            className='inline-grid size-8 place-items-center rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-colors hover:not-disabled:border-[var(--border-strong)] hover:not-disabled:bg-[var(--surface-hover)] hover:not-disabled:text-foreground disabled:opacity-42'
          >
            <ChevronRight className='size-3.5' />
          </button>
          <button
            type='button'
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
            aria-label='末页'
            className='hidden size-8 place-items-center rounded-[6px] border border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] transition-colors hover:not-disabled:border-[var(--border-strong)] hover:not-disabled:bg-[var(--surface-hover)] hover:not-disabled:text-foreground disabled:opacity-42 sm:inline-grid'
          >
            <ChevronsRight className='size-3.5' />
          </button>
        </div>
      </div>
    </div>
  )
}
