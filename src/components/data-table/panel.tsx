import { useState } from 'react'
import {
  flexRender,
  type ReactTable,
  type RowData,
} from '@tanstack/react-table'
import { Inbox, RefreshCw, Rows3, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type TableDensity, useUiPrefsStore } from '@/stores/ui-prefs-store'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { type DataTableFeatures } from './features'
import { DataTablePagination } from './pagination'
import { DataTableViewOptions } from './view-options'

export type DataTableViewMode = 'data' | 'loading' | 'empty' | 'error'

export function DataTablePanel<TData extends RowData>({
  table,
  actions,
  entityLabel = '条记录',
  columnLabels,
  showStateSwitcher = false,
  emptyTitle = '当前筛选条件下暂无数据',
  emptyDescription = '可尝试调整筛选胶囊或清空搜索关键词',
  errorTitle = '数据台账加载失败',
  onResetFilters,
  onRefresh,
  className,
}: {
  table: ReactTable<DataTableFeatures, TData>
  actions?: React.ReactNode
  entityLabel?: string
  columnLabels?: Record<string, string>
  showStateSwitcher?: boolean
  emptyTitle?: string
  emptyDescription?: string
  errorTitle?: string
  onResetFilters?: () => void
  onRefresh?: () => void
  className?: string
}) {
  const [viewMode, setViewMode] = useState<DataTableViewMode>('data')
  const [refreshing, setRefreshing] = useState(false)
  const density = useUiPrefsStore((s) => s.density)
  const setDensity = useUiPrefsStore((s) => s.setDensity)

  const visibleColCount = Math.max(1, table.getVisibleLeafColumns().length)
  const rows = table.getRowModel().rows

  const handleRefresh = () => {
    setRefreshing(true)
    onRefresh?.()
    window.setTimeout(() => {
      setRefreshing(false)
      if (viewMode !== 'data') setViewMode('data')
    }, 480)
  }

  const effectiveMode: DataTableViewMode = refreshing ? 'loading' : viewMode

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] shadow-[var(--shadow-card)]',
        className
      )}
    >
      {/* 面板顶栏：左主写操作，右视图状态演示器 + 刷新 + 三档密度 + 列显隐 */}
      <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] px-4 py-3.5'>
        <div className='flex flex-wrap items-center gap-2'>{actions}</div>

        <div className='flex flex-wrap items-center gap-2'>
          {showStateSwitcher && (
            <Select
              value={viewMode}
              onValueChange={(v) => setViewMode(v as DataTableViewMode)}
            >
              <SelectTrigger
                size='sm'
                aria-label='演示视图状态'
                className='min-w-[138px]'
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align='end'>
                <SelectItem value='data'>视图：正常数据</SelectItem>
                <SelectItem value='loading'>视图：骨架加载</SelectItem>
                <SelectItem value='empty'>视图：空结果</SelectItem>
                <SelectItem value='error'>视图：异常重试</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type='button'
                variant='outline'
                size='icon-sm'
                aria-label='刷新列表'
                onClick={handleRefresh}
              >
                <RefreshCw
                  className={cn('size-3.5', refreshing && 'animate-spin')}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>刷新列表</TooltipContent>
          </Tooltip>

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button type='button' variant='outline' size='sm'>
                <Rows3 className='size-3.5' />
                密度
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-44'>
              <DropdownMenuLabel>表格内边距密度</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={density}
                onValueChange={(val) => setDensity(val as TableDensity)}
              >
                <DropdownMenuRadioItem value='compact' className='text-[13px]'>
                  紧凑（py 7px）
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value='default' className='text-[13px]'>
                  默认（py 12px）
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem
                  value='comfortable'
                  className='text-[13px]'
                >
                  宽松（py 16px）
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DataTableViewOptions table={table} columnLabels={columnLabels} />
        </div>
      </div>

      {/* 表格主体 */}
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className='hover:bg-transparent'
            >
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  colSpan={header.colSpan}
                  className={cn(
                    header.column.columnDef.meta?.className,
                    header.column.columnDef.meta?.thClassName
                  )}
                >
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>

        <TableBody>
          {effectiveMode === 'loading' ? (
            Array.from({ length: 6 }, (_, rowIdx) => (
              <TableRow key={`sk-${rowIdx}`} className='hover:bg-transparent'>
                {Array.from({ length: visibleColCount }, (_, colIdx) => (
                  <TableCell key={`sk-${rowIdx}-${colIdx}`}>
                    <div
                      className='gf-skeleton h-3.5'
                      style={{
                        width:
                          colIdx === 0
                            ? '16px'
                            : colIdx === 1
                              ? '196px'
                              : '76px',
                      }}
                    />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : effectiveMode === 'error' ? (
            <TableRow className='hover:bg-transparent'>
              <TableCell colSpan={visibleColCount} className='py-12'>
                <div className='flex flex-col items-center justify-center gap-2 text-center'>
                  <span className='mb-1 grid size-11 place-items-center rounded-[8px] bg-[var(--danger-bg)] text-[var(--danger-fg)]'>
                    <TriangleAlert className='size-5' />
                  </span>
                  <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                    {errorTitle}
                  </div>
                  <div className='text-[13px] text-[var(--foreground-tertiary)]'>
                    上游网关读取超时（GATEWAY_TIMEOUT）· trackId{' '}
                    <span className='font-mono'>trk_9f2c41ab</span>
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='mt-2'
                    onClick={() => setViewMode('data')}
                  >
                    <RefreshCw className='size-3.5' />
                    重试加载
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ) : effectiveMode === 'empty' || rows.length === 0 ? (
            <TableRow className='hover:bg-transparent'>
              <TableCell colSpan={visibleColCount} className='py-12'>
                <div className='flex flex-col items-center justify-center gap-2 text-center'>
                  <span className='mb-1 grid size-11 place-items-center rounded-[8px] bg-[var(--surface-muted)] text-[var(--foreground-muted)]'>
                    <Inbox className='size-5' />
                  </span>
                  <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                    {emptyTitle}
                  </div>
                  <div className='text-[13px] text-[var(--foreground-tertiary)]'>
                    {emptyDescription}
                  </div>
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='mt-2'
                    onClick={() => {
                      setViewMode('data')
                      table.resetColumnFilters()
                      table.setGlobalFilter('')
                      onResetFilters?.()
                    }}
                  >
                    重置全部筛选
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() && 'selected'}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      cell.column.columnDef.meta?.className,
                      cell.column.columnDef.meta?.tdClassName
                    )}
                  >
                    {flexRender(
                      cell.column.columnDef.cell,
                      cell.getContext()
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* 面板底栏：分页器 */}
      <div className='border-t border-[var(--row-border)] px-4 py-3'>
        <DataTablePagination table={table} entityLabel={entityLabel} />
      </div>
    </div>
  )
}
