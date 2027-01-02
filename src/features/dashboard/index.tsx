import { useMemo, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import {
  AlertTriangle,
  Bot,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  Percent,
  Send,
  Users,
  Zap,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { useCountTo } from '@/hooks/use-count-to'
import { appMessage, appNotify } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import {
  type DashTaskItem,
  makeChannelSlots,
  type PlanCode,
  useMockStore,
} from '@/mocks/mock-db'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Tracker } from '@/components/telemetry'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const chartConfig = {
  webPub: {
    label: '官网 CMS 发文',
    color: 'var(--chart-1)',
  },
  mediaPub: {
    label: '自媒体矩阵发文',
    color: 'var(--chart-2)',
  },
  creditsK: {
    label: '算力消耗 (千点)',
    color: 'var(--chart-3)',
  },
} satisfies ChartConfig

function buildTrendData(days: number) {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(2027, 0, 2 - (days - 1 - i))
    const label = `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')}`
    const webPub = Math.round(
      2600 + i * (900 / Math.max(1, days)) + Math.sin(i * 0.8) * 240
    )
    const mediaPub = Math.round(
      3800 + i * (1300 / Math.max(1, days)) + Math.cos(i * 0.9) * 320
    )
    const creditsK = Math.round((webPub + mediaPub) * 0.36)
    return {
      date: label,
      webPub,
      mediaPub,
      creditsK,
    }
  })
}

function StatKpiCard({
  label,
  value,
  decimals = 0,
  unit,
  delta,
  up,
  sub,
  icon: Icon,
}: {
  label: string
  value: number
  decimals?: number
  unit: string
  delta: string
  up: boolean
  sub: string
  icon: React.ComponentType<{ className?: string }>
}) {
  const animated = useCountTo(value, { decimals })

  return (
    <Card className='group/stat justify-between px-5 py-4 transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card-hover)]'>
      <div className='flex items-center justify-between gap-2'>
        <span className='text-[13px] leading-5 text-[var(--foreground-tertiary)]'>
          {label}
        </span>
        <span className='grid size-7 shrink-0 place-items-center rounded-[6px] bg-[var(--surface-muted)] text-[var(--foreground-tertiary)] transition-colors duration-150 group-hover/stat:bg-[var(--primary-soft)] group-hover/stat:text-primary'>
          <Icon className='size-[15px] stroke-[1.7]' />
        </span>
      </div>

      <div className='mt-2 flex items-baseline gap-1.5 whitespace-nowrap'>
        <span className='text-stat text-foreground'>{animated}</span>
        <small className='text-[13px] font-normal text-[var(--foreground-muted)]'>
          {unit}
        </small>
      </div>

      <div className='mt-3 flex items-center gap-2 text-xs whitespace-nowrap text-[var(--foreground-muted)]'>
        <span
          className={cn(
            'inline-flex h-5 items-center rounded-full px-1.5 font-mono text-[11px] font-medium tabular-nums',
            up
              ? 'bg-[var(--success-bg)] text-[var(--success-fg)]'
              : 'bg-[var(--danger-bg)] text-[var(--danger-fg)]'
          )}
        >
          {delta}
        </span>
        <span>较上周</span>
        <span className='ms-auto'>{sub}</span>
      </div>
    </Card>
  )
}

const PLAN_DIST: Array<{
  code: PlanCode
  name: string
  count: number
  label: string
  barColor: string
}> = [
  {
    code: 'pro',
    name: '专业版',
    count: 543,
    label: '543 户 · 36%',
    barColor: 'var(--primary)',
  },
  {
    code: 'basic',
    name: '基础版',
    count: 431,
    label: '431 户 · 29%',
    barColor: 'var(--primary-light-2)',
  },
  {
    code: 'flagship',
    name: '旗舰版',
    count: 334,
    label: '334 户 · 22%',
    barColor: 'var(--primary-light-4)',
  },
  {
    code: 'trial',
    name: '试用版',
    count: 186,
    label: '186 户 · 13%',
    barColor: 'var(--primary-light-6)',
  },
]

export function Dashboard() {
  const navigate = useNavigate()
  const customers = useMockStore((s) => s.customers)
  const channels = useMockStore((s) => s.channels)
  const drilldownArticles = useMockStore((s) => s.drilldownArticles)
  const dashTasks = useMockStore((s) => s.dashTasks)
  const retryDashTask = useMockStore((s) => s.retryDashTask)
  const pendingApprovals = useMockStore(
    (s) => s.approvals.filter((a) => a.status === 'pending').length
  )

  const expiringCustomers = useMemo(
    () => customers.filter((c) => c.state === 'expiring').length,
    [customers]
  )
  const failedArticles24h = useMemo(
    () => drilldownArticles.filter((a) => a.status === 'failed').length,
    [drilldownArticles]
  )
  const channelAlertCount = useMemo(
    () =>
      channels.filter(
        (ch) => ch.cooling || ch.used / Math.max(1, ch.quota) >= 0.8
      ).length,
    [channels]
  )

  const [range, setRange] = useState<7 | 14 | 30 | 2>(14)
  const [seriesOn, setSeriesOn] = useState({
    webPub: true,
    mediaPub: true,
    creditsK: true,
  })
  const [taskFilter, setTaskFilter] = useState<'all' | 'warning' | 'info'>(
    'all'
  )
  const [activeTask, setActiveTask] = useState<DashTaskItem | null>(null)

  const chartData = useMemo(
    () => buildTrendData(range === 2 ? 7 : range),
    [range]
  )

  const filteredTasks = useMemo(
    () =>
      dashTasks.filter(
        (t) => taskFilter === 'all' || t.statusTone === taskFilter
      ),
    [dashTasks, taskFilter]
  )

  const toggleSeries = (key: 'webPub' | 'mediaPub' | 'creditsK') => {
    if (seriesOn[key] && Object.values(seriesOn).filter(Boolean).length === 1) {
      appMessage.info('至少保留一条趋势序列')
      return
    }
    setSeriesOn((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const channelMonitors = useMemo(
    () => [
      {
        name: 'DeepSeek-V3 主力池',
        badge: '预算预警',
        tone: 'danger' as const,
        quotaText: '82%',
        slots: makeChannelSlots(0, true, 99.6, 8420),
      },
      {
        name: '通义千问 Qwen-Max',
        badge: '偶发抖动',
        tone: 'warning' as const,
        quotaText: '64%',
        slots: makeChannelSlots(1, true, 99.4, 4190),
      },
      {
        name: '豆包 Doubao-Pro',
        badge: '健康',
        tone: 'success' as const,
        quotaText: '41%',
        slots: makeChannelSlots(2, true, 99.9, 1840),
      },
    ],
    []
  )

  const warnCount = dashTasks.filter((t) => t.statusTone === 'warning').length
  const runningCount = dashTasks.filter((t) => t.statusTone === 'info').length

  return (
    <>
      <TopBar section='核心工作台' title='经营总览' />

      <Main>
        {/* 顶排 4 项风险快办提示胶囊卡（点击直达对应治理页并携带过滤上下文） */}
        <section className='grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'>
          {[
            {
              label: '待审实名认证',
              count: pendingApprovals,
              unit: '单',
              tone: 'border-[var(--warning-border)] bg-[var(--surface)]',
              badgeCls: 'bg-[var(--warning-bg)] text-[var(--warning-fg)]',
              icon: FileCheck2,
              to: '/approvals' as const,
              hint: '含 1 单信用代码冲突预警',
            },
            {
              label: '24h 发布/生成失败',
              count: failedArticles24h,
              unit: '篇',
              tone: 'border-[var(--danger-border)] bg-[var(--surface)]',
              badgeCls: 'bg-[var(--danger-bg)] text-[var(--danger-fg)]',
              icon: AlertTriangle,
              to: '/operations/article-stats' as const,
              hint: '支持下钻一键批量重放',
            },
            {
              label: '模型预算/冷却告警',
              count: channelAlertCount,
              unit: '路',
              tone: 'border-[var(--primary-light-8)] bg-[var(--surface)]',
              badgeCls: 'bg-[var(--primary-subtle)] text-primary',
              icon: Bot,
              to: '/ai-models' as const,
              hint: 'DeepSeek 主池日预算 82%',
            },
            {
              label: '7 日内临期企业会员',
              count: expiringCustomers,
              unit: '户',
              tone: 'border-[var(--surface-border)] bg-[var(--surface)]',
              badgeCls: 'bg-[var(--info-bg)] text-[var(--info-fg)]',
              icon: Clock,
              to: '/users' as const,
              search: { status: ['expiring'] },
              hint: '点击筛选续费跟进名单',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.label}
                to={item.to as never}
                search={item.search as never}
                className={cn(
                  'group flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 shadow-[var(--shadow-card)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-primary hover:shadow-[var(--shadow-card-hover)]',
                  item.tone
                )}
              >
                <div className='flex min-w-0 items-center gap-3'>
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-[8px]',
                      item.badgeCls
                    )}
                  >
                    <Icon className='size-4 stroke-[1.75]' />
                  </span>
                  <div className='min-w-0'>
                    <div className='truncate text-[13px] font-medium text-[var(--foreground-strong)]'>
                      {item.label}
                    </div>
                    <div className='truncate text-xs text-[var(--foreground-tertiary)]'>
                      {item.hint}
                    </div>
                  </div>
                </div>
                <div className='flex shrink-0 items-center gap-1'>
                  <span className='font-mono text-lg font-medium text-foreground tabular-nums'>
                    {item.count}
                  </span>
                  <span className='text-xs text-[var(--foreground-muted)]'>
                    {item.unit}
                  </span>
                  <ChevronRight className='size-4 text-[var(--foreground-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-primary' />
                </div>
              </Link>
            )
          })}
        </section>

        {/* 核心 4 张纯白 KPI 指标卡 */}
        <section className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4'>
          <StatKpiCard
            label='活跃企业客户'
            value={1284}
            unit='户'
            delta='+8.4%'
            up={true}
            sub='今日新开户 24'
            icon={Users}
          />
          <StatKpiCard
            label='今日发布成功'
            value={8932}
            unit='篇'
            delta='+12.6%'
            up={true}
            sub='队列运行中 38'
            icon={Send}
          />
          <StatKpiCard
            label='全渠道成功率'
            value={98.4}
            decimals={1}
            unit='%'
            delta='-0.3%'
            up={false}
            sub='授权过期 37'
            icon={Percent}
          />
          <StatKpiCard
            label='今日算力消耗'
            value={312.4}
            decimals={1}
            unit='万点'
            delta='+6.2%'
            up={true}
            sub='通道成本 ¥286.4'
            icon={Zap}
          />
        </section>

        {/* 第二排：24 栅格（15 : 9 非对称） */}
        <section className='grid grid-cols-1 gap-3.5 xl:grid-cols-24'>
          <Card className='p-5 xl:col-span-15'>
            <div className='flex flex-wrap items-center justify-between gap-2.5'>
              <div className='flex flex-wrap items-center gap-2'>
                <h2 className='text-card-title text-[var(--foreground-strong)]'>
                  跨渠道发文吞吐
                </h2>
                <Badge variant='neutral'>
                  日均{' '}
                  <b className='mx-0.5 font-mono font-medium text-[var(--foreground-strong)] tabular-nums'>
                    8,420
                  </b>{' '}
                  篇{' '}
                  <span className='ms-1 font-mono text-[var(--success-fg)]'>
                    +12.6%
                  </span>
                </Badge>
              </div>

              <div className='flex flex-wrap items-center gap-2'>
                {/* 可开关序列图例：官网 / 自媒体 / 算力消耗 */}
                <div className='flex flex-wrap items-center gap-1.5'>
                  {(
                    [
                      ['webPub', '官网 CMS', 'var(--chart-1)'],
                      ['mediaPub', '自媒体矩阵', 'var(--chart-2)'],
                      ['creditsK', '算力(千点)', 'var(--chart-3)'],
                    ] as const
                  ).map(([key, label, dotBg]) => (
                    <button
                      key={key}
                      type='button'
                      aria-pressed={seriesOn[key]}
                      onClick={() => toggleSeries(key)}
                      className={cn(
                        'inline-flex h-6 items-center gap-1.5 rounded-full border border-[var(--surface-border)] bg-[var(--surface)] px-2 text-xs text-[var(--foreground-secondary)] transition-all hover:bg-[var(--surface-hover)]',
                        !seriesOn[key] &&
                          'bg-[var(--surface-muted)] line-through opacity-45'
                      )}
                    >
                      <i
                        aria-hidden='true'
                        style={{ backgroundColor: dotBg }}
                        className='size-2 rounded-[2px]'
                      />
                      {label}
                    </button>
                  ))}
                </div>

                {/* 7 / 14 / 30 天 / 本月 分段切换 */}
                <div
                  role='group'
                  aria-label='时间范围'
                  className='inline-flex h-7 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'
                >
                  {(
                    [
                      [7, '7天'],
                      [14, '14天'],
                      [30, '30天'],
                      [2, '本月'],
                    ] as const
                  ).map(([d, label]) => (
                    <button
                      key={d}
                      type='button'
                      aria-pressed={range === d}
                      onClick={() => setRange(d)}
                      className={cn(
                        'h-full rounded-[6px] px-2.5 text-xs transition-colors',
                        range === d
                          ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                          : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <Button
                  type='button'
                  variant='outline'
                  size='xs'
                  onClick={() =>
                    appNotify.info(
                      '正在生成经营简报',
                      `将导出跨渠道发文吞吐与算力消耗 CSV / PDF 报表`
                    )
                  }
                >
                  <Download className='size-3.5' />
                  导出
                </Button>
              </div>
            </div>

            <div className='mt-3 h-[252px] w-full'>
              <ChartContainer
                config={chartConfig}
                className='aspect-auto h-full w-full'
              >
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id='fillWebPub' x1='0' y1='0' x2='0' y2='1'>
                      <stop
                        offset='5%'
                        stopColor='var(--color-webPub)'
                        stopOpacity={0.22}
                      />
                      <stop
                        offset='95%'
                        stopColor='var(--color-webPub)'
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                    <linearGradient id='fillMediaPub' x1='0' y1='0' x2='0' y2='1'>
                      <stop
                        offset='5%'
                        stopColor='var(--color-mediaPub)'
                        stopOpacity={0.2}
                      />
                      <stop
                        offset='95%'
                        stopColor='var(--color-mediaPub)'
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                    <linearGradient id='fillCreditsK' x1='0' y1='0' x2='0' y2='1'>
                      <stop
                        offset='5%'
                        stopColor='var(--color-creditsK)'
                        stopOpacity={0.16}
                      />
                      <stop
                        offset='95%'
                        stopColor='var(--color-creditsK)'
                        stopOpacity={0.01}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray='4 4' vertical={false} />
                  <XAxis
                    dataKey='date'
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={18}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={6}
                    tickFormatter={(v: number) =>
                      v >= 1000
                        ? `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k`
                        : `${v}`
                    }
                  />
                  <ChartTooltip
                    cursor={{
                      stroke: 'var(--border-strong)',
                      strokeDasharray: '3 3',
                    }}
                    content={<ChartTooltipContent />}
                  />
                  {seriesOn.webPub && (
                    <Area
                      type='monotone'
                      dataKey='webPub'
                      name='官网 CMS 发文'
                      stroke='var(--color-webPub)'
                      strokeWidth={2.2}
                      fill='url(#fillWebPub)'
                      activeDot={{ r: 4 }}
                    />
                  )}
                  {seriesOn.mediaPub && (
                    <Area
                      type='monotone'
                      dataKey='mediaPub'
                      name='自媒体矩阵发文'
                      stroke='var(--color-mediaPub)'
                      strokeWidth={2}
                      fill='url(#fillMediaPub)'
                      activeDot={{ r: 4 }}
                    />
                  )}
                  {seriesOn.creditsK && (
                    <Area
                      type='monotone'
                      dataKey='creditsK'
                      name='算力消耗 (千点)'
                      stroke='var(--color-creditsK)'
                      strokeWidth={2}
                      fill='url(#fillCreditsK)'
                      activeDot={{ r: 4 }}
                    />
                  )}
                </AreaChart>
              </ChartContainer>
            </div>
          </Card>

          <Card className='justify-between p-5 xl:col-span-9'>
            <div className='flex items-center justify-between gap-2'>
              <div className='flex items-center gap-2'>
                <h2 className='text-card-title text-[var(--foreground-strong)]'>
                  客户套餐分布
                </h2>
                <Badge variant='neutral' className='tabular-nums'>
                  1,494 户
                </Badge>
              </div>
              <Link
                to='/users'
                className='inline-flex items-center gap-0.5 text-xs text-primary hover:underline'
              >
                全部客户
                <ChevronRight className='size-3.5' />
              </Link>
            </div>

            <div className='mt-3.5 flex flex-1 flex-col justify-between gap-2.5'>
              {PLAN_DIST.map((item) => (
                <button
                  key={item.code}
                  type='button'
                  onClick={() => {
                    appMessage.info(`已按「${item.name}」筛选客户`)
                    void navigate({
                      to: '/users',
                      search: { plan: [item.code] },
                    })
                  }}
                  className='group/bar -mx-2 flex flex-col gap-1.5 rounded-[8px] px-2.5 py-2 text-start transition-colors hover:bg-[var(--surface-hover)]'
                >
                  <div className='flex items-baseline justify-between gap-2 text-[13px]'>
                    <span className='inline-flex items-center font-normal text-[var(--foreground-strong)]'>
                      {item.name}
                      <ChevronRight className='ms-1 size-3.5 -translate-x-1 text-primary opacity-0 transition-all duration-150 group-hover/bar:translate-x-0 group-hover/bar:opacity-100' />
                    </span>
                    <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                      {item.label}
                    </span>
                  </div>
                  <div className='h-[5px] w-full overflow-hidden rounded-full bg-[var(--g-200)]'>
                    <div
                      style={{
                        width: `${((item.count / 543) * 100).toFixed(1)}%`,
                        backgroundColor: item.barColor,
                      }}
                      className='h-full rounded-full transition-all duration-500'
                    />
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </section>

        {/* 第三排：24 栅格（14 : 10 非对称） */}
        <section className='grid grid-cols-1 gap-3.5 xl:grid-cols-24'>
          <Card className='overflow-hidden xl:col-span-14'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] px-5 py-3.5'>
              <h2 className='text-card-title text-[var(--foreground-strong)]'>
                近期发布任务流
              </h2>
              <div className='flex items-center gap-2.5'>
                <div className='inline-flex h-7 items-center rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-0.5'>
                  {(
                    [
                      ['all', `全部 ${dashTasks.length}`],
                      ['warning', `异常 ${warnCount}`],
                      ['info', `运行中 ${runningCount}`],
                    ] as const
                  ).map(([key, text]) => (
                    <button
                      key={key}
                      type='button'
                      aria-pressed={taskFilter === key}
                      onClick={() => setTaskFilter(key)}
                      className={cn(
                        'h-full rounded-[6px] px-2.5 text-xs tabular-nums transition-colors',
                        taskFilter === key
                          ? 'bg-[var(--surface)] font-medium text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.07)]'
                          : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                      )}
                    >
                      {text}
                    </button>
                  ))}
                </div>
                <Link
                  to='/module/$slug'
                  params={{ slug: 'tasks' }}
                  className='inline-flex items-center gap-0.5 text-xs text-primary hover:underline'
                >
                  更多
                  <ChevronRight className='size-3.5' />
                </Link>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow className='hover:bg-transparent'>
                  <TableHead className='ps-5'>单号</TableHead>
                  <TableHead>文章标题 / 客户</TableHead>
                  <TableHead>目标渠道</TableHead>
                  <TableHead className='text-end'>算力</TableHead>
                  <TableHead className='ps-5'>状态</TableHead>
                  <TableHead className='pe-5 text-end'>时间</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.map((tk) => (
                  <TableRow
                    key={tk.id}
                    onClick={() => setActiveTask(tk)}
                    className='cursor-pointer'
                  >
                    <TableCell className='ps-5 font-mono text-xs text-[var(--foreground-tertiary)]'>
                      {tk.id}
                    </TableCell>
                    <TableCell>
                      <div className='max-w-[196px] truncate font-medium text-[var(--foreground-strong)]'>
                        {tk.title}
                      </div>
                      <div className='text-xs text-[var(--foreground-muted)]'>
                        {tk.client}
                      </div>
                    </TableCell>
                    <TableCell className='text-[13px]'>{tk.channel}</TableCell>
                    <TableCell className='text-end font-mono tabular-nums'>
                      {tk.credits}
                    </TableCell>
                    <TableCell className='ps-5'>
                      <StatusBadge
                        tone={tk.statusTone}
                        label={tk.statusLabel}
                      />
                    </TableCell>
                    <TableCell className='pe-5 text-end font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                      {tk.time}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className='flex flex-col justify-between p-5 xl:col-span-10'>
            <div>
              <div className='flex items-center justify-between gap-2'>
                <h2 className='text-card-title text-[var(--foreground-strong)]'>
                  模型通道 24h 水位
                </h2>
                <Link
                  to='/ai-models'
                  className='inline-flex items-center gap-0.5 text-xs text-primary hover:underline'
                >
                  通道治理
                  <ChevronRight className='size-3.5' />
                </Link>
              </div>

              <div className='mt-3.5 space-y-3'>
                {channelMonitors.map((ch) => (
                  <div key={ch.name}>
                    <div className='mb-1.5 flex items-center gap-2'>
                      <span className='text-[13px] text-[var(--foreground-strong)]'>
                        {ch.name}
                      </span>
                      <Badge variant={ch.tone}>{ch.badge}</Badge>
                      <span className='ms-auto font-mono text-xs text-[var(--foreground-muted)] tabular-nums'>
                        预算 {ch.quotaText}
                      </span>
                    </div>
                    <Tracker data={ch.slots} />
                  </div>
                ))}
              </div>
            </div>

            <Alert
              variant='warning'
              className='mt-4 items-center px-3.5 py-2.5 [&>svg]:mt-0'
            >
              <FileCheck2 className='size-4' />
              <div className='flex flex-1 flex-wrap items-center gap-1.5'>
                <AlertTitle>{pendingApprovals} 条企业实名认证待审核</AlertTitle>
                <span className='text-xs text-[var(--foreground-tertiary)]'>
                  · 最早等待 26h
                </span>
                <Link
                  to='/approvals'
                  className='ms-auto text-xs font-medium text-primary hover:underline'
                >
                  立即处理 →
                </Link>
              </div>
            </Alert>
          </Card>
        </section>
      </Main>

      {/* 任务执行回执弹窗 */}
      <Dialog
        open={!!activeTask}
        onOpenChange={(open) => !open && setActiveTask(null)}
      >
        <DialogContent size='sm'>
          {activeTask && (
            <>
              <DialogHeader>
                <DialogTitle>任务执行回执 · {activeTask.id}</DialogTitle>
              </DialogHeader>
              <dl className='grid grid-cols-1 gap-x-6 gap-y-4 pt-1 text-sm sm:grid-cols-2'>
                <div>
                  <dt className='text-xs text-[var(--foreground-tertiary)]'>
                    文章标题
                  </dt>
                  <dd className='mt-0.5 font-medium text-[var(--foreground-strong)]'>
                    {activeTask.title}
                  </dd>
                </div>
                <div>
                  <dt className='text-xs text-[var(--foreground-tertiary)]'>
                    所属租户
                  </dt>
                  <dd className='mt-0.5 text-foreground'>{activeTask.client}</dd>
                </div>
                <div>
                  <dt className='text-xs text-[var(--foreground-tertiary)]'>
                    分发渠道
                  </dt>
                  <dd className='mt-0.5 text-foreground'>
                    {activeTask.channel}
                  </dd>
                </div>
                <div>
                  <dt className='text-xs text-[var(--foreground-tertiary)]'>
                    算力记账
                  </dt>
                  <dd className='mt-0.5 font-mono tabular-nums'>
                    {activeTask.credits} 点
                  </dd>
                </div>
                <div>
                  <dt className='text-xs text-[var(--foreground-tertiary)]'>
                    当前状态
                  </dt>
                  <dd className='mt-0.5'>
                    <StatusBadge
                      tone={activeTask.statusTone}
                      label={activeTask.statusLabel}
                    />
                  </dd>
                </div>
                <div>
                  <dt className='text-xs text-[var(--foreground-tertiary)]'>
                    最新回执
                  </dt>
                  <dd className='mt-0.5 font-mono tabular-nums'>
                    今日 {activeTask.time}
                  </dd>
                </div>
              </dl>
              <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setActiveTask(null)}
                >
                  关闭
                </Button>
                {activeTask.statusTone === 'warning' && (
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => {
                      retryDashTask(activeTask.id)
                      setActiveTask(null)
                      appMessage.success('已重新推入高优分发队列')
                    }}
                  >
                    立即重试
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
