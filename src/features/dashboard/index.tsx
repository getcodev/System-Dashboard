import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bot,
  ChevronRight,
  Coins,
  Crown,
  FileCheck2,
  Info,
  Lock,
  Send,
  Users,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from 'recharts'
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

const publishChartConfig = {
  websiteSucceeded: { label: '官网发布成功', color: 'var(--primary)' },
  selfMediaSucceeded: { label: '自媒体成功', color: '#10b981' },
  failed: { label: '异常失败', color: '#ef4444' },
} satisfies ChartConfig

const costChartConfig = {
  creditsConsumed: { label: '结算消耗算力', color: 'var(--primary)' },
  modelCostRmb: { label: '上游折算成本(¥)', color: '#f59e0b' },
} satisfies ChartConfig

export function Dashboard() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/' })
  const session = useAdminSession()

  const activeRange: DashboardTrendRange = search.trendRange || '7d'
  const [data, setData] = useState<DashboardOverviewResponse | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchOverview = useCallback(
    async (range: DashboardTrendRange) => {
      setLoading(true)
      try {
        const res = await dashboardAdminService.getOverview(range)
        setData(res)
      } catch (err) {
        notifyAdminError(err, '加载控制台总览失败')
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    void fetchOverview(activeRange)
  }, [activeRange, fetchOverview, session.id])

  const handleRangeChange = (val: string) => {
    if (!val) return
    void navigate({
      to: '/',
      search: { trendRange: val as DashboardTrendRange },
      replace: true,
    })
  }

  const totalPlanClients =
    data?.planDistribution.reduce((acc, p) => acc + p.value, 0) || 1

  return (
    <>
      <TopBar
        section='总览与运营'
        title='控制台总览'
        onRefresh={() => void fetchOverview(activeRange)}
      />

      <Main className='gap-3'>
        {/* 第 1 层（修正 5）：4 项实时预警紧凑单行横条（py-2.5 px-3.5，数值 0 自动降为柔和中性态） */}
        <section
          aria-label='实时待办与异常预警横条'
          className='grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4'
        >
          {[
            {
              key: 'auth',
              label: '实名待人工复核',
              count: data?.alerts.pendingAuthentications ?? 0,
              unit: '单',
              tone: 'warning' as const,
              to: '/authentications' as const,
              search: { status: 'pending' as const },
            },
            {
              key: 'pubFail',
              label: '近 24h 发文异常',
              count: data?.alerts.recentPublishFailures24h ?? 0,
              unit: '条',
              tone: 'danger' as const,
              to: '/operations' as const,
              search: { tab: 'article-stats' as const },
            },
            {
              key: 'modelAlert',
              label: '模型冷却 / 配额告警',
              count: data?.alerts.modelAlertsCount ?? 0,
              unit: '项',
              tone: 'warning' as const,
              to: '/ai-models' as const,
              search: { tab: 'channels' as const },
            },
            {
              key: 'exp7d',
              label: '7 天内会员即将到期',
              count: data?.alerts.expiringMemberships7d ?? 0,
              unit: '家',
              tone: 'info' as const,
              to: '/users' as const,
              search: { membershipState: 'expiring30d' as const },
            },
          ].map((item) => {
            const active = item.count > 0
            return (
              <Link
                key={item.key}
                to={item.to}
                search={item.search as never}
                className={cn(
                  'group flex items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 transition-colors',
                  !active &&
                    'border-[var(--surface-border)] bg-[var(--surface)] text-[var(--foreground-secondary)] hover:bg-[var(--surface-hover)]',
                  active &&
                    item.tone === 'danger' &&
                    'border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)] hover:opacity-92',
                  active &&
                    item.tone === 'warning' &&
                    'border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)] hover:opacity-92',
                  active &&
                    item.tone === 'info' &&
                    'border-[var(--primary-light-8)] bg-[var(--primary-subtle)] text-primary hover:opacity-92'
                )}
              >
                <div className='flex min-w-0 items-center gap-2'>
                  <AlertTriangle
                    className={cn(
                      'size-3.5 shrink-0',
                      !active && 'text-[var(--foreground-muted)]'
                    )}
                  />
                  <span className='truncate text-[13px] font-medium'>
                    {item.label}
                  </span>
                </div>
                <div className='flex shrink-0 items-center gap-1 font-mono text-[13px] font-medium tabular-nums'>
                  <span>
                    {item.count} {item.unit}
                  </span>
                  <ChevronRight className='size-3.5 opacity-70 transition-transform group-hover:translate-x-0.5' />
                </div>
              </Link>
            )
          })}
        </section>

        {/* 第 2 层（修正 5）：5 张核心 KPI 卡（底部单行 whitespace-nowrap <=2 项副指标，完整细分走 HoverCard） */}
        <section
          aria-label='核心经营 KPI'
          className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5'
        >
          {loading || !data ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4'
              >
                <Skeleton className='h-4 w-24' />
                <Skeleton className='mt-3 h-7 w-20' />
                <Skeleton className='mt-3 h-3.5 w-32' />
              </div>
            ))
          ) : (
            <>
              {/* KPI 1: 终端客户规模 */}
              <KpiCompactCard
                title='终端客户总数'
                icon={Users}
                value={data.kpis.users.total.toLocaleString()}
                unit='家'
                subLeft={`启用 ${data.kpis.users.enabled}`}
                subRight={`今日 +${data.kpis.users.todayNew}`}
                detailTitle='客户账户状态构成'
                details={[
                  { label: '注册客户总数', value: `${data.kpis.users.total} 家` },
                  { label: '正常启用客户', value: `${data.kpis.users.enabled} 家` },
                  {
                    label: '停用冻结客户',
                    value: `${data.kpis.users.total - data.kpis.users.enabled} 家`,
                  },
                  { label: '今日新开户数', value: `+${data.kpis.users.todayNew} 家` },
                ]}
                to='/users'
              />

              {/* KPI 2: 付费会员结构 */}
              <KpiCompactCard
                title='生效商业套餐'
                icon={Crown}
                value={data.kpis.memberships.activePaid.toLocaleString()}
                unit='家'
                subLeft={`体验 ${data.kpis.memberships.trial}`}
                subRight={`已过期 ${data.kpis.memberships.expired}`}
                detailTitle='会员生命周期分布'
                details={[
                  { label: '正式付费生效中', value: `${data.kpis.memberships.activePaid} 家` },
                  { label: '默认体验试用中', value: `${data.kpis.memberships.trial} 家` },
                  { label: '套餐到期未续费', value: `${data.kpis.memberships.expired} 家` },
                  { label: '7天内临期预警', value: `${data.alerts.expiringMemberships7d} 家` },
                ]}
                to='/products'
              />

              {/* KPI 3: 今日全网成功发布 */}
              <KpiCompactCard
                title='今日成功发文'
                icon={Send}
                value={data.kpis.todayPublishing.totalSucceeded.toLocaleString()}
                unit='篇'
                subLeft={`成功率 ${data.kpis.todayPublishing.successRate}%`}
                subRight={`运行 ${data.kpis.todayPublishing.runningTasks} 批`}
                detailTitle='今日跨渠道履约细分'
                details={[
                  { label: '企业官网 CMS 成功', value: `${data.kpis.todayPublishing.websiteSucceeded} 篇` },
                  { label: '自媒体多平台成功', value: `${data.kpis.todayPublishing.selfMediaSucceeded} 篇` },
                  { label: '今日生成/推送失败', value: `${data.kpis.todayPublishing.failed} 条` },
                  { label: '当前执行中批次/任务', value: `${data.kpis.todayPublishing.runningTasks} 个` },
                  { label: '综合履约成功率', value: `${data.kpis.todayPublishing.successRate}%` },
                ]}
                to='/article-tasks'
              />

              {/* KPI 4: 今日大模型推理 */}
              <KpiCompactCard
                title='今日模型调用'
                icon={Bot}
                value={data.kpis.todayModel.calls.toLocaleString()}
                unit='次'
                subLeft={`${(data.kpis.todayModel.totalTokens / 10000).toFixed(1)}万 Tok`}
                subRight={`¥${data.kpis.todayModel.estimatedCostRmb.toFixed(2)}`}
                detailTitle='平台调度池今日推理账单'
                details={[
                  { label: '累计调度请求数', value: `${data.kpis.todayModel.calls} 次` },
                  { label: '调度综合成功率', value: `${data.kpis.todayModel.successRate}%` },
                  { label: '总吞吐 Token 量', value: data.kpis.todayModel.totalTokens.toLocaleString() },
                  { label: '上游折算现金成本', value: `¥${data.kpis.todayModel.estimatedCostRmb.toFixed(2)}` },
                ]}
                to='/operations'
                linkSearch={{ tab: 'model-stats' }}
              />

              {/* KPI 5: 全局算力池水位 */}
              <KpiCompactCard
                title='客户算力总池'
                icon={Coins}
                value={data.kpis.credits.totalBalance.toLocaleString()}
                unit='点'
                subLeft={`今日扣 ${data.kpis.credits.todayConsumed}`}
                subRight={`冻结 ${data.kpis.credits.totalFrozen}`}
                detailTitle='全站客户算力资产负债快照'
                details={[
                  { label: '客户账户可用总余额', value: `${data.kpis.credits.totalBalance.toLocaleString()} 点` },
                  { label: '生成中预冻结算力', value: `${data.kpis.credits.totalFrozen.toLocaleString()} 点` },
                  { label: '今日已结算消耗', value: `${data.kpis.credits.todayConsumed.toLocaleString()} 点` },
                  { label: '历史累计结算实扣', value: `${data.kpis.credits.totalConsumed.toLocaleString()} 点` },
                ]}
                to='/credits-ledger'
              />
            </>
          )}
        </section>

        {/* 第 3 层（首屏直见）：双联 Recharts 趋势图 + 统一周期切换器 */}
        <section className='grid grid-cols-1 gap-3 lg:grid-cols-2'>
          {/* 左图：双渠道发文与异常趋势 */}
          <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
            <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
              <div>
                <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                  双渠道发布履约趋势
                </div>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  官网 CMS 与自媒体日成功篇数对比（{data?.trendRangeLabel || '近 7 天'}）
                </div>
              </div>
              <ToggleGroup
                type='single'
                size='xs'
                value={activeRange}
                onValueChange={handleRangeChange}
                aria-label='趋势时间范围'
              >
                <ToggleGroupItem value='7d'>近7天</ToggleGroupItem>
                <ToggleGroupItem value='14d'>近14天</ToggleGroupItem>
                <ToggleGroupItem value='30d'>近30天</ToggleGroupItem>
                <ToggleGroupItem value='this_month'>本月</ToggleGroupItem>
              </ToggleGroup>
            </div>

            <ChartContainer
              config={publishChartConfig}
              className='aspect-auto h-[206px] w-full'
            >
              <AreaChart
                data={data?.publishTrend || []}
                margin={{ top: 6, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray='3 3' />
                <XAxis
                  dataKey='date'
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis tickLine={false} axisLine={false} tickMargin={6} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area
                  type='monotone'
                  dataKey='websiteSucceeded'
                  stackId='pub'
                  stroke='var(--color-websiteSucceeded)'
                  fill='var(--color-websiteSucceeded)'
                  fillOpacity={0.18}
                  strokeWidth={1.8}
                />
                <Area
                  type='monotone'
                  dataKey='selfMediaSucceeded'
                  stackId='pub'
                  stroke='var(--color-selfMediaSucceeded)'
                  fill='var(--color-selfMediaSucceeded)'
                  fillOpacity={0.16}
                  strokeWidth={1.8}
                />
              </AreaChart>
            </ChartContainer>
          </div>

          {/* 右图：算力结算与模型成本趋势 */}
          <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
            <div className='mb-3 flex items-center justify-between gap-2'>
              <div>
                <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                  算力消耗与上游模型成本对账
                </div>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  日结算算力点数与平台资源池现金成本（更新于{' '}
                  <span className='font-mono tabular-nums'>
                    {data?.refreshedAt.slice(11) || '--:--:--'}
                  </span>
                  ）
                </div>
              </div>
              <Button variant='ghost' size='xs' asChild>
                <Link to='/operations' search={{ tab: 'model-stats' }}>
                  成本明细
                  <ArrowUpRight className='size-3.5' />
                </Link>
              </Button>
            </div>

            <ChartContainer
              config={costChartConfig}
              className='aspect-auto h-[206px] w-full'
            >
              <BarChart
                data={data?.costCreditTrend || []}
                margin={{ top: 6, right: 8, left: -14, bottom: 0 }}
              >
                <CartesianGrid vertical={false} strokeDasharray='3 3' />
                <XAxis
                  dataKey='date'
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis tickLine={false} axisLine={false} tickMargin={6} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar
                  dataKey='creditsConsumed'
                  fill='var(--color-creditsConsumed)'
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
              </BarChart>
            </ChartContainer>
          </div>
        </section>

        {/* 第 4 层：3 列运行水位快照 + 套餐占比 + 权限受控实名待审预览 */}
        <section className='grid grid-cols-1 gap-3 lg:grid-cols-3'>
          {/* 左卡：执行器与调度池实时快照 */}
          <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
            <div className='mb-3 flex items-center justify-between'>
              <div className='flex items-center gap-2 text-[14px] font-medium text-[var(--foreground-strong)]'>
                <Activity className='size-4 text-primary' />
                <span>运行队列与通道健康快照</span>
              </div>
              <Badge variant='success'>实时采样</Badge>
            </div>

            <div className='grid grid-cols-2 gap-2.5 text-[13px]'>
              <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5'>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  运行中官网批次
                </div>
                <div className='mt-1 font-mono text-[16px] font-medium text-foreground tabular-nums'>
                  {data?.runtimeSnapshot.runningWebBatches ?? 0} 批
                </div>
              </div>
              <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5'>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  运行中自媒体计划
                </div>
                <div className='mt-1 font-mono text-[16px] font-medium text-foreground tabular-nums'>
                  {data?.runtimeSnapshot.runningSmTasks ?? 0} 个
                </div>
              </div>
              <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5'>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  授权账号健康 / 异常
                </div>
                <div className='mt-1 font-mono text-[15px] font-medium tabular-nums'>
                  <span className='text-[var(--success-fg)]'>
                    {data?.runtimeSnapshot.mediaAccountsNormal ?? 0}
                  </span>
                  <span className='mx-1 text-[var(--foreground-muted)]'>/</span>
                  <span className='text-[var(--warning-fg)]'>
                    {data?.runtimeSnapshot.mediaAccountsAbnormal ?? 0}
                  </span>
                </div>
              </div>
              <div className='rounded-[8px] border border-[var(--row-border)] bg-[var(--surface-muted)] p-2.5'>
                <div className='text-xs text-[var(--foreground-tertiary)]'>
                  启用通道 / 冷却隔离
                </div>
                <div className='mt-1 font-mono text-[15px] font-medium tabular-nums'>
                  <span className='text-foreground'>
                    {data?.runtimeSnapshot.enabledChannels ?? 0}
                  </span>
                  <span className='mx-1 text-[var(--foreground-muted)]'>/</span>
                  <span
                    className={cn(
                      (data?.runtimeSnapshot.coolingChannels ?? 0) > 0
                        ? 'text-[var(--danger-fg)]'
                        : 'text-[var(--foreground-muted)]'
                    )}
                  >
                    {data?.runtimeSnapshot.coolingChannels ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 中卡：在用套餐结构占比（总和严格对齐） */}
          <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
            <div className='mb-3 flex items-center justify-between'>
              <div className='text-[14px] font-medium text-[var(--foreground-strong)]'>
                客户套餐等级分布
              </div>
              <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                合计 {data?.kpis.users.total ?? 0} 家
              </span>
            </div>

            <div className='space-y-3'>
              {(data?.planDistribution || []).map((row) => {
                const pct = Math.round((row.value / totalPlanClients) * 100)
                return (
                  <div key={row.name} className='space-y-1'>
                    <div className='flex items-center justify-between text-xs'>
                      <span className='truncate text-foreground'>
                        {row.name}
                      </span>
                      <span className='font-mono text-[var(--foreground-secondary)] tabular-nums'>
                        {row.value} 家 ({pct}%)
                      </span>
                    </div>
                    <Progress value={pct} className='h-1.5' />
                  </div>
                )
              })}
            </div>
          </div>

          {/* 右卡：权限受控实名待审快览（尊重 canViewAuthDetail） */}
          <div className='rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]'>
            <div className='mb-3 flex items-center justify-between'>
              <div className='flex items-center gap-2 text-[14px] font-medium text-[var(--foreground-strong)]'>
                <FileCheck2 className='size-4 text-primary' />
                <span>实名认证待审队列</span>
              </div>
              {data?.canViewAuthDetail && (
                <Button variant='ghost' size='xs' asChild>
                  <Link to='/authentications'>
                    全部审核
                    <ArrowUpRight className='size-3.5' />
                  </Link>
                </Button>
              )}
            </div>

            {!data?.canViewAuthDetail ? (
              <div className='flex h-[148px] flex-col items-center justify-center gap-1.5 rounded-[8px] border border-dashed border-[var(--surface-border)] bg-[var(--surface-muted)] px-4 text-center text-xs text-[var(--foreground-tertiary)]'>
                <Lock className='size-4 text-[var(--foreground-muted)]' />
                <span>当前账号无 system:authentication:list 权限</span>
                <span>敏感企业/个人证照主体摘要已按 RBAC 策略隐藏</span>
              </div>
            ) : data.pendingAuthPreview.length === 0 ? (
              <div className='flex h-[148px] items-center justify-center text-xs text-[var(--foreground-tertiary)]'>
                当前待审实名队列已全部清零
              </div>
            ) : (
              <div className='divide-y divide-[var(--row-border)]'>
                {data.pendingAuthPreview.map((item) => (
                  <Link
                    key={item.id}
                    to='/authentications'
                    search={{ status: 'pending' }}
                    className='flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0 hover:opacity-85'
                  >
                    <div className='min-w-0'>
                      <div className='flex items-center gap-1.5'>
                        <span className='truncate text-[13px] font-medium text-foreground'>
                          {item.subjectName}
                        </span>
                        {item.subjectMismatch && (
                          <Badge variant='warning'>主体更名预警</Badge>
                        )}
                      </div>
                      <div className='mt-0.5 truncate font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                        @{item.customerName} ·{' '}
                        {item.authType === 'enterprise'
                          ? '企业执照'
                          : item.industry === 'lawyer'
                            ? '执业律师'
                            : '执业医师'}
                      </div>
                    </div>
                    <StatusBadge tone='warning' label='待审' />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </Main>
    </>
  )
}

function KpiCompactCard({
  title,
  icon: Icon,
  value,
  unit,
  subLeft,
  subRight,
  detailTitle,
  details,
  to,
  linkSearch,
}: {
  title: string
  icon: React.ElementType
  value: string
  unit: string
  subLeft: string
  subRight: string
  detailTitle: string
  details: Array<{ label: string; value: string }>
  to: string
  linkSearch?: Record<string, unknown>
}) {
  return (
    <div className='flex flex-col justify-between rounded-[12px] border border-[var(--surface-border)] bg-[var(--surface)] px-4 py-3.5 shadow-[var(--shadow-card)] transition-colors hover:border-[var(--border-strong)]'>
      <div className='flex items-center justify-between gap-1.5'>
        <Link
          to={to as never}
          search={linkSearch as never}
          className='truncate text-[13px] text-[var(--foreground-secondary)] hover:text-primary'
        >
          {title}
        </Link>
        <HoverCard openDelay={120} closeDelay={80}>
          <HoverCardTrigger asChild>
            <button
              type='button'
              aria-label={`查看 ${title} 细分指标`}
              className='inline-flex items-center gap-1 rounded-[6px] p-1 text-[var(--foreground-muted)] transition-colors hover:bg-[var(--surface-hover)] hover:text-primary'
            >
              <Icon className='size-3.5' />
              <Info className='size-3' />
            </button>
          </HoverCardTrigger>
          <HoverCardContent align='end' className='w-64 p-3'>
            <div className='mb-2 border-b border-[var(--row-border)] pb-1.5 text-xs font-medium text-[var(--foreground-strong)]'>
              {detailTitle}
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

      <div className='my-2 flex items-baseline gap-1'>
        <span className='font-mono text-[22px] leading-7 font-medium tracking-[-0.02em] text-[var(--foreground-strong)] tabular-nums'>
          {value}
        </span>
        <span className='text-xs text-[var(--foreground-tertiary)]'>
          {unit}
        </span>
      </div>

      {/* 修正 5 硬约束：最多 2 项核心副指标，单行 whitespace-nowrap 严禁折行撑高 */}
      <div className='flex items-center justify-between gap-2 overflow-hidden border-t border-[var(--row-border)] pt-2 font-mono text-xs whitespace-nowrap text-[var(--foreground-tertiary)] tabular-nums'>
        <span className='truncate'>{subLeft}</span>
        <span className='shrink-0 text-[var(--foreground-secondary)]'>
          {subRight}
        </span>
      </div>
    </div>
  )
}
