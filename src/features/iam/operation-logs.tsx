import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Copy, Eye } from 'lucide-react'
import { copyToClipboard } from '@/lib/feedback'
import {
  type OperationLogItem,
  useMockStore,
} from '@/mocks/mock-db'
import {
  CodeViewer,
  createDefaultDateRange,
  DateRangePicker,
} from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

export function OperationLogsAudit() {
  const logs = useMockStore((s) => s.operationLogs)

  const [dateRange, setDateRange] = useState(() =>
    createDefaultDateRange('7d')
  )
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [activeLog, setActiveLog] = useState<OperationLogItem | null>(null)

  const columns = useMemo<ColumnDef<DataTableFeatures, OperationLogItem>[]>(
    () => [
      {
        accessorKey: 'time',
        header: () => <span>审计时间 / 操作人</span>,
        cell: ({ row }) => (
          <div>
            <div className='font-mono text-xs text-foreground tabular-nums'>
              {row.original.time}
            </div>
            <div className='text-xs text-[var(--foreground-tertiary)]'>
              {row.original.operator} · {row.original.role}
            </div>
          </div>
        ),
      },
      {
        id: 'module',
        accessorKey: 'module',
        header: () => <span>业务模块 / 动作摘要</span>,
        cell: ({ row }) => (
          <div className='max-w-[300px]'>
            <Badge variant='neutral'>{row.original.module}</Badge>
            <div className='mt-0.5 truncate text-[13px] text-[var(--foreground-strong)]'>
              {row.original.action}
            </div>
          </div>
        ),
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        id: 'method',
        accessorKey: 'method',
        header: () => <span>HTTP 方法 / 路由路径</span>,
        cell: ({ row }) => {
          const l = row.original
          const mTone =
            l.method === 'DELETE'
              ? 'danger'
              : l.method === 'POST'
                ? 'primary'
                : 'info'
          return (
            <div className='flex items-center gap-1.5 font-mono text-xs'>
              <Badge variant={mTone}>{l.method}</Badge>
              <span className='truncate text-[var(--foreground-secondary)]'>
                {l.path}
              </span>
            </div>
          )
        },
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        id: 'result',
        accessorKey: 'result',
        header: () => <span>状态码 / 耗时</span>,
        cell: ({ row }) => {
          const l = row.original
          return (
            <div className='flex items-center gap-2 font-mono text-xs tabular-nums'>
              <StatusBadge
                tone={l.result === 'success' ? 'success' : 'danger'}
                label={
                  l.result === 'success'
                    ? `${l.httpStatus} 成功`
                    : `${l.httpStatus} 红线阻断`
                }
              />
              <span className='text-[var(--foreground-muted)]'>
                {l.durationMs}ms
              </span>
            </div>
          )
        },
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        accessorKey: 'trackId',
        header: () => <span>追踪号 (trackId)</span>,
        cell: ({ row }) => (
          <button
            type='button'
            onClick={() =>
              void copyToClipboard(
                row.original.trackId,
                `已复制追踪号 ${row.original.trackId}`
              )
            }
            className='inline-flex items-center gap-1 font-mono text-xs text-primary hover:underline'
          >
            <span>{row.original.trackId}</span>
            <Copy className='size-3' />
          </button>
        ),
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>审计报文</span>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <Button
            type='button'
            variant='outline'
            size='xs'
            onClick={() => setActiveLog(row.original)}
          >
            <Eye className='size-3' />
            报文详情
          </Button>
        ),
      },
    ],
    []
  )

  const table = useTable({
    features: dataTableFeatures,
    data: logs,
    columns,
    state: { sorting, pagination, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='权限与超管治理' title='操作日志审计' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索操作人、动作摘要、路径或 trackId...'
          statusTabs={{
            columnId: 'result',
            options: [
              { value: 'all', label: '全部记录', count: logs.length },
              {
                value: 'success',
                label: '执行成功',
                count: logs.filter((l) => l.result === 'success').length,
                dotColor: 'var(--success)',
              },
              {
                value: 'blocked',
                label: '红线阻断',
                count: logs.filter((l) => l.result === 'blocked').length,
                dotColor: 'var(--danger)',
              },
            ],
          }}
          filters={[
            {
              columnId: 'method',
              title: 'HTTP 方法',
              options: [
                { label: 'POST', value: 'POST' },
                { label: 'PUT', value: 'PUT' },
                { label: 'PATCH', value: 'PATCH' },
                { label: 'DELETE', value: 'DELETE' },
              ],
            },
          ]}
          extraRight={
            <DateRangePicker value={dateRange} onChange={setDateRange} />
          }
        />

        <DataTablePanel table={table} entityLabel='条安全审计流水' />
      </Main>

      <Sheet
        open={Boolean(activeLog)}
        onOpenChange={(o) => !o && setActiveLog(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {activeLog && (
            <>
              <SheetHeader>
                <SheetTitle>
                  审计请求载荷检视 · {activeLog.trackId}
                </SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='grid grid-cols-2 gap-3 text-xs'>
                  <div>
                    <span className='text-[var(--foreground-tertiary)]'>
                      操作人：
                    </span>
                    <b className='font-medium text-foreground'>
                      {activeLog.operator} ({activeLog.role})
                    </b>
                  </div>
                  <div>
                    <span className='text-[var(--foreground-tertiary)]'>
                      时间：
                    </span>
                    <span className='font-mono tabular-nums'>
                      {activeLog.time}
                    </span>
                  </div>
                </div>

                <CodeViewer
                  title={`${activeLog.method} ${activeLog.path}`}
                  statusBadge={`HTTP ${activeLog.httpStatus} · ${activeLog.durationMs}ms`}
                  statusTone={activeLog.result === 'success' ? 'ok' : 'error'}
                  code={activeLog.payloadJson}
                />
              </div>
              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setActiveLog(null)}
                >
                  关闭
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
