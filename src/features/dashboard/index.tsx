import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  FileCheck2,
  Info,
  Lock,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  type DashboardOverviewResponse,
  type DashboardTrendRange,
} from '@/contracts/admin-dto'
import { cn } from '@/lib/utils'
import {
  dashboardAdminService,
  notifyAdminError,
  useAdminSession,
} from '@/services/admin'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'

const trendChartConfig = {
  totalSucceeded: { label: '全网成功发文 (篇)', color: 'var(--primary)' },
  creditsConsumed: { label: '结算消耗算力 (点)', color: '#10b981' },
} satisfies ChartConfig

const WINDOW_TABS: Array<{ key: DashboardTrendRange; label: string }> = [
  { key: 'this_month', label: '今日实时' },
  { key: '7d', label: '近 7 日' },
  { key: '30d', label: '近 30 日' },
]

export function Dashboard() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/' })
  const session = useAdminSession()

  const activeRange: DashboardTrendRange = search.trendRange || '7d'
  const [data, setData] = useState<DashboardOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchOverview = useCallback(async (range: DashboardTrendRange) => {
    setLoading(true)
    try {
      const res = await dashboardAdminService.getOverview(range)
      setData(res)
    } catch (err) {
      notifyAdminError(err, '加载控制台总览失败')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchOverview(activeRange)
  }, [activeRange, fetchOverview, session.id])

  const handleRangeChange = (next: DashboardTrendRange) => {
    void navigate({
      to: '/',
      search: { trendRange: next },
      replace: true,
    })
  }

  const mergedTrend = useMemo(() => {
    if (!data) return []
    return data.publishTrend.map((pt, idx) => {
      const ct = data.costCreditTrend[idx]
      return {
        date: pt.date,
        totalSucceeded: pt.totalSucceeded,
        websiteSucceeded: pt.websiteSucceeded,
        selfMediaSucceeded: pt.selfMediaSucceeded,
        creditsConsumed: ct?.creditsConsumed ?? 0,
      }
    })
  }, [data])

  const totalPlanClients =
    data?.planDistribution.reduce((acc, p) => acc + p.value, 0) || 1

  return (
    <>
      <TopBar
        section='总览与运营'
        title='控制台总览'
        onRefresh={() => void fetchOverview(activeRange)}
      />

      <Main className='gap-3.5'>
        {/* 顶部单行轻量时间窗胶囊 + 实时刷新条 */}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div
            role='group'
            aria-label='数据统计时间窗'
            className='inline-flex items-center rounded-[8px] border border-[var(--row-border)] bg-[var(--surface)] p-0.5 shadow-[var(--shadow-card)]'
          >
            {WINDOW_TABS.map((tab) => {
              const active = activeRange === tab.key
              return (
                <button
                  key={tab.key}
                  type='button'
                  aria-pressed={active}
                  onClick={() => handleRangeChange(tab.key)}
                  className={cn(
                    'inline-flex h-7 items-center rounded-[6px] px-3 text-[13px] transition-colors',
                    active
                      ? 'bg-[var(--primary-subtle)] font-medium text-primary'
                      : 'text-[var(--foreground-tertiary)] hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <div className='flex items-center gap-2 text-xs text-[var(--foreground-tertiary)]'>
            <span className='hidden sm:inline'>
              最新采样{' '}
              <span className='font-mono tabular-nums'>
                {data?.refreshedAt.slice(11, 19) || '--:--:--'}
              </span>
            </span>
            <Button
              type='button'
              variant='outline'
              size='xs'
              onClick={() => void fetchOverview(activeRange)}
            >
              <RefreshCw
                className={cn('size-3.5', loading && 'animate-spin')}
              />
              刷新数据
            </Button>
          </div>
        </div>

        {/* 第一排：5 张等高留白纯白 KPI 卡（28px font-mono 主数字 + 1 行清爽微指标） */}
        <section
          aria-label='核心经营指标'
          className='grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5'
        >
          {loading || !data ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4'
              >
                <Skeleton className='h-4 w-24' />
                <Skeleton className='mt-3 h-8 w-24' />
                <Skeleton className='mt-3.5 h-3.5 w-32' />
              </div>
            ))
          ) : (
            <>
              <KpiStatCard
                title='终端客户总数'
                icon={Users}
                value={data.kpis.users.total.toLocaleString()}
                unit='家'
                microText={`正常启用 ${data.kpis.users.enabled} · 今日新开 +${data.kpis.users.todayNew}`}
                detailTitle='企业客户账户结构'
                details={[
                  { label: '注册客户总数', value: `${data.kpis.users.total} 家` },
                  { label: '正常服务客户', value: `${data.kpis.users.enabled} 家` },
                  {
                    label: '已停用客户',
                    value: `${data.kpis.users.total - data.kpis.users.enabled} 家`,
                  },
                  { label: '今日新增开户', value: `+${data.kpis.users.todayNew} 家` },
                ]}
                to='/users'
              />

              <KpiStatCard
                title='生效订阅与临期'
                icon={Crown}
                value={data.kpis.memberships.activePaid.toLocaleString()}
                unit='家'
                microText={`试用 ${data.kpis.memberships.trial} · 临期预警 ${data.alerts.expiringMemberships7d}`}
                detailTitle='商业套餐生命周期'
                details={[
                  { label: '正式付费生效中', value: `${data.kpis.memberships.activePaid} 家` },
                  { label: '新客试用体验中', value: `${data.kpis.memberships.trial} 家` },
                  { label: '7 日内临期客户', value: `${data.alerts.expiringMemberships7d} 家` },
                  { label: '到期未续费客户', value: `${data.kpis.memberships.expired} 家` },
                ]}
                to='/products'
              />

              <KpiStatCard
                title='今日全网成功发文'
                icon={Send}
                value={data.kpis.todayPublishing.totalSucceeded.toLocaleString()}
                unit='篇'
                microText={`成功率 ${data.kpis.todayPublishing.successRate}% · 运行 ${data.kpis.todayPublishing.runningTasks} 批`}
                detailTitle='双渠道发布履约细分'
                details={[
                  { label: '企业官网成功发布', value: `${data.kpis.todayPublishing.websiteSucceeded} 篇` },
                  { label: '自媒体矩阵成功分发', value: `${data.kpis.todayPublishing.selfMediaSucceeded} 篇` },
                  { label: '近 24h 异常失败', value: `${data.kpis.todayPublishing.failed} 篇` },
                  { label: '当前运行中队列', value: `${data.kpis.todayPublishing.runningTasks} 个` },
                ]}
                to='/article-tasks'
              />

              <KpiStatCard
                title='今日模型调用与成功率'
                icon={Bot}
                value={data.kpis.todayModel.calls.toLocaleString()}
                unit='次'
                microText={`成功率 ${data.kpis.todayModel.successRate}% · ¥${data.kpis.todayModel.estimatedCostRmb.toFixed(2)}`}
                detailTitle='平台模型调度池今日账单'
                details={[
                  { label: '今日总推理请求', value: `${data.kpis.todayModel.calls} 次` },
                  { label: '调度综合成功率', value: `${data.kpis.todayModel.successRate}%` },
                  {
                    label: '累计吞吐规模',
                    value: `${(data.kpis.todayModel.totalTokens / 10000).toFixed(1)} 万 Token`,
                  },
                  { label: '折算供应商成本', value: `¥${data.kpis.todayModel.estimatedCostRmb.toFixed(2)}` },
                ]}
                to='/operations'
                linkSearch={{ tab: 'model-stats' }}
              />

              <KpiStatCard
                title='客户可用算力总池'
                icon={Coins}
                value={data.kpis.credits.totalBalance.toLocaleString()}
                unit='点'
                microText={`今日消耗 ${data.kpis.credits.todayConsumed.toLocaleString()} · 冻结 ${data.kpis.credits.totalFrozen}`}
                detailTitle='全站客户算力资产快照'
                details={[
                  { label: '客户可用总余额', value: `${data.kpis.credits.totalBalance.toLocaleString()} 点` },
                  { label: '执行中预占冻结', value: `${data.kpis.credits.totalFrozen.toLocaleString()} 点` },
                  { label: '今日已结算扣减', value: `${data.kpis.credits.todayConsumed.toLocaleString()} 点` },
                  { label: '历史累计消耗', value: `${data.kpis.credits.totalConsumed.toLocaleString()} 点` },
                ]}
                to='/credits-ledger'
              />
            </>
          )}
        </section>

        {/* 第二排：左 8 栏 Recharts 发文与算力双序列面积趋势图 + 右 4 栏待办风控快捷入口卡 */}
        <section className='grid grid-cols-1 gap-3.5 lg:grid-cols-12'>
          {/* 左 8 栏：发文与算力双序列面积趋势 */}
          <div className='flex flex-col justify-between rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-8'>
            <div className='mb-4 flex flex-wrap items-center justify-between gap-2'>
              <div>
                <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                  全网发文履约与算力消耗双序列趋势
                </div>
                <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                  同屏追踪官网 / 自媒体每日成功发文规模与平台结算算力走势（{data?.trendRangeLabel || '近 7 天'}）
                </div>
              </div>

              <div className='flex items-center gap-3 text-xs text-[var(--foreground-secondary)]'>
                <span className='inline-flex items-center gap-1.5'>
                  <span className='size-2 rounded-full bg-primary' />
                  成功发文 (篇)
                </span>
                <span className='inline-flex items-center gap-1.5'>
                  <span className='size-2 rounded-full bg-[#10b981]' />
                  消耗算力 (点)
                </span>
                <Button variant='ghost' size='xs' asChild>
                  <Link to='/operations' search={{ tab: 'article-stats' }}>
                    运营报表
                    <ArrowUpRight className='size-3.5' />
                  </Link>
                </Button>
              </div>
            </div>

            <ChartContainer
              config={trendChartConfig}
              className='aspect-auto h-[268px] w-full'
            >
              <AreaChart
                data={mergedTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id='fillPub' x1='0' y1='0' x2='0' y2='1'>
                    <stop
                      offset='5%'
                      stopColor='var(--color-totalSucceeded)'
                      stopOpacity={0.22}
                    />
                    <stop
                      offset='95%'
                      stopColor='var(--color-totalSucceeded)'
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                  <linearGradient id='fillCredits' x1='0' y1='0' x2='0' y2='1'>
                    <stop
                      offset='5%'
                      stopColor='var(--color-creditsConsumed)'
                      stopOpacity={0.18}
                    />
                    <stop
                      offset='95%'
                      stopColor='var(--color-creditsConsumed)'
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray='3 3' />
                <XAxis
                  dataKey='date'
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis
                  yAxisId='left'
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                />
                <YAxis
                  yAxisId='right'
                  orientation='right'
                  tickLine={false}
                  axisLine={false}
                  tickMargin={6}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  yAxisId='left'
                  type='monotone'
                  dataKey='totalSucceeded'
                  stroke='var(--color-totalSucceeded)'
                  fill='url(#fillPub)'
                  strokeWidth={2}
                />
                <Area
                  yAxisId='right'
                  type='monotone'
                  dataKey='creditsConsumed'
                  stroke='var(--color-creditsConsumed)'
                  fill='url(#fillCredits)'
                  strokeWidth={1.8}
                />
              </AreaChart>
            </ChartContainer>

            {/* 底部轻量套餐占比微条 */}
            <div className='mt-4 border-t border-[var(--row-border)] pt-3'>
              <div className='flex flex-wrap items-center justify-between gap-2 text-xs'>
                <span className='text-[var(--foreground-tertiary)]'>
                  在用订阅结构（共 {data?.kpis.users.total ?? 0} 家企业）
                </span>
                <div className='flex flex-wrap items-center gap-3'>
                  {(data?.planDistribution || []).map((row) => {
                    const pct = Math.round((row.value / totalPlanClients) * 100)
                    return (
                      <span
                        key={row.name}
                        className='inline-flex items-center gap-1.5 text-[var(--foreground-secondary)]'
                      >
                        <span>{row.name.split('·')[0]!.trim()}</span>
                        <span className='font-mono text-foreground tabular-nums'>
                          {row.value}家 ({pct}%)
                        </span>
                      </span>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* 右 4 栏：待办风控与快捷治理入口卡 */}
          <div className='flex flex-col justify-between rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] lg:col-span-4'>
            <div>
              <div className='mb-3 flex items-center justify-between'>
                <div>
                  <div className='text-[15px] font-medium text-[var(--foreground-strong)]'>
                    待办风控快捷入口
                  </div>
                  <div className='mt-0.5 text-xs text-[var(--foreground-tertiary)]'>
                    点击直达对应业务视图并自动带入筛选条件
                  </div>
                </div>
                <Badge variant='info'>实时巡检</Badge>
              </div>

              <div className='space-y-2'>
                {[
                  {
                    label: '待审实名资质认证',
                    hint: '企业营业执照与律师/医师执业证初审',
                    count: data?.alerts.pendingAuthentications ?? 0,
                    unit: '单',
                    icon: FileCheck2,
                    toneCls: 'bg-[var(--warning-bg)] text-[var(--warning-fg)]',
                    to: '/authentications' as const,
                    search: { status: 'pending' as const },
                  },
                  {
                    label: '临期企业客户跟进',
                    hint: '即将到期或待续签商业订阅名单',
                    count: data?.alerts.expiringMemberships7d ?? 0,
                    unit: '家',
                    icon: Clock,
                    toneCls: 'bg-[var(--primary-subtle)] text-primary',
                    to: '/users' as const,
                    search: { membershipState: 'expiring30d' as const },
                  },
                  {
                    label: '异常与高水位模型通道',
                    hint: `启用 ${data?.runtimeSnapshot.enabledChannels ?? 0} 路 · 冷却隔离 ${data?.runtimeSnapshot.coolingChannels ?? 0} 路`,
                    count: data?.alerts.modelAlertsCount ?? 0,
                    unit: '路',
                    icon: Bot,
                    toneCls: 'bg-[var(--danger-bg)] text-[var(--danger-fg)]',
                    to: '/ai-models' as const,
                    search: { tab: 'channels' as const },
                  },
                  {
                    label: '近 24 小时发文失败重放',
                    hint: '支持按失败原因下钻与一键重置队列',
                    count: data?.alerts.recentPublishFailures24h ?? 0,
                    unit: '篇',
                    icon: AlertTriangle,
                    toneCls: 'bg-[var(--surface-muted)] text-[var(--foreground-secondary)]',
                    to: '/operations' as const,
                    search: { tab: 'article-stats' as const },
                  },
                ].map((item) => {
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.label}
                      to={item.to}
                      search={item.search as never}
                      className='group flex items-center justify-between gap-3 rounded-[10px] border border-[var(--row-border)] px-3 py-2.5 transition-colors hover:border-primary/40 hover:bg-[var(--surface-hover)]'
                    >
                      <div className='flex min-w-0 items-center gap-2.5'>
                        <span
                          className={cn(
                            'grid size-8 shrink-0 place-items-center rounded-[8px]',
                            item.toneCls
                          )}
                        >
                          <Icon className='size-4' />
                        </span>
                        <div className='min-w-0'>
                          <div className='truncate text-[13px] font-medium text-foreground'>
                            {item.label}
                          </div>
                          <div className='truncate text-xs text-[var(--foreground-tertiary)]'>
                            {item.hint}
                          </div>
                        </div>
                      </div>
                      <div className='flex shrink-0 items-center gap-1'>
                        <span className='font-mono text-[15px] font-medium text-foreground tabular-nums'>
                          {item.count}
                        </span>
                        <span className='text-xs text-[var(--foreground-muted)]'>
                          {item.unit}
                        </span>
                        <ChevronRight className='size-3.5 text-[var(--foreground-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-primary' />
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* 底部实名待审微队列（尊重角色权限隔离） */}
            <div className='mt-4 border-t border-[var(--row-border)] pt-3'>
              <div className='mb-2 flex items-center justify-between text-xs'>
                <span className='font-medium text-[var(--foreground-secondary)]'>
                  最新待审资质摘要
                </span>
                <span className='font-mono text-[var(--foreground-muted)] tabular-nums'>
                  队列运行水位{' '}
                  {Math.min(
                    100,
                    ((data?.runtimeSnapshot.runningWebBatches ?? 0) +
                      (data?.runtimeSnapshot.runningSmTasks ?? 0)) *
                      18
                  )}
                  %
                </span>
              </div>

              {!data?.canViewAuthDetail ? (
                <div className='flex items-center gap-2 rounded-[8px] border border-dashed border-[var(--surface-border)] bg-[var(--surface-muted)] px-3 py-2.5 text-xs text-[var(--foreground-tertiary)]'>
                  <Lock className='size-3.5 shrink-0 text-[var(--foreground-muted)]' />
                  <span>当前角色未开通实名资质检视权限，证照主体已自动脱敏</span>
                </div>
              ) : data.pendingAuthPreview.length === 0 ? (
                <div className='rounded-[8px] bg-[var(--surface-muted)] px-3 py-2 text-xs text-[var(--foreground-tertiary)]'>
                  当前实名初审队列已全部处理完毕
                </div>
              ) : (
                <div className='space-y-1.5'>
                  {data.pendingAuthPreview.slice(0, 2).map((item) => (
                    <Link
                      key={item.id}
                      to='/authentications'
                      search={{ status: 'pending' }}
                      className='flex items-center justify-between gap-2 rounded-[6px] px-2 py-1 text-xs hover:bg-[var(--surface-hover)]'
                    >
                      <span className='truncate font-medium text-foreground'>
                        {item.subjectName}
                      </span>
                      <div className='flex shrink-0 items-center gap-1.5'>
                        {item.subjectMismatch && (
                          <Badge variant='warning'>主体待核</Badge>
                        )}
                        <StatusBadge tone='warning' label='待审' />
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              <Progress
                value={Math.min(
                  100,
                  ((data?.runtimeSnapshot.mediaAccountsNormal ?? 1) /
                    Math.max(
                      1,
                      (data?.runtimeSnapshot.mediaAccountsNormal ?? 1) +
                        (data?.runtimeSnapshot.mediaAccountsAbnormal ?? 0)
                    )) *
                    100
                )}
                className='mt-2.5 h-1'
              />
            </div>
          </div>
        </section>
      </Main>
    </>
  )
}

function KpiStatCard({
  title,
  icon: Icon,
  value,
  unit,
  microText,
  detailTitle,
  details,
  to,
  linkSearch,
}: {
  title: string
  icon: React.ElementType
  value: string
  unit: string
  microText: string
  detailTitle: string
  details: Array<{ label: string; value: string }>
  to: string
  linkSearch?: Record<string, unknown>
}) {
  return (
    <div className='group/kpi flex flex-col justify-between rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-5 py-4 shadow-[var(--shadow-card)] transition-[border-color,box-shadow] duration-150 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card-hover)]'>
      <div className='flex items-center justify-between gap-2'>
        <Link
          to={to as never}
          search={linkSearch as never}
          className='truncate text-[13px] leading-5 text-[var(--foreground-tertiary)] hover:text-primary'
        >
          {title}
        </Link>
        <HoverCard openDelay={120} closeDelay={80}>
          <HoverCardTrigger asChild>
            <button
              type='button'
              aria-label={`查看 ${title} 细分数据`}
              className='grid size-7 shrink-0 place-items-center rounded-[6px] bg-[var(--surface-muted)] text-[var(--foreground-tertiary)] transition-colors group-hover/kpi:bg-[var(--primary-subtle)] group-hover/kpi:text-primary'
            >
              <Icon className='size-[15px]' />
            </button>
          </HoverCardTrigger>
          <HoverCardContent align='end' className='w-60 p-3'>
            <div className='mb-2 flex items-center gap-1.5 border-b border-[var(--row-border)] pb-1.5 text-xs font-medium text-[var(--foreground-strong)]'>
              <Info className='size-3.5 text-primary' />
              <span>{detailTitle}</span>
            </div>
            <dl className='space-y-1.5 text-xs'>
              {details.map((d) => (
                <div
                  key={d.label}
                  className='flex items-center justify-between gap-2'
                >
                  <dt className='text-[var(--foreground-tertiary)]'>
                    {d.label}
                  </dt>
                  <dd className='font-mono font-medium text-foreground tabular-nums'>
                    {d.value}
                  </dd>
                </div>
              ))}
            </dl>
          </HoverCardContent>
        </HoverCard>
      </div>

      <div className='my-2.5 flex items-baseline gap-1.5 whitespace-nowrap'>
        <span className='font-mono text-[28px] leading-8 font-medium tracking-[-0.02em] text-foreground tabular-nums'>
          {value}
        </span>
        <span className='text-xs text-[var(--foreground-muted)]'>{unit}</span>
      </div>

      <div className='truncate border-t border-[var(--row-border)] pt-2.5 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
        {microText}
      </div>
    </div>
  )
}
