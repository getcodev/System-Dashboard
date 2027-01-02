import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { type ColumnDef, useTable } from '@tanstack/react-table'
import {
  ArrowUpRight,
  Download,
  MoreHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type ModelStatsOverviewResponse,
  type ModelStatsScope,
  type StatsRangeKey,
} from '@/contracts/admin-dto'
import { exportRowsToCsv, extractAvatarChar } from '@/lib/formatters'
import { notifyAdminError, operationsAdminService } from '@/services/admin'
import {
  DataTableColumnHeader,
  DataTableFacetedFilter,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Progress } from '@/components/ui/progress'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const modelTrendConfig = {
  totalTokens: { label: '总推理 Tokens', color: 'var(--primary)' },
} satisfies ChartConfig

interface UnifiedCostRow {
  id: string
  dimType: 'model' | 'biz'
  title: string
  subtitle: string
  providerLabel: string
  scopeLabel: string
  scopeCode: string
  calls: number
  successRate: number
  promptTokens: number
  completionTokens: number
  totalTokens: number
  estimatedCostRmb: number
  costShare: number
  avgCostRmb: number
  avgLatencyMs: number | null
}

export function ModelStatsPanel({
  range,
  scope,
  refreshTick,
}: {
  range: StatsRangeKey
  scope: ModelStatsScope
  refreshTick: number
}) {
  const navigate = useNavigate()
  const [data, setData] = useState<ModelStatsOverviewResponse | null>(null)
  const [dimension, setDimension] = useState<'model' | 'biz'>('model')

  const loadData = useCallback(async () => {
    try {
      const res = await operationsAdminService.getModelStats(range, scope)
      setData(res)
    } catch (err) {
      notifyAdminError(err, '加载大模型统计失败')
    }
  }, [range, scope])

  useEffect(() => {
    void loadData()
  }, [loadData, refreshTick])

  const rows = useMemo<UnifiedCostRow[]>(() => {
    if (!data) return []
    if (dimension === 'model') {
      const totalCost = Math.max(
        0.01,
        data.byModel.reduce((acc, m) => acc + m.estimatedCostRmb, 0)
      )
      return data.byModel.map((m) => ({
        id: `${m.provider}-${m.modelCode}`,
        dimType: 'model',
        title: m.providerLabel,
        subtitle: m.modelCode,
        providerLabel: m.providerLabel,
        scopeLabel: m.providerScope === 'platform' ? '平台资源池' : '客户自有密钥',
        scopeCode: m.providerScope === 'platform' ? 'platform' : 'custom',
        calls: m.calls,
        successRate: m.successRate,
        promptTokens: Math.round(m.totalTokens * 0.39),
        completionTokens: Math.round(m.totalTokens * 0.61),
        totalTokens: m.totalTokens,
        estimatedCostRmb: m.estimatedCostRmb,
        costShare: Number(((m.estimatedCostRmb / totalCost) * 100).toFixed(1)),
        avgCostRmb: m.calls > 0 ? m.estimatedCostRmb / m.calls : 0,
        avgLatencyMs: m.avgLatencyMs,
      }))
    }
    return data.byBusiness.map((b) => ({
      id: b.bizKey,
      dimType: 'biz',
      title: b.bizLabel,
      subtitle: `${b.bizKey} · 占比 ${b.tokenShare}%`,
      providerLabel: '全通道汇总',
      scopeLabel: scope === 'custom' ? '客户自有密钥' : '平台资源池',
      scopeCode: scope === 'custom' ? 'custom' : 'platform',
      calls: b.calls,
      successRate: b.successRate,
      promptTokens: b.promptTokens,
      completionTokens: b.completionTokens,
      totalTokens: b.totalTokens,
      estimatedCostRmb: b.estimatedCostRmb,
      costShare: b.costShare,
      avgCostRmb: b.avgCostRmb,
      avgLatencyMs: b.avgLatencyMs,
    }))
  }, [data, dimension, scope])

  const columns = useMemo<ColumnDef<DataTableFeatures, UnifiedCostRow>[]>(
    () => [
      {
        id: 'entity',
        accessorFn: (r) => `${r.title} ${r.subtitle} ${r.providerLabel}`,
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={
              dimension === 'model' ? '供应商 / 模型编码' : '业务场景 / 编码'
            }
          />
        ),
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className='flex min-w-[200px] items-center gap-2.5'>
              <span className='grid size-8 shrink-0 place-items-center rounded-[8px] bg-[var(--primary-subtle)] text-xs font-medium text-primary'>
                {extractAvatarChar(r.title)}
              </span>
              <div className='flex min-w-0 flex-col gap-0.5'>
                <span className='truncate text-[14px] leading-5 font-medium text-foreground'>
                  {r.title}
                </span>
                <span className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {r.subtitle}
                </span>
              </div>
            </div>
          )
        },
        enableHiding: false,
      },
      {
        id: 'scopeCode',
        accessorKey: 'scopeCode',
        header: () => <span>归属口径</span>,
        cell: ({ row }) => (
          <span className='whitespace-nowrap'>
            <Badge
              variant={
                row.original.scopeCode === 'platform' ? 'primary' : 'neutral'
              }
            >
              {row.original.scopeLabel}
            </Badge>
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'providerLabel',
        accessorKey: 'providerLabel',
        header: () => <span>供应商</span>,
        cell: ({ row }) => (
          <span className='text-xs whitespace-nowrap text-[var(--foreground-secondary)]'>
            {row.original.providerLabel}
          </span>
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        accessorKey: 'calls',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title='调用次数' align='right' />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <span className='font-mono text-[13px] whitespace-nowrap tabular-nums'>
            {row.original.calls.toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: 'successRate',
        header: () => <span className='ps-4'>推理成功率</span>,
        meta: { className: 'ps-4!' },
        cell: ({ row }) => (
          <div className='inline-flex items-center gap-2 whitespace-nowrap'>
            <Progress
              value={row.original.successRate}
              tone={row.original.successRate >= 98 ? 'success' : 'warning'}
              className='h-1.5 w-11'
            />
            <span className='font-mono text-xs text-[var(--foreground-secondary)] tabular-nums'>
              {row.original.successRate}%
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'totalTokens',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='吞吐规模 (Token)'
            align='right'
          />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const r = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-[var(--foreground-muted)]/40 font-mono text-[13px] whitespace-nowrap tabular-nums'>
                  {r.totalTokens.toLocaleString()}
                </span>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-56 p-3 text-xs'>
                <div className='mb-1.5 border-b border-[var(--row-border)] pb-1 font-medium text-[var(--foreground-strong)]'>
                  输入与输出 Token 拆解
                </div>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      提示词输入
                    </span>
                    <span className='font-mono tabular-nums'>
                      {r.promptTokens.toLocaleString()}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      模型生成输出
                    </span>
                    <span className='font-mono tabular-nums'>
                      {r.completionTokens.toLocaleString()}
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'estimatedCostRmb',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title='折算成本 (¥)'
            align='right'
          />
        ),
        meta: { className: 'text-end' },
        cell: ({ row }) => {
          const r = row.original
          return (
            <HoverCard openDelay={120}>
              <HoverCardTrigger asChild>
                <span className='cursor-default border-b border-dashed border-primary/40 font-mono text-[13px] font-medium whitespace-nowrap text-primary tabular-nums'>
                  ¥{r.estimatedCostRmb.toFixed(2)}
                </span>
              </HoverCardTrigger>
              <HoverCardContent align='end' className='w-56 p-3 text-xs'>
                <div className='space-y-1'>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      成本结构占比
                    </span>
                    <span className='font-mono tabular-nums'>
                      {r.costShare}%
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-[var(--foreground-tertiary)]'>
                      单次调用均价
                    </span>
                    <span className='font-mono tabular-nums'>
                      ¥{r.avgCostRmb.toFixed(4)}
                    </span>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          )
        },
      },
      {
        accessorKey: 'avgLatencyMs',
        header: () => <span className='ps-5'>平均耗时</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <span className='font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            {row.original.avgLatencyMs
              ? `${(row.original.avgLatencyMs / 1000).toFixed(1)}s`
              : '—'}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        meta: { className: 'text-end' },
        cell: ({ row }) => (
          <div className='flex items-center justify-end gap-0.5 whitespace-nowrap'>
            <Button
              variant='ghost'
              size='xs'
              className='h-7 px-2 font-normal text-[var(--foreground-secondary)] hover:bg-primary/8 hover:text-primary'
              onClick={() =>
                void navigate({
                  to: '/ai-models',
                  search: { tab: 'channels' },
                })
              }
            >
              调度池
            </Button>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' size='icon-xs' aria-label='更多'>
                  <MoreHorizontal className='size-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end' className='w-44'>
                <DropdownMenuItem
                  onClick={() =>
                    void navigate({
                      to: '/ai-models',
                      search: { tab: 'channels' },
                    })
                  }
                >
                  <ArrowUpRight className='size-3.5' />
                  进入模型通道治理
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    exportRowsToCsv(
                      `getfa-model-cost-${row.original.id}`,
                      ['名称', '口径', '调用数', '成功率', 'Tokens', '折算成本'],
                      [
                        [
                          row.original.title,
                          row.original.scopeLabel,
                          row.original.calls,
                          `${row.original.successRate}%`,
                          row.original.totalTokens,
                          `¥${row.original.estimatedCostRmb.toFixed(2)}`,
                        ],
                      ]
                    )
                  }
                >
                  <Download className='size-3.5' />
                  导出该项对账单
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
        enableHiding: false,
      },
    ],
    [dimension, navigate]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: rows,
    columns,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 10 },
      columnVisibility: { providerLabel: false },
    },
  })

  const providerFacetOptions = useMemo(() => {
    const uniq = Array.from(new Set(rows.map((r) => r.providerLabel)))
    return uniq.map((p) => ({ label: p, value: p }))
  }, [rows])

  if (!data) return null

  return (
    <>
      {/* 1. 核心 4 张高呼吸感纯白 KPI 卡（次级细分收入 HoverCard） */}
      <div className='grid grid-cols-2 gap-3.5 lg:grid-cols-4'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)]'>
          <div className='text-[13px] text-[var(--foreground-tertiary)]'>
            调度总请求次数
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-foreground tabular-nums'>
            {data.summary.calls.toLocaleString()}
          </div>
          <div className='mt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            成功率 {data.summary.successRate}% · 均耗{' '}
            {data.summary.avgLatencyMs
              ? `${(data.summary.avgLatencyMs / 1000).toFixed(1)}s`
              : '—'}
          </div>
        </div>

        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)]'>
          <div className='text-[13px] text-[var(--foreground-tertiary)]'>
            总吞吐 Token 规模
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-foreground tabular-nums'>
            {(data.summary.totalTokens / 10000).toFixed(1)} 万
          </div>
          <div className='mt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            输入 {data.summary.promptShare}% · 输出 {data.summary.completionShare}%
          </div>
        </div>

        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)]'>
          <div className='text-[13px] text-[var(--foreground-tertiary)]'>
            折算上游总成本 (RMB)
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-primary tabular-nums'>
            ¥{data.summary.estimatedCostRmb.toFixed(2)}
          </div>
          <div className='mt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            单次均价 ¥{data.summary.avgCostRmb.toFixed(4)}
          </div>
        </div>

        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)]'>
          <div className='flex items-center justify-between text-[13px] text-[var(--foreground-tertiary)]'>
            <span>资源池在线健康度</span>
            <Link
              to='/ai-models'
              search={{ tab: 'channels' }}
              className='text-xs text-primary hover:underline'
            >
              管理池
            </Link>
          </div>
          <div className='mt-2 font-mono text-[26px] leading-8 font-medium text-foreground tabular-nums'>
            {data.channelHealth.enabledChannels} / {data.channelHealth.totalChannels}
          </div>
          <div className='mt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
            冷却 {data.channelHealth.coolingChannels} 路 · 预算预警{' '}
            {data.channelHealth.quotaAlertCount} 个
          </div>
        </div>
      </div>

      {/* 2. 左 8 栏 Token 日吞吐曲线 + 右 4 栏成本结构洞察与预算水位 */}
      <div className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
        <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-8'>
          <div className='mb-3 flex items-center justify-between'>
            <div>
              <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                按日总 Token 吞吐曲线
              </div>
              <div className='text-xs text-[var(--foreground-tertiary)]'>
                {data.scopeNotice}
              </div>
            </div>
            <TrendingUp className='size-4 text-primary' />
          </div>

          <ChartContainer
            config={modelTrendConfig}
            className='aspect-auto h-[206px] w-full'
          >
            <AreaChart
              data={data.dailyTrend}
              margin={{ top: 6, right: 8, left: -8, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray='3 3' />
              <XAxis dataKey='date' tickLine={false} axisLine={false} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${Math.round(v / 10000)}w`}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type='monotone'
                dataKey='totalTokens'
                stroke='var(--color-totalTokens)'
                fill='var(--color-totalTokens)'
                fillOpacity={0.18}
                strokeWidth={2}
              />
            </AreaChart>
          </ChartContainer>
        </div>

        <div className='flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-4'>
          <div className='space-y-2'>
            <div className='flex items-center gap-1.5 text-[14px] font-medium text-[var(--foreground-strong)]'>
              <Sparkles className='size-4 text-primary' />
              <span>成本结构洞察与共享预算水位</span>
            </div>
            {data.insights.slice(0, 2).map((ins) => (
              <div
                key={ins.key}
                className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5'
              >
                <div className='flex items-center justify-between gap-2'>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    {ins.title}
                  </span>
                  <Badge variant={ins.tone === 'warn' ? 'warning' : 'primary'}>
                    {ins.headline}
                  </Badge>
                </div>
                <div className='mt-1 text-xs leading-5 text-[var(--foreground-secondary)]'>
                  {ins.detail}
                </div>
              </div>
            ))}
          </div>

          <div className='space-y-2 border-t border-[var(--row-border)] pt-2.5'>
            {data.channelHealth.alerts.map((al) => (
              <div key={al.id} className='space-y-1'>
                <div className='flex items-center justify-between text-xs'>
                  <span className='truncate font-medium text-foreground'>
                    {al.name}
                  </span>
                  <span className='shrink-0 font-mono text-[var(--warning-fg)] tabular-nums'>
                    日预算 {al.usagePct}%
                  </span>
                </div>
                <Progress value={al.usagePct} tone='warning' className='h-1.5' />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. 统一双卡片标准表格骨架：按模型供应商 / 按业务场景成本核算表 */}
      <DataTableFilterCard
        table={table}
        searchKey='entity'
        searchPlaceholder={
          dimension === 'model'
            ? '搜索供应商或模型编码...'
            : '搜索业务场景名称...'
        }
        extraLeft={
          <>
            <DataTableFacetedFilter
              column={table.getColumn('providerLabel')}
              title='供应商'
              options={providerFacetOptions}
            />
            <DataTableFacetedFilter
              column={table.getColumn('scopeCode')}
              title='口径范围'
              options={[
                { label: '平台资源池', value: 'platform' },
                { label: '客户自有密钥', value: 'custom' },
              ]}
            />
          </>
        }
        extraRight={
          <ToggleGroup
            type='single'
            size='xs'
            value={dimension}
            onValueChange={(v) => {
              if (v) setDimension(v as 'model' | 'biz')
            }}
            aria-label='成本分组维度'
          >
            <ToggleGroupItem value='model'>按供应商与模型</ToggleGroupItem>
            <ToggleGroupItem value='biz'>按业务场景分摊</ToggleGroupItem>
          </ToggleGroup>
        }
      />

      <DataTablePanel
        table={table}
        entityLabel='项核算记录'
        onRefresh={() => void loadData()}
        columnLabels={{
          scopeCode: '归属口径',
          providerLabel: '供应商',
          calls: '调用次数',
          successRate: '推理成功率',
          totalTokens: '吞吐规模 (Token)',
          estimatedCostRmb: '折算成本 (¥)',
          avgLatencyMs: '平均耗时',
        }}
        actions={
          <Button
            variant='outline'
            size='sm'
            onClick={() =>
              exportRowsToCsv(
                `getfa-model-stats-${dimension}`,
                ['名称', '编码/副标', '归属口径', '调用次数', '成功率', '总Tokens', '折算成本(¥)'],
                table
                  .getFilteredRowModel()
                  .rows.map((r) => [
                    r.original.title,
                    r.original.subtitle,
                    r.original.scopeLabel,
                    r.original.calls,
                    `${r.original.successRate}%`,
                    r.original.totalTokens,
                    r.original.estimatedCostRmb.toFixed(2),
                  ])
              )
            }
          >
            <Download className='size-3.5' />
            导出成本对账单
          </Button>
        }
      />
    </>
  )
}
