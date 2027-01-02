import { useCallback, useEffect, useMemo, useState } from 'react'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  Download,
  ExternalLink,
  Eye,
  Filter,
  MoreHorizontal,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type ArticleDrilldownItem,
  type ArticlePreviewResponse,
  type ArticleStatsOverviewResponse,
  type StatsRangeKey,
} from '@/contracts/admin-dto'

type ArticlePlatformStatRow =
  ArticleStatsOverviewResponse['platformRows'][number]
import { appMessage } from '@/lib/feedback'
import {
  exportRowsToCsv,
  extractAvatarChar,
  formatRelativeTime,
} from '@/lib/formatters'
import { sanitizeArticleHtml } from '@/lib/sanitize-html'
import { cn } from '@/lib/utils'
import {
  notifyAdminError,
  operationsAdminService,
  useHasAdminPerm,
} from '@/services/admin'
import {
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { Popconfirm } from '@/components/ui/popconfirm'
import { Progress } from '@/components/ui/progress'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { StatusIcon } from '@/components/ui/status-icon'

const dailyChartConfig = {
  websiteSucceeded: { label: '官网成功', color: 'var(--primary)' },
  selfMediaSucceeded: { label: '自媒体成功', color: '#10b981' },
} satisfies ChartConfig

const DRILL_STATUS_LABEL: Record<string, { label: string; tone: 'success' | 'danger' | 'warning' | 'info' }> = {
  succeeded: { label: '发布成功', tone: 'success' },
  publish_failed: { label: '推送失败', tone: 'danger' },
  generate_failed: { label: '生成失败', tone: 'warning' },
  pending_publish: { label: '待重推', tone: 'info' },
  pending_generate: { label: '待生成', tone: 'info' },
}

export function ArticleStatsPanel({
  range,
  refreshTick,
}: {
  range: StatsRangeKey
  refreshTick: number
}) {
  const canControlTasks = useHasAdminPerm('system:article-tasks:control')

  const [data, setData] = useState<ArticleStatsOverviewResponse | null>(null)
  const [drillOpen, setDrillOpen] = useState(false)
  const [drillBiz, setDrillBiz] = useState<'all' | 'website' | 'self_media'>('all')
  const [drillStatus, setDrillStatus] = useState<string>('all')
  const [drillPlatform, setDrillPlatform] = useState<string>('')
  const [drillList, setDrillList] = useState<ArticleDrilldownItem[]>([])
  const [drillSelection, setDrillSelection] = useState({})
  const [resetting, setResetting] = useState(false)

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewData, setPreviewData] = useState<ArticlePreviewResponse | null>(
    null
  )

  const loadStats = useCallback(async () => {
    try {
      const res = await operationsAdminService.getArticleStats(range)
      setData(res)
    } catch (err) {
      notifyAdminError(err, '加载发文统计失败')
    }
  }, [range])

  useEffect(() => {
    void loadStats()
  }, [loadStats, refreshTick])

  const loadDrilldown = useCallback(
    async (opts?: {
      bizType?: 'all' | 'website' | 'self_media'
      status?: string
      platform?: string
    }) => {
      const b = opts?.bizType ?? drillBiz
      const st = opts?.status ?? drillStatus
      const pf = opts?.platform ?? drillPlatform
      try {
        const res = await operationsAdminService.getArticleDrilldown({
          range,
          bizType: b === 'all' ? undefined : b,
          status: st === 'all' ? undefined : st,
          platform: pf || undefined,
          page: 1,
          pageSize: 80,
        })
        setDrillList(res.list)
        setDrillSelection({})
      } catch (err) {
        notifyAdminError(err, '加载发文下钻明细失败')
      }
    },
    [drillBiz, drillPlatform, drillStatus, range]
  )

  const openDrilldownWith = useCallback(
    (opts: {
      bizType?: 'all' | 'website' | 'self_media'
      status?: string
      platform?: string
    }) => {
      const b = opts.bizType ?? 'all'
      const st = opts.status ?? 'all'
      const pf = opts.platform ?? ''
      setDrillBiz(b)
      setDrillStatus(st)
      setDrillPlatform(pf)
      setDrillOpen(true)
      void loadDrilldown({ bizType: b, status: st, platform: pf })
    },
    [loadDrilldown]
  )

  const handlePreview = useCallback(async (row: ArticleDrilldownItem) => {
    try {
      const res = await operationsAdminService.getArticlePreview(
        row.bizType,
        row.refUid
      )
      setPreviewData(res)
      setPreviewOpen(true)
    } catch (err) {
      notifyAdminError(err, '获取文章正文快照失败')
    }
  }, [])

  const handleResetFailures = async (
    mode: 'selected' | 'all',
    bizType: 'website' | 'self_media',
    stage: 'generate' | 'publish',
    ids?: number[]
  ) => {
    setResetting(true)
    try {
      const res = await operationsAdminService.resetFailures({
        range,
        bizType,
        stage,
        mode,
        ids: mode === 'selected' ? ids : undefined,
      })
      appMessage.success(
        `已重放 ${res.affected} 条异常记录（回退待生成 ${res.resetToGenerate} 条，待发布 ${res.resetToPublish} 条）`
      )
      await Promise.all([loadStats(), loadDrilldown()])
    } catch (err) {
      notifyAdminError(err, '批量重置失败记录未通过')
    } finally {
      setResetting(false)
    }
  }

  const platformRows = data?.platformRows ?? []

  const platformColumns = useMemo<
    ColumnDef<DataTableFeatures, ArticlePlatformStatRow>[]
  >(
    () => [
      {
        id: 'channelEntity',
        accessorFn: (r) => `${r.label} ${r.platform} ${r.bizLabel}`,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='分发渠道 / 平台' />
        ),
        cell: ({ row }) => {
          const r = row.original
          const inFlight =
            r.pendingGenerate + r.pendingReview + r.pendingPublish + r.processing
          return (
            <div className='flex min-w-[190px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(r.label)}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <button
                  type='button'
                  onClick={() =>
                    openDrilldownWith({
                      bizType: r.bizType,
                      platform: r.platform,
                      status: 'all',
                    })
                  }
                  className='truncate text-start text-[14px] leading-5 font-medium text-foreground hover:text-primary hover:underline'
                >
                  {r.label}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                  {r.platform} · 在途队列 {inFlight} 篇
                </div>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'bizType',
        accessorKey: 'bizType',
        header: () => <span>业务类型</span>,
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <Badge
              variant={
                row.original.bizType === 'website' ? 'primary' : 'info'
              }
            >
              {row.original.bizLabel}
            </Badge>
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'total',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='总任务数' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.total.toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: 'succeeded',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='成功发布' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap text-[var(--success-fg)] tabular-nums'>
            {row.original.succeeded.toLocaleString()}
          </span>
        ),
      },
      {
        id: 'failedTotal',
        accessorFn: (r) => r.failed,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='异常失败' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const r = row.original
          if (r.failed === 0) {
            return (
              <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-muted)] tabular-nums'>
                0
              </span>
            )
          }
          return (
            <HoverCard openDelay={120} closeDelay={80}>
              <HoverCardTrigger asChild>
                <button
                  type='button'
                  onClick={() =>
                    openDrilldownWith({
                      bizType: r.bizType,
                      platform: r.platform,
                      status:
                        r.publishFailed > 0
                          ? 'publish_failed'
                          : 'generate_failed',
                    })
                  }
                  className='border-b border-dashed border-[var(--danger-fg)]/50 font-mono text-[13px] font-medium whitespace-nowrap text-[var(--danger-fg)] tabular-nums hover:border-[var(--danger-fg)]'
                >
                  {r.failed}
                </button>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-52 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  失败阶段拆解
                </div>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      AI 生成失败
                    </span>
                    <span className='font-mono text-foreground tabular-nums'>
                      {r.generateFailed} 篇
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      站点/平台推送失败
                    </span>
                    <span className='font-mono text-[var(--danger-fg)] tabular-nums'>
                      {r.publishFailed} 篇
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'successRate',
        header: () => <span className='ps-4'>履约成功率</span>,
        meta: { className: 'ps-4!' },
        cell: ({ row }) => {
          const pct = row.original.successRate
          return (
            <div className='inline-flex items-center gap-2 whitespace-nowrap'>
              <Progress
                value={pct}
                tone={pct >= 97 ? 'success' : 'warning'}
                className='h-1.5 w-11'
              />
              <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
                {pct}%
              </span>
            </div>
          )
        },
      },
      {
        id: 'healthAttr',
        accessorFn: (r) => (r.failed > 0 ? 'has_error' : 'healthy'),
        header: () => <span>状态标签</span>,
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.failed > 0 ? 'warning' : 'success'}
            label={row.original.failed > 0 ? '含待重放' : '全量健康'}
          />
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
              <Button
                variant='ghost'
                size='xs'
                className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
                onClick={() =>
                  openDrilldownWith({
                    bizType: r.bizType,
                    platform: r.platform,
                    status: 'all',
                  })
                }
              >
                明细
              </Button>
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label='更多渠道操作'
                  >
                    <MoreHorizontal className='size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end' className='w-44'>
                  <DropdownMenuItem
                    onClick={() =>
                      openDrilldownWith({
                        bizType: r.bizType,
                        platform: r.platform,
                        status: 'all',
                      })
                    }
                  >
                    <Filter className='size-3.5' />
                    查看全量下钻明细
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={r.publishFailed === 0}
                    onClick={() =>
                      openDrilldownWith({
                        bizType: r.bizType,
                        platform: r.platform,
                        status: 'publish_failed',
                      })
                    }
                  >
                    <RotateCcw className='size-3.5' />
                    筛查推送失败记录
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() =>
                      exportRowsToCsv(
                        `getfa-platform-${r.platform}`,
                        ['渠道', '业务类型', '总篇数', '成功', '失败', '成功率'],
                        [
                          [
                            r.label,
                            r.bizLabel,
                            r.total,
                            r.succeeded,
                            r.failed,
                            `${r.successRate}%`,
                          ],
                        ]
                      )
                    }
                  >
                    <Download className='size-3.5' />
                    导出该渠道统计
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        },
        enableHiding: false,
      },
    ],
    [openDrilldownWith]
  )

  const platformTable = useTable({
    features: dataTableFeatures,
    data: platformRows,
    columns: platformColumns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { healthAttr: false },
    },
  })

  const drillColumns = useMemo<
    ColumnDef<DataTableFeatures, ArticleDrilldownItem>[]
  >(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && 'indeterminate')
            }
            onCheckedChange={(val) => table.toggleAllPageRowsSelected(!!val)}
            aria-label='全选'
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(val) => row.toggleSelected(!!val)}
            aria-label={`选择 ${row.original.title}`}
          />
        ),
        meta: { className: 'w-9' },
        enableSorting: false,
        enableHiding: false,
      },
      {
        id: 'titleEntity',
        accessorFn: (r) => `${r.title} ${r.refUid} ${r.username}`,
        header: () => <span>文章标题 / 单号</span>,
        cell: ({ row }) => (
          <div className='max-w-[250px] min-w-[180px]'>
            <div className='truncate text-[13px] font-medium text-foreground'>
              {row.original.title}
            </div>
            <div className='truncate font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
              {row.original.refUid} · @{row.original.username}
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'platformLabel',
        header: () => <span>目标渠道</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
            {row.original.platformLabel} · {row.original.accountOrTarget}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: () => <span>执行状态</span>,
        cell: ({ row }) => {
          const st = DRILL_STATUS_LABEL[row.original.status] || {
            label: row.original.status,
            tone: 'info' as const,
          }
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='inline-flex cursor-default whitespace-nowrap'>
                  <StatusBadge tone={st.tone} label={st.label} />
                </span>
              </HoverCardTrigger>
              {row.original.errorMessage && (
                <HoverCardContent className='w-64 p-3 text-xs'>
                  <div className='font-medium text-[var(--danger-fg)]'>
                    异常原因诊断
                  </div>
                  <div className='mt-1 text-[var(--foreground-secondary)]'>
                    {row.original.errorMessage}
                  </div>
                </HoverCardContent>
              )}
            </HoverCard>
          )
        },
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'updatedAt',
        header: () => <span>更新时间</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-[var(--foreground-tertiary)]'>
            {formatRelativeTime(row.original.updatedAt)}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <Button
            variant='ghost'
            size='xs'
            disabled={!row.original.hasBody}
            onClick={() => void handlePreview(row.original)}
          >
            <Eye className='size-3.5' />
            预览
          </Button>
        ),
      },
    ],
    [handlePreview]
  )

  const drillTable = useTable({
    features: dataTableFeatures,
    data: drillList,
    columns: drillColumns,
    state: { rowSelection: drillSelection },
    enableRowSelection: true,
    onRowSelectionChange: setDrillSelection,
    initialState: { pagination: { pageIndex: 0, pageSize: 8 } },
  })

  if (!data) return null

  const allFailures = [
    ...data.generateFailureReasons,
    ...data.publishFailureReasons,
  ]
  const selectedDrillRows = drillTable
    .getFilteredSelectedRowModel()
    .rows.map((r) => r.original)

  return (
    <>
      {/* 1. 核心 4 张纯白留白指标卡 */}
      <div className='grid grid-cols-2 gap-3.5 lg:grid-cols-4'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)]'>
          <div className='text-[13px] text-[var(--foreground-tertiary)]'>
            周期处理总篇数（{data.rangeLabel}）
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-foreground tabular-nums'>
            {data.summary.totalArticles.toLocaleString()}
          </div>
          <div className='mt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            官网 {data.websiteSummary.totalArticles} · 自媒体{' '}
            {data.selfMediaSummary.totalArticles}
          </div>
        </div>

        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)]'>
          <div className='text-[13px] text-[var(--foreground-tertiary)]'>
            已成功发布与综合成功率
          </div>
          <div className='mt-2 flex items-baseline gap-2 font-mono tabular-nums'>
            <span className='text-[26px] leading-8 font-medium text-[var(--success-fg)]'>
              {data.summary.publishedSucceeded.toLocaleString()}
            </span>
            <Badge variant='success'>{data.summary.successRate}%</Badge>
          </div>
          <div className='mt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            折算模型成本 ¥{data.summary.estimatedCostRmb.toFixed(2)}
          </div>
        </div>

        <button
          type='button'
          onClick={() =>
            openDrilldownWith({ bizType: 'all', status: 'generate_failed' })
          }
          className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 text-start shadow-[var(--shadow-card)] transition-colors hover:border-[var(--warning-border)] hover:bg-[var(--surface-hover)]'
        >
          <div className='flex items-center justify-between text-[13px] text-[var(--foreground-tertiary)]'>
            <span>AI 生成阶段异常</span>
            <span className='text-xs text-primary'>下钻重放</span>
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-[var(--warning-fg)] tabular-nums'>
            {data.summary.generateFailed}
          </div>
          <div className='mt-2 truncate text-xs text-[var(--foreground-tertiary)]'>
            失败预占算力已自动原路退回
          </div>
        </button>

        <button
          type='button'
          onClick={() =>
            openDrilldownWith({ bizType: 'all', status: 'publish_failed' })
          }
          className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 text-start shadow-[var(--shadow-card)] transition-colors hover:border-[var(--danger-border)] hover:bg-[var(--surface-hover)]'
        >
          <div className='flex items-center justify-between text-[13px] text-[var(--foreground-tertiary)]'>
            <span>站点 / 平台推送失败</span>
            <span className='text-xs text-primary'>下钻重放</span>
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-[var(--danger-fg)] tabular-nums'>
            {data.summary.publishFailed}
          </div>
          <div className='mt-2 truncate text-xs text-[var(--foreground-tertiary)]'>
            支持按渠道一键重置待发布队列
          </div>
        </button>
      </div>

      {/* 2. 左 8 栏双渠道柱状趋势 + 右 4 栏队列诊断与失败根因聚类 */}
      <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-8'>
          <div className='mb-3 flex items-center justify-between'>
            <div>
              <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                按日双渠道发布履约对比
              </div>
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                统计窗口：{data.from.slice(0, 10)} 至 {data.to.slice(0, 10)}
              </div>
            </div>
            <Button
              variant='outline'
              size='xs'
              onClick={() => openDrilldownWith({ bizType: 'all', status: 'all' })}
            >
              <Filter className='size-3.5' />
              下钻全量明细
            </Button>
          </div>

          <ChartContainer
            config={dailyChartConfig}
            className='aspect-auto h-[212px] w-full'
          >
            <BarChart
              data={data.dailyTrend}
              margin={{ top: 6, right: 8, left: -16, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis dataKey='date' tickLine={false} axisLine={false} />
              <YAxis tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey='websiteSucceeded'
                stackId='a'
                fill='var(--color-websiteSucceeded)'
                radius={[0, 0, 0, 0]}
                maxBarSize={24}
              />
              <Bar
                dataKey='selfMediaSucceeded'
                stackId='a'
                fill='var(--color-selfMediaSucceeded)'
                radius={[4, 4, 0, 0]}
                maxBarSize={24}
              />
            </BarChart>
          </ChartContainer>
        </div>

        <div className='flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-4'>
          <div>
            <div className='mb-2.5 flex items-center justify-between'>
              <span className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                队列吞吐与异常根因诊断
              </span>
              <Badge variant={allFailures.length > 0 ? 'warning' : 'success'}>
                {allFailures.length > 0
                  ? `${allFailures.length} 类待处理`
                  : '队列零积压'}
              </Badge>
            </div>
            <div className='space-y-2'>
              {data.queueSuggestions.map((q) => (
                <div
                  key={q.bizType}
                  className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5 text-xs'
                >
                  <div className='flex items-center justify-between font-medium text-foreground'>
                    <span>{q.label}</span>
                    <span className='font-mono tabular-nums'>
                      近1h 成功 {q.lastHourSucceeded} 篇
                    </span>
                  </div>
                  <div className='mt-1 text-[var(--foreground-tertiary)]'>
                    {q.suggestion}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {allFailures.length > 0 && (
            <div className='space-y-1.5 border-t border-[var(--row-border)] pt-2.5'>
              {allFailures.slice(0, 2).map((f, idx) => (
                <button
                  key={`${f.rawReason}-${idx}`}
                  type='button'
                  onClick={() =>
                    openDrilldownWith({
                      bizType: f.bizType,
                      platform: f.platform,
                      status:
                        f.stage === 'generate'
                          ? 'generate_failed'
                          : 'publish_failed',
                    })
                  }
                  className='flex w-full items-center justify-between gap-2 rounded-[6px] px-2 py-1.5 text-start text-xs transition-colors hover:bg-[var(--surface-hover)]'
                >
                  <span className='truncate text-[var(--foreground-secondary)]'>
                    <strong className='font-medium text-[var(--danger-fg)]'>
                      [{f.platformLabel}]
                    </strong>{' '}
                    {f.reason}
                  </span>
                  <span className='shrink-0 font-mono text-[var(--danger-fg)] tabular-nums'>
                    {f.count} 条 →
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 3. 标准双卡片表格骨架：分平台履约统计明细 */}
      <DataTableFilterCard
        table={platformTable}
        searchKey='channelEntity'
        searchPlaceholder='搜索分发渠道或平台名称...'
        extraLeft={
          <>
            <DataTableFacetedFilter
              column={platformTable.getColumn('bizType')}
              title='业务类型'
              options={[
                { label: '网站发布', value: 'website' },
                { label: '自媒体分发', value: 'self_media' },
              ]}
            />
            <DataTableFacetedFilter
              column={platformTable.getColumn('healthAttr')}
              title='异常状态'
              options={[
                { label: '含待重放异常', value: 'has_error' },
                { label: '全量健康', value: 'healthy' },
              ]}
            />
          </>
        }
        statusTabs={{
          columnId: 'bizType',
          allValue: 'all',
          options: [
            { value: 'all', label: '全部渠道', count: platformRows.length },
            {
              value: 'website',
              label: '企业官网',
              count: platformRows.filter((r) => r.bizType === 'website').length,
              dotColor: 'var(--primary)',
            },
            {
              value: 'self_media',
              label: '自媒体平台',
              count: platformRows.filter((r) => r.bizType === 'self_media')
                .length,
              dotColor: 'var(--success)',
            },
          ],
        }}
      />

      <DataTablePanel
        table={platformTable}
        entityLabel='个分发渠道'
        onRefresh={() => void loadStats()}
        columnLabels={{
          bizType: '业务类型',
          total: '总任务数',
          succeeded: '成功发布',
          failedTotal: '异常失败',
          successRate: '履约成功率',
          healthAttr: '状态标签',
        }}
        actions={
          <Button
            variant='outline'
            size='sm'
            onClick={() =>
              exportRowsToCsv(
                'getfa-article-stats',
                ['渠道名称', '业务类型', '总任务数', '成功发布', '失败数', '成功率'],
                platformTable
                  .getFilteredRowModel()
                  .rows.map((r) => [
                    r.original.label,
                    r.original.bizLabel,
                    r.original.total,
                    r.original.succeeded,
                    r.original.failed,
                    `${r.original.successRate}%`,
                  ])
              )
            }
          >
            <Download className='size-3.5' />
            导出统计报表
          </Button>
        }
      />

      {/* 4. 960px 发文下钻与失败批量重置工作台（内部统一采用 DataTableFilterCard + DataTablePanel） */}
      <Dialog open={drillOpen} onOpenChange={setDrillOpen}>
        <DialogContent size='lg'>
          <DialogHeader>
            <DialogTitle>发文履约下钻与异常重放工作台</DialogTitle>
            <DialogDescription>
              检视单渠道投递回执、安全预览文章排版快照，并支持一键重置异常任务回队列。
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-3'>
            <DataTableFilterCard
              table={drillTable}
              enableSlashShortcut={false}
              searchKey='titleEntity'
              searchPlaceholder='搜索文章标题、单号或 @账号...'
              extraLeft={
                <DataTableFacetedFilter
                  column={drillTable.getColumn('status')}
                  title='执行状态'
                  options={[
                    { label: '推送失败', value: 'publish_failed' },
                    { label: '生成失败', value: 'generate_failed' },
                    { label: '发布成功', value: 'succeeded' },
                    { label: '待重推', value: 'pending_publish' },
                  ]}
                />
              }
              extraRight={
                <div className='flex items-center gap-1'>
                  {(
                    [
                      { k: 'all', label: '全部' },
                      { k: 'website', label: '企业官网' },
                      { k: 'self_media', label: '自媒体' },
                    ] as const
                  ).map((b) => (
                    <button
                      key={b.k}
                      type='button'
                      onClick={() => {
                        setDrillBiz(b.k)
                        void loadDrilldown({ bizType: b.k })
                      }}
                      className={cn(
                        'rounded-[6px] px-2.5 py-1 text-xs transition-colors',
                        drillBiz === b.k
                          ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                          : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                      )}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              }
            />

            <DataTablePanel
              table={drillTable}
              entityLabel='条履约明细'
              onRefresh={() => void loadDrilldown()}
              actions={
                canControlTasks && (
                  <div className='flex flex-wrap items-center gap-2'>
                    {selectedDrillRows.length > 0 && (
                      <Popconfirm
                        title={`确认重放已选中的 ${selectedDrillRows.length} 条记录？`}
                        description='选中记录将回退至待发布或待生成队列等待执行器重新拉取。'
                        onConfirm={async () => {
                          const sample = selectedDrillRows[0]
                          if (sample) {
                            await handleResetFailures(
                              'selected',
                              sample.bizType,
                              sample.stage,
                              selectedDrillRows.map((d) => d.id)
                            )
                          }
                        }}
                      >
                        <Button size='xs' loading={resetting}>
                          <RotateCcw className='size-3.5' />
                          重放所选 ({selectedDrillRows.length})
                        </Button>
                      </Popconfirm>
                    )}

                    <Popconfirm
                      title='一键重置全部自媒体推送失败记录？'
                      description='当前周期内自媒体推送失败记录将批量回退至待发布队列。'
                      onConfirm={() =>
                        handleResetFailures('all', 'self_media', 'publish')
                      }
                    >
                      <Button variant='outline' size='xs' loading={resetting}>
                        重置自媒体失败
                      </Button>
                    </Popconfirm>

                    <Popconfirm
                      title='一键重置全部官网推送失败记录？'
                      description='当前周期内官网推送失败记录将批量回退至待发布队列。'
                      onConfirm={() =>
                        handleResetFailures('all', 'website', 'publish')
                      }
                    >
                      <Button variant='outline' size='xs' loading={resetting}>
                        重置官网失败
                      </Button>
                    </Popconfirm>
                  </div>
                )
              }
            />
          </div>

          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>

      {/* 5. 720px 白名单 HTML 消毒正文预览抽屉 */}
      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent size='lg'>
          <SheetHeader>
            <SheetTitle>{previewData?.title || '文章正文快照预览'}</SheetTitle>
            <SheetDescription>
              {previewData?.bizLabel} · {previewData?.platformLabel} ·{' '}
              {previewData?.accountOrTarget}
            </SheetDescription>
          </SheetHeader>

          <div className='flex-1 space-y-4 overflow-y-auto p-5'>
            <Alert variant='info'>
              <StatusIcon tone='primary' size={16} />
              <div className='min-w-0 flex-1'>
                <AlertTitle className='flex items-center gap-1.5'>
                  <ShieldCheck className='size-3.5 text-primary' />
                  <span>安全沙箱富文本排版快照</span>
                </AlertTitle>
                <AlertDescription>
                  已自动净化外部脚本与危险属性，真实还原终端读者视角正文样式。
                </AlertDescription>
              </div>
            </Alert>

            {previewData?.publishedUrl && (
              <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-3 py-2 text-xs'>
                <span className='truncate font-mono text-[var(--foreground-secondary)]'>
                  线上地址：{previewData.publishedUrl}
                </span>
                <a
                  href={previewData.publishedUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex shrink-0 items-center gap-1 text-primary hover:underline'
                >
                  打开原网页
                  <ExternalLink className='size-3' />
                </a>
              </div>
            )}

            <article
              className='space-y-3 rounded-[10px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 text-[14px] leading-7 text-foreground [&_blockquote]:border-s-2 [&_blockquote]:border-primary [&_blockquote]:bg-[var(--surface-muted)] [&_blockquote]:px-3.5 [&_blockquote]:py-2 [&_blockquote]:text-[13px] [&_h2]:mt-4 [&_h2]:text-[16px] [&_h2]:font-medium [&_h3]:mt-3 [&_h3]:text-[15px] [&_h3]:font-medium [&_li]:ms-5 [&_li]:list-disc [&_table]:w-full [&_table]:border-collapse [&_table]:text-[13px] [&_td]:border [&_td]:border-[var(--surface-border)] [&_td]:px-3 [&_td]:py-1.5 [&_th]:border [&_th]:border-[var(--surface-border)] [&_th]:bg-[var(--surface-muted)] [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-start [&_th]:font-medium'
              dangerouslySetInnerHTML={{
                __html: sanitizeArticleHtml(previewData?.bodyHtml || ''),
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
