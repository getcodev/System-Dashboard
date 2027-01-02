import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Eye,
  Laptop,
  MoreHorizontal,
  PauseCircle,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  StopCircle,
} from 'lucide-react'
import {
  type AdminPlatformAccountItem,
  type AdminSelfMediaTaskDetail,
  type AdminSelfMediaTaskItem,
  type AdminWebsiteTaskDetail,
  type AdminWebsiteTaskItem,
} from '@/contracts/admin-dto'
import { appMessage } from '@/lib/feedback'
import {
  extractAvatarChar,
  formatDateTime,
  formatRelativeTime,
} from '@/lib/formatters'
import { getPlatformIcon, getPlatformName } from '@/lib/platform-icons'
import {
  notifyAdminError,
  tasksAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import { NumberStepper } from '@/components/biz'
import {
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge, type StatusTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const QUEUE_STATE_LABELS: Record<string, string> = {
  pending_generate: '待 AI 生成',
  generating: '生成推理中',
  pending_review: '待客户审稿',
  pending_publish: '待推送分发',
  publishing: '平台推送中',
  succeeded: '已发布成功',
  generate_failed: '生成失败',
  publish_failed: '推送失败',
  cancelled: '已终止取消',
  unknown: '响应未决 (防重保护)',
}

const TASK_STATUS_META: Record<string, { label: string; tone: StatusTone }> = {
  running: { label: '执行中', tone: 'info' },
  paused: { label: '已暂停', tone: 'warning' },
  finished: { label: '已完成', tone: 'success' },
  stopped: { label: '已终止', tone: 'neutral' },
  cancelled: { label: '已终止', tone: 'neutral' },
}

function shortCustomerLabel(companyName: string | null, username: string) {
  if (companyName && companyName.trim()) {
    return companyName
      .trim()
      .replace(/(股份有限公司|有限责任公司|有限公司)$/, '')
  }
  return `@${username}`
}

export function ArticleTasksMonitor() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/article-tasks/' })
  const canControl = useHasAdminPerm('system:article-tasks:control')

  const activeTab = search.tab || 'self-media'

  const [smList, setSmList] = useState<AdminSelfMediaTaskItem[]>([])
  const [webList, setWebList] = useState<AdminWebsiteTaskItem[]>([])
  const [accList, setAccList] = useState<AdminPlatformAccountItem[]>([])

  const [smDetail, setSmDetail] = useState<AdminSelfMediaTaskDetail | null>(
    null
  )
  const [webDetail, setWebDetail] = useState<AdminWebsiteTaskDetail | null>(
    null
  )

  const loadAll = useCallback(async () => {
    try {
      const [smRes, webRes, accRes] = await Promise.all([
        tasksAdminService.listSelfMedia({ page: 1, pageSize: 100 }),
        tasksAdminService.listWebsite({ page: 1, pageSize: 100 }),
        tasksAdminService.listAccounts({ page: 1, pageSize: 100 }),
      ])
      setSmList(smRes.list)
      setWebList(webRes.list)
      setAccList(accRes.list)
    } catch (err) {
      notifyAdminError(err, '加载文章任务监控数据失败')
    }
  }, [])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  const switchTab = (next: 'self-media' | 'website' | 'accounts') => {
    void navigate({
      to: '/article-tasks',
      search: { tab: next },
      replace: true,
    })
  }

  /* ==================== Tab 1: 自媒体分发任务 7 列单行化 ==================== */
  const smColumns = useMemo<
    ColumnDef<DataTableFeatures, AdminSelfMediaTaskItem>[]
  >(
    () => [
      {
        id: 'taskEntity',
        accessorFn: (r) =>
          `${r.name} ${r.taskUid} ${r.username} ${r.companyName || ''}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='任务名称 / 单号' />
        ),
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className='flex max-w-[268px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(t.name, '媒')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={async () => {
                    try {
                      const d = await tasksAdminService.getSelfMediaDetail(t.id)
                      setSmDetail(d)
                    } catch (err) {
                      notifyAdminError(err, '获取任务详情失败')
                    }
                  }}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {t.name}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {t.taskUid} · {t.modelPool.label}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'customer',
        accessorFn: (r) => shortCustomerLabel(r.companyName, r.username),
        header: () => <span>归属客户</span>,
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
                {shortCustomerLabel(
                  row.original.companyName,
                  row.original.username
                )}
              </span>
            </TooltipTrigger>
            <TooltipContent className='text-xs'>
              登录账号 @{row.original.username}
            </TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: 'platformsFilter',
        accessorFn: (r) => r.platforms.join(','),
        header: () => <span>目标渠道</span>,
        cell: ({ row }) => {
          const t = row.original
          const leadName = getPlatformName(t.platforms[0] || 'toutiao')
          const label =
            t.platforms.length > 1
              ? `${leadName}等 ${t.platforms.length} 平台`
              : leadName
          return (
            <HoverCard openDelay={130}>
              <HoverCardTrigger asChild>
                <div className='inline-flex cursor-default items-center gap-1.5 whitespace-nowrap'>
                  <Badge variant='info'>{label}</Badge>
                  <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    · {t.accountCount} 号
                  </span>
                </div>
              </HoverCardTrigger>
              <HoverCardContent className='w-52 p-3 text-xs'>
                <div className='mb-1.5 font-medium text-[var(--foreground-strong)]'>
                  覆盖自媒体平台
                </div>
                <div className='flex flex-wrap gap-1.5'>
                  {t.platforms.map((pf) => (
                    <Badge key={pf} variant='neutral'>
                      {getPlatformName(pf)}
                    </Badge>
                  ))}
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
        filterFn: (row, _id, value) => {
          if (!Array.isArray(value) || value.length === 0) return true
          return value.some((v) => row.original.platforms.includes(String(v)))
        },
      },
      {
        id: 'progress',
        accessorFn: (r) => r.publishedCount,
        header: () => <span>履约进度</span>,
        cell: ({ row }) => {
          const t = row.original
          const pct = Math.min(
            100,
            Math.round((t.publishedCount / Math.max(1, t.totalArticles)) * 100)
          )
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <div className='inline-flex cursor-default items-center gap-2 whitespace-nowrap'>
                  <Progress
                    value={pct}
                    tone={t.failedCount > 0 ? 'warning' : 'primary'}
                    className='h-1.5 w-11'
                  />
                  <span className='border-b border-dashed border-[var(--foreground-muted)]/40 font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                    {t.publishedCount}/{t.totalArticles} 篇
                  </span>
                </div>
              </HoverCardTrigger>
              <HoverCardContent align='start' className='w-60 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  9 态分发队列实时分布
                </div>
                <dl className='space-y-1'>
                  {Object.entries(t.queueCounts).map(([k, cnt]) => (
                    <div key={k} className='flex justify-between'>
                      <dt className='text-[var(--foreground-tertiary)]'>
                        {QUEUE_STATE_LABELS[k] || k}
                      </dt>
                      <dd className='font-mono font-medium tabular-nums'>
                        {cnt}
                      </dd>
                    </div>
                  ))}
                </dl>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'status',
        header: () => <span>运行状态</span>,
        cell: ({ row }) => {
          const st = TASK_STATUS_META[row.original.status] || {
            label: row.original.status,
            tone: 'neutral' as const,
          }
          return (
            <span className='whitespace-nowrap'>
              <StatusBadge tone={st.tone} label={st.label} />
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'createdAt',
        header: () => <span>创建时间</span>,
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
                {formatRelativeTime(row.original.createdAt)}
              </span>
            </TooltipTrigger>
            <TooltipContent className='text-xs'>
              创建于 {formatDateTime(row.original.createdAt)} ·{' '}
              {row.original.scheduleText}
            </TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: 'modelScope',
        accessorFn: (r) => r.modelPool.scope,
        header: () => <span>模型池来源</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap'>
            {row.original.modelPool.label}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const task = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={async () => {
                  try {
                    const d = await tasksAdminService.getSelfMediaDetail(
                      task.id
                    )
                    setSmDetail(d)
                  } catch (err) {
                    notifyAdminError(err, '获取任务详情失败')
                  }
                }}
              >
                详情
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='更多管控'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={async () => {
                      const d = await tasksAdminService.getSelfMediaDetail(
                        task.id
                      )
                      setSmDetail(d)
                    }}
                  >
                    <Eye className='size-3.5' />
                    查看子文章回执明细
                  </DropdownMenuItem>
                  {canControl && task.status === 'running' && (
                    <DropdownMenuItem
                      onClick={async () => {
                        await tasksAdminService.controlSelfMedia(
                          task.id,
                          'pause'
                        )
                        appMessage.success(`已暂停任务「${task.name}」`)
                        await loadAll()
                      }}
                    >
                      <PauseCircle className='size-3.5' />
                      暂停任务队列
                    </DropdownMenuItem>
                  )}
                  {canControl &&
                    (task.status === 'running' || task.status === 'paused') && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await tasksAdminService.controlSelfMedia(
                              task.id,
                              'stop'
                            )
                            appMessage.success(`已终止任务「${task.name}」`)
                            await loadAll()
                          }}
                        >
                          <StopCircle className='size-3.5' />
                          终止任务
                        </DropdownMenuItem>
                      </>
                    )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [canControl, loadAll]
  )

  const smTable = useTable({
    features: dataTableFeatures,
    data: smList,
    columns: smColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { modelScope: false },
    },
  })

  /* ==================== Tab 2: 官网发布批次 7 列单行化 ==================== */
  const webColumns = useMemo<
    ColumnDef<DataTableFeatures, AdminWebsiteTaskItem>[]
  >(
    () => [
      {
        id: 'batchEntity',
        accessorFn: (r) =>
          `${r.name} ${r.batchUid} ${r.username} ${r.companyName || ''}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='任务名称 / 单号' />
        ),
        cell: ({ row }) => {
          const b = row.original
          return (
            <div className='flex max-w-[268px] min-w-[210px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(b.name, '站')}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={async () => {
                    try {
                      const d = await tasksAdminService.getWebsiteDetail(b.id)
                      setWebDetail(d)
                    } catch (err) {
                      notifyAdminError(err, '获取批次详情失败')
                    }
                  }}
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {b.name}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {b.batchUid} · {b.modelPool.label}
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'customer',
        accessorFn: (r) => shortCustomerLabel(r.companyName, r.username),
        header: () => <span>归属客户</span>,
        cell: ({ row }) => (
          <span className='text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
            {shortCustomerLabel(
              row.original.companyName,
              row.original.username
            )}
          </span>
        ),
      },
      {
        accessorKey: 'channel',
        header: () => <span>目标渠道</span>,
        cell: ({ row }) => {
          const b = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <div className='inline-flex cursor-default items-center gap-1.5 whitespace-nowrap'>
                  {b.channel === 'server' ? (
                    <Badge variant='primary'>
                      <Server className='size-3' />
                      云端直推
                    </Badge>
                  ) : (
                    <Badge variant='info'>
                      <Laptop className='size-3' />
                      桌面执行器
                    </Badge>
                  )}
                  <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                    · {b.targetCount} 站
                  </span>
                </div>
              </HoverCardTrigger>
              <HoverCardContent className='w-60 p-3 text-xs'>
                <div className='mb-1.5 font-medium text-[var(--foreground-strong)]'>
                  覆盖目标企业站点
                </div>
                <div className='space-y-1 text-[var(--foreground-secondary)]'>
                  {b.targetNames.map((nm) => (
                    <div key={nm}>· {nm}</div>
                  ))}
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'progress',
        accessorFn: (r) => r.publishedCount,
        header: () => <span>履约进度</span>,
        cell: ({ row }) => {
          const b = row.original
          const unknownCnt = b.queueCounts.unknown || 0
          const pct = Math.min(
            100,
            Math.round(
              (b.publishedCount / Math.max(1, b.plannedArticleCount)) * 100
            )
          )
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <div className='inline-flex cursor-default items-center gap-2 whitespace-nowrap'>
                  <Progress
                    value={pct}
                    tone={unknownCnt > 0 ? 'warning' : 'primary'}
                    className='h-1.5 w-11'
                  />
                  <span className='border-b border-dashed border-[var(--foreground-muted)]/40 font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                    {b.publishedCount}/{b.plannedArticleCount} 篇
                  </span>
                </div>
              </HoverCardTrigger>
              <HoverCardContent align='start' className='w-64 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  官网发布状态分布与防重保护
                </div>
                <dl className='space-y-1'>
                  {Object.entries(b.queueCounts).map(([k, cnt]) => (
                    <div key={k} className='flex justify-between'>
                      <dt className='text-[var(--foreground-tertiary)]'>
                        {QUEUE_STATE_LABELS[k] || k}
                      </dt>
                      <dd className='font-mono font-medium tabular-nums'>
                        {cnt}
                      </dd>
                    </div>
                  ))}
                </dl>
                {unknownCnt > 0 && (
                  <div className='mt-2 rounded-[6px] bg-[var(--warning-bg)] px-2 py-1.5 text-[11px] text-[var(--warning-fg)]'>
                    含 {unknownCnt} 条响应超时未决防重锁定记录，避免站点重复入库。
                  </div>
                )}
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'status',
        header: () => <span>运行状态</span>,
        cell: ({ row }) => {
          const st = TASK_STATUS_META[row.original.status] || {
            label: row.original.status,
            tone: 'neutral' as const,
          }
          return (
            <span className='whitespace-nowrap'>
              <StatusBadge tone={st.tone} label={st.label} />
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'createdAt',
        header: () => <span>创建时间</span>,
        cell: ({ row }) => (
          <span className='text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
            {formatRelativeTime(row.original.createdAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const batch = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={async () => {
                  const d = await tasksAdminService.getWebsiteDetail(batch.id)
                  setWebDetail(d)
                }}
              >
                详情
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button variant='ghost' size='icon-xs' aria-label='更多管控'>
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={async () => {
                      const d = await tasksAdminService.getWebsiteDetail(
                        batch.id
                      )
                      setWebDetail(d)
                    }}
                  >
                    <Eye className='size-3.5' />
                    查看批次文章回执
                  </DropdownMenuItem>
                  {canControl && batch.status === 'running' && (
                    <DropdownMenuItem
                      onClick={async () => {
                        await tasksAdminService.controlWebsite(
                          batch.id,
                          'pause'
                        )
                        appMessage.success(`已暂停官网批次「${batch.name}」`)
                        await loadAll()
                      }}
                    >
                      <PauseCircle className='size-3.5' />
                      暂停发布批次
                    </DropdownMenuItem>
                  )}
                  {canControl &&
                    (batch.status === 'running' ||
                      batch.status === 'paused') && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant='destructive'
                          onClick={async () => {
                            await tasksAdminService.controlWebsite(
                              batch.id,
                              'stop'
                            )
                            appMessage.success(`已终止官网批次「${batch.name}」`)
                            await loadAll()
                          }}
                        >
                          <StopCircle className='size-3.5' />
                          终止发布批次
                        </DropdownMenuItem>
                      </>
                    )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [canControl, loadAll]
  )

  const webTable = useTable({
    features: dataTableFeatures,
    data: webList,
    columns: webColumns,
    initialState: { pagination: { pageIndex: 0, pageSize: 10 } },
  })

  /* ==================== Tab 3: 授权账号巡检与熔断 7 列单行化 ==================== */
  const accColumns = useMemo<
    ColumnDef<DataTableFeatures, AdminPlatformAccountItem>[]
  >(
    () => [
      {
        id: 'accountEntity',
        accessorFn: (r) =>
          `${r.nickname} ${r.platformName} ${r.platformAccountId} ${r.username}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='账号昵称 / 平台标识' />
        ),
        cell: ({ row }) => {
          const acc = row.original
          const icon = getPlatformIcon(acc.platform)
          return (
            <div className='flex min-w-[200px] items-center gap-2.5'>
              {icon ? (
                <img
                  src={icon}
                  alt={acc.platformName}
                  className='size-8 shrink-0 rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-1 object-contain'
                />
              ) : (
                <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                  {extractAvatarChar(acc.platformName)}
                </span>
              )}
              <div className='flex min-w-0 flex-col gap-0.5'>
                <span className='truncate text-[14px] leading-5 font-medium text-foreground'>
                  {acc.nickname}
                </span>
                <span className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {acc.platformName} · {acc.platformAccountId}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'platform',
        header: () => <span>所属平台</span>,
        cell: ({ row }) => (
          <Badge variant='neutral' className='whitespace-nowrap'>
            {row.original.platformName}
          </Badge>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'customer',
        accessorFn: (r) => shortCustomerLabel(r.companyName, r.username),
        header: () => <span>归属客户</span>,
        cell: ({ row }) => (
          <span className='text-[13px] whitespace-nowrap text-[var(--foreground-secondary)]'>
            {shortCustomerLabel(
              row.original.companyName,
              row.original.username
            )}
          </span>
        ),
      },
      {
        accessorKey: 'authStatus',
        header: () => <span>登录态巡检</span>,
        cell: ({ row }) => {
          const st = row.original.authStatus
          return (
            <span className='whitespace-nowrap'>
              <StatusBadge
                tone={
                  st === 'authorized'
                    ? 'success'
                    : st === 'expired'
                      ? 'warning'
                      : 'danger'
                }
                label={
                  st === 'authorized'
                    ? '授权有效'
                    : st === 'expired'
                      ? '凭证待续期'
                      : '未授权'
                }
              />
            </span>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'dailyLimit',
        header: () => <div className='text-end'>单日上限</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const acc = row.original
          return (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type='button'
                  disabled={!canControl}
                  className='inline-flex items-center gap-1 border-b border-dashed border-[var(--foreground-muted)]/45 font-mono text-[13px] whitespace-nowrap tabular-nums hover:border-primary hover:text-primary disabled:opacity-50'
                >
                  <span>{acc.dailyLimit} 篇/日</span>
                  <SlidersHorizontal className='size-3 text-[var(--foreground-muted)]' />
                </button>
              </PopoverTrigger>
              <PopoverContent align='end' className='w-56 p-3'>
                <div className='mb-2 text-xs font-medium text-foreground'>
                  调整单账号每日发文上限 (1~200)
                </div>
                <NumberStepper
                  size='sm'
                  value={acc.dailyLimit}
                  min={1}
                  max={200}
                  onChange={async (next) => {
                    try {
                      await tasksAdminService.updateAccount(acc.id, {
                        dailyLimit: next,
                      })
                      appMessage.success(
                        `账号「${acc.nickname}」日上限已调为 ${next} 篇`
                      )
                      await loadAll()
                    } catch (err) {
                      notifyAdminError(err, '调整日上限失败')
                    }
                  }}
                />
              </PopoverContent>
            </Popover>
          )
        },
      },
      {
        id: 'circuitState',
        accessorFn: (r) => (r.adminEnabled ? 'enabled' : 'fused'),
        header: () => <span className='ps-5'>调度开关</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => {
          const acc = row.original
          return (
            <div className='inline-flex items-center gap-2 whitespace-nowrap'>
              <Switch
                checked={acc.adminEnabled}
                disabled={!canControl}
                onCheckedChange={async (checked) => {
                  try {
                    await tasksAdminService.updateAccount(acc.id, {
                      adminEnabled: checked,
                    })
                    appMessage.success(
                      checked
                        ? `已解除「${acc.nickname}」调度熔断`
                        : `已对「${acc.nickname}」执行风控熔断`
                    )
                    await loadAll()
                  } catch (err) {
                    notifyAdminError(err, '更新熔断状态失败')
                  }
                }}
              />
              <span className='text-xs text-[var(--foreground-secondary)]'>
                {acc.adminEnabled ? '正常调度' : '已熔断'}
              </span>
            </div>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'lastCheckedAt',
        header: () => <span>最近巡检</span>,
        cell: ({ row }) => {
          const acc = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default text-[13px] whitespace-nowrap text-[var(--foreground-tertiary)]'>
                  {formatRelativeTime(acc.lastCheckedAt)}
                </span>
              </HoverCardTrigger>
              <HoverCardContent className='w-60 p-3 text-xs'>
                <div>巡检时间：{formatDateTime(acc.lastCheckedAt)}</div>
                {acc.lastCheckError ? (
                  <div className='mt-1.5 rounded-[6px] bg-[var(--danger-bg)] p-2 text-[var(--danger-fg)]'>
                    {acc.lastCheckError}
                  </div>
                ) : (
                  <div className='mt-1 text-[var(--success-fg)]'>
                    客户端本地会话连通正常
                  </div>
                )}
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const acc = row.original
          return (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='icon-xs' aria-label='账号风控'>
                  <MoreHorizontal className='size-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-44'>
                <DropdownMenuItem
                  disabled={!canControl}
                  onClick={async () => {
                    await tasksAdminService.updateAccount(acc.id, {
                      adminEnabled: !acc.adminEnabled,
                    })
                    appMessage.success('账号调度状态已更新')
                    await loadAll()
                  }}
                >
                  <ShieldAlert className='size-3.5' />
                  {acc.adminEnabled ? '执行后台风控熔断' : '解除后台熔断'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
        enableHiding: false,
      },
    ],
    [canControl, loadAll]
  )

  const accTable = useTable({
    features: dataTableFeatures,
    data: accList,
    columns: accColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { platform: false },
    },
  })

  return (
    <>
      <TopBar
        section='客户与履约治理'
        title='文章任务监控'
        onRefresh={() => void loadAll()}
      />

      <Main>
        <Tabs
          value={activeTab}
          onValueChange={(v) =>
            switchTab(v as 'self-media' | 'website' | 'accounts')
          }
          className='gap-3.5'
        >
          <div className='border-b border-[var(--row-border)] pb-0.5'>
            <TabsList variant='underline' className='w-auto border-b-0'>
              <TabsTrigger value='self-media'>自媒体分发任务</TabsTrigger>
              <TabsTrigger value='website'>官网发布批次</TabsTrigger>
              <TabsTrigger value='accounts'>授权账号巡检</TabsTrigger>
            </TabsList>
          </div>

          {/* Tab 1: 自媒体分发任务 */}
          <TabsContent value='self-media' className='space-y-3.5'>
            <DataTableFilterCard
              table={smTable}
              searchKey='taskEntity'
              searchPlaceholder='搜索任务名称、单号、@客户账号...'
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={smTable.getColumn('platformsFilter')}
                    title='分发平台'
                    options={[
                      { label: '百家号', value: 'baijiahao' },
                      { label: '头条号', value: 'toutiao' },
                      { label: '公众号', value: 'wechat_mp' },
                      { label: '搜狐号', value: 'sohu' },
                      { label: '网易号', value: 'netease' },
                      { label: '美篇', value: 'meipian' },
                    ]}
                  />
                  <DataTableFacetedFilter
                    column={smTable.getColumn('modelScope')}
                    title='模型池'
                    options={[
                      { label: '平台调度池', value: 'platform' },
                      { label: '客户自有模型', value: 'custom' },
                    ]}
                  />
                </>
              }
              statusTabs={{
                columnId: 'status',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: smList.length },
                  {
                    value: 'running',
                    label: '执行中',
                    count: smList.filter((t) => t.status === 'running').length,
                    dotColor: 'var(--primary)',
                  },
                  {
                    value: 'paused',
                    label: '已暂停',
                    count: smList.filter((t) => t.status === 'paused').length,
                    dotColor: 'var(--warning)',
                  },
                  {
                    value: 'finished',
                    label: '已完成',
                    count: smList.filter((t) => t.status === 'finished').length,
                    dotColor: 'var(--success)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={smTable}
              entityLabel='个自媒体分发任务'
              onRefresh={() => void loadAll()}
              columnLabels={{
                customer: '归属客户',
                platformsFilter: '目标渠道',
                progress: '履约进度',
                status: '运行状态',
                createdAt: '创建时间',
                modelScope: '模型池来源',
              }}
            />
          </TabsContent>

          {/* Tab 2: 官网发布批次 */}
          <TabsContent value='website' className='space-y-3.5'>
            <DataTableFilterCard
              table={webTable}
              searchKey='batchEntity'
              searchPlaceholder='搜索批次名称、单号、@客户账号...'
              extraLeft={
                <DataTableFacetedFilter
                  column={webTable.getColumn('channel')}
                  title='执行通道'
                  options={[
                    { label: '云端直推', value: 'server' },
                    { label: '桌面执行器', value: 'desktop' },
                  ]}
                />
              }
              statusTabs={{
                columnId: 'status',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: webList.length },
                  {
                    value: 'running',
                    label: '执行中',
                    count: webList.filter((t) => t.status === 'running').length,
                    dotColor: 'var(--primary)',
                  },
                  {
                    value: 'paused',
                    label: '已暂停',
                    count: webList.filter((t) => t.status === 'paused').length,
                    dotColor: 'var(--warning)',
                  },
                  {
                    value: 'finished',
                    label: '已完成',
                    count: webList.filter((t) => t.status === 'finished')
                      .length,
                    dotColor: 'var(--success)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={webTable}
              entityLabel='个官网发布批次'
              onRefresh={() => void loadAll()}
              columnLabels={{
                customer: '归属客户',
                channel: '目标渠道',
                progress: '履约进度',
                status: '运行状态',
                createdAt: '创建时间',
              }}
            />
          </TabsContent>

          {/* Tab 3: 授权账号巡检 */}
          <TabsContent value='accounts' className='space-y-3.5'>
            <DataTableFilterCard
              table={accTable}
              searchKey='accountEntity'
              searchPlaceholder='搜索自媒体昵称、平台标识、@客户账号...'
              extraLeft={
                <>
                  <DataTableFacetedFilter
                    column={accTable.getColumn('platform')}
                    title='所属平台'
                    options={[
                      { label: '百家号', value: 'baijiahao' },
                      { label: '头条号', value: 'toutiao' },
                      { label: '公众号', value: 'wechat_mp' },
                      { label: '搜狐号', value: 'sohu' },
                      { label: '网易号', value: 'netease' },
                      { label: '美篇', value: 'meipian' },
                    ]}
                  />
                  <DataTableFacetedFilter
                    column={accTable.getColumn('circuitState')}
                    title='调度状态'
                    options={[
                      { label: '正常调度', value: 'enabled' },
                      { label: '已风控熔断', value: 'fused' },
                    ]}
                  />
                </>
              }
              statusTabs={{
                columnId: 'authStatus',
                allValue: 'all',
                options: [
                  { value: 'all', label: '全部', count: accList.length },
                  {
                    value: 'authorized',
                    label: '授权有效',
                    count: accList.filter((a) => a.authStatus === 'authorized')
                      .length,
                    dotColor: 'var(--success)',
                  },
                  {
                    value: 'expired',
                    label: '待续期',
                    count: accList.filter((a) => a.authStatus === 'expired')
                      .length,
                    dotColor: 'var(--warning)',
                  },
                  {
                    value: 'unauthorized',
                    label: '异常',
                    count: accList.filter(
                      (a) => a.authStatus === 'unauthorized'
                    ).length,
                    dotColor: 'var(--danger)',
                  },
                ],
              }}
            />

            <DataTablePanel
              table={accTable}
              entityLabel='个自媒体授权账号'
              onRefresh={() => void loadAll()}
              columnLabels={{
                platform: '所属平台',
                customer: '归属客户',
                authStatus: '登录态巡检',
                dailyLimit: '单日上限',
                circuitState: '调度开关',
                lastCheckedAt: '最近巡检',
              }}
            />
          </TabsContent>
        </Tabs>
      </Main>

      {/* 自媒体任务详情抽屉 */}
      <Sheet
        open={Boolean(smDetail)}
        onOpenChange={(op) => !op && setSmDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>{smDetail?.task.name}</SheetTitle>
            <SheetDescription>
              任务单号 {smDetail?.task.taskUid} · 归属客户 @
              {smDetail?.task.username} · {smDetail?.task.modelPool.label}
            </SheetDescription>
          </SheetHeader>
          {smDetail && (
            <div className='flex-1 space-y-3 overflow-y-auto p-5'>
              <div className='text-xs font-medium text-[var(--foreground-strong)]'>
                生成文章与各平台投递回执明细
              </div>
              {smDetail.articles.map((art) => (
                <div
                  key={art.id}
                  className='rounded-[8px] border border-[var(--surface-border)] p-3 text-xs'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='font-medium text-foreground'>
                      #{art.sequence} {art.title || '待生成标题'}
                    </span>
                    <Badge variant='primary'>
                      {QUEUE_STATE_LABELS[art.status] || art.status}
                    </Badge>
                  </div>
                  <div className='mt-2 divide-y divide-[var(--row-border)]'>
                    {art.records.map((rec) => (
                      <div
                        key={rec.id}
                        className='flex items-center justify-between py-1.5'
                      >
                        <span>
                          {getPlatformName(rec.platform)} ·{' '}
                          {rec.accountNickname}
                        </span>
                        <span className='font-mono'>
                          {rec.status === 'succeeded' ? (
                            <span className='text-[var(--success-fg)]'>
                              发布成功
                            </span>
                          ) : (
                            <span className='text-[var(--danger-fg)]'>
                              {rec.errorMessage || '推送异常'}
                            </span>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 网站发布批次详情抽屉 */}
      <Sheet
        open={Boolean(webDetail)}
        onOpenChange={(op) => !op && setWebDetail(null)}
      >
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>{webDetail?.batch.name}</SheetTitle>
            <SheetDescription>
              批次单号 {webDetail?.batch.batchUid} ·{' '}
              {webDetail?.batch.channel === 'server'
                ? '云端直推通道'
                : '桌面客户端执行器'}{' '}
              · 客户 @{webDetail?.batch.username}
            </SheetDescription>
          </SheetHeader>
          {webDetail && (
            <div className='flex-1 space-y-3 overflow-y-auto p-5'>
              {webDetail.articles.map((art) => (
                <div
                  key={art.id}
                  className='rounded-[8px] border border-[var(--surface-border)] p-3 text-xs'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <span className='font-medium text-foreground'>
                      #{art.sequence} {art.title}
                    </span>
                    <Badge
                      variant={art.status === 'unknown' ? 'warning' : 'primary'}
                    >
                      {QUEUE_STATE_LABELS[art.status] || art.status}
                    </Badge>
                  </div>
                  {art.errorMessage && (
                    <div className='mt-1.5 rounded-[6px] bg-[var(--warning-bg)] px-2.5 py-1.5 text-[var(--warning-fg)]'>
                      {art.errorMessage}
                    </div>
                  )}
                  <div className='mt-2 divide-y divide-[var(--row-border)]'>
                    {art.records.map((rec) => (
                      <div
                        key={rec.id}
                        className='flex items-center justify-between py-1.5'
                      >
                        <span>
                          {rec.targetName} / {rec.columnName}
                        </span>
                        <span className='font-mono'>
                          {QUEUE_STATE_LABELS[rec.status] || rec.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}
