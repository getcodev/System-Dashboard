import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Copy, ExternalLink, Eye, Pause, Play, Square } from 'lucide-react'
import { appMessage, copyToClipboard } from '@/lib/feedback'
import {
  type TaskRunStatus,
  useMockStore,
  type WebsiteBatchItem,
} from '@/mocks/mock-db'
import { CodeViewer } from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge, type StatusTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popconfirm } from '@/components/ui/popconfirm'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

const STATUS_META: Record<TaskRunStatus, { label: string; tone: StatusTone }> =
  {
    running: { label: '推送中', tone: 'info' },
    paused: { label: '已暂停', tone: 'warning' },
    completed: { label: '已完成', tone: 'success' },
    terminated: { label: '已终止', tone: 'danger' },
  }

export function WebsiteBatchesMonitor() {
  const batches = useMockStore((s) => s.websiteBatches)
  const setBatchStatus = useMockStore((s) => s.setWebsiteBatchStatus)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')
  const [activeBatch, setActiveBatch] = useState<WebsiteBatchItem | null>(null)

  const columns = useMemo<ColumnDef<DataTableFeatures, WebsiteBatchItem>[]>(
    () => [
      {
        accessorKey: 'batchUid',
        header: () => <span>批次号 / 归属客户</span>,
        cell: ({ row }) => {
          const b = row.original
          return (
            <div className='min-w-[200px]'>
              <div className='flex items-center gap-1.5 font-mono text-[13px] font-medium text-[var(--foreground-strong)] tabular-nums'>
                <span>{b.batchUid}</span>
                <button
                  type='button'
                  onClick={() =>
                    void copyToClipboard(b.batchUid, `已复制批次号 ${b.batchUid}`)
                  }
                  className='text-primary hover:underline'
                >
                  <Copy className='size-3' />
                </button>
              </div>
              <div className='mt-0.5 text-xs text-[var(--foreground-muted)]'>
                {b.customerName} ({b.customerId})
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'targetSite',
        header: () => <span>CMS 通道 / 目标站点与栏目</span>,
        cell: ({ row }) => {
          const b = row.original
          return (
            <div className='min-w-[220px]'>
              <div className='flex items-center gap-1.5'>
                <Badge variant='info'>{b.cmsVendor}</Badge>
                <span className='font-mono text-xs text-foreground'>
                  {b.targetSite}
                </span>
              </div>
              <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                栏目：{b.targetCategory}
              </div>
            </div>
          )
        },
      },
      {
        id: 'counts',
        header: () => (
          <span className='block text-end'>计划 / 生成 / 待审 / 发布 / 失败</span>
        ),
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => {
          const b = row.original
          return (
            <span className='font-mono text-xs tabular-nums'>
              {b.plannedCount} / {b.generatedCount} / {b.pendingReviewCount} /{' '}
              <span className='text-[var(--success-fg)]'>
                {b.publishedCount}
              </span>{' '}
              /{' '}
              <span
                className={
                  b.failedCount > 0
                    ? 'font-medium text-[var(--danger-fg)]'
                    : 'text-[var(--foreground-muted)]'
                }
              >
                {b.failedCount}
              </span>
            </span>
          )
        },
      },
      {
        accessorKey: 'nextRunAt',
        header: () => <span>下次执行</span>,
        meta: { className: 'ps-6 font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
            {row.original.nextRunAt}
          </span>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: () => <span>状态</span>,
        cell: ({ row }) => {
          const st = STATUS_META[row.original.status]
          return <StatusBadge tone={st.tone} label={st.label} />
        },
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>操作</span>,
        meta: {
          className:
            'sticky end-0 z-[1] bg-[var(--surface)] text-end shadow-[-1px_0_0_var(--row-border)]',
          thClassName:
            'sticky end-0 z-[2] bg-[var(--surface-muted)] text-end shadow-[-1px_0_0_var(--surface-border)]',
        },
        cell: ({ row }) => {
          const b = row.original
          return (
            <div className='inline-flex items-center gap-1.5'>
              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => setActiveBatch(b)}
              >
                <Eye className='size-3' />
                CMS 报文
              </Button>
              {b.status === 'running' && (
                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  onClick={() => {
                    setBatchStatus(b.id, 'paused')
                    appMessage.warning(`已暂停网站发布批次 ${b.batchUid}`)
                  }}
                >
                  <Pause className='size-3' />
                  暂停
                </Button>
              )}
              {b.status === 'paused' && (
                <Button
                  type='button'
                  variant='soft'
                  size='xs'
                  onClick={() => {
                    setBatchStatus(b.id, 'running')
                    appMessage.success(`已恢复网站发布批次 ${b.batchUid}`)
                  }}
                >
                  <Play className='size-3' />
                  恢复
                </Button>
              )}
              {(b.status === 'running' || b.status === 'paused') && (
                <Popconfirm
                  title={`终止批次 ${b.batchUid}？`}
                  variant='destructive'
                  onConfirm={() => {
                    setBatchStatus(b.id, 'terminated')
                    appMessage.success(`已终止批次 ${b.batchUid}`)
                  }}
                >
                  <Button type='button' variant='danger-soft' size='xs'>
                    <Square className='size-3' />
                  </Button>
                </Popconfirm>
              )}
            </div>
          )
        },
      },
    ],
    [setBatchStatus]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: batches,
    columns,
    state: { sorting, pagination, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  return (
    <>
      <TopBar section='文章任务监控' title='网站发布批次' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索批次号 WB-*、站点域名或客户...'
          statusTabs={{
            columnId: 'status',
            options: [
              { value: 'all', label: '全部批次', count: batches.length },
              {
                value: 'running',
                label: '推送中',
                count: batches.filter((b) => b.status === 'running').length,
                dotColor: 'var(--info)',
              },
              {
                value: 'paused',
                label: '已暂停',
                count: batches.filter((b) => b.status === 'paused').length,
                dotColor: 'var(--warning)',
              },
              {
                value: 'completed',
                label: '已完成',
                count: batches.filter((b) => b.status === 'completed').length,
                dotColor: 'var(--success)',
              },
            ],
          }}
        />
        <DataTablePanel table={table} entityLabel='个官网发布批次' />
      </Main>

      <Sheet
        open={Boolean(activeBatch)}
        onOpenChange={(o) => !o && setActiveBatch(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {activeBatch && (
            <>
              <SheetHeader>
                <SheetTitle>
                  CMS 推送回执检视 · {activeBatch.batchUid}
                </SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <dl className='grid grid-cols-2 gap-3.5 text-sm'>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      建站适配器
                    </dt>
                    <dd className='mt-0.5 font-medium'>
                      {activeBatch.cmsVendor}
                    </dd>
                  </div>
                  <div>
                    <dt className='text-xs text-[var(--foreground-tertiary)]'>
                      远端文章 ID
                    </dt>
                    <dd className='mt-0.5 font-mono'>
                      {activeBatch.remoteArticleId || '— (请求被拦截)'}
                    </dd>
                  </div>
                  {activeBatch.remoteUrl && (
                    <div className='col-span-2'>
                      <dt className='text-xs text-[var(--foreground-tertiary)]'>
                        线上落地 URL
                      </dt>
                      <dd className='mt-0.5 flex items-center gap-1.5 font-mono text-xs text-primary'>
                        <span>{activeBatch.remoteUrl}</span>
                        <ExternalLink className='size-3.5' />
                      </dd>
                    </div>
                  )}
                </dl>

                <CodeViewer
                  title={`${activeBatch.cmsVendor} · webhook-response.json`}
                  statusBadge={`HTTP ${activeBatch.httpStatus}`}
                  statusTone={activeBatch.httpStatus === 200 ? 'ok' : 'error'}
                  code={activeBatch.lastPayloadJson}
                />
              </div>
              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setActiveBatch(null)}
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
