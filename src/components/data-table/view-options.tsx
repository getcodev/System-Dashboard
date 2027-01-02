import { type ReactTable, type RowData } from '@tanstack/react-table'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { type DataTableFeatures } from './features'

const DEFAULT_COLUMN_LABELS: Record<string, string> = {
  planCode: '订阅套餐',
  state: '服务状态',
  resources: '站点 / 自媒体号',
  credits: '可用算力 (点)',
  expire: '到期日期',
  active: '最近活跃',
  col3: '核心规格',
  col4: '关联对象',
  col5: '指标 / 时间',
  statusText: '当前状态',
}

type DataTableViewOptionsProps<TData extends RowData> = {
  table: ReactTable<DataTableFeatures, TData>
  columnLabels?: Record<string, string>
}

export function DataTableViewOptions<TData extends RowData>({
  table,
  columnLabels,
}: DataTableViewOptionsProps<TData>) {
  const labels = { ...DEFAULT_COLUMN_LABELS, ...columnLabels }
  const hideableColumns = table
    .getAllColumns()
    .filter((column) => column.getCanHide() && column.id !== 'select' && column.id !== 'actions')

  if (hideableColumns.length === 0) return null

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' size='sm'>
          <SlidersHorizontal className='size-3.5' />
          列显隐
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-44'>
        <DropdownMenuLabel>切换显示列</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {hideableColumns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            className='text-[13px]'
            checked={column.getIsVisible()}
            onCheckedChange={(value) => column.toggleVisibility(!!value)}
          >
            {labels[column.id] || column.id}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => table.resetColumnVisibility()}
          className='text-xs text-[var(--foreground-tertiary)]'
        >
          <RotateCcw className='size-3.5' />
          恢复全部列
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
