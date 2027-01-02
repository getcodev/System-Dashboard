import { useMemo, useState } from 'react'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Copy, Eye, Pause, Play, Square } from 'lucide-react'
import { appMessage, copyToClipboard } from '@/lib/feedback'
import {
  type SelfMediaTaskItem,
  type TaskRunStatus,
  useMockStore,
} from '@/mocks/mock-db'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'
import {
  CodeViewer,
  type PipelineStepItem,
  PipelineSteps,
} from '@/components/biz'
import {
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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

const STATUS_MAP: Record<TaskRunStatus, { label: string; tone: StatusTone }> = {
  running: { label: '运行中', tone: 'info' },
  paused: { label: '已暂停', tone: 'warning' },
  completed: { label: '已完成', tone: 'success' },
  terminated: { label: '已终止', tone: 'danger' },
}

export function SelfMediaTasksMonitor() {
  const tasks = useMockStore((s) => s.selfMediaTasks)
  const setTaskStatus = useMockStore((s) => s.setSelfMediaTaskStatus)

  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = useState('')

  const [detailTask, setDetailTask] = useState<SelfMediaTaskItem | null>(null)
  const [selectedStep, setSelectedStep] = useState('s4')
  const [terminatingTask, setTerminatingTask] =
    useState<SelfMediaTaskItem | null>(null)

  const platformIconMap = useMemo(() => {
    const map: Record<string, { name: string; icon: string }> = {}
    SELF_MEDIA_PLATFORMS.forEach((p) => {
      map[p.key] = { name: p.name, icon: p.icon }
    })
    return map
  }, [])

  const columns = useMemo<ColumnDef<DataTableFeatures, SelfMediaTaskItem>[]>(
    () => [
      {
        accessorKey: 'taskUid',
        header: () => <span>任务单号 / 主题</span>,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className='min-w-[230px]'>
              <div className='font-medium text-[var(--foreground-strong)]'>
                {t.title}
              </div>
              <div className='mt-0.5 flex items-center gap-1.5 font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                <span>{t.taskUid}</span>
                <button
                  type='button'
                  onClick={() =>
                    void copyToClipboard(t.taskUid, `已复制任务号 ${t.taskUid}`)
                  }
                  className='inline-flex items-center text-primary hover:underline'
                >
                  <Copy className='size-3' />
                </button>
                <span>· {t.customerName}</span>
              </div>
            </div>
          )
        },
      },
      {
        accessorKey: 'dispatchMode',
        header: () => <span>分发模式 / 覆盖平台</span>,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className='space-y-1'>
              <Badge variant='neutral'>{t.dispatchMode}</Badge>
              <div className='flex items-center gap-1'>
                {t.platforms.map((pk) => {
                  const p = platformIconMap[pk]
                  return p ? (
                    <img
                      key={pk}
                      src={p.icon}
                      alt={p.name}
                      title={p.name}
                      className='size-4 rounded object-contain'
                    />
                  ) : null
                })}
              </div>
            </div>
          )
        },
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        id: 'progress',
        header: () => <span className='block text-end'>生成 / 发布 / 失败</span>,
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => {
          const t = row.original
          return (
            <span className='font-mono text-xs tabular-nums'>
              {t.generatedCount}/{t.plannedCount} ·{' '}
              <span className='text-[var(--success-fg)]'>
                {t.publishedCount}成
              </span>{' '}
              ·{' '}
              <span
                className={
                  t.failedCount > 0
                    ? 'font-medium text-[var(--danger-fg)]'
                    : 'text-[var(--foreground-muted)]'
                }
              >
                {t.failedCount}败
              </span>
            </span>
          )
        },
      },
      {
        accessorKey: 'nextRunAt',
        header: () => <span>排期与下次执行</span>,
        meta: { className: 'ps-6' },
        cell: ({ row }) => (
          <div>
            <div className='font-mono text-xs text-foreground tabular-nums'>
              {row.original.nextRunAt}
            </div>
            <div className='text-xs text-[var(--foreground-muted)]'>
              {row.original.modelPoolName}
            </div>
          </div>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: () => <span>状态</span>,
        cell: ({ row }) => {
          const st = STATUS_MAP[row.original.status]
          return <StatusBadge tone={st.tone} label={st.label} />
        },
        filterFn: (row, id, val) =>
          Array.isArray(val) && val.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <span className='block text-end'>干预控制</span>,
        meta: {
          className:
            'sticky end-0 z-[1] bg-[var(--surface)] text-end shadow-[-1px_0_0_var(--row-border)]',
          thClassName:
            'sticky end-0 z-[2] bg-[var(--surface-muted)] text-end shadow-[-1px_0_0_var(--surface-border)]',
        },
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className='inline-flex items-center gap-1.5'>
              <Button
                type='button'
                variant='outline'
                size='xs'
                onClick={() => {
                  setDetailTask(t)
                  setSelectedStep('s4')
                }}
              >
                <Eye className='size-3' />
                全链路回执
              </Button>

              {t.status === 'running' && (
                <Popconfirm
                  title={`暂停自媒体任务 ${t.taskUid}？`}
                  description='暂停后未执行排期将挂起，已发出文章不受影响。'
                  onConfirm={() => {
                    setTaskStatus(t.id, 'paused')
                    appMessage.warning(`已暂停任务 ${t.taskUid}`)
                  }}
                >
                  <Button type='button' variant='outline' size='xs'>
                    <Pause className='size-3' />
                    暂停
                  </Button>
                </Popconfirm>
              )}

              {t.status === 'paused' && (
                <Button
                  type='button'
                  variant='soft'
                  size='xs'
                  onClick={() => {
                    setTaskStatus(t.id, 'running')
                    appMessage.success(`已恢复调度任务 ${t.taskUid}`)
                  }}
                >
                  <Play className='size-3' />
                  恢复
                </Button>
              )}

              {(t.status === 'running' || t.status === 'paused') && (
                <Button
                  type='button'
                  variant='danger-soft'
                  size='xs'
                  onClick={() => setTerminatingTask(t)}
                >
                  <Square className='size-3' />
                  终止
                </Button>
              )}
            </div>
          )
        },
      },
    ],
    [platformIconMap, setTaskStatus]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: tasks,
    columns,
    state: { sorting, pagination, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
  })

  const statusTabs = useMemo(
    () => [
      { value: 'all', label: '全部', count: tasks.length },
      {
        value: 'running',
        label: '运行中',
        count: tasks.filter((t) => t.status === 'running').length,
        dotColor: 'var(--info)',
      },
      {
        value: 'paused',
        label: '已暂停',
        count: tasks.filter((t) => t.status === 'paused').length,
        dotColor: 'var(--warning)',
      },
      {
        value: 'completed',
        label: '已完成',
        count: tasks.filter((t) => t.status === 'completed').length,
        dotColor: 'var(--success)',
      },
      {
        value: 'terminated',
        label: '已终止',
        count: tasks.filter((t) => t.status === 'terminated').length,
        dotColor: 'var(--danger)',
      },
    ],
    [tasks]
  )

  const detailSteps: PipelineStepItem[] = detailTask
    ? [
        { id: 's1', title: '词库组合', durationLabel: '12 ms', status: 'done' },
        {
          id: 's2',
          title: '模型生成',
          durationLabel: '1.14 s',
          status: 'done',
        },
        { id: 's3', title: 'OSS 转存', durationLabel: '58 ms', status: 'done' },
        {
          id: 's4',
          title: '自媒体投递',
          durationLabel: detailTask.failedCount > 0 ? '部分异常' : '380 ms',
          status: detailTask.failedCount > 0 ? 'error' : 'done',
        },
      ]
    : []

  return (
    <>
      <TopBar section='文章任务监控' title='自媒体发布任务' />
      <Main>
        <DataTableFilterCard
          table={table}
          searchPlaceholder='搜索任务号 SMT-*、客户名称或专题...'
          statusTabs={{ columnId: 'status', options: statusTabs }}
          filters={[
            {
              columnId: 'dispatchMode',
              title: '分发模式',
              options: [
                { label: '平台差异化改写', value: '平台差异化改写' },
                { label: '矩阵广播', value: '矩阵广播' },
              ],
            },
          ]}
        />
        <DataTablePanel table={table} entityLabel='个自媒体任务' />
      </Main>

      {/* 任务全链路监控详情抽屉（PipelineSteps + CodeViewer） */}
      <Sheet
        open={Boolean(detailTask)}
        onOpenChange={(o) => !o && setDetailTask(null)}
      >
        <SheetContent size='lg' className='flex flex-col'>
          {detailTask && (
            <>
              <SheetHeader>
                <SheetTitle>
                  任务全链路回执 · {detailTask.taskUid}
                </SheetTitle>
              </SheetHeader>

              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='text-[13px] text-[var(--foreground-secondary)]'>
                  归属租户：<b className='font-medium text-foreground'>{detailTask.customerName}</b> · 路由池：{detailTask.modelPoolName}
                </div>

                <PipelineSteps
                  steps={detailSteps}
                  selectedId={selectedStep}
                  onSelect={setSelectedStep}
                />

                <CodeViewer
                  title={`${detailTask.taskUid} · ${selectedStep}-receipt.json`}
                  statusBadge={
                    selectedStep === 's4' && detailTask.failedCount > 0
                      ? '401 AUTH_EXPIRED'
                      : '200 OK'
                  }
                  statusTone={
                    selectedStep === 's4' && detailTask.failedCount > 0
                      ? 'error'
                      : 'ok'
                  }
                  code={JSON.stringify(
                    {
                      taskUid: detailTask.taskUid,
                      customer: detailTask.customerName,
                      stage: selectedStep,
                      dispatchMode: detailTask.dispatchMode,
                      platforms: detailTask.platforms,
                      published: detailTask.publishedCount,
                      failed: detailTask.failedCount,
                      diagnosticNote:
                        detailTask.lastError ||
                        '全部子任务投递回执正常，预冻结算力已幂等实扣结算',
                    },
                    null,
                    2
                  )}
                />
              </div>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setDetailTask(null)}
                >
                  关闭抽屉
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={Boolean(terminatingTask)}
        onOpenChange={(o) => !o && setTerminatingTask(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              确认强制终止任务 {terminatingTask?.taskUid}？
            </AlertDialogTitle>
            <AlertDialogDescription>
              强制终止将清空该批次尚未执行的待发排期，并自动解冻退回未消耗的预锁定算力。此操作不可恢复。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (terminatingTask) {
                  setTaskStatus(terminatingTask.id, 'terminated')
                  appMessage.success(
                    `已强制终止 ${terminatingTask.taskUid} 并退回未用预冻结算力`
                  )
                }
                setTerminatingTask(null)
              }}
              className='bg-[var(--danger)] text-white hover:brightness-95'
            >
              确认强制终止
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
