import { useId } from 'react'
import { type ReactTable, type RowData } from '@tanstack/react-table'
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { cn, getPageNumbers } from '@/lib/utils'
import { Button } from '@/components/ui/button'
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
  className?: string
}

export function DataTablePagination<TData extends RowData>({
  table,
  className,
}: DataTablePaginationProps<TData>) {
  const { pageIndex, pageSize } = table.state.pagination
  const currentPage = pageIndex + 1
  const totalPages = Math.max(1, table.getPageCount())
  const totalRows = table.getFilteredRowModel().rows.length
  const pageNumbers = getPageNumbers(currentPage, totalPages)
  const rowsPerPageId = useId()

  return (
    <div
      className={cn(
        'flex items-center justify-between overflow-clip px-1 text-xs',
        '@max-2xl/content:flex-col-reverse @max-2xl/content:gap-3',
        className
      )}
      style={{ overflowClipMargin: 1 }}
    >
      <div className='flex w-full items-center justify-between gap-4'>
        <div className='text-muted-foreground tabular-nums'>
          共 <strong className='font-semibold text-foreground'>{totalRows}</strong> 条记录
        </div>
        <div className='flex items-center gap-2'>
          <p id={rowsPerPageId} className='hidden text-muted-foreground sm:block'>
            每页
          </p>
          <Select
            value={`${pageSize}`}
            onValueChange={(value) => {
              table.setPageSize(Number(value))
            }}
          >
            <SelectTrigger
              className='h-8 w-18 text-xs tabular-nums'
              aria-labelledby={rowsPerPageId}
            >
              <SelectValue placeholder={pageSize} />
            </SelectTrigger>
            <SelectContent position='popper' align='start' side='top'>
              {[10, 20, 30, 50].map((size) => (
                <SelectItem key={size} value={`${size}`} className='text-xs tabular-nums'>
                  {size} 条
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className='flex items-center sm:space-x-4 lg:space-x-6'>
        <div className='hidden w-24 items-center justify-center text-muted-foreground tabular-nums sm:flex'>
          第 {currentPage} / {totalPages} 页
        </div>
        <div className='flex items-center space-x-1.5'>
          <Button
            variant='outline'
            className='size-8 p-0 @max-md/content:hidden'
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
          >
            <span className='sr-only'>首页</span>
            <ChevronsLeft className='h-3.5 w-3.5' />
          </Button>
          <Button
            variant='outline'
            className='size-8 p-0'
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <span className='sr-only'>上一页</span>
            <ChevronLeft className='h-3.5 w-3.5' />
          </Button>

          {pageNumbers.map((pageNumber, index) => (
            <div key={`${pageNumber}-${index}`} className='flex items-center'>
              {pageNumber === '...' ? (
                <span className='px-1 text-xs text-muted-foreground'>...</span>
              ) : (
                <Button
                  variant={currentPage === pageNumber ? 'default' : 'outline'}
                  className='h-8 min-w-8 px-2 text-xs tabular-nums'
                  onClick={() => table.setPageIndex((pageNumber as number) - 1)}
                  aria-label={`第 ${pageNumber} 页`}
                >
                  {pageNumber}
                </Button>
              )}
            </div>
          ))}

          <Button
            variant='outline'
            className='size-8 p-0'
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className='sr-only'>下一页</span>
            <ChevronRight className='h-3.5 w-3.5' />
          </Button>
          <Button
            variant='outline'
            className='size-8 p-0 @max-md/content:hidden'
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
          >
            <span className='sr-only'>末页</span>
            <ChevronsRight className='h-3.5 w-3.5' />
          </Button>
        </div>
      </div>
    </div>
  )
}
